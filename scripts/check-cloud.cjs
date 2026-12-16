// Exercise the browser flow against an isolated Supabase API double. Never send test mail.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try {
  let busy=false,row,profile,verified=false;
  const errors=[];
  let dropResponse=false, holdWrite;
  async function device(){
    const p=await b.newPage({viewport:{width:1360,height:850}});
    p.on('pageerror',e=>errors.push(e.message));
    await p.routeWebSocket(/.*/,()=>{});
    await p.route('**/src/main.js*',async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:await response.text()+'\nObject.assign(window,{ui,game,sc:sceneCtrl});'});
    });
    await p.route('https://*.supabase.co/**',async route=>{
      const req=route.request(),u=new URL(req.url());
      if(u.pathname==='/rest/v1/rpc/island_play_session')return route.fulfill({json:!busy});
      if(u.pathname==='/rest/v1/rpc/island_devices'){
        const rows=[{id:'here',current:true,agent:'Chrome Windows',started:new Date().toISOString()}];
        if(!req.postDataJSON().sign_out)rows.push({id:'there',current:false,agent:'Safari iPhone',started:new Date().toISOString()});
        return route.fulfill({json:rows});
      }
      if(u.pathname==='/auth/v1/user' && req.method()==='GET')return route.fulfill({json:{id:'fake',email:'tester@example.invalid'}});
      if(u.pathname==='/auth/v1/signup'){
        profile=req.postDataJSON().data;
        return route.fulfill({json:{id:'fake'}});
      }
      if(['/auth/v1/resend','/auth/v1/recover'].includes(u.pathname)){
        assert.equal(req.postDataJSON().email,'tester@example.invalid');
        return route.fulfill({json:{}});
      }
      if(u.pathname==='/auth/v1/verify' && req.postDataJSON().type==='recovery'){
        assert.deepEqual(req.postDataJSON(),{type:'recovery',token_hash:'test-reset'});
        return route.fulfill({json:{access_token:'recovery-session'}});
      }
      if(u.pathname==='/auth/v1/user'){
        assert.equal(req.headers().authorization,'Bearer recovery-session');
        assert.equal(req.method(),'PUT');
        return route.fulfill({json:{email:'tester@example.invalid'}});
      }
      if(profile && !verified)return route.fulfill({status:400,json:{error_code:'email_not_confirmed'}});
      if(u.pathname==='/auth/v1/verify')assert.deepEqual(req.postDataJSON(),{type:'signup',token_hash:'demo'});
      if(u.pathname.startsWith('/auth/'))return route.fulfill({json:{user:{id:'fake',user_metadata:profile},access_token:'session',refresh_token:require('node:crypto').randomUUID(),expires_in:3600}});
      if(req.method()==='GET')return route.fulfill({json:row?[row]:[]});
      if(req.method()==='PATCH' && u.searchParams.get('revision')!=='eq.'+row.revision)
        return route.fulfill({json:[]});
      row={slot:req.postDataJSON().slot||row?.slot,payload:req.postDataJSON().payload,revision:(row?.revision||0)+1,updated_at:new Date().toISOString()};
      if(holdWrite)await holdWrite;
      if(dropResponse){dropResponse=false;return route.abort()}
      await route.fulfill({json:[row]});
    });
    await p.goto(process.argv[2]||'http://127.0.0.1:8129/');
    await p.waitForSelector('#reg-username');
    return p;
  }
  const fresh=await device();
  assert.equal(await fresh.isChecked('#local-only'),false);
  await fresh.fill('#reg-username','Ashwood');
  await fresh.fill('#reg-email','tester@example.invalid');
  for(const id of ['#reg-password','#reg-password2'])await fresh.fill(id,'cloud-example');
  await fresh.click('[data-diff=easy]');
  await fresh.click('#btn-auth-register');
  await fresh.waitForSelector('#confirm-mail');
  assert.equal(row,undefined);
  await fresh.fill('#login-password','cloud-example');
  await fresh.click('#btn-auth-login');
  await fresh.waitForSelector('#auth-error');
  assert.equal(row,undefined);
  await fresh.click('#resend-confirmation');
  await fresh.waitForFunction(()=>document.querySelector('#confirm-mail').textContent.includes('new link'));
  await fresh.click('#forgot-password');
  await fresh.waitForFunction(()=>document.querySelector('#confirm-mail').textContent.includes('reset link'));
  const recovery=await device();
  await recovery.goto(new URL('?mail=1#recovery=test-reset',recovery.url()).href);
  await recovery.waitForSelector('#reset-pass');
  assert.equal(new URL(recovery.url()).hash,'');
  await recovery.fill('#reset-pass','updated-password');
  await recovery.fill('#reset-repeat','wrong-password');
  await recovery.click('#reset-form button');
  await recovery.waitForSelector('#auth-error');
  await recovery.fill('#reset-repeat','updated-password');
  await recovery.click('#reset-form button');
  await recovery.waitForSelector('#btn-auth-login');
  assert.equal(await recovery.inputValue('#cloud-email'),'tester@example.invalid');
  await recovery.close();
  verified=true;
  await fresh.setViewportSize({width:390,height:844});
  await fresh.goto(new URL('?mail=1#signup=demo',fresh.url()).href);
  await fresh.waitForFunction(()=>window.ui?.cloudClient());
  assert.equal(new URL(fresh.url()).hash,'');
  await fresh.setViewportSize({width:1360,height:850});
  await fresh.waitForSelector('#auth-overlay',{state:'hidden'});
  assert.equal(row.payload.playerName,'Ashwood');
  assert.equal(row.payload.difficulty,'easy');
  await fresh.evaluate(()=>{game.state.gp=900;document.dispatchEvent(new Event('visibilitychange'));});
  await fresh.click('#btn-logout');
  await fresh.waitForSelector('#auth-overlay');
  assert.equal(row.payload.gp,900);
  await fresh.close();
  row=undefined;
  const p=await device();
  await p.fill('#reg-username','Juniper');
  for(const id of ['#reg-password','#reg-password2'])await p.fill(id,'forestjourney');
  await p.check('#local-only');
  await p.click('#btn-auth-register');
  await p.click('#btn-settings');
  await p.evaluate(()=>{game.state.gp=472;sc.renderer.render=()=>{}});
  await p.getByText('Cloud saves',{exact:true}).click();
  await p.fill('.extra-tools input[type=email]','tester@example.invalid');
  await p.fill('.extra-tools input[type=password]','cloud-example');
  await p.locator('.extra-tools').getByText('Sign in',{exact:true}).click();
  await p.waitForFunction(()=>document.querySelector('#cloud-status').textContent.includes('No cloud copy'));
  await p.getByText('Upload & sync',{exact:true}).click();
  await p.waitForFunction(()=>document.querySelector('#cloud-status').textContent.includes('Cloud saved'));
  assert.equal(row.payload.gp,472);
  assert.equal(row.payload.isAdmin,undefined);
  const q=await device();
  await q.click('#auth-tab-login');
  assert.equal(await q.isVisible('#login-username'),false);
  await q.check('#remember-cloud');
  await q.fill('#login-password','cloud-example');
  await q.fill('#cloud-email','tester@example.invalid');
  busy=true;
  await q.click('#btn-auth-login');
  await q.waitForFunction(()=>document.querySelector('#auth-error').textContent.includes('Already playing'));
  assert.ok(await q.isVisible('#auth-overlay'));
  busy=false;
  await q.fill('#login-password','cloud-example');
  await q.click('#btn-auth-login');
  await q.waitForSelector('#auth-overlay',{state:'hidden'});
  assert.equal(await q.evaluate(()=>game.state.gp),472);
  // Start and stop must reach the cloud without a periodic autosave.
  const until=async test=>{
    for(let i=0;i<100 && !test();i++)await q.waitForTimeout(50);
    assert.ok(test());
  };
  let release;
  holdWrite=new Promise(resolve=>{release=resolve});
  await q.evaluate(()=>game.startWoodcutting('normal_tree'));
  await until(()=>row.payload.activeActivity?.type==='woodcutting');
  await q.evaluate(()=>game.stopActivity());
  release();
  holdWrite=null;
  await until(()=>!row.payload.activeActivity);
  dropResponse=true;
  await q.evaluate(async()=>{game.state.gp=490;await ui.flushCloud()});
  assert.equal(row.payload.gp,490);
  assert.ok(await q.evaluate(()=>!!ui.cloudClient()));
  await q.evaluate(async()=>{game.state.gp=501;await ui.flushCloud()});
  await p.evaluate(()=>ui.flushCloud());
  assert.equal(row.payload.gp,501);
  assert.match(await p.locator('#cloud-status').textContent(),/another device/);
  // A newer device saved once while this browser held an unresolved offer.
  await q.evaluate(revision=>{
    game.state.gp=490;
    game.state.tradeEscrow={cloud:{revision},myOffer:{},theirOffer:{}};
    game.save();
  },row.revision-1);
  await q.reload();
  await q.waitForFunction(()=>!!window.ui?.cloudClient());
  assert.equal(await q.evaluate(()=>game.state.gp),501);
  assert.ok(!await q.evaluate(()=>game.state.tradeEscrow));
  await q.click('#btn-settings');
  await q.click('#account-settings summary');
  await q.waitForSelector('#device-list button');
  assert.equal(await q.locator('#device-list button').count(),2);
  q.once('dialog',d=>d.accept());
  await q.locator('#device-list button').last().click();
  await q.waitForFunction(()=>document.querySelectorAll('#device-list button').length===1);
  await q.fill('#account-name input','NewJuniper');
  await q.click('#account-name button');
  await q.waitForFunction(()=>game.state.playerName==='NewJuniper');
  await q.waitForFunction(()=>!document.querySelector('#account-settings').inert);
  assert.equal(row.payload.playerName,'NewJuniper');
  await q.locator('#device-list button').first().click();
  assert.equal(await q.evaluate(()=>ui.rememberedCloud()),null);
  assert.deepEqual(errors,[]);
  console.log('Cloud link, second device restore, revision conflict passed.');
 }finally{await b.close()}
})();
