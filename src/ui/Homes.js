import { cabinScene, record } from './Cabin.js';
import { furniture } from './CottageArt.js';
import { pets } from './CottagePets.js';
import { prop } from '../scene/Handwork.js';
import { detail } from '../scene/Art.js';
import { CharacterBuilder } from '../scene/CharacterBuilder.js';
import { FARMING_CROPS, ITEMS } from '../data/gameData.js';

const crops = FARMING_CROPS.filter((c) => c.plotType === 'allotment');
const flowers = ['Snowdrops', 'Poppies', 'Marigolds'];
const prices = [250, 500, 1000];
const levels = ['Village cottage', 'Garden plot', 'Collector’s lodge', 'Festival manor'];
const valid = (id, table) => Number.isInteger(id) && id >= 0 && id < table.length;

function description(h, kills) {
  const house = h.house;
  return {
    crop: crops.find((c) => c.id === house?.crop)?.id || null,
    readyAt: Number.isFinite(house?.readyAt) ? house.readyAt : 0,
    festive: !!house?.festive,
    level: valid(house?.level, levels) ? house.level : 0,
    bloom: valid(house?.bloom, flowers) ? house.bloom : 0,
    display: typeof house?.display === 'string' && Object.hasOwn(ITEMS, house.display) ? house.display : null,
    trophy: Number.isSafeInteger(kills) && kills > 0 ? kills : 0,
    pet: valid(h.companion, pets) ? h.companion : null,
    floor: Array.from({ length: 9 }, (_, i) => {
      const slot = house?.floor?.[i];
      return Array.isArray(slot) && valid(slot[0], furniture)
        ? [slot[0], valid(slot[1], levels) ? slot[1] : 0]
        : null;
    }),
  };
}

function decorate(view, data) {
  view.draw({ house: { floor: data.floor }, companion: data.pet }, 4, null, null);
  view.ring.visible = false;
  detail(view.room, (p) => {
    for (let i = 0; i < 5; i++)
      p('box', i % 2 ? 0x9b5e39 : 0x864729, 0, -0.13, 3.8 + i * 0.29, 5.6, 0.3, 0.28);
    for (const side of [-1, 1]) {
      p('box', 0x63351d, side * 2.68, 0.64, 5, 0.17, 1.38, 0.17);
      p('box', 0xf7c55c, side * 2.68, 1.52, 5, 0.3, 0.4, 0.3);
      p('box', 0x235749, side * 2.68, 1.76, 5, 0.43, 0.12, 0.43);
    }
  });
  if (!data.level) return;
  detail(view.room, (p) => {
    for (const s of [-1, 1]) {
      p('box', 0x804735, s * 1.56, 0.18, 3.26, 2.85, 0.32, 0.4);
      p('box', 0x4d3021, s * 1.56, 0.35, 3.26, 2.79, 0.045, 0.33);
      for (let i = 0; i < 8; i++) {
        const x = s * (0.31 + i * 0.35),
          y = 0.54 + 0.12 * (i % 3);
        if (s > 0 && data.crop) {
          const ready = Date.now() >= data.readyAt;
          const scale = ready ? 0.25 : 0.12;
          p('stone', ready ? 0xeba147 : 0x87a23f, x, 0.365 + scale / 2, 3.26, scale, scale, scale);
          for (const side of [-1, 1])
            p('gem', 0x3d9442, x + side * 0.045, 0.38 + scale, 3.26, 0.08, 0.17, 0.05, 0, 0, -side * 0.58);
          continue;
        }
        p('box', 0x377343, x, 0.43, 3.26, 0.06, y - 0.15, 0.06);
        for (let j = 0; j < 5; j++)
          p(
            'stone',
            [0xfff5ea, 0xcc3351, 0xffa21c][data.bloom],
            x + 0.09 * Math.cos(j * 1.257),
            y + 0.09 * Math.sin(j * 1.257),
            3.26,
            0.084,
            0.092,
            0.075,
          );
        p('stone', 0xffdf79, x, y, 3.31, 0.09, 0.09, 0.08);
      }
    }
    if (data.level >= 2) {
      p('box', 0x794022, 3.14, 0.6, 0.3, 0.53, 1.2, 0.7);
      p('box', 0xffce69, 3.14, 1.2, 0.3, 0.64, 0.07, 0.8);
      if (data.trophy) {
        p('box', 0x844426, -2.05, 2.2, -3.02, 0.82, 0.14, 0.84);
        p('drum', 0x573729, -2.05, 2.32, -2.89, 0.44, 0.13, 0.44);
        for (const side of [-1, 1]) {
          p('box', 0xffcb45, -2.05 + side * 0.26, 2.7, -2.89, 0.16, 0.065, 0.08);
          p('box', 0xffcb45, -2.05 + side * 0.32, 2.59, -2.89, 0.065, 0.24, 0.08);
          p('box', 0xffcb45, -2.05 + side * 0.21, 2.48, -2.89, 0.25, 0.065, 0.08);
        }
        p('box', 0xe3aa34, -2.05, 2.45, -2.89, 0.12, 0.36, 0.12);
        p('stone', 0xffbf50, -2.05, 2.69, -2.89, 0.48, 0.39, 0.48);
      }
    }
    if (data.festive) {
      for (const s of [-1, 1])
        for (let j = 0; j < 2; j++) {
          const x = s * (2.36 - j * 0.4);
          p('box', j ? 0x136745 : 0xba353e, x, 0.23, 4.63, 0.43, 0.42, 0.41);
          p('box', 0xffc550, x, 0.23, 4.63, 0.09, 0.44, 0.43);
          p('box', 0xffc550, x, 0.23, 4.63, 0.44, 0.44, 0.09);
        }
    }
    if (data.level === 3 || data.festive)
      for (let i = 0; i < 15; i++)
        p(
          'stone',
          i % 2 ? 0xffdf82 : 0xdf4458,
          3.2 - i * 0.43,
          3.48 - 0.36 * Math.sin((i * Math.PI) / 14),
          -2.9,
          0.16,
          0.19,
          0.16,
        );
  });
  if (data.level >= 2 && data.display) {
    const item = prop(data.display);
    item.scale.setScalar(0.88 * item.userData.unit);
    item.position.set(3.14, 1.25 + 0.44 * item.userData.extent.y, 0.3);
    view.room.add(item);
  }
}

