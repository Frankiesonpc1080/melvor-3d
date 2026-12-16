import { GameState } from './gameState.js';
import { parseSave } from './SaveStore.js';
// Only project URL and publishable key belong here. Authentication stays in memory.
export const cloudProject = { url: 'https://hasrwwoqkbhoellrccgx.supabase.co', key: 'sb_publishable_aSuDa_LJgmIQKHBOUpwnlg_rHt9OoFJ' };

export class CloudSlot {
  constructor(slot, project = cloudProject) {
    this.slot = this.deviceKey = slot;
    this.project = project;
  }
  async request(path, method, body) {
    const headers = { apikey: this.project.key, 'Content-Type':'application/json' };
    if(this.playId && path.startsWith('/rest/'))headers['X-Client-Info']='isle/'+this.playId;
    if (this.token) headers.Authorization = 'Bearer ' + this.token;
    if (path.startsWith('/rest/')) headers.Prefer = 'return=representation';
    const json=JSON.stringify(body);
    const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(15000)
      : undefined;
    const res = await fetch(this.project.url + path, {
      method, headers, body:json, cache:'no-store', signal,
      keepalive: typeof document !== 'undefined' && document.hidden && !!json && new Blob([json]).size < 60000
    });
    if (!res.ok) {
      if(res.status>=500 || res.status===408) throw Object.assign(Error('Cloud temporarily unavailable.'),{retryable:true});
      const errBody = await res.json().catch(()=>({}));
      const code = errBody.error_code || errBody.code;
      const detail = errBody.msg || errBody.error_description || '';
      if(path.includes('grant_type=refresh_token') && [400,401,403].includes(res.status)){
        throw Object.assign(Error('Your session expired. Sign in again.'),{expired:true});
      }
      if(code==='otp_expired') throw Error('This link expired or was already used. Request a fresh email from Sign in.');
      if(code==='same_password') throw Error('Choose a different password.');
      if(code==='email_not_confirmed') throw Error('Confirm your email before signing in.');
      if(code==='invalid_credentials') throw Error('Check your email and cloud password.');
      if(code==='user_already_exists') throw Error('An account with that email already exists. Switch to Sign in.');
      if(code==='weak_password') throw Error('Choose a stronger password (at least 8 characters).');
      if(code==='email_address_invalid') throw Error('Please enter a valid email address.');
      if(code==='email_address_not_authorized') throw Error('Cloud email delivery is restricted on this project. Check "Play on this device (no email needed)" to play immediately.');
      if(res.status===429 || code==='over_email_send_rate_limit') throw Error('Too many email requests. Wait a bit or check "Play on this device (no email needed)" to play now.');
      throw Error(res.status === 409 ? 'Cloud slot changed. Reconnect to compare saves.' :
        res.status === 401 ? 'Sign in again to resume cloud saves.' :
        'Cloud request failed (' + res.status + (detail ? ': ' + detail : '') + '). Check your connection and account.');
    }
    return res.json();
  }
  async connect(email, password, create, profile) {
    const body={email,password};
    let path='/auth/v1/token?grant_type=password';
    if(create){
      body.data=profile;
      // The confirmation template sends a one-time token hash to the game.
      path='/auth/v1/signup';
    }
    const auth = await this.request(path,'POST',body);
    if (!auth.access_token) {
      const err=Error('Check your inbox. Open the confirmation link to start playing, or sign in here after confirming.');
      err.pendingConfirmation=true;
      throw err;
    }
    return this.open(auth);
  }
  async play(action,previous_id=null){
    return this.request('/rest/v1/rpc/island_play_session','POST',{action,player_id:this.playId,previous_id});
  }
  async open(auth) {
    this.profile=auth.user.user_metadata || {};
    this.owner = auth.user.id;
    this.token = auth.access_token;
    this.refresh = auth.refresh_token;
    this.expires = Date.now() + auth.expires_in*1000;
    this.playId=crypto.randomUUID();
    const key='isle-play:'+this.owner;
    const previous=performance.getEntriesByType('navigation')[0]?.type==='reload' ? sessionStorage.getItem(key) : null;
    if(await this.play('claim',previous)!==true){
      if(!this.restoring)await this.request('/auth/v1/logout?scope=local','POST').catch(()=>{});
      throw Object.assign(Error('Already playing on another device or tab. Log out there first, or wait one minute after closing it and try again.'),{busy:true});
    }
    sessionStorage.setItem(key,this.playId);
    this.renewed=Date.now();
    if(!this.slot){
      const slots=await this.request('/rest/v1/island_saves?select=slot&order=updated_at.desc','GET');
      const prefix='melvor3d_save_acct_';
      const names=slots.filter(r=>r.slot?.startsWith(prefix)).map(r=>r.slot.slice(prefix.length));
      const character=this.profile.character;
      let name=names[0] || character;
      if(names.length>1){
        const choice=prompt('Select your character by number\n'+names.map((n,i)=>(i+1)+'. '+n).join('\n'),'1');
        name=names[Number(choice)-1];
        if(!name) throw Error('Choose a character to continue.');
      }
      if(!/^[a-z0-9_-]{3,16}$/i.test(name || '')) throw Error('No cloud save found. Sign in locally to link your character.');
      this.character=character?.toLowerCase?.()===name.toLowerCase()?character:name;
      this.slot=prefix+name.toLowerCase();
    }
    this.path = '/rest/v1/island_saves?slot=eq.'+encodeURIComponent(this.slot);
    const [row] = await this.request(this.path,'GET');
    this.revision = row?.revision || 0;
    return row;
  }
  async ensureFresh(){
    if (this.expires < Date.now()+60000) {
      const auth = await this.request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:this.refresh});
      this.onRotate?.(this.refresh,auth.refresh_token);
      this.token=auth.access_token;
      this.refresh=auth.refresh_token;
      this.expires=Date.now()+auth.expires_in*1000;
    }
  }
  async write(payload) {
    if (!this.token || this.revision === undefined) throw Error('Sign in first.');
    await this.ensureFresh();
    // A lost PATCH response does not tell us whether the server applied the save.
    // Advance only for our own immediately preceding write, never a trade or another device.
    if (this.unansweredWrite && this.revision) {
      const [saved]=await this.request(this.path,'GET');
      if(saved?.revision===this.revision+1 && saved.payload.cloudWriteId===this.unansweredWrite)
        this.revision=saved.revision;
    }
    this.unansweredWrite=crypto.randomUUID();
    payload.cloudWriteId=this.unansweredWrite;
    const [row] = this.revision
      ? await this.request(this.path+'&revision=eq.'+this.revision,'PATCH',{payload})
      : await this.request('/rest/v1/island_saves','POST',{slot:this.slot,payload});
    this.unansweredWrite=null;
    if (!row) throw Error('Cloud save changed on another device. Reconnect to compare saves.');
    this.revision=row.revision;
    return row;
  }
}

