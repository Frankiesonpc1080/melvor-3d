import { postcard } from './JournalArt.js';
import { villagers } from '../data/VillageDialogue.js';
import { tastes, giftPoints } from '../data/VillageGifts.js';
import { perks } from '../data/VillagePerks.js';
import { stories } from '../data/VillageStories.js';
import { ITEMS, SKILLS_META } from '../data/gameData.js';
import { itemIconHtml, tradeIcon } from './IconRenderer.js';

const milestones = [0, 20, 60];
const states = { new: 'Quest available', active: 'In progress', ready: 'Claim reward', claimed: 'Completed' };
const location = (id) =>
  SKILLS_META[id]?.name ?? { combat: 'Combat Arena', shop: 'Market Shop', bank: 'Island Bank' }[id] ?? id;
function emblem(id) {
  return `<span class="vj-icon">${tradeIcon(id)}</span>`;
}
function friendship(points) {
  const rank = points === 100 ? 'Best friends' : points >= 60 ? 'Friends' : points >= 20 ? 'Familiar' : 'New';
  return `<span class="vj-friend" aria-label="Friendship ${points} of 100"><span>♥ ${points}/100 · ${rank}</span><progress max="100" value="${points}"></progress></span>`;
}

const gates = [0, 60, 80];
const done = (f) => f.questIndex + (f.status === 'claimed' ? 1 : 0);
const chatLocked = (f, i) => i > f.choices.length || f.points < milestones[i] || (i === 2 && !done(f));
const questLocked = (f) => f.status === 'new' && f.points < gates[f.questIndex];
const status = (f) => (questLocked(f) ? 'Unlock at ' + gates[f.questIndex] + ' ♥' : states[f.status]);
const reactions = {
  loved: ['Loves', giftPoints.loved],
  liked: ['Likes', giftPoints.liked],
  neutral: ['Neutral', giftPoints.neutral],
  disliked: ['Dislikes', giftPoints.disliked],
};

