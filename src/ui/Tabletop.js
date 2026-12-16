import * as T from 'three';
import { displayLight, disposeArt } from './Turntable.js';

const choices = ['Rock', 'Paper', 'Scissors'];
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
const red = 0xe54639;
function mesh(root, geometry, color, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, flatShading: true }));
  obj.position.set(x, y, z);
  root.add(obj);
  return obj;
}
function carve(root, points, color, depth = 0.1, radius = 0.024) {
  const path = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  return mesh(
    root,
    new T.ExtrudeGeometry(path, { depth, bevelSegments: 1, bevelSize: radius, bevelThickness: radius }),
    color,
  );
}
export function piece(id) {
  const g = new T.Group();
  if (id === 'X') {
    carve(
      g,
      [
        [-0.09, 0.47],
        [0.09, 0.47],
        [0.09, 0.09],
        [0.47, 0.09],
        [0.47, -0.09],
        [0.09, -0.09],
        [0.09, -0.47],
        [-0.09, -0.47],
        [-0.09, -0.09],
        [-0.47, -0.09],
        [-0.47, 0.09],
        [-0.09, 0.09],
      ],
      red,
    ).rotation.z = Math.PI / 4;
  } else if (id === 'O') {
    mesh(g, new T.TorusGeometry(0.32, 0.113, 8, 14), 0xffaf24);
  } else if (id === 0) {
    const rock = mesh(g, new T.DodecahedronGeometry(0.51), 0x6888ae);
    rock.rotation.set(0.36, 0.5, 0.25);
    rock.scale.y = 0.94;
  } else if (id === 1) {
    carve(
      g,
      [
        [-0.39, 0.43],
        [-0.17, 0.48],
        [0.03, 0.44],
        [0.35, 0.48],
        [0.38, 0.13],
        [0.36, -0.39],
        [0.29, -0.46],
        [-0.16, -0.42],
        [-0.38, -0.46],
        [-0.35, 0.04],
      ],
      0xffdf99,
      0.03,
      0.012,
    );
    for (const y of [-0.18, 0, 0.18]) mesh(g, new T.BoxGeometry(0.54, 0.05, 0.02), 0x165253, 0, y, 0.044);
  } else {
    g.userData.arms = [-1, 1].map((s) => {
      const arm = new T.Group();
      g.add(arm);
      arm.position.z = s * 0.04;
      carve(
        arm,
        [
          [-0.058, -0.1],
          [0.058, -0.1],
          [0.052, 0.37],
          [0, 0.54],
          [-0.055, 0.31],
        ],
        0xc6d5e3,
        0.04,
        0.009,
      );
      mesh(arm, new T.BoxGeometry(0.1, 0.18, 0.06), red, 0, -0.12);
      mesh(arm, new T.TorusGeometry(0.14, 0.05, 8, 18), red, 0, -0.31);
      return arm;
    });
    mesh(g, new T.SphereGeometry(0.063, 12, 8), 0xffcb67, 0, 0, 0.1);
  }
  return g;
}

async function digest(token, choice, salt) {
  const bytes = new TextEncoder().encode([token, choice, salt].join(':'));
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))));
}

