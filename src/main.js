import { displaySettings } from './ui/DisplaySettings.js';
import { cloudSaves } from './state/Cloud.js';
import { green } from './ui/Green.js';
import { villageEvents } from './scene/VillageLife.js';
import { journalPlus } from './ui/JournalPlus.js';
import { homes } from './ui/Homes.js';
import { islandSocial } from './ui/IslandSocial.js';
import { saveHealth } from './ui/SaveHealth.js';
import { professions, workTier } from './data/workLevels.js';
import { peerDetail } from './ui/PeerDetails.js';
import { social } from './ui/Social.js';
import { spectate } from './scene/Spectate.js';
import { Frostfair } from './ui/Frostfair.js';
import { photography } from './ui/Photography.js';
import { TitleTour } from './scene/TitleTour.js';
import { winterMenu } from './ui/WinterMenu.js';
import { VillageChat } from './scene/VillageChat.js';
import { SKILLS_META } from './data/gameData.js';
import { GameState } from './state/gameState.js';
import { AuthManager } from './state/authManager.js';
import { SceneController } from './scene/SceneController.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { UIManager } from './ui/UIManager.js';
import { MultiplayerClient } from './net/MultiplayerClient.js';
window.isleModulesReady=true;

const game = new GameState();
const auth = new AuthManager();
const sound = new SoundEngine();
const mp = new MultiplayerClient();

const canvas = document.getElementById('scene-canvas');
const tooltipEl = document.getElementById('world-tooltip');

let ui = null;

const sceneCtrl = new SceneController(canvas, tooltipEl, (meta) => {
  if (!meta) return;
  if (meta.companion) return ui.openCabin('pets');
  if (meta.fair) return sceneCtrl.fair.open(meta.fair);
  if(meta.play)return winter.choose(meta.play);
  if (meta.pet) {
    if (sceneCtrl.combat) return ui.showToast('Finish combat before stroking the '+meta.pet.kind, 'info');
    return sceneCtrl.preview({type:'pet',pet:meta.pet},game);
  }
  if (meta.npc) return ui.openVillage(meta.npc);
  if (meta.plotIdx != null) return ui.openFarmPlot(meta.plotIdx);
  if (meta.kind === 'player') {
    ui.openPlayerActionModal(meta.peerId);
    return;
  }
  if (meta.lotIndex != null) {
    sceneCtrl.town.locate(meta.lotIndex);
    ui.panelSearch = '';
    ui.setView('township', false);
    ui.panelBodyEl.scrollTop = 0;
    return;
  }
  if (meta.kind === 'tree') {
    ui.setView('woodcutting', true);
    game.startWoodcutting(meta.id);
  } else if (meta.kind === 'ore') {
    ui.setView('mining', true);
    game.startMining(meta.id);
  } else if (meta.skill) {
    ui.setView(meta.skill, true);
  }
});

sceneCtrl.tour=new TitleTour(sceneCtrl);
const chat = sceneCtrl.chat = new VillageChat(sceneCtrl, sound);

function enterAccount(account, isNew = false) {
  sceneCtrl.showTitle(false);
  const offlineSummary = game.loadForAccount(account, account.cloudKey || auth.getSaveKey(account.usernameLower));
  mp.setName(game.state.playerName || account.username);
  if (!mp.mqtt) mp.connectRoom(mp.room);
  sceneCtrl.syncState(game);
  syncNameplateAndBroadcast(true);
  ui.setView('overview', true);
  ui.clearOsrsChat();
  ui.pushOsrsMessage({ channel: 'game', text: 'Welcome to Melvor 3D.' });
  if (isNew) {
    ui.showToast(`Welcome to Melvor Isle, ${account.username}! (${game.getDifficultyConfig().short})`, 'levelup');
  } else if (offlineSummary) {
    ui.openOfflineModal(offlineSummary);
  }
}

ui = new UIManager(game, sceneCtrl, sound, mp, auth, {
  onAccountReady: (account, isNew) => enterAccount(account, isNew),
  onLogout: () => {
    recentEvents.length = 0;
    eventPending = false;
    sceneCtrl.photography?.exit();
    game.unloadForLogout();
    mp.disconnect();
    sceneCtrl.clearRemotePeers();
    const wasCloud=!!auth.currentAccount?.cloudKey;
    auth.logout();
    ui.forgetCloud();
    ui.showAuthScreen('login',{preferCloud:wasCloud});
  },
});

