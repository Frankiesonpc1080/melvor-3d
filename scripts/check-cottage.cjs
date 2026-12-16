// Verify account-local furnishing and adoptions, animated inventory, awards and paper journal.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({
      viewport: { width: 1380, height: 840 },
      reducedMotion: 'no-preference',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.routeWebSocket(/.*/, () => {});
    await page.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{ui,game,sc:sceneCtrl})',
      });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    await page.fill('#reg-username', 'Mistletoe');
    await page.fill('#reg-password', 'local-cottage');
    await page.fill('#reg-password2', 'local-cottage');
    await page.check('#local-only');
    await page.click('#btn-auth-register');
    await page.waitForSelector('#auth-overlay', { state: 'hidden' });
    await page.evaluate(async () => {
      window.pause = true;
      game.state.gp = 110;
      game.state.bank.bronze_dagger = 2;
      ui.setView('bank');
      const { GameState } = await import('./src/state/gameState.js');
      for (const [a, b] of [
        ['herring', 'raw_swordfish'],
        ['raw_herring', 'swordfish'],
      ]) {
        const old = new GameState();
        old.state.maxBankSlots = 1;
        old.state.equipment.ring = a;
        old.state.equipment.weapon = b;
        old.applyLoadedData(old.state);
        old.applyLoadedData(old.state);
        if (
          old.state.bank[a] !== 1 ||
          old.state.bank[b] !== 1 ||
          old.state.equipment.ring ||
          old.state.equipment.weapon
        )
          throw Error('fish save migration');
      }
    });
    assert.ok(await page.evaluate(() => document.querySelector('.inspect-item > *').getAnimations().length));
    await page.click('[data-action="gallery"]');
    const catalogue = page.locator('.gallery canvas');
    const first = await catalogue.screenshot();
    await page.waitForTimeout(270);
    assert.ok(!first.equals(await catalogue.screenshot()), 'gallery item does not rotate');
    await page.click('.gallery header button');
    await page.click('[data-action="inspect"][data-id="bronze_dagger"]');
    const angle = await page.evaluate(() => ui.turntable.pivot.rotation.y);
    await page.waitForFunction((before) => ui.turntable.pivot.rotation.y > before + 0.03, angle);
    await page.click('.try-piece');
    assert.equal(await page.evaluate(() => ui.turntable.avatar.weapon.id), 'bronze_dagger');
    assert.equal(await page.evaluate(() => game.state.bank.bronze_dagger), 2);
    await page.click('.wear-piece');
    await page.waitForSelector('.trinket-view', { state: 'detached' });
    await page.click('[data-nav="equipment"]');
    assert.equal(await page.evaluate(() => game.state.equipment.weapon), 'bronze_dagger');
    const yaw = await page.evaluate(() => ui.turntable.pivot.rotation.y);
    await page.waitForFunction((before) => ui.turntable.pivot.rotation.y > before + 0.03, yaw);
    await page.press('.dressing-room canvas', 'ArrowLeft');
    const count = await page.evaluate(async () => {
      const check = (truth, msg) => {
        if (!truth) throw Error(msg);
      };
      const { cursorFor } = await import('./src/ui/Cursors.js');
      const cursors = [
        { npc: 'fishing' },
        { skill: 'fishing' },
        { skill: 'woodcutting' },
        { kind: 'ore' },
        { play: 'swing' },
      ].map(cursorFor);
      check(new Set(cursors).size === 5, 'cursors');
      for (const css of cursors) {
        const img = new Image();
        img.src = css.split('"')[1];
        await img.decode();
        check(img.width === 32, 'cursor svg');
      }
      const { ITEMS, TREES } = await import('./src/data/gameData.js');
      const helmets = [
        'chef_s_hat',
        'miner_s_helmet',
        'jester_s_hat',
        'golbin_mask',
        'necromancers_crown',
        'crown_of_madremonte',
      ];
      const meshes = helmets.map((id) => {
        const h = ui.turntable.avatar;
        h.syncAppearance({ helmet: id }, null, {});
        return h.gearMeshes.map((m) => m.geometry.attributes.color.array.join('')).join('-');
      });
      check(new Set(meshes).size === helmets.length, 'helmet preview variants');
      game.startWoodcutting(TREES[0].id);
      check(
        document.querySelector('[data-nav="woodcutting"].training .osrs-skill-ico')?.getAnimations().some(a => a.animationName === 'skill-strike'),
        'skill icon',
      );
      game.stopActivity();
      game.completeAction({ skill: 'mining', rare: 'ruby', qty: 1, xp: 2 }, false);
      check(document.querySelector('.find-banner').textContent.includes(ITEMS.ruby.name), 'rare award');
      document.querySelector('.find-banner').remove();
      ui.openVillage('fishing');
      check(
        document.querySelector('.vj-quest svg.ink-postcard') &&
          document.querySelector('.vj-quest .journal-script'),
        'journal',
      );
      document.querySelector('[data-village=close]').click();
      ui.setView('overview');
      document.querySelector('[data-action="cabin"][data-id="house"]').click();
      const press = (key, id = 'do') => {
        const b = document.querySelector('.cabin-dialog [data-' + id + '="' + key + '"]');
        check(b && !b.disabled, 'missing button ' + key);
        b.click();
      };
      const h = game.state.holidays;
      press(8, 'tile');
      press(3, 'choice');
      press('place');
      press('turn');
      check(h.house.floor[8][0] === 3 && h.house.floor[8][1] === 1, 'place and rotate');
      press('store');
      check(h.house.floor[8] === null, 'store');
      press(10, 'choice');
      press('buy');
      check(!h.house.owned.includes(10) && game.state.gp === 110, 'unaffordable');
      press(6, 'choice');
      press('buy');
      press('place');
      press('turn');
      check(h.house.owned.includes(6) && game.state.gp === 55, 'buy furniture');
      check(ui.holidayPrize('pet') === 'Maple' && ui.holidayPrize('furniture') === 'Calico basket', 'prizes');
      press('pets');
      press(1, 'choice');
      press('follow');
      press('pat');
      check(
        h.companion === 1 && document.querySelector('.cabin-dialog output').textContent.includes('Maple'),
        'friend',
      );
      game.state.gp = 3000;
      for (const id of [2, 3, 4, 0, 1]) {
        press(id, 'choice');
        if (!h.pets.includes(id)) press('buy');
        press('follow');
        ui.updateCabin(0.03);
        check(ui.follower?.index === id, 'follower ' + id);
      }
      const first = ui.follower.root.position.clone();
      sc.hero.isMoving = true;
      for (let i = 0; i < 26; i++) {
        sc.hero.root.position.x += 0.19;
        sc.elapsedTime += 0.04;
        ui.updateCabin(0.04);
      }
      check(
        ui.follower.root.position.distanceTo(first) > 2 && sc.world.interactables.includes(ui.follower.root),
        'walk',
      );
      sc.hero.isMoving = false;
      press('house');
      for (let i = 0; i < 11; i++) {
        press(i, 'choice');
        if (!h.house.owned.includes(i)) press('buy');
        press('place');
        check(h.house.floor[8][0] === i, 'catalog ' + i);
      }
      game.save();
      game.load();
      check(
        game.state.holidays.house.floor[8][0] === 10 &&
          game.state.holidays.pets.length === 5 &&
          game.state.holidays.companion === 1,
        'save and reload',
      );
      return [h.house.owned.length, h.pets.length];
    });
    for (const width of [1360, 670, 375, 320]) {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 811 });
      assert.equal(
        await page.evaluate(() => {
          const d = document.querySelector('.cabin-dialog');
          const c = d.querySelector('canvas');
          return d.scrollWidth <= d.clientWidth + 1 && c.width > 0 && c.height > 0;
        }),
        true,
        'cottage layout ' + width,
      );
    }
    await page.keyboard.press('Escape');
    await page.waitForSelector('.cabin-dialog', { state: 'detached' });
    assert.deepEqual(errors, []);
    console.log({
      items: count[0],
      pets: count[1],
      layouts: 4,
      gear: true,
      animated: true,
      journal: true,
      rare: true,
      cursors: 5,
    });
  } finally {
    await browser.close();
  }
})();
