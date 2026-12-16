const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try {
  const page=await browser.newPage({viewport:{width:1360,height:820}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.routeWebSocket(/.*/,()=>{});
  await page.route('**/src/main.js*',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:await response.text()+'\nObject.assign(window,{sc:sceneCtrl,game,ui});'});
  });
  await page.goto(process.argv[2]||'http://127.0.0.1:8129/');
  await page.fill('#reg-username','Hazel');
  await page.fill('#reg-password','woodpecker');
  await page.fill('#reg-password2','woodpecker');
  await page.check('#local-only');
  await page.click('#btn-auth-register');
  await page.click('#btn-settings');
  await page.getByText('Graphics & accessibility',{exact:true}).click();
  await page.selectOption('select[name=quality]','mobile');
  await page.check('input[name=motion]');
  await page.check('input[name=stats]');
  await page.selectOption('select[name=size]','115');
  const info=await page.evaluate(()=>{
    const fx=sc.effects;
    fx.spawnBurst(sc.hero.root.position,0xff00ff,500);
    fx.update(2);
    const pooled=new Set(fx.free);
    fx.spawnBurst(sc.hero.root.position,0x00ff00,500);
    return [sc.renderer.getPixelRatio(),sc.reducedMotion,fx.particles.length,fx.particles.every(p=>pooled.has(p)),sc.renderer.shadowMap.enabled];
  });
  assert.deepEqual(info,[.8,true,18,true,false]);
  await page.click('#modal-close-btn');
  await page.click('[data-action="journal-plus"]');
  await page.click('[data-journal=Diary]');
  await page.click('[data-journal=Gear]');
  await page.click('[data-journal=Quests]');
  await page.click('[data-journal=Rates]');
  await page.click('[data-journal=close]');
  await page.waitForFunction(()=>[...document.querySelectorAll('output')].some(x=>x.textContent.includes('FPS')));
  assert.deepEqual(errors,[]);
  console.log('Display quality, reduced motion, particle pool, diagnostics and journal passed');
 }finally{await browser.close()}
})();