export function tabletop(card, match, host, send, until, leave, onFinish) {
  const grid = match.kind === 'grid';
  const scene = new T.Scene();
  displayLight(scene);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const height = grid ? 3.4 : 1.95;
  renderer.setSize(680, 200 * height, false);
  const cam = new T.OrthographicCamera(-1.7, 1.7, height / 2, -height / 2, 0.1, 20);
  cam.position.z = 6;
  card.innerHTML =
    '<strong aria-live="polite"></strong><div class="table"></div><div class="picks"></div><button data-social="leave">Leave</button>';
  const title = card.querySelector('strong'),
    table = card.querySelector('.table'),
    picks = card.querySelector('.picks');
  table.append(renderer.domElement);
  card.querySelector('[data-social=leave]').onclick = leave;
  const tokens = [],
    cells = Array(9).fill(null),
    buttons = [];
  let done = null,
    verifiedChoices,
    disposed = false,
    win,
    mine,
    salt,
    theirs,
    hash,
    revealed = false,
    end;
  function add(id, x, y) {
    const model = piece(id);
    model.position.set(x, y, 0);
    scene.add(model);
    tokens.push({ model, born: performance.now(), y });
    return model;
  }
  function finish(result) {
    done = result;
    end = performance.now();
    until(Date.now() + 5500);
    title.textContent = { win: 'You win!', loss: 'They win!', draw: 'A draw!' }[result];
    buttons.forEach((b) => (b.disabled = true));
    card.querySelector('[data-social=leave]').textContent = 'Close';
    onFinish?.();
  }
  function button(parent, label, fn) {
    const b = document.createElement('button');
    parent.append(b);
    b.textContent = label;
    b.onclick = fn;
    buttons.push(b);
    return b;
  }
  const myTurn = () => host === (tokens.length % 2 === 0);
  function prompt() {
    title.textContent = (myTurn() ? 'Your turn' : 'Their turn') + ' · You play ' + (host ? 'X' : 'O');
    buttons.forEach((b, i) => (b.disabled = !!cells[i] || !myTurn()));
  }
  function place(i, local) {
    if (done || local !== myTurn() || !Number.isInteger(i) || i < 0 || i > 8 || cells[i]) return;
    if (local) send('place', { i, turn: tokens.length });
    until(Date.now() + 45000);
    cells[i] = tokens.length % 2 ? 'O' : 'X';
    buttons[i].setAttribute('aria-label', 'Square ' + (i + 1) + ' · ' + cells[i]);
    add(cells[i], (i % 3) - 1, 1 - Math.floor(i / 3)).userData.cell = i;
    win = lines.find((row) => row.every((k) => cells[k] === cells[i]));
    if (win) finish(local ? 'win' : 'loss');
    else if (tokens.length === 9) finish('draw');
    else prompt();
  }
  function reveal() {
    if (!hash || !theirs || revealed || disposed) return;
    revealed = true;
    send('reveal', { choice: mine, salt });
  }
  async function choose(i) {
    if (mine !== undefined || done) return;
    mine = i;
    salt = crypto.randomUUID();
    buttons.forEach((b, k) => {
      b.disabled = true;
      b.setAttribute('aria-pressed', k === i);
    });
    title.textContent = choices[i] + ' locked · Waiting…';
    hash = await digest(match.token, i, salt);
    if (disposed) return;
    send('lock', { hash });
    reveal();
  }
  if (grid) {
    for (const k of [-0.5, 0.5]) {
      mesh(scene, new T.BoxGeometry(0.025, 2.94, 0.02), 0xe6b770, k, 0, -0.2);
      mesh(scene, new T.BoxGeometry(2.94, 0.025, 0.02), 0xe6b770, 0, k, -0.2);
    }
    const overlay = document.createElement('div');
    overlay.className = 'squares';
    table.append(overlay);
    for (let i = 0; i < 9; i++)
      button(overlay, '', () => place(i, true)).setAttribute('aria-label', 'Square ' + (i + 1));
    prompt();
  } else {
    title.textContent = 'Rock, paper, scissors · Pick one';
    choices.forEach((name, i) => {
      add(i, (i - 1) * 1.1, 0);
      button(picks, name, () => choose(i));
    });
  }
  return {
    snapshot() {
      const state = { host, result: done };
      if (grid) {
        state.cells = cells.slice();
        if (!done) state.turn = tokens.length % 2 ? 'O' : 'X';
      } else if (verifiedChoices) state.choices = verifiedChoices.slice();
      return state;
    },
    async receive(msg) {
      if (done || disposed) return;
      if (grid) {
        if (msg.action === 'place' && msg.turn === tokens.length) place(msg.i, false);
      } else if (msg.action === 'lock' && !theirs && typeof msg.hash === 'string' && msg.hash.length === 44) {
        theirs = msg.hash;
        reveal();
      } else if (
        msg.action === 'reveal' &&
        revealed &&
        Number.isInteger(msg.choice) &&
        choices[msg.choice] &&
        typeof msg.salt === 'string' &&
        msg.salt.length === 36
      ) {
        const valid = await digest(match.token, msg.choice, msg.salt);
        if (disposed || done || valid !== theirs) return;
        verifiedChoices = [mine, msg.choice];
        tokens.forEach(({ model }) => (model.visible = false));
        const result = (mine - msg.choice + 3) % 3;
        add(mine, -0.77, 0);
        add(msg.choice, 0.77, 0);
        win = result === 0 ? [] : [result === 1 ? 3 : 4];
        picks.textContent = 'You · ' + choices[mine] + '   /   Them · ' + choices[msg.choice];
        finish(['draw', 'win', 'loss'][result]);
      }
    },
    draw(t) {
      const now = performance.now();
      tokens.forEach(({ model, born, y }, i) => {
        if (!model.visible) return;
        const u = Math.min(1, (now - born) / 360);
        const won = win?.includes(grid ? model.userData.cell : i);
        const beat = won ? Math.abs(Math.sin((now - end) / 205)) : 0;
        model.scale.setScalar(0.1 + 0.9 * u + 0.28 * Math.sin(Math.PI * u) + 0.1 * beat);
        model.rotation.x = 0.15 + 0.9 * (1 - u);
        model.rotation.y = grid ? 0.08 : 0.32 * Math.sin(t * 3 + i);
        model.position.y = y + 0.25 * (1 - u) + 0.115 * beat + (grid ? 0 : 0.05 * Math.sin(t * 4 + i));
        model.userData.arms?.forEach(
          (arm, k) => (arm.rotation.z = (k ? 1 : -1) * (0.54 + 0.14 * Math.sin(t * 8))),
        );
      });
      renderer.render(scene, cam);
    },
    dispose() {
      disposed = true;
      disposeArt(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