sceneCtrl.fair = new Frostfair(sceneCtrl, game, ui, mp, sound);
sceneCtrl.photography = photography(sceneCtrl);
const winter = winterMenu(sceneCtrl,game,ui,sound,mp);

sceneCtrl.spectate = spectate(sceneCtrl);
sceneCtrl.localPeerId = mp.peerId;
sceneCtrl.social = social(sceneCtrl,game,ui,mp);
journalPlus(game,ui);
const displayTick = displaySettings(sceneCtrl,ui);
ui.cloudSettings = cloudSaves(game,ui);
sceneCtrl.green = green(game,ui,sceneCtrl,mp);
const village = villageEvents(sceneCtrl,game,ui);
const estates = homes(game,ui,sceneCtrl,mp);
const island = islandSocial(game,ui,sceneCtrl,mp);
sceneCtrl.onWalk = () => {
  if (game.state.activeActivity || game.state.combat) {
    game.stopActivity();
    game.save();
  }
};

// Repeat a small event window so a dropped state packet doesn't lose an impact.
let eventSeq = 0, eventPending = false;
const recentEvents = [];
function recordEvent(kind, payload) {
  recentEvents.push({kind, seq: ++eventSeq, at: performance.now(), ...payload});
  if (recentEvents.length > 24) recentEvents.shift();
  eventPending = true;
}

// Cues also contain references to the account, scene objects and game.
function publicCue(cue) {
  if (!cue) return;
  const result = {};
  for (const key of ['type','instant','elapsed','duration','impact','buildingId','lot',
    'logId','bonfire','constId','obsId','building','plotIdx','cropId','plant','propId',
    'qty','play','seat','started','fair','flourish','ride','applied','npcId','recipeId',
    'fishId','oreId']) {
    if (['string','boolean','number'].includes(typeof cue[key])) result[key] = cue[key];
  }
  return result;
}

function buildLocalMpSnapshot() {
  const act = game.state.activeActivity;
  const cStats = game.getCombatStats();
  const maxHp = game.getPlayerMaxHp();
  const actName = act ? (SKILLS_META[act.type]?.name || act.type) : 'Idle';
  const pos = sceneCtrl.hero.root.position;
  const { cue, fair } = sceneCtrl;
  const now = performance.now();
  while (recentEvents.length && now - recentEvents[0].at > 2000) recentEvents.shift();
  const pose = publicCue(cue);
  const match = sceneCtrl.social?.snapshot();
  const playing = match && { dance:'Dance-off', grid:'Noughts and crosses', rps:'Rock paper scissors' }[match.kind];
  const mode = sceneCtrl.hero.mode;
  const duration = cue?.duration ?? act?.trees?.[0]?.duration ?? act?.duration ?? 2;

  return {
    name: mp.name,
    username: game.state.playerName || auth.currentAccount?.username || mp.name,
    accountRole: game.accountRole,
    isAdmin: Boolean(game.state.isAdmin) && game.isAdminAuthorized(),
    hp: game.state.playerHp,
    maxHp,
    combatLvl: cStats.combatLevel,
    match,
    cloudOwner: ui.cloudClient?.()?.owner,
    cloudSlot: ui.cloudClient?.()?.slot,
    home: estates.snapshot(),
    green: sceneCtrl.green.snapshot(),
    socialInfo: island.snapshot(),
    activity: playing || (cue?.fair ? "Frostfair" : actName),
    x: Number(pos.x.toFixed(2)),
    y: Number(pos.y.toFixed(2)),
    z: Number(pos.z.toFixed(2)),
    yaw: Number(sceneCtrl.hero.root.rotation.y.toFixed(2)),
    detail: peerDetail(sceneCtrl,game),
    mode: cue?.type || act?.type || 'idle',
    monsterId: !cue ? game.state.combat?.monsterId : undefined,
    buildingId: cue?.buildingId,
    productId: (act || cue) && !sceneCtrl.hero.isMoving ? sceneCtrl.handwork.product?.userData.itemId : undefined,
    moving: sceneCtrl.hero.isMoving,
    phase: sceneCtrl.hero.skillPhase,
    skillImpact: sceneCtrl.hero.skillImpact,
    heroMode: sceneCtrl.hero.mode,
    look: sceneCtrl.hero.lookTarget.toArray(),
    clock: sceneCtrl.elapsedTime,
    duration: mode === 'woodcutting' ? duration / Math.max(1, Math.round(duration / 2.2)) : duration,
    act: pose || act,
    cue: pose,
    combat: !cue ? game.state.combat : null,
    attackSpeed: cStats.attackSpeed,
    combatType: cStats.combatType,
    spell: game.state.activeSpell,
    events: recentEvents.map(({at, ...event}) => ({...event, age:(now-at)/1000})),
    play: cue?.play && !sceneCtrl.hero.isMoving && (!cue.fair||cue.started)
      ? {id:cue.play, p:cue.elapsed/cue.duration, seat:cue.seat, jump:cue.flourish,season:fair.season} : null,
    derby: fair.race?.end ? {end:fair.race.end,best:fair.race.best} : null,
    combatStyle: game.state.combatStyle,
    equipment: game.state.equipment,
    toolColors: {
      workTier: professions[mode] ? workTier(game.getSkillLevel(mode)) : 0,
      axe: game.getToolColor('axe'),
      pickaxe: game.getToolColor('pickaxe'),
    },
  };
}