export function cloudSaves(game,ui) {
  let client, latest, enabled=false, writing=false, message='';
  function status(text) {
    message=text;
    const el=document.getElementById('cloud-status');
    if (el) el.textContent=text;
  }
  const sessionKey='isle-cloud-refresh';
  ui.rememberedCloud=()=>localStorage.getItem(sessionKey);
  ui.forgetCloud=()=>localStorage.removeItem(sessionKey);
  function rotate(oldToken,newToken){
    if(ui.rememberedCloud()===oldToken) localStorage.setItem(sessionKey,newToken);
  }
  function disconnect() {
    const old=client;
    if(old?.renewed) old.play('release').catch(()=>{});
    client=latest=null;
    enabled=false;
    status('Disconnected');
  }
  game.on('save_status', e=>{
    if (e.kind==='logout') {
      client?.request('/auth/v1/logout?scope=local','POST').catch(()=>{});
      ui.forgetCloud(); disconnect(); }
    else if (['conflict','error','corrupt'].includes(e.kind)) enabled=false;
  });
  let renewal;
  function renew(){
    if (!renewal) renewal=renewSession().finally(()=>{renewal=null});
    return renewal;
  }
  async function renewSession(){
    const slot=client;
    if(!slot?.renewed || document.hidden)return;
    try{
      const start=Date.now();
      await slot.ensureFresh();
      if(await slot.play('renew')===true){slot.renewed=start;return}
    }catch(e){
      if(!e.expired && Date.now()-slot.renewed<55000)return;
    }
    if(client!==slot)return;
    disconnect();
    ui.closeModal();
    ui.hooks.onLogout();
    ui.showAuthError('Cloud play session ended. Sign in again to load your latest save.');
  }
  setInterval(renew,15000);
  ui.checkPlaySession=async()=>{
    const slot=client;
    if(!slot?.renewed || Date.now()-slot.renewed<30000)return true;
    await renew();
    return client===slot;
  };
  // Serialize checkpoints with trade preparation and logout. A later request
  // needs a fresh snapshot even if another write was already in flight.
  let inFlight, followUp;
  function upload() {
    const slot=client;
    if(inFlight){
      return followUp ??= inFlight.then(ok=>{
        followUp=null;
        if(ok && client===slot && enabled && !game.state.tradeEscrow)return upload();
        return false;
      });
    }
    inFlight=writeSnapshot().finally(()=>{inFlight=null});
    return inFlight;
  }
  async function writeSnapshot() {
    if (writing || !client || game.saveKey!==client.deviceKey) return;
    const session=client;
    writing=true;
    try {
      if (game.state.tradeEscrow || !game.save()) throw Error('Resolve local saving or pending trade first.');
      const payload=JSON.parse(game.store.raw);
      // Carry completed transaction IDs across devices to reject duplicate settlements.
      delete payload.tradeEscrow;
      delete payload.isAdmin;
      const row=await session.write(payload);
      if (client!==session) return;
      latest=row;
      if(session.deviceKey.startsWith('island-cloud:'))localStorage.setItem(session.deviceKey+':revision',String(row.revision));
      enabled=true;
      status('Cloud saved · '+new Date(row.updated_at).toLocaleString());
      return true;
    } catch(e) {
      if(client!==session)return;
      if(enabled && (e.retryable || e.name==='TimeoutError' || e.name==='TypeError')){
        status('Saved on this device. Retrying cloud sync when connected.');
        return false;
      }
      enabled=false;
      status(e.message);
      ui.showToast('Cloud sync paused. '+e.message,'warn');
    } finally {writing=false;}
  }
  async function checkSession(){
    const slot=client;
    if(!slot?.token || document.hidden || writing)return;
    try{
      await slot.ensureFresh();
      const rows=await slot.request('/rest/v1/rpc/island_devices','POST',{sign_out:null});
      if(client===slot && rows===null){
        disconnect();
        ui.closeModal();
        ui.hooks.onLogout();
        ui.showAuthError('This session was signed out. Sign in again.');
      }
    } catch(e){if(e.expired && client===slot){disconnect();ui.closeModal();ui.hooks.onLogout()}}
  }
  setInterval(checkSession,45000);
  document.addEventListener('visibilitychange',checkSession);
  const sync=()=>{if(enabled && !game.state.tradeEscrow) return upload()};
  // Save the activity before the first reward so another device can replay
  // elapsed time. Multi-tree selection can change without replacing the object.
  let activity=null, trees, queued=false;
  game.on('state_changed',()=>{
    const next=game.state.activeActivity;
    const ids=next?.trees?.map(t=>t.id).join(',');
    if(activity===next && trees===ids)return;
    activity=next;
    trees=ids;
    if(!enabled || queued || game.loadingSave || game.saveKey!==client?.deviceKey)return;
    queued=true;
    const slot=client;
    queueMicrotask(()=>{
      queued=false;
      if(client===slot && !ui.savingLogout && !ui.tradeSession?.preparing)sync();
    });
  });
  let idleTicks=0;
  setInterval(()=>{
    if(document.hidden)return;
    if(game.state.activeActivity || ++idleTicks>=3){
      idleTicks=0;
      sync();
    }
  },10000);
  window.addEventListener('offline',()=>{
    if(!enabled || document.hidden)return;
    game.save();
    ui.showToast('Offline. Reconnect here before switching devices to sync recent changes.', 'warn');
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)sync()});
  window.addEventListener('online',()=>{
    if(game.state.tradeEscrow?.cloud)ui.retryTrade();
    else if(!document.hidden)sync();
  });
  ui.flushCloud=sync;
  ui.finishCloudSession=async()=>{
    if(!client)return true;
    if(game.state.tradeEscrow || ui.tradeSession?.preparing){
      ui.showToast('Wait for the trade to settle before logging out.','warn');
      return false;
    }
    if(!enabled)return true;
    if(!await upload()){
      ui.showToast('Save not confirmed. Please retry Log Out after syncing.','warn');
      return false;
    }
    return true;
  };
  ui.saveNow=async()=>{
    if (!enabled || game.state.tradeEscrow) {
      if (game.save()) ui.showToast('Saved on this device.', 'info');
    } else if (writing) ui.showToast('Cloud save in progress.', 'info');
    else if (await upload()) ui.showToast('Saved to the cloud.', 'info');
  };
  ui.pauseCloud=()=>{enabled=false;status('Cloud changed. Reconnect and compare saves.')};
  ui.hasCloudSession=()=>!!client?.token || !!ui.auth.currentAccount?.cloudKey;
  ui.cloudClient=()=>client?.token && client.deviceKey===game.saveKey &&
    (enabled || game.state.tradeEscrow?.cloud) ? client : null;
  ui.sendAccountMail=(email,recover)=>new CloudSlot('').request(
    recover ? '/auth/v1/recover' : '/auth/v1/resend','POST',recover ? {email} : {email,type:'signup'});
  ui.passwordReset=token_hash=>{
    const slot=new CloudSlot('');
    return async password=>{
      if(!slot.token){
        const session=await slot.request('/auth/v1/verify','POST',{type:'recovery',token_hash});
        slot.token=session.access_token;
      }
      const user=await slot.request('/auth/v1/user','PUT',{password});
      await slot.request('/auth/v1/logout?scope=local','POST').catch(()=>{});
      return user.email;
    };
  };
  ui.confirmSignup=async (code,token_hash)=>{
    const slot=new CloudSlot('');
    const session=token_hash
      ? await slot.request('/auth/v1/verify','POST',{type:'signup',token_hash})
      : await exchangeCode(slot,code);
    localStorage.removeItem('isle-signup-verifier');
    const name=session.user?.user_metadata?.character;
    if(typeof name!=='string') throw Error('Sign in to link your character.');
    return openCharacter(name,next=>next.open(session));
  };
  async function exchangeCode(slot,code){
    const code_verifier=localStorage.getItem('isle-signup-verifier');
    if(!code_verifier) throw Error('Sign in here with your email and password to continue.');
    return slot.request('/auth/v1/token?grant_type=pkce','POST',{auth_code:code,code_verifier});
  }
  ui.restoreCloud=async token=>{
    const slot=new CloudSlot('');
    const session=await slot.request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:token});
    if(ui.rememberedCloud()!==token) throw Error('Session changed.');
    rotate(token,session.refresh_token);
    return openCharacter('',next=>{next.restoring=true;return next.open(session)},true);
  };
  ui.cloudLogin=(username,email,password,difficulty,remember)=>{
    const profile=difficulty ? {character:username.trim(),pace:difficulty} : undefined;
    return openCharacter(profile ? username : "",next=>next.connect(email,password,!!profile,profile),remember);
  };
  async function openCharacter(username,connect,remember=false){
    const next=new CloudSlot(username ? ui.auth.getSaveKey(username.trim().toLowerCase()) : '');
    try{
      return await loadCharacter(next,username,connect,remember);
    }catch(error){
      if(next.renewed)await next.play('release').catch(()=>{});
      throw error;
    }
  }
  async function loadCharacter(next,username,connect,remember){
    let row=await connect(next);
    username=next.character || username;
    const clean=username.trim().toLowerCase();
    if(!/^[a-z0-9_-]{3,16}$/.test(clean)) throw Error('Invalid cloud character name.');
    if(!row){
      const metadata=next.profile;
      if(typeof metadata.character!=='string' || metadata.character.toLowerCase()!==clean)
        throw Error('No cloud character with that name. Check the name or sign in locally to link a save.');
      const fresh=new GameState().state;
      fresh.playerName=metadata.character;
      fresh.accountCreated=true;
      fresh.difficulty=['easy','medium','hard'].includes(metadata.pace)?metadata.pace:'medium';
      delete fresh.isAdmin;
      row=await next.write(fresh);
    }
    const data=parseSave(JSON.stringify(row.payload));
    if(data.tradeEscrow)throw Error('Finish the trade on the original device first.');
    next.deviceKey='island-cloud:'+next.owner+':'+clean;
    const raw=localStorage.getItem(next.deviceKey);
    const local=raw && parseSave(raw);
    // A device clock or beforeunload save can be newer than a completed trade.
    // Only resume local progress automatically when the server revision still matches.
    const revisionKey=next.deviceKey+':revision';
    const known=Number(localStorage.getItem(revisionKey));
    const pending=local?.tradeEscrow?.cloud;
    // Even one revision may be a different device's checkpoint. The server
    // already applied any committed swap atomically to both inventories.
    const superseded=pending && row.revision>pending.revision;
    const newerLocal=local && local.lastSavedAt>data.lastSavedAt;
    const restoreNewRevision = row.revision>known && (known || !newerLocal || local?.tradeEscrow ||
      confirm('This browser has a newer backup from before revision tracking. Restore the cloud save? Cancel keeps local progress.'));
    if(superseded || (!local?.tradeEscrow && (!newerLocal || restoreNewRevision))){
      if(raw)localStorage.setItem(next.deviceKey+':backup:0',raw);
      localStorage.setItem(next.deviceKey,JSON.stringify(data));
    }
    localStorage.setItem(revisionKey,String(row.revision));
    localStorage.setItem('isle-cloud-login','1');
    if(remember && next.refresh){
      localStorage.setItem(sessionKey,next.refresh);
      next.onRotate=rotate;
    } else ui.forgetCloud();
    client=next;latest=row;enabled=true;
    status('Cloud sync active');
    return ui.auth.currentAccount={username:username.trim(),usernameLower:clean,role:ui.auth.isAdminUsername(clean)?'admin':'player',cloudKey:next.deviceKey};
  };
  return function mount(parent) {
    if (!cloudProject.url || !cloudProject.key) return;
    const slot=client;
    if(slot?.token && slot.deviceKey===game.saveKey){
      mountAccount(parent,ui,game,slot,()=>client===slot,async name=>{
        if(!enabled || writing || game.state.tradeEscrow)throw Error('Finish syncing or trading before renaming.');
        const old=game.state.playerName;
        game.state.playerName=name;
        if(!await upload()){
          game.setPlayerName(old);
          throw Error('Rename failed. Reconnect cloud saves.');
        }
        game.setPlayerName(name);
        ui.mp.setName(name);
        ui.renderAll();
        return 'Character renamed.';
      });
    }
    if(ui.auth.currentAccount?.cloudKey){
      const info=document.createElement('p');
      info.id='cloud-status';
      info.className='card-meta';
      info.textContent=message;
      parent.querySelector('.save-tools').before(info);
      return;
    }
    const section=document.createElement('details');
    section.className='extra-tools';
    section.innerHTML='<summary>Cloud saves</summary><p>Sign in to the same cloud account and character name on each device. Use Remember me on the sign-in screen to stay signed in. Upload enables backups every 30 seconds.</p><input type="email" placeholder="Email" autocomplete="email"><input type="password" placeholder="Cloud password" autocomplete="current-password"><p id="cloud-status" role="status"></p>';
    parent.querySelector('.save-tools').before(section);
    const [email,password]=section.querySelectorAll('input');
    const add=(label,fn)=>{
      const b=document.createElement('button');
      b.className='btn btn-primary'; b.textContent=label; b.onclick=fn;section.append(b);
    };
    const connect=async create=>{
      if(!email.value || !email.checkValidity() || !password.value)return status('Enter your email and cloud password.');
      disconnect();
      const next=new CloudSlot(ui.auth.getSaveKey(ui.auth.currentAccount.usernameLower));
      next.deviceKey=game.saveKey;
      client=next;
      try {
        const row=await next.connect(email.value.trim(),password.value,create);
        if(client!==next)return;
        latest=row;
        status(row?'Cloud copy · '+new Date(row.updated_at).toLocaleString()+' · Choose which save to keep.':'No cloud copy yet. Upload to start.');
      }catch(e){if(client===next){disconnect();status(e.message)}}
      finally{password.value=''}
    };
    add('Sign in',()=>connect(false));
    add('Register',()=>connect(true));
    add('Upload & sync',()=>{
      if(!client?.token)return status('Sign in first.');
      if(!latest || confirm('Replace the cloud copy with this device’s save?'))upload();
    });
    add('Restore & sync',()=>{
      if(game.state.tradeEscrow)return status('Resolve the pending trade first.');
      if(!latest || !client || client.deviceKey!==game.saveKey || writing)return status('No available cloud copy.');
      if(!confirm('Back up this device’s save and restore the cloud copy?'))return;
      try{game.importSave(JSON.stringify(latest.payload));enabled=true;status('Restored. Sync active.')}
      catch(e){status(e.message)}
    });
    add('Disconnect',disconnect);
    status(message || 'Not connected');
  };
}

