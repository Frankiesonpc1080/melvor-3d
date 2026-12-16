import { MathUtils } from 'three';
import { FISH_LIST } from '../data/gameData.js';
import { at, colors, fairground, secrets } from '../scene/Fairground.js';
import { beats, times, perform, stow, viewFor } from '../scene/WinterSports.js';

const seasons = ['Cherry blossom waltz', 'Midsummer reel', 'Harvest stomp', 'Solstice bells'];
const plates = ['roast chestnuts', 'spiced apple pie', 'pumpkin stew'];
const titles = {
  skate: 'Starfall rink',
  sled: 'Ribbon Run',
  camp: 'Longnight fire',
  market: 'Christmas market',
};
const minutes = (ms) => Math.max(0, Math.ceil(ms / 1000)) + 's';
function btn(id, title, sub = '') {
  return '<button data-fair="' + id + '">' + title + (sub ? '<small>' + sub + '</small>' : '') + '</button>';
}
export class Frostfair {
  constructor(sc, game, ui, mp, sound) {
    Object.assign(this, { sc, game, ui, mp, sound });
    this.animate = fairground(sc.world);
    this.hunt = secrets(sc.world);
    this.season = Math.floor(((new Date().getMonth() + 10) % 12) / 3);
    this.panel = document.createElement('dialog');
    this.panel.id = 'frostfair';
    this.panel.setAttribute('aria-labelledby', 'fair-title');
    this.strip = document.createElement('div');
    this.strip.id = 'outing-strip';
    this.strip.hidden = true;
    document.body.append(this.panel, this.strip);
    for (const el of [this.panel, this.strip])
      el.addEventListener('click', (e) => {
        const cmd = e.target.closest('[data-fair]')?.dataset.fair;
        if (cmd) this.open(cmd);
      });
    this.panel.addEventListener('keydown', (e) => e.stopPropagation());
    window.addEventListener('keydown', (e) => {
      if (
        e.code !== 'Space' ||
        e.repeat ||
        e.target.closest?.('button,input,textarea,select,dialog') ||
        this.strip.hidden
      )
        return;
      if (beats[this.sc.cue?.play]) {
        e.preventDefault();
        this.hit();
      }
    });
    mp.on('direct_message', (msg) => {
      if (msg.type !== 'fair_meal' || this.sc.login) return;
      const other = sc.remotePlayers.get(msg.id);
      const c = sc.cue;
      if (
        !other ||
        c?.play !== 'camp' ||
        !Number.isInteger(msg.dish) ||
        !plates[msg.dish] ||
        c.sharedBy.has(msg.id)
      )
        return;
      if (other.data.play?.id !== 'camp' || Math.hypot(other.data.x - 54, other.data.z - 2.38) > 4) return;
      c.sharedBy.add(msg.id);
      this.serve(msg.dish, msg.id);
    });
    game.on('action_complete', (e) => {
      if (
        e.skill !== 'fishing' ||
        !this.race?.end ||
        Date.now() > this.race.end ||
        this.account !== game.state
      )
        return;
      for (let i = 0; i < e.qty; i++) {
        this.race.count++;
        const cm = 15 + Math.floor(Math.random() * 76);
        if (cm > this.race.best) {
          this.race.best = cm;
          sc.showPeerChat(null, 'New best! ' + cm + ' cm', true);
        }
      }
    });
  }
  get data() {
    return this.game.state.holidays;
  }
  get balance() {
    return Math.max(0, Math.floor(Number(this.data.stars) || 0));
  }
  get stage() {
    return [0, 1, 2].includes(this.data.hunt) ? this.data.hunt : 0;
  }
  get nearby() {
    return [...this.sc.remotePlayers].filter(([, e]) => e.data.play?.id === 'camp');
  }
  freeSeat() {
    const guests = this.nearby;
    return [0, 1, 7, 2, 6, 3, 5, 4].find((i) => !guests.some(([, e]) => e.data.play.seat === i));
  }
  award(n, why) {
    this.data.stars = this.balance + n;
    this.game.save();
    this.ui.showToast(why + ' · +' + n + ' market star' + (n === 1 ? '' : 's'), 'levelup');
    this.sound.play('buy');
  }
  page(title, body) {
    this.panel.innerHTML =
      '<header>' +
      btn('close', '×') +
      '<span>Frostfair · ' +
      this.balance +
      ' ★</span><h2 id="fair-title">' +
      title +
      '</h2></header>' +
      body;
    this.panel.querySelector('[data-fair=close]').setAttribute('aria-label', 'Close');
    if (!this.panel.open) this.panel.showModal();
    this.panel.scrollTop = 0;
  }
  open(id = 'home') {
    const { panel, game, sc } = this;
    if (sc.login) return;
    const back = btn('home', 'Back to Frostfair');
    if (id === 'close') return panel.close();
    if (id === 'hit') return this.hit();
    if (id === 'leave') {
      if (sc.cue?.fair) {
        sc.cue.left = true;
        sc.cue.elapsed = sc.cue.duration;
      }
      return;
    }
    if (id === 'share') return this.share();
    if (id === 'derby') return this.derby();
    if (id === 'cancel-race') {
      this.race = null;
      this.strip.hidden = true;
      return;
    }
    if (id === 'market') {
      this.page(
        'Christmas market',
        '<p>Collect stars on the ice, at festivals, in the fishing derby and on treasure hunts. Spend them on a surprise to take home.</p><section>' +
          btn('visit', 'Walk to the stalls', 'Meet the three stallholders') +
          btn('pet', 'Adopt a friend', '4 ★ · New companion') +
          btn('furniture', 'Merry parcel', '2 ★ · New furnishing') +
          btn('food', 'Hearth kitchen', 'Choose a free supper') +
          '</section><p role="status"></p>' +
          back,
      );
      return;
    }
    if (id === 'pet' || id === 'furniture') {
      const cost = id === 'pet' ? 4 : 2;
      const line = panel.querySelector('[role=status]');
      if (this.balance < cost) {
        line.textContent = 'Earn ' + (cost - this.balance) + ' more stars to trade.';
        return;
      }
      const item = this.ui.holidayPrize(id);
      if (!item) {
        line.textContent = 'Your collection is complete.';
        return;
      }
      this.data.stars = this.balance - cost;
      game.save();
      this.sound.play('buy');
      this.open('market');
      panel.querySelector('[role=status]').textContent =
        'Unwrapped ' + item + '! Open ' + (id === 'pet' ? 'Pets' : 'My home') + ' in Winter fun.';
      return;
    }
    if (id === 'food') {
      this.page(
        'Hearth kitchen',
        '<p>Pick a warm dish to take to the campfire. Everyone at the fire can share it.</p><section>' +
          plates
            .map((dish, i) => btn('dish' + i, dish, this.data.dish === i ? 'Packed' : 'Pack this dish'))
            .join('') +
          btn('camp', 'Join the fire', this.nearby.length + (this.nearby.length === 1 ? ' friend by the fire' : ' friends by the fire')) +
          '</section>' +
          back,
      );
      return;
    }
    if (/^dish[012]$/.test(id)) {
      this.data.dish = Number(id.at(-1));
      game.save();
      return this.open('food');
    }
    if (id === 'festivals') {
      this.page(
        'Four seasons',
        '<p>Pick a festival. Match the beat to lead the dancers and earn stars. Revisit any season, any time.</p><section>' +
          seasons
            .map((s, i) =>
              btn(
                'season' + i,
                s,
                this.data.dances & (1 << i)
                  ? 'Ribbon earned'
                  : i === this.season
                    ? 'On stage'
                    : 'Take the stage',
              ),
            )
            .join('') +
          '</section>' +
          back,
      );
      return;
    }
    if (/^season[0-3]$/.test(id)) {
      this.season = Number(id.at(-1));
      id = 'dance';
    }
    if (id === 'hunt') {
      this.data.hunting = true;
      game.save();
      this.page(
        'Three hidden stars',
        '<p>Clue ' +
          (this.stage + 1) +
          ' of 3</p><blockquote>' +
          this.hunt.hiding[this.stage][2] +
          '</blockquote><p>Find the golden star and click it. Uncover all three for a bonus of three market stars.</p>' +
          btn('hint', 'Look in this area') +
          back,
      );
      return;
    }
    if (id === 'hint') {
      panel.close();
      sc.setFollow(false);
      sc.town.clear();
      sc.controls.minDistance = 5;
      const target = this.hunt.hiding[this.stage][0].clone().add(at(0.91, 0.54, 1));
      sc.camFlight = { target, pos: target.clone().add(at(-4.52, 7.63, 9.74)) };
      return;
    }
    if (/^find[012]$/.test(id)) {
      if (!this.data.hunting || Number(id.at(-1)) !== this.stage) return;
      const [pos, name] = this.hunt.hiding[this.stage];
      sc.effects.spawnBurst(pos.clone().setY(1.3), 0xffc250, 34, 3.4);
      this.data.hunt = (this.stage + 1) % 3;
      this.data.hunting = this.stage !== 0;
      if (!this.stage) this.data.hunts = (Number(this.data.hunts) || 0) + 1;
      this.award(this.stage ? 1 : 4, name);
      this.page(
        this.stage ? 'A hidden star!' : 'Treasure found',
        '<p>' +
          name +
          ' · ' +
          (this.stage
            ? 'Keep searching for the other stars.'
            : 'You found all three stars! Trade at the Christmas market.') +
          '</p>' +
          btn(this.stage ? 'hunt' : 'market', this.stage ? 'Next clue' : 'Visit market') +
          back,
      );
      return;
    }
    if (id === 'visit') id = 'market';
    if (Object.hasOwn(times, id)) {
      if (sc.cue || sc.combat || this.race) {
        this.ui.showToast('Finish your current event first.', 'info');
        panel.close();
        return;
      }
      const seat = id === 'camp' ? this.freeSeat() : undefined;
      if (id === 'camp' && seat == null) {
        panel.close();
        return this.ui.showToast('The fire is full. Try again shortly.', 'info');
      }
      const view = viewFor(id, seat);
      panel.close();
      sc.keys.clear();
      sc.photography.exit();
      sc.preview({ type: 'play', play: id, seat, fair: true, points: 0, sharedBy: new Set(), ...view }, game);
      return;
    }
    const record = Math.max(0, Number(this.data.record) || 0);
    this.page(
      'Across the east bridge',
      '<p>Play for stars, share a meal or spend a quiet evening on the ice.</p><section>' +
        btn('market', 'Christmas market', 'Gifts, pets and the kitchen') +
        btn('festivals', 'Four festivals', seasons[this.season]) +
        btn('skate', 'Ice skating', 'Spin on the beat') +
        btn('sled', 'Sledding', 'Jump through the gates') +
        btn('hunt', 'Treasure hunt', 'Clue ' + (this.stage + 1) + ' of 3') +
        btn('food', 'Campfire supper', this.nearby.length + ' here · Share a dish') +
        btn(
          'derby',
          this.race ? 'Back to the derby' : 'Fishing derby',
          this.roomRace()
            ? 'Join friends now'
            : record
              ? 'Best catch · ' + record + ' cm'
              : 'Biggest catch in 45 seconds',
        ) +
        btn('visit', 'Visit the market', 'Walk across the bridge') +
        '</section><p>Rides pause training and resume it afterwards. The derby starts fishing and leaves it running.</p>',
    );
  }
  hit() {
    const c = this.sc.cue;
    if (!c?.started || !beats[c.play]) return;
    const now = c.elapsed / c.duration;
    const i = beats[c.play].findIndex((beat) => Math.abs(now - beat) * c.duration < 0.44);
    if (i < 0 || c.last === i) return;
    c.last = i;
    c.points++;
    c.spin = c.elapsed;
    this.sc.effects.spawnBurst(this.sc.hero.root.position.clone().setY(0.68), colors[this.season], 16, 2.5);
    this.sound.play('equip');
  }
  start(c) {
    this.strip.hidden = c.play === 'market';
    c.dish = this.data.dish ?? 0;
    this.strip.innerHTML =
      c.play === 'camp'
        ? '<span></span>' + btn('share', 'Share dish') + btn('leave', 'Leave')
        : '<span></span><meter min="0" max="1"></meter>' + btn('hit', 'Tap') + btn('leave', 'Leave');
    c.started = true;
  }
  serve(dish, peer) {
    this.sc.showPeerChat(peer, 'Who wants ' + plates[dish] + '?', !peer);
    this.sc.effects.spawnBurst(at(54, 2.38, 1.13), 0xffbd58, 14, 1.35);
    this.sound.play('buy');
    if (peer) {
      this.ui.showToast('A friend shared ' + plates[dish] + ' with you.', 'info');
      this.sc.cue.gift = dish;
      this.sc.showPeerChat(null, 'Delicious, thank you!', true);
      this.data.meals = (Number(this.data.meals) || 0) + 1;
      this.game.save();
    }
  }
  share() {
    const c = this.sc.cue;
    if (c?.play !== 'camp') return;
    const dish = Number.isInteger(c.dish) && plates[c.dish] ? c.dish : 0;
    const guests = this.nearby.filter(([peer]) => !c.sharedBy.has('sent:' + peer));
    if (!guests.length)
      return this.ui.showToast(
        this.nearby.length ? 'Everyone has a serving.' : 'Ask a friend to join the fire in your room.',
        'info',
      );
    this.serve(dish);
    for (const [peer] of guests) {
      this.mp.sendDirect(peer, { type: 'fair_meal', dish });
      c.sharedBy.add('sent:' + peer);
    }
  }
  perform(c, p) {
    if (!c.started) this.start(c);
    const h = this.sc.hero;
    c.flourish = c.spin === undefined ? 0 : MathUtils.clamp((c.elapsed - c.spin) / 0.82, 0, 1);
    perform(h, c.play, p, c.flourish, this.season);
    h.targetPos.copy(h.root.position);
    if (c.play === 'camp') {
      const dish = plates[c.gift ?? this.data.dish] || plates[0];
      h.fairKit.bowl.children[0].material.color.setHex(
        [0xffffff, 0xffd58a, 0xff965e][c.gift ?? this.data.dish] || 0xffffff,
      );
      this.strip.firstElementChild.textContent =
        dish + ' · ' + this.nearby.length + (this.nearby.length === 1 ? ' friend · ' : ' friends · ') + minutes((1 - p) * c.duration * 1000);
    } else if (beats[c.play]) {
      const target = beats[c.play].find((v, i) => i !== c.last && (v - p) * c.duration > -0.44);
      const wait = (target - p) * c.duration;
      const ready = Math.abs(wait) <= 0.44;
      const tap = this.strip.querySelector('[data-fair="hit"]');
      tap.classList.toggle('ready', ready);
      tap.textContent = ready ? (c.play === 'sled' ? 'Jump!' : 'Spin!') : 'Get ready';
      this.strip.firstElementChild.textContent =
        (titles[c.play] || seasons[this.season]) + ' · ' + c.points + ' / ' + beats[c.play].length;
      this.strip.querySelector('meter').value = target == null ? 0 : MathUtils.clamp(1 - wait / 1.55, 0, 1);
    }
  }
  end(c) {
    this.strip.hidden = true;
    stow(this.sc.hero);
    if (c.account !== this.game.state || c.elapsed < c.duration || c.left || !c.started) return;
    if (c.play === 'market') return this.open('market');
    if (!beats[c.play]) return;
    if (c.play === 'dance' && c.points >= 3) this.data.dances |= 1 << this.season;
    this.award(1 + Math.floor(c.points / 2), c.points + ' perfect beats');
  }
  roomRace() {
    const now = Date.now();
    return [...this.sc.remotePlayers.values()]
      .map((e) => e.data.derby)
      .filter((r) => r && Number.isInteger(r.end) && r.end > now + 12000 && r.end <= now + 47000)
      .sort((a, b) => a.end - b.end)[0];
  }
  derby() {
    this.panel.close();
    if (this.race) return;
    if (this.sc.combat || this.sc.cue) return this.ui.showToast('Finish your current action first.', 'info');
    this.race = { end: 0, best: 0, count: 0, rivals: new Map() };
    this.strip.innerHTML = '<span>Going to the pier…</span>' + btn('cancel-race', 'Withdraw');
    this.strip.hidden = false;
    if (this.game.state.activeActivity?.type !== 'fishing') this.game.startFishing(FISH_LIST[0].id);
    else this.sc.setFollow(true);
  }
  score() {
    const { race: r, sc } = this;
    if (!r) return;
    const activity = this.game.state.activeActivity;
    if (activity?.type !== 'fishing') {
      this.race = null;
      this.strip.hidden = true;
      return;
    }
    if (!r.end) {
      if (!sc.readyFor(activity)) return;
      r.end = this.roomRace()?.end ?? Date.now() + 45000;
      this.ui.showToast('Biggest fish wins! Keep fishing until the bell.', 'info');
    }
    // Simultaneous starters may reach the pier before either broadcast arrives.
    // Converge on the earliest joinable finish without extending a running race.
    if (r.end > Date.now() + 12000) {
      const sharedEnd = this.roomRace()?.end;
      if (sharedEnd && sharedEnd < r.end) {
        r.end = sharedEnd;
        r.rivals.clear();
      }
    }
    const left = r.end - Date.now();
    for (const [key, e] of sc.remotePlayers) {
      const other = e.data.derby;
      if (other?.end === r.end && Number.isInteger(other.best) && other.best >= 0 && other.best <= 90)
        r.rivals.set(key, { name: e.name || 'Friend', cm: other.best });
    }
    const results = [
      ...r.rivals.values(),
      { name: 'Pip', cm: left > 35000 ? 0 : left > 17000 ? 43 : 66 },
      { name: 'Aster', cm: left > 38000 ? 0 : left > 8000 ? 58 : 77 },
    ].sort((a, b) => b.cm - a.cm);
    const lead = results[0];
    this.strip.firstElementChild.textContent =
      'Derby · ' + minutes(left) + ' · You ' + r.best + ' cm · ' + lead.name + ' ' + lead.cm + ' cm';
    if (left > 0) return;
    this.race = null;
    this.strip.hidden = true;
    const win = r.best >= lead.cm;
    this.data.record = Math.max(Number(this.data.record) || 0, r.best);
    if (r.count) this.award(win ? 4 : 1, win ? 'Derby champion!' : 'Derby finished');
    this.page(
      win ? 'First place!' : 'Pier results',
      '<p>' +
        r.count +
        ' fish · Your best catch was ' +
        r.best +
        ' cm.</p><ol></ol>' +
        btn('derby', 'Fish again') +
        btn('home', 'Frostfair'),
    );
    for (const row of [...results, { name: 'You', cm: r.best }].sort((a, b) => b.cm - a.cm)) {
      const li = document.createElement('li');
      li.textContent = row.name + ' · ' + row.cm + ' cm';
      this.panel.querySelector('ol').appendChild(li);
    }
  }
  update() {
    const { sc, game } = this;
    if (this.account !== game.state) {
      if (this.account) {
        this.race = null;
        this.strip.hidden = true;
        this.panel.close();
      }
      this.account = game.state;
    }
    // Resolve simultaneous arrivals once both room snapshots are available.
    const c = sc.cue;
    if (
      c?.play === 'camp' &&
      c.started &&
      this.nearby.some(([key, e]) => key < this.mp.peerId && e.data.play.seat === c.seat)
    ) {
      const seat = this.freeSeat();
      if (seat == null) this.open('leave');
      else {
        const { stand, look } = viewFor('camp', seat);
        Object.assign(c, { seat, stand, look });
        sc.hero.setTarget(stand, look, 'play');
        sc.hero.root.position.copy(stand);
        sc.hero.root.rotation.y = Math.atan2(look.x - stand.x, look.z - stand.z);
      }
    }
    const dancing = sc.cue?.play === 'dance' && sc.cue.started;
    this.animate(sc.elapsedTime, this.season, dancing);
    this.hunt.update(sc.elapsedTime, this.stage, !sc.login && this.data.hunting === true);
    if (!sc.login) this.score();
    const outing = !!(sc.cue?.fair || this.race);
    if (outing !== this.outing) {
      this.outing = outing;
      document.body.classList.toggle('at-fair', outing);
      if (innerWidth < 640) sc.updateViewOffset();
    }
  }
}
