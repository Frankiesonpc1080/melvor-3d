import { SKILLS_META } from './data/gameData.js';
import { GameState } from './state/gameState.js';
import { AuthManager } from './state/authManager.js';
import { SceneController } from './scene/SceneController.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { UIManager } from './ui/UIManager.js';
import { MultiplayerClient } from './net/MultiplayerClient.js';

const game = new GameState();
const auth = new AuthManager();
const sound = new SoundEngine();
const mp = new MultiplayerClient();

const canvas = document.getElementById('scene-canvas');
const tooltipEl = document.getElementById('world-tooltip');

let ui = null;

const sceneCtrl = new SceneController(canvas, tooltipEl, (meta) => {
  if (!meta) return;
  if (meta.kind === 'player') {
    ui.openPlayerActionModal(meta.peerId);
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

function enterAccount(account, isNew = false) {
  const offlineSummary = game.loadForAccount(account, auth.getSaveKey(account.usernameLower));
  mp.setName(game.state.playerName || account.username);
  sceneCtrl.syncState(game);
  syncNameplateAndBroadcast(true);
  ui.setView('overview', true);
  if (isNew) {
    ui.showToast(`Welcome to Melvor Isle, ${account.username}! (${game.getDifficultyConfig().short})`, 'levelup');
  } else if (offlineSummary) {
    ui.openOfflineModal(offlineSummary);
  }
}

ui = new UIManager(game, sceneCtrl, sound, mp, auth, {
  onAccountReady: (account, isNew) => enterAccount(account, isNew),
  onLogout: () => {
    game.unloadForLogout();
    auth.logout();
    ui.showAuthScreen('login');
  },
});

function buildLocalMpSnapshot() {
  const act = game.state.activeActivity;
  const cStats = game.getCombatStats();
  const maxHp = game.getPlayerMaxHp();
  const actName = act ? (SKILLS_META[act.type]?.name || act.type) : 'Idle';
  const pos = sceneCtrl.hero.root.position;

  return {
    name: mp.name,
    username: auth.currentAccount?.username || game.state.playerName || mp.name,
    accountRole: game.accountRole,
    isAdmin: Boolean(game.state.isAdmin) && game.isAdminAuthorized(),
    hp: game.state.playerHp,
    maxHp,
    combatLvl: cStats.combatLevel,
    activity: actName,
    x: Number(pos.x.toFixed(2)),
    y: Number(pos.y.toFixed(2)),
    z: Number(pos.z.toFixed(2)),
    yaw: Number(sceneCtrl.hero.root.rotation.y.toFixed(2)),
    mode: act?.type || 'idle',
    combatStyle: game.state.combatStyle,
    equipment: game.state.equipment,
    toolColors: {
      axe: game.getToolColor('axe'),
      pickaxe: game.getToolColor('pickaxe'),
    },
  };
}

function syncNameplateAndBroadcast(pushNetwork = false) {
  const snap = buildLocalMpSnapshot();
  sceneCtrl.syncLocalNameplate(snap);
  if (pushNetwork) mp.broadcastState(snap);
}

const sessionAccount = auth.restoreSession();
if (sessionAccount) {
  enterAccount(sessionAccount, false);
} else {
  sceneCtrl.syncState(game);
  syncNameplateAndBroadcast(false);
  ui.renderAll();
  ui.showAuthScreen(auth.hasAnyAccounts() ? 'login' : 'register');
}

// Game events

game.on('state_changed', () => {
  sceneCtrl.syncState(game);
  syncNameplateAndBroadcast(true);
  ui.renderAll();
});

game.on('equipment_changed', () => {
  sceneCtrl.syncState(game);
  syncNameplateAndBroadcast(true);
});

game.on('bars_tick', () => {
  ui.updateLiveBars();
});

game.on('action_complete', (payload) => {
  sceneCtrl.onActionComplete(payload);
  if (payload.skill === 'woodcutting') sound.playChop();
  else if (payload.skill === 'mining') sound.playMine();
  else if (payload.skill === 'fishing') sound.playFish();
  else if (payload.skill === 'cooking' || payload.skill === 'firemaking') sound.playCook();
  else if (payload.skill === 'smithing' || payload.skill === 'crafting' || payload.skill === 'fletching') sound.playSmith();
  else if (payload.skill === 'thieving' || payload.skill === 'agility') sound.playCoin();
  else sound.playFish();
});

game.on('rock_depleted', () => sceneCtrl.world.syncMiningRocks(game.state.miningRocks));
game.on('rock_respawned', () => sceneCtrl.world.syncMiningRocks(game.state.miningRocks));

game.on('combat_hit', (payload) => {
  sceneCtrl.onCombatHit(payload);
  sound.playHit(payload.combatType ?? sceneCtrl.enemy.monster?.attackStyle, payload.damage > 0);
  syncNameplateAndBroadcast(true);
});

game.on('player_healed', () => {
  syncNameplateAndBroadcast(true);
});

game.on('enemy_defeated', (payload) => {
  sceneCtrl.onEnemyDefeated(payload);
  sound.playCoin();
});

game.on('level_up', () => {
  sceneCtrl.onLevelUp();
  sound.playLevelUp();
  syncNameplateAndBroadcast(true);
});

game.on('toast', (payload) => {
  ui.showToast(payload.text, payload.kind);
  if (payload.kind === 'gp') sound.playCoin();
});

// Multiplayer events
mp.on('peer_update', (peer) => {
  sceneCtrl.syncRemotePeer(peer);
  if (ui.currentView === 'multiplayer') ui.updateMultiplayerLists();
});

mp.on('peer_left', (peerId) => {
  sceneCtrl.removeRemotePeer(peerId);
  ui.handlePeerLeft(peerId);
  ui.renderNav();
  if (ui.currentView === 'multiplayer') ui.updateMultiplayerLists();
});

mp.on('direct_message', (msg) => {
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

mp.on('chat_message', (msg) => {
  sceneCtrl.showPeerChat(msg.id, msg.text, msg.isSelf);
  if (ui.currentView === 'multiplayer') {
    ui.updateMultiplayerLists();
  } else if (!msg.isSelf) {
    ui.showToast(`${msg.name}: ${msg.text}`, 'info');
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') game.save();
});
window.addEventListener('beforeunload', () => game.save());

let lastTime = performance.now();
let mpBroadcastAccum = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  game.tick(dt);
  sceneCtrl.update(dt);

  mpBroadcastAccum += dt;
  if (mpBroadcastAccum >= 0.18) {
    mpBroadcastAccum = 0;
    syncNameplateAndBroadcast(true);
  }
}

requestAnimationFrame(animate);
