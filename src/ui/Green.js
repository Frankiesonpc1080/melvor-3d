const games = {
  snow: ['Snowball arena', 'Tap each snow sprite before it ducks. Score six hits in twelve seconds.'],
  stars: ['Lantern targets', 'Tap ten glowing stars before time runs out. Other tiles cost a point.'],
  hide: ['Fox and firs', 'Remember where the fox peeks out. Find it three times.'],
  chairs: ['Musical chairs', 'Wait for the music to stop, then tap the empty seat. Take three seats.'],
  pairs: ['Winter pairs', 'Match the six pairs in as few turns as possible.'],
  treasure: [
    'Buried treasure',
    'Find the hidden chest in six digs. Each clue counts steps along rows and columns.',
  ],
  race: ['Pet race', 'Pick a runner, then cheer by tapping its paw when it glows.'],
};
const shuffle = (a, pick) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pets = ['Fox', 'Bunny', 'Pup'];
const symbols = ['❄', '★', '♣', '♛', '♦', '☀'];

// All game clocks use elapsed time so a slow renderer never gets extra turns.
export function round(kind, seed) {
  // Both clients draw the same board, runners and sequence of targets.
  const random =
    seed === undefined
      ? Math.random
      : () => {
          seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
          return seed / 4294967296;
        };
  const pick = (n) => Math.floor(random() * n);
  const g = {
    kind,
    t: 0,
    score: 0,
    tries: 0,
    focus: pick(12),
    matched: new Set(),
    open: [],
    clues: {},
    cards: shuffle([...symbols, ...symbols], pick),
    mark: 0,
    dist: [0, 0, 0],
    runner: -1,
    records: [0, 1, 2].map(() => 7 + random() * 2),
    hint: games[kind][1],
  };
  function reset() {
    g.focus = pick(12);
    g.mark = g.t;
    g.stop = 1.6 + random() * 2;
  }
  reset();
  g.tick = (dt) => {
    if (g.end) return;
    g.t += dt;
    const age = g.t - g.mark;
    if (kind === 'snow' || kind === 'stars') {
      if (g.t >= 12) g.end = 'Time up · ' + g.score + ' hits';
      else if (age > (kind === 'snow' ? 0.85 : 0.64)) reset();
    }
    if (kind === 'chairs' && age > g.stop + 1) g.end = 'Another guest took the last seat.';
    if (kind === 'pairs' && g.open.length === 2 && age > 0.72) g.open = [];
    if (kind === 'race' && g.runner >= 0) {
      if (age >= 1.45) g.mark = g.t;
      g.dist = g.dist.map((n, i) => n + g.records[i] * dt);
      if (Math.max(...g.dist) >= 100) {
        const winner = g.dist.indexOf(Math.max(...g.dist));
        g.end =
          pets[winner] + ' wins! ' + (winner === g.runner ? 'Your runner came first.' : 'Try another race.');
      }
    }
  };
  g.press = (i) => {
    if (g.end || !Number.isInteger(i) || i < 0 || i >= 12) return;
    const age = g.t - g.mark,
      hit = i === g.focus;
    if (kind === 'pairs') {
      if (g.matched.has(i) || g.open.includes(i) || g.open.length === 2) return;
      g.open.push(i);
      if (g.open.length === 2) {
        g.tries++;
        g.mark = g.t;
        if (g.cards[i] === g.cards[g.open[0]]) {
          g.open.forEach((k) => g.matched.add(k));
          g.open = [];
          g.score++;
          if (g.score === 6) g.end = 'All pairs in ' + g.tries + ' turns!';
        }
      }
    } else if (kind === 'treasure') {
      if (g.clues[i]) return;
      g.tries++;
      g.clues[i] = Math.abs((i % 4) - (g.focus % 4)) + Math.abs(Math.floor(i / 4) - Math.floor(g.focus / 4));
      if (hit) {
        g.score = 7 - g.tries;
        g.end = 'Found it in ' + g.tries + ' digs!';
      } else if (g.tries >= 6) g.end = 'Out of digs. The chest is revealed.';
    } else if (kind === 'race') {
      if (i > 2) return;
      if (g.runner < 0) {
        g.runner = i;
        g.mark = g.t;
        return;
      }
      if (g.runner === i && age >= 0.85 && age < 1.45) {
        g.score++;
        g.dist[i] += 3;
        g.mark = g.t;
      }
    } else if (kind === 'chairs' || kind === 'hide') {
      if (age < (kind === 'chairs' ? g.stop : 1.15)) {
        g.hint = 'Too soon! Wait for the signal.';
        return;
      }
      if (!hit) {
        g.end = kind === 'hide' ? 'The fox got away.' : 'That seat is taken.';
        return;
      }
      if (++g.score === 3) g.end = 'Three in a row!';
      else {
        reset();
        g.hint = games[kind][1];
      }
    } else {
      g.score = Math.max(0, g.score + (hit ? 1 : -1));
      if (g.score === (kind === 'snow' ? 6 : 10)) g.end = 'Perfect finish!';
      else if (hit) reset();
    }
  };
  return g;
}