function deviceLabel(agent='') {
  const ua=agent || '';
  const platform=/iPhone|iPad|Android|Windows|Macintosh|Linux/.exec(ua)?.[0] || 'Unknown device';
  const browser=/Edg/.test(ua)?'Edge':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'Browser';
  return browser+' on '+platform;
}

function mountAccount(parent,ui,game,slot,active,rename){
  const panel=document.createElement('details');
  panel.className='extra-tools';
  panel.id='account-settings';
  panel.innerHTML=`<summary>Account settings</summary>
    <p id="account-email"></p>
    <form id="account-name"><label>Character name<input name="character" required pattern="[a-zA-Z0-9_\\-]{3,16}" maxlength="16"></label>
      <button class="btn btn-primary">Change character name</button></form>
    <form id="account-mail"><label>New email<input type="email" name="email" autocomplete="email" required></label>
      <label>Current password<input type="password" name="current" autocomplete="current-password" required></label>
      <button class="btn btn-primary">Change email</button></form>
    <form id="account-password"><label>Current password<input type="password" name="current" autocomplete="current-password" required></label>
      <label>New password<input type="password" minlength="8" name="password" autocomplete="new-password" required></label>
      <label>Confirm new password<input type="password" name="repeat" autocomplete="new-password" required></label>
      <button class="btn btn-primary">Change password</button></form>
    <p role="status" aria-live="polite"></p>
    <strong>Signed-in devices</strong><button id="devices-refresh" class="btn">Refresh</button>
    <div id="device-list"></div>`;
  parent.querySelector('h2').after(panel);
  const find=s=>panel.querySelector(s);
  const status=find('[role=status]');
  find('[name=character]').value=game.state.playerName;
  async function run(fn){
    if(panel.inert || !active())return;
    panel.inert=true;
    status.textContent='Working…';
    try {
      await slot.ensureFresh();
      if(active())status.textContent=await fn() || '';
    } catch(e){status.textContent=e.message}
    finally{panel.inert=false}
  }
  async function devices(sign_out=null){
    const rows=await slot.request('/rest/v1/rpc/island_devices','POST',{sign_out});
    const list=find('#device-list');
    list.replaceChildren();
    if(!Array.isArray(rows))throw Error('Session ended. Sign in again.');
    for(const row of rows){
      const item=document.createElement('p');
      const label=deviceLabel(row.agent);
      item.textContent=label+' · Signed in '+new Date(row.started).toLocaleString()+' ';
      const button=document.createElement('button');
      button.className='btn';
      button.textContent=row.current?'Log out here':'Log out';
      button.onclick=()=>{
        if(row.current){ui.closeModal();document.getElementById('btn-logout').click();return}
        if(confirm('Log out '+label+'?'))run(async()=>{await devices(row.id);return 'Device signed out.'});
      };
      item.append(button);
      list.append(item);
    }
  }
  let user;
  function refresh(){run(async()=>{
    user=await slot.request('/auth/v1/user','GET');
    find('#account-email').textContent=user.email;
    await devices();
  })}
  panel.ontoggle=()=>{if(panel.open)refresh()};
  find('#devices-refresh').onclick=refresh;
  for(const form of panel.querySelectorAll('form'))form.onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form));
    run(async()=>{
      if(data.character)return rename(data.character);
      if(!user)throw Error('Refresh account details first.');
      if(data.password && data.password!==data.repeat)throw Error('Passwords do not match.');
      if(data.email?.toLowerCase()===user.email.toLowerCase())throw Error('Choose a different email.');
      const proof=new CloudSlot('');
      const auth=await proof.request('/auth/v1/token?grant_type=password','POST',{email:user.email,password:data.current});
      proof.token=auth.access_token;
      try{
        if(auth.user.id!==slot.owner || !active())throw Error('Sign in again.');
        const path=data.email ? '/auth/v1/user?redirect_to='+encodeURIComponent('https://frankiesonpc1080.github.io/melvor-3d/') : '/auth/v1/user';
        await slot.request(path,'PUT',data.email?{email:data.email}:{password:data.password});
        // Supabase revokes other sessions on a password change.
        if(data.password)proof.token=null;
      }finally{
        if(proof.token)await proof.request('/auth/v1/logout?scope=local','POST').catch(()=>{});
        form.reset();
      }
      return data.email?'Check both inboxes and follow the confirmation links to finish changing your email.':'Password updated.';
    });
  };
}
