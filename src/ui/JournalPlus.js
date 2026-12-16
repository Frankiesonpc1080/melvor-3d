import * as d from '../data/gameData.js';

const catalogue = {
  woodcutting: [d.TREES, 'startWoodcutting'],
  mining: [d.MINING_ORES, 'startMining'],
  fishing: [d.FISH_LIST, 'startFishing'],
  firemaking: [d.FIREMAKING_LOGS, 'startFiremaking'],
  cooking: [d.COOKING_RECIPES, 'startCooking'],
  thieving: [d.THIEVING_NPCS, 'startThieving'],
  astrology: [d.ASTROLOGY_CONSTELLATIONS, 'startAstrology'],
  smithing: [d.SMITHING_RECIPES],
  crafting: [d.CRAFTING_RECIPES],
  fletching: [d.FLETCHING_RECIPES],
  runecrafting: [d.RUNECRAFTING_RECIPES],
  herblore: [d.HERBLORE_POTIONS],
  summoning: [d.SUMMONING_FAMILIARS],
};
const jobs = new Map();
for (const [skill, [list, start]] of Object.entries(catalogue)) {
  for (const row of list) jobs.set(skill + '/' + row.id, { skill, row, start });
}

function book(s) {
  if (!s.journal || typeof s.journal !== 'object' || Array.isArray(s.journal)) s.journal = {};
  const j = s.journal;
  for (const key of ['queue', 'stars', 'gear']) if (!Array.isArray(j[key])) j[key] = [];
  return j;
}

// A queue owns only the activity it started. Manual travel, a new job or
// switching characters must never allow a stale completion to start a job.
export function trainingPlan(game, notify) {
  let running;
  function pause(stop = true) {
    const mine = running && running === game.state.activeActivity;
    running = null;
    if (mine && stop) game.stopActivity();
  }
  function next() {
    const queue = book(game.state).queue;
    pause();
    const entry = queue[0];
    if (!entry) return notify('Training plan complete.');
    const job = jobs.get(entry?.key);
    if (!job || !Number.isSafeInteger(entry.count) || entry.count < 1)
      return notify('Remove the invalid job.');
    if (game.state.activeActivity) game.stopActivity();
    if (job.start) game[job.start](job.row.id);
    else game.startArtisan(job.skill, job.row.id);
    running = game.state.activeActivity;
    if (!running) notify('Plan paused. Check materials and level requirements.');
  }
  game.on('state_changed', () => {
    if (running && (running !== game.state.activeActivity || running.trees?.length > 1)) pause(false);
  });
  game.on('action_complete', (e) => {
    if (!running || game.state.activeActivity !== running) return;
    const q = book(game.state).queue;
    if (q[0]?.key !== e.skill + '/' + e.targetId) return pause(false);
    if (--q[0].count === 0) {
      q.shift();
      next();
      game.save();
    }
  });
  return {
    next,
    pause,
    get running() {
      return !!running;
    },
  };
}