function syncNameplateAndBroadcast(pushNetwork = false) {
  const snap = buildLocalMpSnapshot();
  sceneCtrl.syncLocalNameplate(snap);
  if (pushNetwork && !sceneCtrl.login) {
    mp.broadcastState(snap);
    eventPending = false;
  }
}

saveHealth(game);
const arrival = new URL(location.href);
const signupCode = arrival.searchParams.get('code');
const mailLink = new URLSearchParams(arrival.hash.slice(1));
if(mailLink.get('type')==='email_change' || mailLink.has('access_token')){
  arrival.hash='';
  history.replaceState(null,'',arrival);
}
const recovery = mailLink.get('recovery');
const signupHash = mailLink.get('signup');
const failedLink = mailLink.has('error');
const confirmedLink = signupCode || signupHash || recovery || failedLink;
if (failedLink || recovery || signupHash) { arrival.hash=''; mailLink.delete('recovery'); mailLink.delete('signup'); }
if (confirmedLink) {
  arrival.searchParams.delete('code');
  arrival.searchParams.delete('mail');
  history.replaceState(null,'',arrival);
}
let remembered;
try { if(!confirmedLink) remembered=ui.rememberedCloud(); } catch {}
const sessionAccount = !confirmedLink && !remembered && auth.restoreSession();
if (sessionAccount) {
  enterAccount(sessionAccount, false);
} else {
  sceneCtrl.syncState(game);
  syncNameplateAndBroadcast(false);
  ui.renderAll();
  let hasCloudLogin = false;
  try { hasCloudLogin = !!localStorage.getItem('isle-cloud-login'); } catch {}
  const hasLocalAccts = auth.hasAnyAccounts();
  const returning = confirmedLink || hasLocalAccts || hasCloudLogin;
  const preferCloud = !!confirmedLink || hasCloudLogin || !hasLocalAccts;
  ui.showAuthScreen(returning ? 'login' : 'register', { preferCloud });
  if (remembered) {
    const hint=document.getElementById('confirm-mail');
    hint.textContent='Returning to your island…';
    hint.classList.remove('hidden');
    ui.authBusy=true;
    ui.restoreCloud(remembered).then(account=>{
      ui.hideAuthScreen();
      enterAccount(account,false);
    }).catch(error=>{
      if(error.expired && ui.rememberedCloud()===remembered) ui.forgetCloud();
      hint.textContent=error.busy ? error.message : 'Please sign in again to continue.';
    }).finally(()=>{ui.authBusy=false});
  } else if (recovery) ui.showPasswordReset(recovery);
  else if (confirmedLink) {
    const hint = document.getElementById('confirm-mail');
    hint.textContent='Opening your cloud character…';
    ui.authBusy=true;
    (signupCode || signupHash ? ui.confirmSignup(signupCode,signupHash) : Promise.reject()).then(account=>{
      ui.hideAuthScreen();
      enterAccount(account,false);
      ui.showToast('Email confirmed. Cloud saves active.', 'info');
    }).catch(()=>{
      hint.textContent=failedLink || signupHash ? 'This link expired or was already used. Try signing in.' :
        'Sign in with your email and password to continue.';
    }).finally(()=>{ui.authBusy=false});
    hint.classList.remove('hidden');
  }
}

