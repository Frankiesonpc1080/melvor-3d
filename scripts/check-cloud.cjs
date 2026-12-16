// Exercise the browser flow against an isolated Supabase API double. Never send test mail.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try {
  let row;
  const errors=[];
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
      if(u.pathname.startsWith('/auth/'))return route.fulfill({json:{user:{id:'fake'},access_token:'session',expires_in:3600}});
      if(req.method()==='GET')return route.fulfill({json:row?[row]:[]});
      if(req.method()==='PATCH' && u.searchParams.get('revision')!=='eq.'+row.revision)
        return route.fulfill({json:[]});
      row={payload:req.postDataJSON().payload,revision:(row?.revision||0)+1,updated_at:new Date().toISOString()};
      await route.fulfill({json:[row]});
    });
    await p.goto(process.argv[2]||'http://127.0.0.1:8129/');
    await p.waitForSelector('#reg-username');
    return p;
  }
  const p=await device();
  await p.fill('#reg-username','Juniper');
  for(const id of ['#reg-password','#reg-password2'])await p.fill(id,'forestjourney');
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
  await q.fill('#login-username','Juniper');
  await q.fill('#login-password','cloud-example');
  await q.fill('#cloud-email','tester@example.invalid');
  await q.click('#btn-auth-login');
  await q.waitForSelector('#auth-overlay',{state:'hidden'});
  assert.equal(await q.evaluate(()=>game.state.gp),472);
  await q.evaluate(async()=>{game.state.gp=501;await ui.flushCloud()});
  await p.evaluate(()=>ui.flushCloud());
  assert.equal(row.payload.gp,501);
  assert.match(await p.locator('#cloud-status').textContent(),/another device/);
  assert.deepEqual(errors,[]);
  console.log('Cloud link, second device restore, revision conflict passed.');
 }finally{await b.close()}
})();