export function homes(game, ui, sc, mp) {
  let open, visit, invite, party, timer;
  function closeInvite() {
    clearTimeout(timer);
    invite?.remove();
    invite = null;
  }
  function show(id = null) {
    if (sc.login || open || document.querySelector('.cabin-dialog[open]')) return;
    const owner = sc.remotePlayers.get(id);
    const remote = owner?.data.home?.room;
    if (id && !remote) return ui.showToast('The host closed their cottage.', 'info');
    const local = !id && record(game);
    const h = local?.house;
    const data = id
      ? description({ house: remote, companion: remote.pet }, remote.trophy)
      : description(local, game.state.stats.totalKills);
    const dialog = (open = document.createElement('dialog'));
    visit = id;
    dialog.className = 'cabin-dialog';
    dialog.innerHTML =
      '<button class="cozy-close" aria-label="Close">×</button><h2></h2><div class="cabin-layout"><section class="cabin-view"><canvas></canvas></section><div class="cabin-edit"></div></div><output role="status"></output>';
    document.body.append(dialog);
    const get = (q) => dialog.querySelector(q);
    const edit = get('.cabin-edit');
    const say = (text) => (get('output').textContent = text);
    get('h2').textContent = (owner?.name || game.state.playerName) + ' · ' + levels[data.level];
    get('button').onclick = () => dialog.close();
    dialog.onkeydown = (e) => e.stopPropagation();
    dialog.showModal();
    edit.style.maxHeight = 'min(46dvh,390px)';
    edit.style.overflowY = 'auto';
    edit.style.padding = '5px 9px';
    const deck = {};
    const view = cabinScene(get('canvas'), () => {}, deck);
    const actors = [];
    const hostId = id || mp.peerId;
    function visitors() {
      const guests = [...sc.remotePlayers]
        .filter(([pid, e]) => pid !== hostId && e.data.home?.visiting === hostId)
        .map(([pid]) => pid);
      if (id) guests.push(mp.peerId);
      return guests.sort();
    }
    function placeGuests() {
      actors.splice(0).forEach((actor) => actor.dispose());
      const ids = [hostId, ...visitors()].slice(0, 5);
      for (const [i, pid] of ids.entries()) {
        const player = pid === mp.peerId ? game.state : sc.remotePlayers.get(pid)?.data;
        const actor = new CharacterBuilder(view.scene);
        actor.syncAppearance(player?.equipment || {}, null, player?.toolColors || {}, player?.combatStyle);
        actor.nameSprite.visible = actor.shieldGroup.visible = actor.handItemGroup.visible = false;
        actor.root.position.set((i - (ids.length - 1) / 2) * 0.75, 0.035, 4.26);
        actor.root.scale.setScalar(ids.length > 3 ? 0.55 : 0.69);
        actor.targetPos.copy(actor.root.position);
        actor.lookTarget.set(1, 0.035, 6);
        actors.push(actor);
      }
    }
    placeGuests();
    deck.animate = (t) =>
      actors.forEach((actor, i) => {
        actor.update(t, 0.032);
        if ((t + i * 1.4) % 5 < 1.8) {
          actor.rightArmPivot.rotation.z = 2.2;
          actor.rightElbow.rotation.z = 0.66 * Math.sin(9 * t);
        }
      });
    decorate(view, data);
    dialog.onclose = () => {
      actors.splice(0).forEach((actor) => actor.dispose());
      view.close();
      dialog.remove();
      visit = null;
      party = null;
      open = null;
    };
    function add(tag, text) {
      const el = document.createElement(tag);
      if (tag === 'select')
        el.style.cssText =
          'width:100%;padding:7px;border-radius:8px;background:#fff9e9;color:#53321f;border:1px solid #b38d54;font:600 13px Georgia';
      el.textContent = text;
      edit.append(el);
      return el;
    }
    function button(title, fn) {
      add('button', title).onclick = fn;
    }
    function commit() {
      if (game.save()) {
        game.emit('state_changed');
        say('Changes saved.');
      } else say('Changes are in memory only. Check save status.');
      Object.assign(data, description(local, game.state.stats.totalKills));
      get('h2').textContent = game.state.playerName + ' · ' + levels[data.level];
      decorate(view, data);
      menu();
    }
    function menu() {
      edit.replaceChildren();
      if (data.level) add('header', 'Garden · ' + flowers[data.bloom]);
      const crop = crops.find((c) => c.id === data.crop);
      if (crop) {
        const progress = add('small', '');
        progress.dataset.growing = 'yes';
        progress.textContent = crop.name + (Date.now() >= data.readyAt ? ' · Ready' : ' · Growing');
      }
      if (data.level >= 2)
        add(
          'small',
          'Trophy · ' + data.trophy + ' victories · ' + (ITEMS[data.display]?.name || 'Empty display'),
        );
      if (data.pet != null)
        button('Greet ' + pets[data.pet].name, () => {
          view.greet();
          say(pets[data.pet].greet);
        });
      if (id) {
        add('small', 'Visiting ' + owner.name + '’s cottage · ' + visitors().length + ' guest(s)');
        button('Send a compliment', () => {
          mp.sendDirect(id, { type: 'home_visit', action: 'cheer' });
          say('Compliment sent!');
        });
        return;
      }
      add('header', game.state.gp.toLocaleString() + ' GP');
      const cost = prices[data.level];
      if (cost)
        button((data.level ? 'Upgrade to ' : 'Buy ') + levels[data.level + 1] + ' · ' + cost + ' GP', () => {
          if (game.state.gp < cost) return say('Save up another ' + (cost - game.state.gp) + ' GP.');
          game.state.gp -= cost;
          h.level = data.level + 1;
          commit();
        });
      if (data.level)
        button('Plant ' + flowers[(data.bloom + 1) % 3], () => {
          h.bloom = (data.bloom + 1) % 3;
          commit();
        });
      if (data.level) {
        if (crop) {
          button('Harvest ' + crop.name, () => {
            if (Date.now() < h.readyAt) return say('Let the crop finish growing first.');
            delete h.crop;
            delete h.readyAt;
            game.grantItem(crop.produceId, 3);
            game.addXp('farming', crop.xp);
            game.advanceQuest('harvest');
            commit();
            say('Harvested 3 × ' + crop.name);
          });
        } else {
          const seeds = crops.filter(
            (c) => game.getSkillLevel('farming') >= c.level && game.state.bank[c.seedId] > 0,
          );
          const options = add('select', '');
          options.setAttribute('aria-label', 'Garden seeds');
          for (const c of seeds) options.add(new Option(c.name + ' · ' + c.growSec + 's', c.id));
          if (!seeds.length) options.add(new Option('Buy allotment seeds at the shop', ''));
          button('Sow one seed', () => {
            const seed = seeds.find((c) => c.id === options.value);
            if (!seed || !game.removeItem(seed.seedId, 1)) return say('You need allotment seeds.');
            h.crop = seed.id;
            h.readyAt = Date.now() + 1000 * seed.growSec;
            game.advanceQuest('plant');
            commit();
          });
        }
        button(data.festive ? 'Pack away gifts' : 'Hang lights and wrap gifts', () => {
          h.festive = !h.festive;
          commit();
        });
      }
      if (data.level >= 2) {
        const select = add('select', '');
        select.setAttribute('aria-label', 'Display an item');
        select.add(new Option('Choose an item to display', ''));
        const items = new Set([...Object.keys(game.state.bank), ...Object.values(game.state.equipment)]);
        for (const k of items) if (k && Object.hasOwn(ITEMS, k)) select.add(new Option(ITEMS[k].name, k));
        select.value = items.has(data.display) ? data.display : '';
        select.onchange = () => {
          h.display = select.value;
          commit();
        };
      }
      const design = furniture.findIndex((f, i) => !h.owned.includes(i));
      if (design >= 0)
        button('Craft ' + furniture[design].name + ' · 10 normal logs', () => {
          if (!game.removeItem('normal_logs', 10)) return say('Collect 10 normal logs first.');
          h.owned.push(design);
          commit();
          say('Ready to place in Decorate.');
        });
      button(party ? 'End open house' : 'Host an open house', () => {
        party = party ? null : game.state;
        menu();
        if (mp.lastPayload)
          mp.broadcastState({
            ...mp.lastPayload,
            home: party ? { room: description(local, game.state.stats.totalKills) } : null,
          });
        say(
          party
            ? 'Your layout is shared until you close this window. Invite a friend below.'
            : 'Doors closed.',
        );
      });
      if (party) {
        const guests = [...sc.remotePlayers.values()].filter((e) => e.data.home?.visiting === mp.peerId);
        add('small', 'Guests · ' + (guests.map((e) => e.name).join(', ') || 'Waiting for visitors'));
        for (const [pid, e] of sc.remotePlayers)
          button('Invite ' + e.name, () => {
            mp.sendDirect(pid, { type: 'home_visit', action: 'invite' });
            say('Invitation sent to ' + e.name);
          });
      }
    }
    menu();
    dialog.refreshGuests = () => {
      placeGuests();
      menu();
    };
    let last = 0,
      ready = Date.now() >= data.readyAt;
    dialog.advance = () => {
      const now = Date.now();
      if (now - last < 350) return;
      last = now;
      if (id) {
        const incoming = sc.remotePlayers.get(id)?.data.home?.room;
        if (!incoming) return;
        const latest = description({ house: incoming, companion: incoming.pet }, incoming.trophy);
        if (JSON.stringify(latest) !== JSON.stringify(data)) {
          Object.assign(data, latest);
          decorate(view, data);
          menu();
          get('h2').textContent = owner.name + ' · ' + levels[data.level];
        }
      }
      const growing = get('[data-growing]');
      if (!growing || !data.crop) return;
      if (ready !== now >= data.readyAt) {
        ready = !ready;
        decorate(view, data);
      }
      growing.textContent =
        crops.find((c) => c.id === data.crop).name +
        ' · ' +
        (ready ? 'Ready' : Math.ceil((data.readyAt - now) / 1000) + 's');
    };
  }
  ui.openEstate = () => show();
  mp.on('direct_message', (msg) => {
    if (msg.type !== 'home_visit' || sc.login || !sc.remotePlayers.has(msg.id)) return;
    const name = sc.remotePlayers.get(msg.id).name;
    if (msg.action === 'cheer' && party) {
      open.querySelector('output').textContent = name + ' loves your cottage!';
      return;
    }
    if (open || invite || msg.action !== 'invite') return;
    invite = document.createElement('aside');
    invite.style.cssText =
      'position:fixed;top:22%;left:50%;transform:translateX(-50%);padding:16px;border:2px solid #c08e43;border-radius:12px;background:#143e37;color:#fff2ca;z-index:2900';
    invite.textContent = name + ' invited you over. ';
    for (const label of ['Visit', 'Decline']) {
      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.textContent = label;
      btn.onclick = () => {
        closeInvite();
        if (label === 'Visit') show(msg.id);
      };
      invite.append(btn);
    }
    document.body.append(invite);
    timer = setTimeout(closeInvite, 10000);
  });
  let lastGuests = '';
  return {
    snapshot() {
      if (visit) return { visiting: visit };
      if (party === game.state)
        return { room: description(game.state.holidays, game.state.stats.totalKills) };
      return null;
    },
    update() {
      if (sc.login) {
        closeInvite();
        open?.close();
        return;
      }
      if (visit && !sc.remotePlayers.get(visit)?.data.home?.room) open?.close();
      open?.advance();
      if (party || visit) {
        if (party && party !== game.state) return open?.close();
        const key = [...sc.remotePlayers]
          .map(([id, e]) => id + String(e.data.home?.visiting === (visit || mp.peerId)))
          .join(',');
        if (key !== lastGuests) {
          lastGuests = key;
          open.refreshGuests();
        }
      }
    },
  };
}