export function journalPlus(game, ui) {
  const notify = (text) => ui.showToast(text, 'info');
  const plan = trainingPlan(game, notify);
  const settings = document.getElementById('btn-settings');
  const modal = ui.modalCardEl;
  let page = 'Plan',
    skill = 'fishing',
    selected,
    baseline;
  const fmt = (n) => Math.round(n).toLocaleString();
  const btn = (id, title) =>
    '<button class="btn btn-sm" data-journal="' + id + '">' + ui.esc(title) + '</button>';
  function resetRates() {
    baseline = { state: game.state, time: Date.now(), xp: { ...game.state.skills }, gp: game.state.gp };
  }
  resetRates();
  game.on('state_changed', () => {
    if (baseline.state !== game.state) resetRates();
  });
  function rates() {
    const hours = Math.max(1000, Date.now() - baseline.time) / 3600000;
    const gp = (game.state.gp - baseline.gp) / hours;
    return (
      '<h3>Session · ' +
      fmt(gp) +
      ' net GP/hour</h3>' +
      Object.keys(d.SKILLS_META)
        .map((id) => {
          const p = game.getSkillProgress(id);
          const rate = (p.xp - baseline.xp[id]) / hours;
          if (!(rate > 0)) return '';
          const eta =
            p.pct >= 100
              ? 'Max level'
              : Math.ceil(((p.nextXp - p.xp) * 60) / rate) + ' min to level ' + (p.level + 1);
          return '<p>' + d.SKILLS_META[id].name + ' · ' + fmt(rate) + ' XP/hour · ' + eta + '</p>';
        })
        .join('') +
      '<small>Estimates use session changes, including spending and idle time.</small>' +
      btn('reset', 'Reset rates')
    );
  }
  function label(key) {
    const job = jobs.get(key);
    return job ? d.SKILLS_META[job.skill].name + ' · ' + job.row.name : 'Unavailable';
  }
  function draw() {
    const s = game.state,
      j = book(s);
    let body = '';
    if (page === 'Plan') {
      const list = catalogue[skill][0];
      if (!list.some((row) => row.id === selected)) selected = list[0].id;
      const key = skill + '/' + selected;
      body =
        '<p>Count successful actions while this page is open. Changing activity pauses the plan. Offline progress follows the last skill alone.</p>' +
        '<select class="search-input" aria-label="Skill">' +
        Object.keys(catalogue)
          .map(
            (id) =>
              '<option value="' +
              id +
              '" ' +
              (id === skill ? 'selected' : '') +
              '>' +
              d.SKILLS_META[id].name +
              '</option>',
          )
          .join('') +
        '</select>' +
        '<select class="search-input" aria-label="Action">' +
        list
          .map(
            (row) =>
              '<option value="' +
              ui.esc(row.id) +
              '" ' +
              (selected === row.id ? 'selected' : '') +
              '>' +
              ui.esc(row.name) +
              ' · Lv ' +
              row.level +
              '</option>',
          )
          .join('') +
        '</select>' +
        '<label>Actions <input type="number" min="1" max="9999" value="10" style="width:75px"></label>' +
        btn('add', 'Queue') +
        btn('star', j.stars.includes(key) ? 'Remove favourite' : 'Favourite') +
        '<p>' +
        j.stars
          .filter((k) => jobs.has(k))
          .map((k) => btn('pick' + j.stars.indexOf(k), label(k)))
          .join(' ') +
        '</p>' +
        j.queue
          .map(
            (e, i) =>
              '<div class="stat-row">' +
              ui.esc(label(e?.key)) +
              ' × ' +
              Number(e?.count) +
              btn('del' + i, 'Remove') +
              '</div>',
          )
          .join('') +
        (j.queue.length ? btn('run', plan.running ? 'Pause plan' : 'Start plan') : '');
    } else if (page === 'Rates') body = rates();
    else if (page === 'Diary') {
      const goals = [
        ['Busy hands', s.stats.totalActions, 100],
        ['Monster hunter', s.stats.totalKills, 50],
        ['Collector', Object.keys(s.collectionLog).length, 100],
        ['Island expert', game.getTotalLevel(), 500],
        [
          'Friend of the village',
          Object.values(s.friendships).filter((f) => f.status === 'claimed').length,
          5,
        ],
      ];
      body = goals
        .map(
          ([name, n, goal]) =>
            '<p>' +
            (n >= goal ? '✓ ' : '') +
            name +
            ' · ' +
            fmt(n) +
            ' / ' +
            goal +
            '</p><progress max="' +
            goal +
            '" value="' +
            n +
            '"></progress>',
        )
        .join('');
    } else if (page === 'Quests') {
      for (const id of Object.keys(s.friendships)) {
        const f = game.friend(id);
        if (!f || !['ready', 'active'].includes(f.status)) continue;
        const q = game.quest(id);
        body +=
          '<div class="action-card"><strong>' +
          ui.esc(q.title) +
          '</strong><p>' +
          ui.esc(q.objective) +
          ' · ' +
          Number(f.progress) +
          ' / ' +
          q.count +
          '</p><small>' +
          fmt(q.gp) +
          ' GP · ' +
          q.qty +
          ' × ' +
          ui.esc(d.ITEMS[q.item]?.name || q.item) +
          '</small>' +
          (f.status === 'ready' ? btn('claim:' + id, 'Collect reward') : '') +
          '</div>';
      }
      body ||= '<p>Talk to a villager to accept a quest.</p>';
    } else {
      body = '<p>Load equipped items from your bank. Unlisted slots stay unchanged.</p>';
      for (let i = 0; i < 3; i++) {
        const names = Object.values(j.gear[i] || {})
          .map((id) => d.ITEMS[id]?.name)
          .filter(Boolean);
        body +=
          '<h3>Outfit ' +
          (i + 1) +
          '</h3>' +
          ui.esc(names.join(', ')) +
          ' ' +
          btn('save' + i, names.length ? 'Overwrite' : 'Save current') +
          (names.length ? btn('wear' + i, 'Equip') : '');
      }
    }
    ui.activeModalKind = 'journal-plus';
    ui.modalOverlayEl.classList.remove('hidden');
    modal.innerHTML =
      '<h2>Island journal</h2>' +
      ['Plan', 'Rates', 'Diary', 'Quests', 'Gear'].map((v) => btn(v, v === page ? '• ' + v : v)).join(' ') +
      '<section>' +
      body +
      '</section><div class="modal-actions">' +
      btn('close', 'Close') +
      '</div>';
    if (page === 'Plan') {
      const [first, second] = modal.querySelectorAll('select');
      first.onchange = () => {
        skill = first.value;
        draw();
      };
      second.onchange = () => {
        selected = second.value;
        draw();
      };
    }
    for (const el of modal.querySelectorAll('[data-journal]'))
      el.onclick = () => {
        const op = el.dataset.journal;
        if (s !== game.state || op === 'close') return ui.closeModal();
        const key = skill + '/' + selected;
        if (op === 'add') {
          const count = modal.querySelector('input').valueAsNumber;
          if (!Number.isInteger(count) || count < 1 || count > 9999)
            return notify('Choose 1 to 9,999 actions.');
          j.queue.push({ key, count });
        } else if (op === 'star') {
          if (j.stars.includes(key)) j.stars = j.stars.filter((k) => k !== key);
          else j.stars.push(key);
        } else if (op.startsWith('pick')) {
          const job = jobs.get(j.stars[Number(op.slice(4))]);
          skill = job.skill;
          selected = job.row.id;
        } else if (op.startsWith('del')) {
          const i = Number(op.slice(3));
          if (i === 0) plan.pause();
          j.queue.splice(i, 1);
        } else if (op === 'run') plan.running ? plan.pause() : plan.next();
        else if (op === 'reset') resetRates();
        else if (op.startsWith('claim:')) game.claimQuest(op.slice(6));
        else if (op.startsWith('save')) j.gear[Number(op.slice(4))] = { ...s.equipment };
        else if (op.startsWith('wear')) {
          const gear = Object.entries(j.gear[Number(op.slice(4))]).filter(
            ([slot, id]) => id && d.ITEMS[id]?.slot === slot && s.equipment[slot] !== id,
          );
          if (gear.some(([, id]) => !s.bank[id])) return notify('Some equipment is missing from your bank.');
          gear.forEach(([, id]) => game.equipItem(id));
        } else page = op;
        game.save();
        draw();
      };
  }
  ui.openJournalPlus = draw;
  settings.addEventListener('click', () => {
    const open = document.createElement('button');
    open.className = 'btn btn-primary';
    open.textContent = 'Island journal · Training, quests & outfits';
    open.onclick = draw;
    modal.querySelector('h2')?.after(open);
  });
}
