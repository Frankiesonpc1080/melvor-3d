import { villagers } from '../data/VillageDialogue.js';
import { quests } from '../data/VillageQuests.js';
import { stories } from '../data/VillageStories.js';
import { ITEMS, SKILLS_META } from '../data/gameData.js';
import { itemIconHtml, svgIcon } from './IconRenderer.js';

const milestones = [0, 20, 60];
const states = { new: 'Quest available', active: 'In progress', ready: 'Claim reward', claimed: 'Completed' };
const location = (id) =>
  SKILLS_META[id]?.name ?? { combat: 'Combat Arena', shop: 'Market Shop', bank: 'Island Bank' }[id] ?? id;
function emblem(id) {
  const meta = SKILLS_META[id];
  return `<span class="vj-icon">${svgIcon(meta?.iconKey ?? (id === 'combat' ? 'sword' : id), meta?.color ?? '#ffdc88', 22)}</span>`;
}
function friendship(points) {
  const rank = points === 100 ? 'Best friends' : points >= 60 ? 'Friends' : points >= 20 ? 'Familiar' : 'New';
  return `<span class="vj-friend" aria-label="Friendship ${points} of 100"><span>♥ ${points}/100 · ${rank}</span><progress max="100" value="${points}"></progress></span>`;
}

export function openVillage(ui, skill = null) {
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
  let page = null;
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
    page = topic;
    const person = villagers[skill];
    journal.innerHTML = `<div class="vj-head">
   ${person ? emblem(skill) : ''}
   <div><h2>${person ? person.name : 'Village journal'}</h2><small>${person ? location(skill) : 'Meet your neighbours, hear their stories and help around the island.'}</small></div>
   <button class="btn vj-close" data-village="close" aria-label="Close">×</button>
 </div>`;
    if (!person) {
      const order = { ready: 0, active: 1, new: 2, claimed: 3 };
      const rank = (id) => order[game.state.friendships[id].status];
      const rows = Object.entries(villagers)
        .sort(([a], [b]) => rank(a) - rank(b))
        .map(([key, npc]) => {
          const f = game.friend(key);
          return `<button class="vj-person" data-visit="${key}">${emblem(key)}
    <span><strong>${npc.name}</strong><small>${location(key)}</small></span>
    ${friendship(f.points)}
    <span class="vj-tag ${f.status}">${states[f.status]}${f.status === 'active' ? ' · ' + f.progress + '/' + quests[key].count : ''}</span>
    <small>${f.choices.length}/3 chats</small>
    ${f.status === 'active' || f.status === 'ready' ? `<small class="vj-objective">${f.status === 'active' ? quests[key].objective : quests[key].title}</small>` : ''}</button>`;
        });
      journal.insertAdjacentHTML('beforeend', `<div class="vj-grid">${rows.join('')}</div>`);
      return;
    }
    const f = game.friend(skill),
      quest = quests[skill],
      chapters = stories[skill];
    const current = topic ?? Math.min(f.choices.length, chapters.length - 1);
    const story = chapters[current],
      chosen = story.choices[f.choices[current]];
    const locked = f.points < milestones[current] || current > f.choices.length;
    const destination =
      { kill: 'combat', plant: 'farming', sell: 'bank', buy: 'shop' }[quest.task] || quest.task;
    const reward = ITEMS[quest.item];
    const reply = chosen
      ? `<small>You chose “${chosen.text}”</small><p>${chosen.reply}</p>
   <button class="btn" data-village="replay">Hear again</button>
   ${current < chapters.length - 1 ? `<button class="btn btn-primary" data-topic="${current + 1}">Next chat</button>` : ''}`
      : locked
        ? `<p>${current > f.choices.length ? 'Answer the earlier chats first.' : 'Reach ' + milestones[current] + ' friendship by finishing the quest and collecting your reward.'}</p>`
        : `<div class="vj-choices">${story.choices.map((c, i) => `<button class="btn" data-answer="${i}">${c.text}</button>`).join('')}</div><small>Choose a reply for +20 friendship.</small>`;
    journal.insertAdjacentHTML(
      'beforeend',
      `
 <div class="vj-actions"><button class="btn" data-village="journal">‹ Journal</button>
 <button class="btn btn-primary" data-village="station">Open ${location(skill)} ›</button></div>
 ${friendship(f.points)}
 <div class="vj-tabs">${chapters.map((_, i) => `<button class="btn ${current === i ? 'btn-primary' : ''}" aria-pressed="${current === i}" data-topic="${i}">Chat ${i + 1}${i < f.choices.length ? ' ✓' : f.points < milestones[i] ? ' · ' + milestones[i] + ' ♥' : ''}</button>`).join('')}</div>
 <div class="vj-story" aria-live="polite">${locked ? '' : `<p>${story.prompt}</p>`}${reply}</div>
 <div class="vj-quest">
 <strong>${quest.title}</strong> <small class="vj-tag ${f.status}">${states[f.status]}</small>
 <p>${f.status === 'claimed' ? quest.thanks : quest.offer}</p>
 ${f.status !== 'claimed' ? `<b>${quest.objective}</b> · ${Math.min(quest.count, f.progress)}/${quest.count}` : ''}
 ${f.status === 'active' && destination !== skill ? `<button class="btn" data-go="${destination}">Go to ${location(destination)}</button>` : ''}
 <div class="vj-reward">${reward ? itemIconHtml(reward, 27) + ' ' + quest.qty + ' × ' + reward.name + ' · ' : ''}${quest.gp.toLocaleString()} GP · +40 ♥</div>
 ${f.status === 'new' ? '<button class="btn btn-primary" data-village="accept">Accept quest</button>' : f.status === 'ready' ? '<button class="btn btn-primary" data-village="claim">Claim reward</button>' : ''}
 </div>
 <div role="alert" class="vj-error">${message}</div>`,
    );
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
    if (visit) return openVillage(ui, visit);
    if (button.dataset.go) {
      ui.closeModal();
      ui.setView(button.dataset.go, true);
      return;
    }
    if (topic !== undefined) {
      const index = Number(topic);
      render(index);
      if (game.friend(skill).points >= milestones[index] && index <= game.friend(skill).choices.length)
        speak(stories[skill][index].prompt);
      return;
    }
    switch (village) {
      case 'close':
        ui.closeModal();
        break;
      case 'journal':
        openVillage(ui);
        break;
      case 'station':
        ui.closeModal();
        ui.setView(skill, true);
        break;
      case 'accept':
        if (!game.acceptQuest(skill)) return render(null, 'Quest unavailable. Check your journal.');
        render();
        speak(quests[skill].offer);
        break;
      case 'claim':
        if (!game.claimQuest(skill))
          return render(null, 'Reward unavailable. Check your progress and free bank space.');
        render();
        ui.sound.play('level');
        speak(quests[skill].thanks);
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
        : f.points < milestones[f.choices.length]
          ? quests[skill].offer
          : topic.prompt,
    );
  }
}