// Game events
for (const kind of ['action_complete', 'level_up', 'theft_failed', 'combat_hit',
  'enemy_defeated', 'skill_cue', 'mark_found']) {
  game.on(kind, payload => {
    if (kind === 'combat_hit') recordEvent(kind, {...payload, monsterId: game.state.combat?.monsterId});
    else if (kind === 'enemy_defeated') recordEvent(kind, {monsterId: payload.monster.id, gpEarned: payload.gpEarned});
    else if (kind === 'skill_cue') recordEvent(kind, {skill: payload});
    else if (kind === 'mark_found') recordEvent(kind, {id: payload});
    else if (kind === 'theft_failed') recordEvent(kind, {npcId: payload});
    else recordEvent(kind, payload);
  });
}
game.on('quest_progress', skill => {
  if (ui.activeModalKind === 'village') ui.refreshVillage?.(skill);
});

game.canWork = act => sceneCtrl.readyFor(act);
game.showingResult = act => sceneCtrl.handwork.finish?.skill === act.type;
game.on('state_changed', () => {
  sceneCtrl.syncState(game, true);
  syncNameplateAndBroadcast(true);
  ui.renderAll();
});

game.on('equipment_changed', () => {
  sound.play('equip');
  sceneCtrl.syncState(game);
  syncNameplateAndBroadcast(true);
});

game.on('bars_tick', () => {
  ui.updateLiveBars();
});

game.on('action_complete', (payload) => {
  sceneCtrl.onActionComplete(payload);
  chat.success(payload.skill);
  sound.play('skill', { mode: payload.skill, ...payload });
});

game.on('skill_pose', pose => sceneCtrl.preview(pose,game));
sceneCtrl.onStroke = kind => {
  game.state.animalBoostUntil = Date.now()+1800000;
  game.save();
  ui.showToast('The '+kind+' nuzzles your hand · +10% XP for 30 minutes', 'levelup');
  sound.play('skill',{mode:'prayer'});
};
game.on('skill_cue', mode => {
  chat.success(mode);
  sound.play('skill', {mode});
  if (ui.currentView===mode) ui.renderPanel();
});

game.on('theft_failed', () => sceneCtrl.world.rituals.theft(false));
game.on('mark_found', id => sceneCtrl.workLife.celebrate('mark', id));
game.on('rock_depleted', () => sceneCtrl.world.syncMiningRocks(game.state.miningRocks));
game.on('rock_respawned', () => sceneCtrl.world.syncMiningRocks(game.state.miningRocks));

game.on('combat_hit', (payload) => {
  sceneCtrl.onCombatHit(payload);
  sound.combatCue('hit', sceneCtrl, payload);
  syncNameplateAndBroadcast(true);
});

game.on('player_healed', () => {
  sound.play('heal');
  syncNameplateAndBroadcast(true);
});

game.on('enemy_defeated', (payload) => {
  sceneCtrl.onEnemyDefeated(payload);
  chat.success('combat');
  sound.play('monsterDeath', payload);
  sound.play('victory');
});

game.on('level_up', (event) => {
  const skillName = SKILLS_META[event.skillId]?.name || event.skillId;
  ui.pushOsrsMessage({
    channel: 'game',
    text: `Congratulations, you just advanced a ${skillName} level! You are now level ${event.level}.`,
  });
  sceneCtrl.afterImpact(event.skillId, () => {
    sceneCtrl.onLevelUp(event);
    sound.play('level');
  });
  syncNameplateAndBroadcast(true);
});

game.on('toast', (payload) => {
  sceneCtrl.afterImpact(payload.skill, () => {
    ui.showToast(payload.text, payload.kind);
    if (payload.kind === 'gp') sound.play('buy');
    if (payload.kind === 'warn') sound.play(payload.cue || 'error');
  });
});

