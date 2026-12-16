// Exercise winter activities with two isolated game clients. Only BroadcastChannel is connected.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.routeWebSocket(/.*/, () => {});
    await p.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{ui,game,sc:sceneCtrl,winter,mp,pause:true,syncNameplateAndBroadcast});',
      });
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await p.evaluate(async () => {
      const check = (ok, m) => {
        if (!ok) throw Error(m);
      };
      const d = await import('./src/data/gameData.js');
      const frame = document.createElement('iframe');
      frame.style = 'width:900px;height:640px;position:fixed;left:-1300px;top:0';
      await new Promise((resolve) => {
        frame.onload = resolve;
        frame.src = location.href;
        document.body.appendChild(frame);
      });
      const other = frame.contentWindow;
      for (const w of [window, other]) {
        w.document.getElementById('auth-overlay').classList.add('hidden');
        w.sc.renderer.render = () => {};
        w.game.save = () => {};
        w.sc.chat = null;
        w.sc.update(0.05);
        w.mp.connectRoom('winter-local-test');
        w.syncNameplateAndBroadcast(true);
      }
      for (let i = 0; i < 50 && (!sc.remotePlayers.size || !other.sc.remotePlayers.size); i++)
        await new Promise((r) => setTimeout(r, 20));
      check(sc.remotePlayers.has(other.mp.peerId) && other.sc.remotePlayers.has(mp.peerId), 'clients');
      function step(n = 1) {
        while (n--) sc.update(0.05);
      }
      function click(selector) {
        const btn = document.querySelector(selector);
        check(btn && !btn.disabled, 'button ' + selector);
        btn.click();
      }

      const id=other.mp.peerId, wait=(ms=100)=>new Promise(r=>setTimeout(r,ms));
      const card=w=>w.document.querySelector('#social-card');
      const answer=choice=>other.document.querySelector('[data-social='+choice+']').click();
      const send=async()=>{other.syncNameplateAndBroadcast(true);await wait();step(70)};
      step(4);
      sc.updateClimate.force('Clear');step(4);
      ui.openPlayerActionModal(id);
      check(!document.querySelector('#pa-snowball-btn'),'dry snowball');
      click('#pa-locate-btn');
      other.game.startCombat(d.MONSTERS[0].id);
      for(let i=0;i<160;i++)other.sc.update(.05);
      await send();
      const watch=document.querySelector('#watch-player');
      check(!watch.hidden&&watch.textContent.includes(d.MONSTERS[0].name),'enemy '+watch.textContent);
      other.game.stopActivity();
      other.game.startFishing(d.FISH_LIST[0].id);
      for(let i=0;i<170;i++)other.sc.update(.05);
      await send();
      check(watch.textContent.includes(d.FISH_LIST[0].name)&&sc.controls.target.distanceTo(other.sc.hero.root.position)<5,'follow fishing '+watch.textContent);
      for(const combat of [false,true]){
        if(combat)game.startCombat(d.MONSTERS[0].id);
        else game.startFishing(d.FISH_LIST[0].id);
        step(5);
        for(const type of ['keydown','keyup']){
          document.body.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',bubbles:true}));
          step(8);
        }
        check(!game.state.activeActivity&&!game.state.combat&&!sc.activity,'WASD stop');
        check(sc.spectate.peerId===id,'lost target');
      }
      click('#watch-player button');
      check(watch.hidden&&!sc.spectate.peerId,'unfollow');
      async function ask(){
        ui.openPlayerActionModal(id);click('#pa-dance-btn');await wait();
        check(!card(other).hidden && !card(other).querySelector('canvas'),'invitation');
      }
      await ask();answer('decline');await wait();
      check(card(window).hidden&&card(other).hidden,'decline');
      await ask();await wait(5080);
      check(card(window).hidden&&card(other).hidden,'expire');
      await ask();answer('accept');await wait(500);
      click('[data-social=spin]');answer('wave');await wait();
      for(const w of [window,other]){
        check(card(w).querySelector('canvas'),'dance');
        const now=w.Date.now;
        w.Date.now=()=>now()+9800;
        w.sc.update(.05);
        w.Date.now=now;
      }
      const winners=[window,other].map(w=>card(w).querySelector('strong').textContent);
      check(winners.filter(s=>s==='You win!').length===1,'winner '+winners);
      check(other.game.state.activeActivity.type==='fishing','training changed');
      frame.remove();
      return 'Follow, WASD, decline, expiry, consent, shared winner OK';
    });
    assert.deepEqual(errors,[]);
    console.log(result);
  }finally{await b.close()}
})();
