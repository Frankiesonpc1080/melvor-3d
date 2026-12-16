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
      const spectator=frame.cloneNode();
      await new Promise(resolve=>{spectator.onload=resolve; document.body.append(spectator)});
      const viewer=spectator.contentWindow;
      for (const w of [window, other, viewer]) {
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
      ui.closeModal();
      other.game.startCombat(d.MONSTERS[0].id);
      for(let i=0;i<160;i++)other.sc.update(.05);
      await send();
      const peer = sc.remotePlayers.get(id);
      check(!sc.spectate.peerId && peer.fight?.enemy.currentMonsterId === d.MONSTERS[0].id, 'unwatched monster');
      const labels = [];
      const original = sc.effects.spawnText;
      sc.effects.spawnText = function(pos, label, ...rest) {
        labels.push(label);
        return original.call(this, pos, label, ...rest);
      };
      const hp = game.state.playerHp;
      other.game.emit('combat_hit', {attacker:'player', damage:17, combatType:'magic'});
      other.game.emit('combat_hit', {attacker:'enemy', damage:8});
      other.syncNameplateAndBroadcast(true);
      other.syncNameplateAndBroadcast(true);
      await wait(); step();
      check(peer.char.swingImpulse > 0 && peer.char.recoilImpulse > 0, 'combat poses');
      check(labels.join() === '−17,−8' && game.state.playerHp === hp, 'damage '+labels);
      ui.openPlayerActionModal(id);
      click('#pa-locate-btn');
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
      check(!peer.fight && peer.char.mode==='fishing','cleanup');
      other.game.emit('action_complete', {skill:'fishing', qty:1, xp:11});
      await send();
      check(labels.filter(s=>s.includes('11 XP')).length===1,'unwatched fishing '+labels);
      sc.effects.spawnText = original;
      async function ask(){
        ui.openPlayerActionModal(id);click('#pa-dance-btn');await wait();
        check(!card(other).hidden && !card(other).querySelector('canvas'),'invitation');
      }
      async function broadcast() {
        syncNameplateAndBroadcast(true);
        other.syncNameplateAndBroadcast(true);
        await wait();
        for(const w of [window,other,viewer]) w.sc.update(.05);
        return viewer.sc.worldGames.byPeer.get(id);
      }
      async function spectate(kind) {
        const stage=await broadcast();
        check(stage?.kind===kind && stage.people.length===2 && sc.worldGames.target(id) &&
          other.sc.worldGames.target(mp.peerId),'public stage '+kind);
        check(!viewer.sc.spectate.peerId && card(viewer).hidden,'passive viewer');
        viewer.ui.openPlayerActionModal(id);
        const btn=viewer.document.querySelector('#pa-locate-btn');
        check(btn.textContent.includes('Spectate'),'spectate button');
        btn.click();
        for(let i=0;i<35;i++)viewer.sc.update(.05);
        check(viewer.sc.controls.target.distanceTo(stage.center)<.15,'spectator camera');
      }
      async function again(kind) {
        click('[data-social=rematch]');
        await wait();
        check(sc.social.snapshot().round===1,'one-sided rematch');
        answer('rematch');
        await wait(250);
        const stage=await broadcast();
        check(stage?.kind===kind && [window,other].every(w=>w.sc.social.snapshot().round===2),'rematch '+kind);
        check(viewer.document.querySelector('#watch-player').textContent.includes('Round 2'),'watch round two');
        if(kind==='grid')check(!stage.tokens.size && !card(other).querySelector('.squares button').disabled,'alternating opener');
      }
      async function table(kind){
        ui.openPlayerActionModal(id);
        click('[data-invite='+kind+']');
        await wait(); answer('accept'); await wait(250);
        check([window,other].every(w=>card(w).querySelector('.table')),kind);
      }
      const title=w=>card(w).querySelector('strong').textContent;
      const closeTable=async()=>{
        click('[data-social=leave]');await wait();check(card(other).hidden,'leave');
        check(!await broadcast(),'stage cleanup');
        viewer.document.querySelector('#watch-player button').click();
      };
      for(const cells of [[0,3,1,4,2],[0,1,2,4,3,5,7,6,8]]){
        await table('grid');await spectate('grid');
        for(const [turn,i] of cells.entries()){
          const w=turn%2?other:window;
          check(!card(w).querySelectorAll('.squares button')[i].disabled,'turn '+turn);
          card(w).querySelectorAll('.squares button')[i].click();
          await wait(); step();
        }
        check(title(window)===(cells.length===5?'You win!':'A draw!') && title(other)===(cells.length===5?'They win!':'A draw!'),'grid outcome');
        check((await broadcast()).tokens.size===cells.length,'public board');
        await again('grid');
        await closeTable();
      }
      for(const choice of [0,1]){
        await table('rps');await spectate('rps');
        card(window).querySelectorAll('.picks button')[0].click();
        await wait();
        check(!(await broadcast()).tokens.size && !viewer.mp.peers.get(mp.peerId).match.choices,'private choice');
        check(title(other).includes('Pick one'),'hidden choice');
        card(other).querySelectorAll('.picks button')[choice].click();
        await wait(300); step();
        check(title(window)===(choice?'They win!':'A draw!') && title(other)===(choice?'You win!':'A draw!'),'rps outcome '+title(window));
        check((await broadcast()).tokens.size===2,'public reveal');
        await again('rps');
        await closeTable();
      }
      await ask();answer('decline');await wait();
      check(card(window).hidden&&card(other).hidden,'decline');
      await ask();await wait(5080);
      check(card(window).hidden&&card(other).hidden,'expire');
      await ask();answer('accept');await wait(500);
      await spectate('dance');
      click('[data-social=spin]');answer('wave');await wait();
      for(const w of [window,other]){
        check(!card(w).hidden && card(w).querySelector('canvas').clientHeight>0,'dance');
        const now=w.Date.now;
        w.Date.now=()=>now()+9800;
        w.sc.update(.05);
        w.Date.now=now;
      }
      const winners=[window,other].map(w=>card(w).querySelector('strong').textContent);
      check(winners.filter(s=>s==='You win!').length===1,'winner '+winners);
      await again('dance'); await closeTable();
      check(other.game.state.activeActivity.type==='fishing','training changed');
      // Drive each renderer through the actual state transport without modifying a save.
      const activities = {
        mining:{oreId:d.MINING_ORES[0].id},
        woodcutting:{trees:[{id:d.TREES[0].id}]},
        firemaking:{logId:d.FIREMAKING_LOGS[0].id},
        thieving:{npcId:d.THIEVING_NPCS[0].id},
        astrology:{constId:d.ASTROLOGY_CONSTELLATIONS[0].id},
        agility:{obsId:d.AGILITY_OBSTACLES[0].id},
        farming:{plotIdx:0,plant:true,propId:d.FARMING_CROPS[0].seedId},
        prayer:{propId:'bones'},
        township:{building:true,lot:0,buildingId:d.TOWNSHIP_BUILDINGS[0].id},
      };
      for(const skill of ['cooking','smithing','crafting','fletching','runecrafting','herblore','summoning']){
        const recipes = d[skill.toUpperCase()+'_RECIPES'] ||
          (skill==='herblore' ? d.HERBLORE_POTIONS : d.SUMMONING_FAMILIARS);
        activities[skill]={recipeId:recipes[0].id};
      }
      for (const [mode,args] of Object.entries(activities)) {
        const act={type:mode,duration:1,elapsed:.25,...args};
        other.mp.broadcastState({mode,heroMode:mode,act,clock:10,phase:.25,duration:1,x:2,y:0,z:3});
        for(let retry=0;retry<50 && peer.data.mode!==mode;retry++) await wait(20);
        step(10);
        check(peer.skills.active && peer.skills.act.type===mode && peer.char.skillPhase>.25, mode);
      }
      sc.removeRemotePeer(id);
      check(!sc.remotePlayers.has(id),'remove');
      spectator.remove();frame.remove();
      return 'Three-client stages, spectating, rematches, grid, RPS, remote hits, 17 skill renderers, follow, WASD, decline, expiry, consent, shared winner OK';
    });
    assert.deepEqual(errors,[]);
    console.log(result);
  }finally{await b.close()}
})();
