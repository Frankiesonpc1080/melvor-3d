import { DUNGEONS, MONSTERS } from '../data/gameData.js';

const bosses = new Set(DUNGEONS.map((d) => d.monsterIds.at(-1)));
const monsters = new Map(MONSTERS.map((m) => [m.id, m]));
const encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const decode = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

export function islandSocial(game, ui, sc, mp) {
  const node = (parent, tag, text = '', fn) => {
    const el = document.createElement(tag);
    el.textContent = text;
    if (fn) {
      el.type = 'button';
      el.className = 'btn btn-sm btn-primary';
      el.onclick = fn;
    }
    parent.append(el);
    return el;
  };
  const send = (id, action, data = {}) => mp.sendDirect(id, { type: 'island_club', action, ...data });
  const name = (id) => String(mp.peers.get(id)?.name || 'Friend').slice(0, 26);
  const info = (id) => mp.peers.get(id)?.socialInfo;
  const toast = (text) => ui.showToast(text, 'info');
  const chat = (text) => ui.pushOsrsMessage({ channel: 'game', text });
  let owner,
    keys,
    pub,
    party,
    pending,
    age = 0,
    cheered = 0;
  const panel = node(document.body, 'aside');
  panel.id = 'island-party';
  panel.style.cssText =
    'position:fixed;bottom:15%;left:50%;transform:translateX(-50%);z-index:1000;background:#123c38ee;color:#fff2c2;border:1px solid #ce9c55;border-radius:12px;padding:9px;max-width:85vw;text-align:center;font:600 14px Georgia';
  panel.hidden = true;
  const status = node(panel, 'div');
  const accept = node(panel, 'button', 'Join party', () => {
    if (!pending || Date.now() > pending.expiry || info(pending.peer)?.party?.id !== pending.id) return;
    party = { ...pending, damage: 0 };
    pending = null;
    send(party.peer, 'joined', { partyId: party.id });
    fight();
  });
  function clear(notify = true) {
    const data = pending || party;
    if (notify && data) send(data.peer, 'bye', { partyId: data.id });
    pending = party = null;
    panel.hidden = true;
  }
  const leave = node(panel, 'button', 'Leave', () => clear());
  function fight() {
    if (!party) return;
    if (party.dungeon) game.startDungeon(party.target);
    else if (game.state.combat?.monsterId !== party.target || game.state.combat.dungeonId)
      game.startCombat(party.target);
  }
  function roster() {
    return (game.state.islandFriends ??= []);
  }
  function decorate(peerId) {
    const grid = ui.modalCardEl.querySelector('.player-action-grid');
    if (!grid || !game.saveKey) return;
    const who = String(mp.peers.get(peerId)?.username || '').toLowerCase();
    if (who) {
      const label = () => (roster().includes(who) ? 'Remove friend' : 'Add friend');
      const add = node(grid, 'button', label(), () => {
        if (roster().includes(who)) game.state.islandFriends = roster().filter((n) => n !== who);
        else roster().push(who);
        if (game.save()) ui.flushCloud?.();
        add.textContent = label();
      });
    }
    const field = node(grid, 'input');
    field.placeholder = 'Whisper…';
    field.maxLength = 160;
    field.style.minWidth = 0;
    field.setAttribute('aria-label', 'Private message');
    const whisper = node(grid, 'button', 'Send whisper', async () => {
      const text = field.value.trim();
      if (!text) return;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      try {
        const k = await secret(peerId);
        const cipher = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv },
          k,
          new TextEncoder().encode(text),
        );
        send(peerId, 'whisper', { iv: encode(iv), cipher: encode(cipher) });
        chat('To ' + name(peerId) + ' · ' + text);
        field.value = '';
      } catch {
        toast('Private channel unavailable. Both players need the latest version.');
      }
    });
    field.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        whisper.click();
      }
    };
    const target = node(grid, 'select');
    target.setAttribute('aria-label', 'Party challenge');
    target.style.cssText = 'grid-column:1/-1;width:100%';
    for (const d of DUNGEONS) node(target, 'option', 'Dungeon · ' + d.name).value = 'd' + d.id;
    for (const id of bosses)
      if (monsters.has(id)) node(target, 'option', 'Boss · ' + monsters.get(id).name).value = 'b' + id;
    const invite = node(grid, 'button', 'Invite to party challenge', () => {
      if (party || pending) return toast('Finish your current party first.');
      party = {
        peer: peerId,
        id: crypto.randomUUID(),
        target: target.value.slice(1),
        dungeon: target.value[0] === 'd',
        damage: 0,
        waiting: true,
        expiry: Date.now() + 20000,
      };
      send(peerId, 'party', { partyId: party.id, target: party.target, dungeon: party.dungeon });
      ui.closeModal();
    });
    invite.style.gridColumn = '1/-1';
    node(
      grid,
      'small',
      'Joining switches both players to combat. Pool damage to clear a shared goal. Loot stays individual.',
    ).style.gridColumn = '1/-1';
  }

  async function secret(id) {
    const raw = info(id)?.key;
    if (!keys || typeof raw !== 'string' || raw.length !== 88) throw Error('No key');
    const pubKey = await crypto.subtle.importKey(
      'raw',
      decode(raw),
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      [],
    );
    return crypto.subtle.deriveKey(
      { name: 'ECDH', public: pubKey },
      keys.privateKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );
  }
  const challenge = (p) =>
    p.dungeon ? DUNGEONS.find((d) => d.id === p.target) : bosses.has(p.target) && monsters.get(p.target);
  mp.on('direct_message', async (m) => {
    if (m.type !== 'island_club' || !owner || owner !== game.saveKey || !mp.peers.has(m.from)) return;
    if (
      m.action === 'whisper' &&
      typeof m.cipher === 'string' &&
      m.cipher.length <= 900 &&
      m.iv?.length === 16
    ) {
      const account = owner;
      try {
        const k = await secret(m.from);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(m.iv) }, k, decode(m.cipher));
        if (owner === account)
          chat('From ' + name(m.from) + ' · ' + new TextDecoder().decode(plain).slice(0, 160));
      } catch {}
    }
    if (m.action === 'cheer' && sc.social?.snapshot()?.id === m.match)
      toast(name(m.from) + ' cheers you on!');
    if (
      m.action === 'party' &&
      !party &&
      !pending &&
      typeof m.partyId === 'string' &&
      m.partyId.length === 36 &&
      challenge(m)
    )
      pending = {
        peer: m.from,
        id: m.partyId,
        target: m.target,
        dungeon: !!m.dungeon,
        expiry: Date.now() + 18000,
      };
    const p = pending || party;
    if (!p || p.peer !== m.from || p.id !== m.partyId) return;
    if (m.action === 'bye') clear(false);
    if (m.action === 'joined' && party?.waiting) {
      party.waiting = false;
      fight();
    }
  });
  mp.on('peer_left', (id) => {
    if ((pending || party)?.peer === id) clear(false);
  });
  game.on('combat_hit', (e) => {
    const c = game.state.combat;
    if (!party || party.waiting || e.attacker !== 'player' || !c) return;
    if (party.dungeon ? c.dungeonId === party.target : !c.dungeonId && c.monsterId === party.target)
      party.damage += e.damage;
  });
  function snapshot() {
    if (!owner || owner !== game.saveKey) return null;
    const watching = sc.spectate?.peerId;
    return {
      key: pub,
      watching: mp.peers.get(watching)?.match?.id,
      party: party && { id: party.id, damage: party.damage },
    };
  }
  function update(dt) {
    if (owner !== game.saveKey) {
      clear(false);
      owner = game.saveKey;
      keys = pub = null;
      const account = owner;
      if (owner && crypto.subtle)
        crypto.subtle
          .generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey'])
          .then(async (pair) => {
            const raw = await crypto.subtle.exportKey('raw', pair.publicKey);
            if (account === owner) {
              pub = encode(raw);
              keys = pair;
            }
          });
    }
    if (!owner || (age += dt) < 0.25) return;
    age = 0;
    const p = pending || party;
    if (p) {
      panel.hidden = false;
      accept.hidden = !pending;
      accept.disabled = info(p.peer)?.party?.id !== p.id;
      leave.textContent = pending ? 'Decline' : 'Leave party';
      const target = challenge(p);
      if (pending || p.waiting) {
        if (Date.now() > p.expiry) return clear();
        status.textContent =
          (pending ? name(p.peer) + ' invites you to fight ' : 'Waiting for ' + name(p.peer) + ' · ') +
          target.name +
          ' · ' +
          Math.ceil((p.expiry - Date.now()) / 1000) +
          's';
        if (p.waiting && info(p.peer)?.party?.id === p.id) {
          p.waiting = false;
          fight();
        }
      } else {
        const other = info(p.peer)?.party;
        if (other?.id === p.id) p.lastSeen = Date.now();
        else if (Date.now() - (p.lastSeen ??= Date.now()) > 6000) return clear(false);
        if (other?.id === p.id && Number.isSafeInteger(other.damage))
          p.team = Math.max(p.team || 0, other.damage);
        const hp = p.dungeon
          ? target.monsterIds.reduce((a, id) => a + (monsters.get(id)?.maxHp || 0), 0)
          : target.maxHp;
        const dealt = p.damage + (p.team || 0);
        status.textContent =
          target.name + ' · ' + (dealt >= hp ? 'Party victory!' : dealt + ' / ' + hp + ' team damage');
      }
    }
    const list = document.getElementById('mp-peers-list');
    if (list) {
      let summary = document.getElementById('island-connections');
      if (!summary) {
        summary = document.createElement('div');
        summary.id = 'island-connections';
        summary.className = 'card-meta';
        list.before(summary);
      }
      const friends = [...mp.peers.values()].filter((e) =>
        roster().includes(String(e.username).toLowerCase()),
      );
      const stale = [...mp.peers.values()].filter((e) => Date.now() - e.lastSeen > 2500).length;
      const text =
        (stale ? stale + ' delayed' : 'No delayed peers') +
        ' · Friends here: ' +
        (friends.map((f) => f.name).join(', ') || 'none');
      if (summary.textContent !== text) summary.textContent = text;
    }
    const matchId = sc.social?.snapshot()?.id;
    const card = document.getElementById('social-card');
    if (card && matchId) {
      const count = [...mp.peers.values()].filter((e) => e.socialInfo?.watching === matchId).length;
      const audience = card.querySelector('.audience') || node(card, 'small');
      audience.className = 'audience';
      audience.style.display = 'block';
      audience.textContent = count + (count === 1 ? ' spectator' : ' spectators');
    }
    const bar = document.getElementById('watch-player');
    const m = mp.peers.get(sc.spectate?.peerId)?.match;
    let cheer = document.getElementById('island-cheer');
    if (bar && m) {
      if (!cheer)
        cheer = node(bar, 'button', 'Cheer', () => {
          const match = mp.peers.get(sc.spectate?.peerId)?.match;
          if (!match || Date.now() < cheered) return;
          cheered = Date.now() + 3000;
          for (const id of [sc.spectate.peerId, match.peer]) send(id, 'cheer', { match: match.id });
        });
      cheer.disabled = Date.now() < cheered;
      cheer.id = 'island-cheer';
      cheer.textContent =
        'Cheer · ' + (1 + [...mp.peers.values()].filter((e) => e.socialInfo?.watching === m.id).length);
    } else cheer?.remove();
  }
  return (sc.islandSocial = { decorate, update, snapshot });
}