export function green(game, ui, sc, mp) {
  const panel = document.createElement('section');
  panel.id = 'village-green';
  panel.hidden = true;
  panel.style.cssText =
    'position:fixed;z-index:2490;left:50%;transform:translateX(-50%);bottom:6%;width:min(94vw,425px);max-height:78dvh;overflow:auto;background:#113f3ef7;color:#ffe8b4;border:2px solid #edbb67;border-radius:17px;box-shadow:0 8px 30px #0007;text-align:center;padding:14px;box-sizing:border-box;font:600 15px Georgia';
  document.body.append(panel);
  let g, buttons, info, again, last;
  const button = (label, fn, parent = panel) => {
    const b = document.createElement('button');
    b.className = 'btn btn-sm';
    b.textContent = label;
    b.onclick = fn;
    b.style.margin = '3px';
    parent.append(b);
    return b;
  };
  let duel, leaderboard;
  const send = (action, extra = {}) =>
    mp.sendDirect(duel.peer, { type: 'green_challenge', token: duel.token, action, ...extra });
  function invite(peer, kind) {
    if (!sc.remotePlayers.has(peer)) return open();
    duel = { peer, kind, token: crypto.randomUUID(), phase: 'waiting', until: Date.now() + 5000 };
    send('invite', { kind, until: duel.until });
    invitation();
  }
  function invitation() {
    const d = duel;
    panel.hidden = false;
    panel.innerHTML = '<h3></h3><progress max="5000" value="5000"></progress><br>';
    const name = sc.remotePlayers.get(d.peer)?.name || 'Friend';
    const incoming = d.phase === 'invited';
    panel.querySelector('h3').textContent =
      games[d.kind][0] + ' · ' + (incoming ? name + ' challenges you!' : 'Waiting for ' + name);
    if (incoming)
      button('Accept', () => {
        if (duel !== d || Date.now() >= d.until) return close();
        d.phase = 'accepted';
        d.until = Date.now() + 3000;
        send('accept');
        invitation();
      });
    button(incoming ? 'Decline' : 'Cancel', () => close());
  }
  function begin(startTime, seed) {
    Object.assign(duel, { phase: 'play', start: startTime, until: startTime + 30000, seed, theirs: 0 });
    start(duel.kind);
  }
  function result(score) {
    if (!duel || duel.phase !== 'play' || !Number.isInteger(score) || score < 0 || score > 40) return;
    duel.final = duel.theirs = score;
  }
  mp.on('peer_left', (id) => {
    if (duel?.peer === id) close(false);
  });
  mp.on('direct_message', (msg) => {
    if (msg.type !== 'green_challenge' || sc.login || !sc.remotePlayers.has(msg.id)) return;
    const { action, token, kind } = msg,
      now = Date.now();
    if (action === 'invite') {
      if (
        !panel.hidden ||
        duel ||
        g ||
        sc.social?.snapshot() ||
        !Object.hasOwn(games, kind) ||
        typeof token !== 'string' ||
        token.length !== 36 ||
        !Number.isFinite(msg.until) ||
        msg.until <= now
      )
        return;
      duel = { peer: msg.id, token, kind, phase: 'invited', until: Math.min(msg.until, now + 5000) };
      return invitation();
    }
    if (!duel || msg.id !== duel.peer || token !== duel.token || duel.phase === 'done') return;
    if (action === 'leave') return close(false);
    if (action === 'finish') return result(msg.score);
    if (now >= duel.until) return;
    if (action === 'accept' && duel.phase === 'waiting') {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0],
        when = now + 1600;
      send('begin', { seed, when });
      begin(when, seed);
    } else if (
      action === 'begin' &&
      duel.phase === 'accepted' &&
      Number.isInteger(msg.seed) &&
      Number.isFinite(msg.when) &&
      Math.abs(msg.when - now) < 3000
    )
      begin(msg.when, msg.seed);
  });
  function updateDuel() {
    const now = Date.now(),
      d = duel;
    if (d.phase !== 'play') {
      if (now >= d.until) return close();
      if (d.phase !== 'done') panel.querySelector('progress').value = d.until - now;
      return;
    }
    const remote = sc.remotePlayers.get(d.peer),
      name = remote?.name || 'Friend';
    if (!remote) return close(false);
    const snap = remote.data.green;
    if (
      snap?.challenge === d.seed &&
      d.final === undefined &&
      Number.isInteger(snap.score) &&
      snap.score >= 0 &&
      snap.score <= 40
    ) {
      d.theirs = snap.score;
      if (snap.finished) result(snap.score);
    }
    if (now < d.start) {
      leaderboard.textContent = 'Get ready · ' + Math.ceil((d.start - now) / 1000);
      return;
    }
    panel.querySelector('div').style.visibility = 'visible';
    if (!g.end) {
      g.tick(Math.max(0, (Math.min(now, d.until) - d.start) / 1000 - g.t));
      if (now >= d.until && !g.end) g.end = 'Time up!';
      paint();
    }
    if (g.end && !d.sent) {
      send('finish', { score: g.score });
      d.sent = true;
    }
    const lead = g.score === d.theirs ? 'Tied' : g.score > d.theirs ? 'You lead' : name + ' leads';
    let status = lead + ' · ' + Math.max(0, Math.ceil((d.until - now) / 1000)) + 's';
    if (g.end && d.final !== undefined) {
      status = g.score === d.final ? 'Draw' : g.score > d.final ? 'You win!' : name + ' wins!';
      d.phase = 'done';
      d.until = now + 12000;
    } else if (now > d.until + 4000) {
      status = 'Opponent result unavailable';
      d.phase = 'done';
      d.until = now + 6000;
    }
    const text = 'You ' + g.score + ' · ' + name + ' ' + d.theirs + ' · ' + status;
    if (leaderboard.textContent !== text) leaderboard.textContent = text;
  }
  function close(notify = true) {
    if (duel && notify && duel.phase !== 'done') send('leave');
    duel = null;
    panel.hidden = true;
    panel.replaceChildren();
    g = null;
  }
  function open() {
    close();
    panel.hidden = false;
    panel.innerHTML =
      '<h3>Village Green</h3><p>Choose a solo challenge. Training continues while you play.</p>';
    for (const [key, [name]] of Object.entries(games)) button(name, () => start(key));
    panel.append(document.createElement('hr'));
    button('View the green', () => {
      close();
      if (sc.characterLock) return ui.showToast('Unlock the camera to visit the green.', 'info');
      sc.spectate.stop();
      sc.setFollow(false);
      sc.town.clear();
      sc.camFlight = {
        pos: sc.camera.position.clone().set(-45, 14, 1),
        target: sc.controls.target.clone().set(-45, 1, -15),
      };
    });
    button('Fishing', () => {
      close();
      ui.setView('fishing');
    });
    button('Dance & tabletop', () => {
      close();
      ui.setView('multiplayer');
    });
    for (const [id, entry] of sc.remotePlayers) {
      const event = entry.data.green;
      if (event && Object.hasOwn(games, event.kind) && Number.isFinite(event.score)) {
        const p = document.createElement('p');
        p.textContent = entry.name + ' · ' + games[event.kind][0] + ' · ' + event.score;
        panel.append(p);
      }
      if (!entry.data.match)
        button('Challenge ' + entry.name, () => {
          panel.innerHTML =
            '<h3>Choose a 30-second score challenge</h3><p>Both players get the same board. Highest score wins. Ties draw.</p>';
          for (const [key, [title]] of Object.entries(games)) button(title, () => invite(id, key));
          button('Back', open);
        });
      if (entry.data.match)
        button('Watch ' + entry.name, () => {
          close();
          sc.flyToPeer(id);
        });
    }
    button('Close', close);
  }
  function start(key) {
    g = round(key, duel?.seed);
    last = performance.now();
    panel.innerHTML = '<h3>' + games[key][0] + '</h3><p aria-live="polite"></p><div></div>';
    info = panel.querySelector('p');
    if (duel) {
      leaderboard = document.createElement('strong');
      leaderboard.dataset.greenScore = 'live';
      info.before(leaderboard);
    }
    const board = panel.querySelector('div');
    board.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:12px 0';
    if (duel) board.style.visibility = 'hidden';
    if (key === 'race') board.style.gridTemplateColumns = '1fr';
    buttons = Array.from({ length: key === 'race' ? 3 : 12 }, (_, i) => {
      const b = button(
        '',
        () => {
          if (duel) {
            if (duel.phase !== 'play' || Date.now() < duel.start || Date.now() >= duel.until) return;
            updateDuel();
            if (!duel || !g || g.end) return;
          }
          g.press(i);
          paint();
        },
        board,
      );
      b.style.cssText =
        'min-height:53px;font:bold 18px Georgia;transition:background .12s,transform .12s;color:#163e3c';
      return b;
    });
    again = button('Play again', () => start(key));
    button('Green', open);
    button('Close', close);
    paint();
  }
  function paint() {
    const age = g.t - g.mark,
      k = g.kind;
    const sound = ui.sound,
      ctx = sound?.ctx,
      beat = Math.floor(age * 4);
    if (
      (!duel || Date.now() >= duel.start) &&
      k === 'chairs' &&
      !g.end &&
      age < g.stop &&
      beat !== g.beat &&
      !sound?.muted &&
      ctx?.state === 'running' &&
      sound.levels.effects
    ) {
      g.beat = beat;
      const note = ctx.createOscillator(),
        gain = ctx.createGain();
      note.frequency.value = [392, 494, 587, 494, 440, 523, 659, 523][beat % 8];
      gain.gain.setValueAtTime(0.045 * sound.levels.effects, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
      note.connect(gain).connect(ctx.destination);
      note.start();
      note.stop(ctx.currentTime + 0.19);
    }
    again.hidden = !!duel || !g.end;
    again.disabled = !!duel;
    const status =
      k === 'chairs'
        ? age >= g.stop
          ? 'Sit now!'
          : '♫ Keep moving…'
        : k === 'hide'
          ? age < 1.15
            ? 'Watch…'
            : 'Find the fox!'
          : ['snow', 'stars'].includes(k)
            ? Math.ceil(12 - g.t) + 's'
            : k === 'treasure'
              ? 6 - g.tries + ' digs left'
              : '';
    const text = (g.end || g.hint + ' ' + status) + ' · Score ' + g.score;
    if (info.textContent !== text) info.textContent = text;
    buttons.forEach((b, i) => {
      const hit = i === g.focus;
      let on = hit,
        label;
      if (k === 'race') {
        b.style.backgroundImage =
          'linear-gradient(90deg,#6cd7ae ' + Math.min(100, g.dist[i]) + '%,transparent 0)';
        on = i === g.runner && age >= 0.85 && age < 1.45;
        label = pets[i] + ' · ' + Math.min(100, Math.floor(g.dist[i])) + '%' + (on ? ' · Cheer!' : '');
      } else if (k === 'pairs') {
        on = g.open.includes(i) || g.matched.has(i);
        label = on ? g.cards[i] : '?';
      } else if (k === 'treasure') {
        on = !!g.end && hit;
        label = on ? '♦' : g.clues[i] || 'Dig';
      } else if (k === 'chairs') {
        on = age >= g.stop && hit;
        label = on ? 'Sit' : age >= g.stop ? 'Taken' : '♫';
      } else if (k === 'hide') {
        on = hit && (age < 1.15 || !!g.end);
        label = on ? 'Fox' : '♣';
      } else label = hit ? (k === 'snow' ? '☃' : '★') : '·';
      if (b.textContent !== String(label)) b.textContent = label;
      const value = on ? '1' : '0';
      if (b.dataset.lit !== value) {
        b.dataset.lit = value;
        b.style.backgroundColor = on ? '#ffb94e' : '#fee9ba';
        b.style.transform = on ? 'scale(1.05)' : 'none';
      }
    });
  }
  return {
    open,
    snapshot: () =>
      g
        ? { kind: g.kind, score: g.score, ...(duel ? { challenge: duel.seed, finished: !!g.end } : {}) }
        : null,
    update() {
      if (panel.hidden) return;
      if (sc.login) return close();
      if (duel) return updateDuel();
      if (g && !g.end) {
        const now = performance.now();
        g.tick((now - last) / 1000);
        last = now;
        paint();
      }
    },
  };
}