// Multiplayer events
let peersDirty = false, peersRefresh = 0;
mp.on('peer_update', (peer) => {
  sceneCtrl.syncRemotePeer(peer);
  peersDirty = true;
});

mp.on('peer_left', (peerId) => {
  sceneCtrl.removeRemotePeer(peerId);
  ui.handlePeerLeft(peerId);
  ui.renderNav();
  if (ui.currentView === 'multiplayer') ui.updateMultiplayerLists();
});

mp.on('direct_message', (msg) => {
  if (msg.type === 'green_challenge' || msg.type === 'home_visit' || msg.type === 'island_club' || msg.type === 'winter_snowball' || msg.type === 'isle_social') return;
  ui.handleDirectMessage(msg);
});

mp.on('status_changed', () => {
  syncNameplateAndBroadcast(true);
  ui.renderNav();
  if (ui.currentView === 'multiplayer') {
    const typing =
      document.activeElement &&
      ui.panelBodyEl.contains(document.activeElement) &&
      document.activeElement.tagName === 'INPUT';
    if (typing) ui.updateMultiplayerLists();
    else ui.renderMultiplayer();
  }
});

mp.on('chat_pending',()=>ui.showToast('Chat offline. Retrying delivery for 12 seconds.', 'info'));
mp.on('chat_message', (msg) => {
  sceneCtrl.showPeerChat(msg.id, msg.text, msg.isSelf);
  ui.pushOsrsMessage({
    channel: 'public',
    name: msg.name,
    text: msg.text,
    isAdmin: msg.isAdmin,
    isSelf: msg.isSelf,
  });
  if (ui.currentView === 'multiplayer') {
    ui.updateMultiplayerLists();
  }
});

document.addEventListener('visibilitychange', async () => {
  if (document.hidden) {
    hiddenAt = Date.now();
    game.save();
  } else if (hiddenAt) {
    const since=hiddenAt;
    const current=await ui.checkPlaySession();
    if(document.hidden || hiddenAt!==since)return;
    const seconds = (Date.now() - since) / 1000;
    hiddenAt = 0;
    lastTime = performance.now();
    if (current && !sceneCtrl.login && seconds > 0) {
      const summary = game.tick(seconds);
      if (summary?.elapsedSec >= 15) ui.showToast('While away · +' + summary.xp + ' XP · +' + summary.taxes + ' township GP', 'info');
    }
  }
});
window.addEventListener('beforeunload', () => { if (!hiddenAt) game.save(); });

let lastTime = performance.now(), hiddenAt = document.hidden ? Date.now() : 0;
let mpBroadcastAccum = 0, lastBoost = -1;

function animate(now) {
  requestAnimationFrame(animate);
  if (hiddenAt) return;
  const elapsed = sceneCtrl.rendered ? Math.max(0, (now - lastTime) / 1000) : 0;
  let dt = elapsed;
  lastTime = now;

  if (!sceneCtrl.login && !ui.savingLogout) {
    game.tick(dt);
  }
  dt = Math.min(.1,dt);
  const remaining=Math.max(0,Math.ceil((game.state.animalBoostUntil-Date.now())/1000));
  if(remaining!==lastBoost){
    lastBoost=remaining;
    const badge=document.getElementById('pet-boost');
    badge.hidden=!remaining;
    badge.textContent='+10% XP · '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
  }
  sceneCtrl.showTitle(!document.getElementById('auth-overlay').classList.contains('hidden'));
  winter.update();
  estates.update(dt);
  island.update(dt);
  sceneCtrl.update(dt);
  displayTick(elapsed);
  village.update(dt);
  sceneCtrl.green.update(dt);
  ui.updateCabin(dt);
  sound.update(sceneCtrl, ui.currentView);

  if (peersDirty && ui.currentView === 'multiplayer' && now >= peersRefresh) {
    peersDirty = false;
    peersRefresh = now + 500;
    ui.updateMultiplayerLists();
  }
  mpBroadcastAccum += dt;
  if (eventPending || mpBroadcastAccum >= (sceneCtrl.hero.isMoving ? 0.08 : 0.18)) {
    mpBroadcastAccum = 0;
    syncNameplateAndBroadcast(true);
  }
}

requestAnimationFrame(animate);
