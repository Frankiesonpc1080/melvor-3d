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
    if (this.token) headers.Authorization = 'Bearer ' + this.token;
    if (path.startsWith('/rest/')) headers.Prefer = 'return=representation';
    const res = await fetch(this.project.url + path, {
      method, headers, body: JSON.stringify(body), cache:'no-store', signal:AbortSignal.timeout(15000)
    });
    if (!res.ok) throw Error(res.status === 409 ? 'Cloud slot changed. Reconnect to compare saves.' :
      res.status === 401 ? 'Sign in again to resume cloud saves.' : 'Cloud request failed (' + res.status + '). Check your connection and account.');
    return res.json();
  }
  async connect(email, password, create) {
    const auth = await this.request(create?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',{email,password});
    if (!auth.access_token) throw Error('Confirm your email, then sign in.');
    this.owner = auth.user.id;
    this.token = auth.access_token;
    this.refresh = auth.refresh_token;
    this.expires = Date.now() + auth.expires_in*1000;
    this.path = '/rest/v1/island_saves?slot=eq.'+encodeURIComponent(this.slot);
    const [row] = await this.request(this.path,'GET');
    this.revision = row?.revision || 0;
    return row;
  }
  async write(payload) {
    if (!this.token || this.revision === undefined) throw Error('Sign in first.');
    if (this.expires < Date.now()+60000) {
      const auth = await this.request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:this.refresh});
      this.token=auth.access_token;
      this.refresh=auth.refresh_token;
      this.expires=Date.now()+auth.expires_in*1000;
    }
    const [row] = this.revision
      ? await this.request(this.path+'&revision=eq.'+this.revision,'PATCH',{payload})
      : await this.request('/rest/v1/island_saves','POST',{slot:this.slot,payload});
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
  function disconnect() {
    client=latest=null;
    enabled=false;
    status('Disconnected');
  }
  game.on('save_status', e=>{
    if (e.kind==='logout') disconnect();
    else if (['conflict','error','corrupt'].includes(e.kind)) enabled=false;
  });
  async function upload() {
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
      enabled=true;
      status('Cloud saved · '+new Date(row.updated_at).toLocaleString());
      return true;
    } catch(e) {
      if(client!==session)return;
      enabled=false;
      status(e.message);
      ui.showToast('Cloud sync paused. '+e.message,'warn');
    } finally {writing=false;}
  }
  const sync=()=>{if(enabled && !game.state.tradeEscrow) return upload()};
  setInterval(()=>{if(!document.hidden)sync()},30000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)sync()});
  ui.flushCloud=sync;
  ui.pauseCloud=()=>{enabled=false;status('Cloud changed. Reconnect and compare saves.')};
  ui.cloudClient=()=>client?.token && client.deviceKey===game.saveKey &&
    (enabled || game.state.tradeEscrow?.cloud) ? client : null;
  ui.cloudLogin=async (username,email,password)=>{
    const clean=username.trim().toLowerCase();
    if(!/^[a-z0-9_-]{3,16}$/.test(clean)) throw Error('Enter the character name used for your cloud save.');
    const next=new CloudSlot(ui.auth.getSaveKey(clean));
    const row=await next.connect(email,password,false);
    if(!row)throw Error('No cloud copy of that character. Sign in locally and upload from Settings first.');
    const data=parseSave(JSON.stringify(row.payload));
    if(data.tradeEscrow)throw Error('Finish the trade on the original device first.');
    next.deviceKey='island-cloud:'+next.owner+':'+clean;
    const raw=localStorage.getItem(next.deviceKey);
    const local=raw && parseSave(raw);
    if(!local?.tradeEscrow && (!local || local.lastSavedAt<=data.lastSavedAt ||
        confirm('This device has a newer backup. Restore the older cloud save? Cancel keeps this device’s progress.'))){
      if(raw)localStorage.setItem(next.deviceKey+':backup:0',raw);
      localStorage.setItem(next.deviceKey,JSON.stringify(data));
    }
    client=next;latest=row;enabled=true;
    status('Cloud sync active');
    return ui.auth.currentAccount={username:username.trim(),usernameLower:clean,role:'player',cloudKey:next.deviceKey};
  };
  return function mount(parent) {
    if (!cloudProject.url || !cloudProject.key) return;
    const section=document.createElement('details');
    section.className='extra-tools';
    section.innerHTML='<summary>Cloud saves</summary><p>Sign in to the same cloud account and character name on each device. Cloud sign-in lasts for this session. Upload enables backups every 30 seconds.</p><input type="email" placeholder="Email" autocomplete="email"><input type="password" placeholder="Cloud password" autocomplete="current-password"><p id="cloud-status" role="status"></p>';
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