function gifts(game, skill, f, selected) {
  const choices = Object.entries(game.state.bank)
    .filter(([id, qty]) => ITEMS[id] && qty > 0)
    .map(([id, qty]) => ({ id, qty, item: ITEMS[id], taste: game.giftTaste(skill, id) }))
    .sort((a, b) => reactions[b.taste][1] - reactions[a.taste][1] || a.item.name.localeCompare(b.item.name));
  const chosen = choices.find((x) => x.id === selected);
  const hints = ['loves', 'likes', 'dislikes']
    .map(
      (k) =>
        `<small><b>${k[0].toUpperCase() + k.slice(1)}</b> ${tastes[skill][k]
          .map((id) => ITEMS[id]?.name)
          .filter(Boolean)
          .join(', ')}</small>`,
    )
    .join('');
  const gain = chosen ? Math.min(100 - f.points, reactions[chosen.taste][1]) : 0;
  return `<details data-fold="gifts"><summary>Give a gift <small>${f.gifts} given</small></summary>
 <div class="vj-hints">${hints}</div>
 ${
   choices.length
     ? `<label>Choose one item from your bank
 <select data-village="gift-item"><option value="">Select a gift…</option>${choices.map(({ id, qty, item, taste }) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${item.name} ×${qty} · ${reactions[taste][0]}</option>`).join('')}</select></label>
 ${
   chosen
     ? `<div class="vj-offer">${itemIconHtml(chosen.item, 34)}<div><b>${chosen.item.name}</b><small>${reactions[chosen.taste][0]} · ${f.points === 100 ? 'Friendship full' : '+' + gain + ' ♥'}</small></div>
 <button class="btn btn-primary" data-village="give">Give 1</button></div>
 <small>Giving removes one from your bank${!gain ? ' without increasing friendship' : ''}.</small>`
     : ''
 }`
     : '<p>Collect an item before giving a gift.</p>'
 }
 <p class="vj-reaction" role="status"></p></details>`;
}

function rewards(q, index, points = 0) {
  const item = ITEMS[q.item];
  return `<div class="vj-reward">${item ? itemIconHtml(item, 27) + ' ' + q.qty + ' × ' + item.name + ' · ' : ''}${q.gp.toLocaleString()} GP${points === 100 ? '' : ` · +${Math.min(100 - points, index ? 10 : 40)} ♥`}</div>`;
}
function perksPanel(skill, f) {
  const levels = perks[skill];
  return `<details data-fold="perks"><summary>Friendship perks <small>${levels.filter((p) => p.points <= f.points).length}/${levels.length}</small></summary>
 ${levels.map((p) => `<div class="vj-perk"><small>${p.points <= f.points ? '✓ Active' : p.points + ' ♥'}</small><b>${p.name}</b><p>${p.description}</p></div>`).join('')}</details>`;
}

export function openVillage(ui, skill = null, activeOnly = false) {
  if (['trade', 'trade-invite'].includes(ui.activeModalKind)) return;
  const { game, modalCardEl: card } = ui;
  ui.sound.stopSpeech();
  ui.activeModalKind = 'village';
  card.classList.toggle('modal-card-wide', !skill);
  ui.modalOverlayEl.classList.remove('hidden');
  const journal = document.createElement('section');
  journal.className = 'village-journal';
  card.replaceChildren(journal);
  card.scrollTop = 0;
  function speak(text) {
    ui.sound.speak(skill, text, 0);
  }
  let page = null,
    selected = '',
    reaction = '',
    thanks = '';
  const openFolds = new Set();
  journal.addEventListener('change', (e) => {
    if (e.target.dataset.village !== 'gift-item') return;
    selected = e.target.value;
    reaction = '';
    render(page);
    journal.querySelector('select')?.focus({ preventScroll: true });
  });
  ui.refreshVillage = (changed) => {
    if (skill && changed !== skill) return;
    const focused = journal.contains(document.activeElement) ? document.activeElement.dataset : null;
    render(page);
    if (focused) {
      const key = Object.keys(focused)[0];
      if (key) journal.querySelector(`[data-${key}="${focused[key]}"]`)?.focus({ preventScroll: true });
    }
  };
  function render(topic = null, message = '') {
    for (const d of journal.querySelectorAll('details[data-fold]')) {
      if (d.open) openFolds.add(d.dataset.fold);
      else openFolds.delete(d.dataset.fold);
    }
    page = topic;
    const person = villagers[skill];
    const whereabouts = (key) => {
      const rig = ui.sceneCtrl?.world?.residents?.get(key);
      if (!rig?.home) return location(key);
      const { home, daily } = rig;
      switch (daily.place) {
        case 'home':
          return 'Indoors · ' + home.street;
        case 'porch':
          return 'On the porch · ' + home.street;
        case 'visit':
          return (
            (daily.guest ? 'Visiting ' : 'Hosting ') + villagers[home.partner].name + ' · ' + home.street
          );
        case 'commute':
          return 'Out walking · ' + home.street;
        default:
          return location(key);
      }
    };
    journal.innerHTML = `<div class="vj-head">
   ${person ? emblem(skill) : ''}
   <div><h2>${person ? person.name : activeOnly ? 'Active quests' : 'Village journal'}</h2><small>${person ? whereabouts(skill) : 'Meet your neighbours, hear their stories and help around the island.'}</small></div>
   <button class="btn vj-close" data-village="close" aria-label="Close">×</button>
 </div>`;
    if (!person) {
      journal.insertAdjacentHTML('beforeend',postcard(activeOnly ? 'astrology' : 'shop'));
      const order = { ready: 0, active: 1, new: 2, claimed: 3 };
      const rank = (id) => order[game.state.friendships[id].status];
      const rows = Object.entries(villagers)
        .filter(([key]) => !activeOnly || rank(key) < 2)
        .sort(([a], [b]) => rank(a) - rank(b))
        .map(([key, npc]) => {
          const f = game.friend(key);
          return `<button class="vj-person" data-visit="${key}">${emblem(key)}
    <span><strong>${npc.name}</strong>${activeOnly ? `<small>${game.quest(key).title}</small>` : ''}<small>${whereabouts(key)}</small></span>
    ${friendship(f.points)}
    <small class="vj-objective">${done(f)}/3 quests · ${f.gifts} gifts</small>
    <span class="vj-tag ${f.status}">${status(f)}${f.status === 'active' ? ' · ' + f.progress + '/' + game.quest(key).count : ''}</span>
    <small>${f.choices.length}/3 chats</small>
    ${f.status === 'active' || f.status === 'ready' ? `<small class="vj-objective journal-script">${f.status === 'active' ? game.quest(key).objective : game.quest(key).title}</small>` : ''}</button>`;
        });
      if (activeOnly)
        journal.insertAdjacentHTML(
          'beforeend',
          `<div class="vj-actions">${rows.length ? '' : 'No active quests. Visit a neighbour to accept one.'}<button class="btn" data-village="journal">Meet villagers</button></div>`,
        );
      journal.insertAdjacentHTML('beforeend', `<div class="vj-grid">${rows.join('')}</div>`);
      return;
    }
    const f = game.friend(skill),
      quest = game.quest(skill),
      chapters = stories[skill];
    const current = topic ?? Math.min(f.choices.length, chapters.length - 1);
    const story = chapters[current],
      chosen = story.choices[f.choices[current]];
    const locked = chatLocked(f, current);
    const destination =
      { kill: 'combat', plant: 'farming', harvest: 'farming', sell: 'bank', buy: 'shop' }[quest.task] ||
      quest.task;
    const all = game.quests(skill);
    const reply = chosen
      ? `<small>You chose “${chosen.text}”</small><p>${chosen.reply}</p>
   <button class="btn" data-village="replay">Hear again</button>
   ${current < chapters.length - 1 ? `<button class="btn btn-primary" data-topic="${current + 1}">Next chat</button>` : ''}`
      : locked
        ? `<p>${current > f.choices.length ? 'Answer the earlier chats first.' : current === 2 && !done(f) ? 'Complete your first quest and collect the reward to unlock this chat.' : 'Reach ' + milestones[current] + ' friendship by finishing the quest and collecting your reward.'}</p>`
        : `<div class="vj-choices">${story.choices.map((c, i) => `<button class="btn" data-answer="${i}">${c.text}</button>`).join('')}</div><small>${f.points === 100 ? 'Choose your reply.' : 'Choose a reply for +' + Math.min(20, 100 - f.points) + ' friendship.'}</small>`;
    journal.insertAdjacentHTML(
      'beforeend',
      `
 <div class="vj-actions"><button class="btn" data-village="journal">‹ Journal</button>
 <button class="btn" data-village="home">See cottage</button>
 <button class="btn btn-primary" data-village="station">Open ${location(skill)} ›</button></div>
 ${friendship(f.points)}
 <div class="vj-folds">${gifts(game, skill, f, selected)}${perksPanel(skill, f)}</div>
 <div class="vj-tabs">${chapters.map((_, i) => `<button class="btn ${current === i ? 'btn-primary' : ''}" aria-pressed="${current === i}" data-topic="${i}">Chat ${i + 1}${i < f.choices.length ? ' ✓' : f.points < milestones[i] ? ' · ' + milestones[i] + ' ♥' : ''}</button>`).join('')}</div>
 <div class="vj-story" aria-live="polite">${locked ? '' : `<p>${story.prompt}</p>`}${reply}</div>
 <div class="vj-quest">
 ${postcard(skill)}
 <small>Quest ${f.questIndex + 1} of ${all.length}</small>
 ${thanks && f.status !== 'claimed' ? `<p class="vj-thanks">${thanks}</p>` : ''}
 <strong>${quest.title}</strong> <small class="vj-tag ${f.status}">${status(f)}</small>
 <p class="journal-script">${f.status === 'claimed' ? quest.thanks : quest.offer}<br><i>— ${person.name}</i></p>
 ${f.status !== 'claimed' ? `<b>${quest.objective}</b> · ${Math.min(quest.count, f.progress)}/${quest.count}` : ''}
 ${f.status === 'active' && destination !== skill ? `<button class="btn" data-go="${destination}">Go to ${location(destination)}</button>` : ''}
 ${rewards(quest, f.questIndex, f.points)}
 ${f.status === 'new' ? `<button class="btn btn-primary" data-village="accept" ${questLocked(f) ? 'disabled' : ''}>Accept quest</button>` : f.status === 'ready' ? '<button class="btn btn-primary" data-village="claim">Claim reward</button>' : ''}
 </div>
 <details data-fold="history"><summary>Quest journal <small>${done(f)}/${all.length} complete</small></summary>
 ${all
   .map(
     (
       q,
       i,
     ) => `<div class="vj-entry"><small>${i < done(f) ? '✓ Completed' : i === f.questIndex ? status(f) : 'After quest ' + i + ' · ' + gates[i] + ' ♥'}</small>
 <b>${q.title}</b><p>${q.objective}</p>${i < done(f) ? `<em>“${q.thanks}”</em>` : ''}${rewards(q, i)}</div>`,
   )
   .join('')}</details>
 <div role="alert" class="vj-error">${message}</div>`,
    );
    journal.querySelector('.vj-reaction').textContent = reaction;
    for (const d of journal.querySelectorAll('details[data-fold]')) d.open = openFolds.has(d.dataset.fold);
    journal.querySelector('[data-village="replay"]')?.addEventListener('click', () => speak(chosen.reply));
    journal.querySelectorAll('[data-answer]').forEach(
      (button) =>
        (button.onclick = () => {
          const i = Number(button.dataset.answer);
          if (game.friend(skill).choices.length !== current || !game.answerFriend(skill, i))
            return render(current, 'This reply is unavailable. Check your friendship.');
          render(current);
          speak(story.choices[i].reply);
        }),
    );
  }
  journal.onclick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const { visit, topic, village } = button.dataset;
    if (visit) return openVillage(ui, visit, activeOnly);
    if (button.dataset.go) {
      ui.closeModal();
      ui.setView(button.dataset.go, true);
      return;
    }
    if (topic !== undefined) {
      const index = Number(topic);
      render(index);
      if (!chatLocked(game.friend(skill), index)) speak(stories[skill][index].prompt);
      return;
    }
    switch (village) {
      case 'home':
        ui.closeModal();
        ui.sceneCtrl.visitHome(skill);
        break;
      case 'close':
        ui.closeModal();
        break;
      case 'journal':
        openVillage(ui, null, !!skill && activeOnly);
        break;
      case 'station':
        ui.closeModal();
        ui.setView(skill, true);
        break;
      case 'give': {
        if (!selected) return;
        const result = game.giveGift(skill, selected);
        selected = '';
        reaction = result.message;
        render(page);
        if (result.ok) speak(reaction);
        break;
      }
      case 'accept':
        if (!game.acceptQuest(skill)) return render(null, 'Quest unavailable. Check your journal.');
        thanks = '';
        render();
        speak(game.quest(skill).offer);
        break;
      case 'claim':
        {
          const oldQuest = game.quest(skill);
          if (!game.claimQuest(skill))
            return render(null, 'Reward unavailable. Check your progress and free bank space.');
          thanks = oldQuest.thanks;
          render();
          ui.sound.play('level');
          speak(thanks);
        }
        break;
    }
  };
  render();
  if (skill) {
    const f = game.friend(skill);
    const topic = stories[skill][Math.min(2, f.choices.length)];
    speak(
      f.choices.length === 3
        ? topic.choices[f.choices[2]].reply
        : chatLocked(f, f.choices.length)
          ? game.quest(skill).offer
          : topic.prompt,
    );
  }
}
