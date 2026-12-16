import { cloudPair, prepareCloudTrade, cancelCloudTrade, pollCloudTrade } from './CloudTrade.js';
import { reserve, commit, settle, hasReceipt } from './TradeLedger.js';
import { Turntable, inspect, itemButton, celebrateFinds } from './Turntable.js';
import { openCabin, holidayPrize, updateCompanion } from './Cabin.js';
import { milestones, professions, workTier } from '../data/workLevels.js';
import { districtName } from '../scene/TownPlan.js';
import { openVillage } from './VillagePanel.js';
import {
  ADMIN_ALLOWED_NAMES,
  AGILITY_OBSTACLES,
  ASTROLOGY_CONSTELLATIONS,
  COMBAT_AREAS,
  COOKING_RECIPES,
  CRAFTING_RECIPES,
  DIFFICULTY_MODES,
  DUNGEONS,
  FARMING_CROPS,
  FIREMAKING_LOGS,
  FISH_LIST,
  FLETCHING_RECIPES,
  HERBLORE_POTIONS,
  ITEMS,
  MINING_ORES,
  MONSTERS,
  PRAYERS,
  RUNECRAFTING_RECIPES,
  SHOP_UPGRADES,
  SKILLS_META,
  SLAYER_AREAS,
  SMITHING_RECIPES,
  SPELLS,
  SUMMONING_FAMILIARS,
  THIEVING_NPCS,
  TOWNSHIP_BUILDINGS,
  TREES,
} from '../data/gameData.js';
import { openGallery } from './Gallery.js';
import { itemIconHtml, monsterIcon, osrsSkillIcon, svgIcon, tradeIcon } from './IconRenderer.js';

export class UIManager {
  constructor(game, sceneCtrl, sound, mp = null, auth = null, hooks = {}) {
    this.game = game;
    this.sceneCtrl = sceneCtrl;
    this.sound = sound;
    this.mp = mp;
    this.auth = auth;
    this.hooks = hooks;

    this.currentView = 'overview';
    document.body.dataset.view = 'overview';
    this.combatTab = 'areas'; // areas | slayer | dungeons | spells | prayers
    this.selectedAreaId = COMBAT_AREAS[0]?.id || 'farmlands';
    this.selectedSlayerAreaId = SLAYER_AREAS[0]?.id || 'penumbra';
    this.shopSubTab = 'tools';
    this.bankFilter = 'all';
    this.panelSearch = '';
    this.agilitySlotIdx = 0;
    this.welcomeDiff = 'medium';
    this.adminSubTab = 'stats';
    this.adminGearSlot = 'all';
    this.adminSpawnQty = 100;
    if (mp) setInterval(() => this.retryTrade(), 1800);
    this.tradeSession = null;
    this.incomingTrade = null;
    this.activeModalKind = null;
    this.osrsChatTab = 'all';
    this.osrsChatCollapsed = false;
    this.osrsChatFeed = [];

    this.navEl = document.getElementById('skill-nav');
    this.panelHeaderEl = document.getElementById('panel-header');
    this.panelBodyEl = document.getElementById('panel-body');
    this.gpEl = document.getElementById('sidebar-gp');
    this.totalLvlEl = document.getElementById('sidebar-total-lvl');
    this.scEl = document.getElementById('sidebar-sc');
    this.ppEl = document.getElementById('sidebar-pp');

    this.pillIconEl = document.getElementById('pill-icon');
    this.pillTitleEl = document.getElementById('pill-title');
    this.pillSubEl = document.getElementById('pill-subtitle');
    this.pillBarEl = document.getElementById('pill-bar-fill');
    this.pillMetaEl = document.getElementById('pill-meta');
    this.pillStopBtn = document.getElementById('pill-stop-btn');

    this.toastEl = document.getElementById('toast-container');
    this.modalOverlayEl = document.getElementById('modal-overlay');
    this.modalCardEl = document.getElementById('modal-card');
    this.brandSubEl = document.getElementById('brand-sub');
    this.adminBtnEl = document.getElementById('btn-admin-toggle');
    this.authOverlayEl = document.getElementById('auth-overlay');
    this.authErrorEl = document.getElementById('auth-error');
    this.authTabLoginEl = document.getElementById('auth-tab-login');
    this.authTabRegEl = document.getElementById('auth-tab-register');
    this.authLoginFormEl = document.getElementById('auth-login-form');
    this.authRegFormEl = document.getElementById('auth-register-form');
    this.loginUserEl = document.getElementById('login-username');
    this.loginPassEl = document.getElementById('login-password');
    this.regUserEl = document.getElementById('reg-username');
    this.regPassEl = document.getElementById('reg-password');
    this.regPass2El = document.getElementById('reg-password2');
    this.osrsChatEl = document.getElementById('osrs-chat');
    this.osrsMsgsEl = document.getElementById('osrs-chat-messages');
    this.osrsPromptEl = document.getElementById('osrs-chat-prompt');
    this.osrsFormEl = document.getElementById('osrs-chat-form');
    this.osrsInputEl = document.getElementById('osrs-chat-input');
    this.osrsTabsEl = document.getElementById('osrs-chat-tabs');
    this.osrsToggleEl = document.getElementById('osrs-chat-toggle');
    this.hoveredSkillId = null;
    this.skillTipEl = document.createElement('div');
    this.skillTipEl.id = 'skill-hover-tip';
    this.skillTipEl.className = 'skill-hover-tip hidden';
    this.skillTipEl.setAttribute('role', 'tooltip');
    (document.getElementById('app') || document.body).appendChild(this.skillTipEl);

    this.navFilter = document.getElementById('nav-filter');
    celebrateFinds(this);
    this.injectChromeIcons();
    this.bindStaticEvents();
    this.renderAll();
  }

  injectChromeIcons() {
    document.getElementById('ico-gp').innerHTML = svgIcon('coin', '#fbbf24', 14);
    document.getElementById('ico-ttl').innerHTML = svgIcon('star', '#38bdf8', 14);
    document.getElementById('ico-sc').innerHTML = svgIcon('slayerCoin', '#22c55e', 14);
    document.getElementById('ico-pp').innerHTML = svgIcon('prayer', '#fde047', 14);
    this.refreshSoundButtons();
    document.getElementById('btn-camera-reset').innerHTML = svgIcon('camera', '#f1f5f9', 16);
    document.getElementById('btn-save-now').innerHTML = svgIcon('save', '#f1f5f9', 16);
    document.getElementById('btn-settings').innerHTML = svgIcon('settings', '#f1f5f9', 16);
  }

  bindStaticEvents() {
    this.pillStopBtn.addEventListener('click', () => this.game.stopActivity());

    const menu = document.getElementById('menu-toggle');
    const narrow = window.matchMedia('(max-width: 920px)');
    const toggleMenu = open => {
      document.body.classList.toggle('menu-open', open);
      menu.setAttribute('aria-expanded', String(open));
      document.getElementById('sidebar').inert = narrow.matches && !open;
    };
    toggleMenu(false);
    menu.onclick = () => toggleMenu(!document.body.classList.contains('menu-open'));
    document.getElementById('menu-shade').onclick = () => toggleMenu(false);
    narrow.addEventListener('change', () => toggleMenu(false));
    document.addEventListener('keydown', e => {
      if (e.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (this.modalOverlayEl.classList.contains('hidden')) {
        if (e.key === 'Escape') toggleMenu(false);
        return;
      }
      if (e.key === 'Escape') {
        if (!['trade','trade-invite'].includes(this.activeModalKind)) this.closeModal();
      } else if (e.key === 'Tab') {
        const controls = [...this.modalCardEl.querySelectorAll('button, input, select, textarea, summary, a[href], [tabindex]')]
          .filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length);
        const first = controls[0], last = controls.at(-1);
        if (!controls.includes(document.activeElement) || document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first)?.focus();
        }
      }
    });
    if (narrow.matches) {
      document.body.classList.add('panel-collapsed');
      document.getElementById('panel-collapse-btn').textContent = '‹';
    }
    document.getElementById('panel-collapse-btn').addEventListener('click', (e) => {
      const collapsed = document.body.classList.toggle('panel-collapsed');
      e.currentTarget.textContent = collapsed ? '‹' : '›';
      setTimeout(() => this.sceneCtrl.updateViewOffset(), 40);
    });

    document.getElementById('btn-sound').addEventListener('click', () => this.toggleSound());

    document.getElementById('btn-camera-reset').addEventListener('click', () => {
      if (this.sceneCtrl.characterLock) {
        this.sceneCtrl.setCharacterLock(false, { flyOverview: true });
        return;
      }
      this.sceneCtrl.setFollow(!this.sceneCtrl.following);
      if (!this.sceneCtrl.following) this.sceneCtrl.flyToPreset('overview');
    });

    const charLockBtn = document.getElementById('btn-char-lock');
    if (charLockBtn) {
      this.sceneCtrl.syncCharacterLockUI();
      charLockBtn.addEventListener('click', () => {
        const locked = this.sceneCtrl.setCharacterLock(!this.sceneCtrl.characterLock);
        this.showToast(
          locked ? 'Character Lock ON — Camera follows WASD' : 'Character Lock OFF — Free camera',
          'info'
        );
      });
    }

    if (this.osrsFormEl && this.osrsInputEl) {
      const blurToCanvas = () => {
        this.osrsInputEl.blur();
        this.sceneCtrl.canvas?.focus?.({ preventScroll: true });
      };
      const sendOsrsChat = () => {
        const text = this.osrsInputEl.value.trim();
        if (text && this.mp) {
          this.mp.sendChat(text, this.game.isAdminAuthorized());
        }
        this.osrsInputEl.value = '';
        blurToCanvas();
      };
      this.osrsFormEl.addEventListener('submit', (e) => {
        e.preventDefault();
        sendOsrsChat();
      });
      this.osrsInputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          sendOsrsChat();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          blurToCanvas();
        }
      });
    }

    const chatLayout = window.matchMedia('(max-width: 920px)');
    const restoreChat = () => {
      let preference;
      try { preference = localStorage.getItem('isle-chat-hidden'); } catch {}
      this.setOsrsChatCollapsed(preference == null ? chatLayout.matches : preference === 'yes');
    };
    restoreChat();
    chatLayout.addEventListener('change', restoreChat);
    if (this.osrsTabsEl) {
      this.osrsTabsEl.addEventListener('click', (e) => {
        const toggleBtn = e.target.closest('#osrs-chat-toggle');
        if (toggleBtn) {
          this.setOsrsChatCollapsed(!this.osrsChatCollapsed);
          try { localStorage.setItem('isle-chat-hidden', this.osrsChatCollapsed ? 'yes' : 'no'); } catch {}
          return;
        }
        const tabBtn = e.target.closest('[data-osrs-tab]');
        if (!tabBtn) return;
        this.osrsChatTab = tabBtn.dataset.osrsTab;
        if (this.osrsChatCollapsed) this.setOsrsChatCollapsed(false);
        this.renderOsrsChat();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.ctrlKey || e.altKey || e.metaKey) return;
      if (document.querySelector('#auth-overlay:not(.hidden),#modal-overlay:not(.hidden)')) return;
      const active = document.activeElement;
      if (active && (active.matches('input,textarea,select,button,a,[contenteditable]') || active.closest('button,a'))) return;
      if (!this.osrsInputEl) return;
      e.preventDefault();
      if (this.osrsChatCollapsed) this.setOsrsChatCollapsed(false);
      this.osrsInputEl.focus();
    });

    document.getElementById('btn-save-now').addEventListener('click', () => {
      this.saveNow();
    });

    document.getElementById('btn-settings').addEventListener('click', () => this.openSettingsModal());
    document.getElementById('btn-logout').addEventListener('click', async e => {
      const button=e.currentTarget;
      button.disabled=true;
      this.savingLogout=true;
      try {
        if(this.finishCloudSession && !await this.finishCloudSession())return;
      } finally { this.savingLogout=false; button.disabled=false; }
      toggleMenu(false);
      this.navFilter.value = '';
      this.filterNav();
      if (this.hooks.onLogout) this.hooks.onLogout();
    });
    document.getElementById('btn-reset-account').addEventListener('click', () => this.openResetConfirmModal());
    this.adminBtnEl.addEventListener('click', () => {
      const enabled = this.game.toggleAdmin();
      if (enabled) {
        this.panelSearch = '';
        this.setView('admin', false);
      } else if (this.currentView === 'admin') {
        this.setView('overview', false);
      }
    });

    this.authTabLoginEl.addEventListener('click', () => this.setAuthTab('login'));
    this.authTabRegEl.addEventListener('click', () => this.setAuthTab('register'));

    document.getElementById('welcome-diff-grid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-diff]');
      if (!card) return;
      this.welcomeDiff = card.dataset.diff;
      this.syncPaceButtons();
    });

    this.localOnly = document.getElementById('local-only');
    document.getElementById('forgot-password').onclick=()=>this.requestAccountMail(true);
    document.getElementById('resend-confirmation').onclick=()=>this.requestAccountMail(false);
    this.localOnly.onchange = () => {
      document.getElementById('mail-actions').classList.toggle('hidden',this.localOnly.checked);
      const local = this.localOnly.checked;
      this.loginUserEl.disabled=!local;
      this.loginUserEl.parentElement.classList.toggle('hidden',!local);
      document.getElementById('remember-label').classList.toggle('hidden',local);
      for (const id of ['reg-email','cloud-email']) {
        const input = document.getElementById(id);
        input.disabled = local;
        input.required = !local;
        input.parentElement.classList.toggle('hidden',local);
      }
      this.regPassEl.placeholder = local ? '4+ characters' : '8+ characters';
      document.getElementById('btn-auth-register').textContent = local ? 'Create character & play' : 'Create cloud character';
      document.getElementById('btn-auth-login').textContent = local ? 'Return to the isle' : 'Sign in to cloud';
      document.getElementById('confirm-mail').classList.add('hidden');
      this.authErrorEl.classList.add('hidden');
    };
    this.authLoginFormEl.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submitLogin();
    });
    this.authRegFormEl.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submitRegister();
    });
    [
      this.loginUserEl,
      this.loginPassEl,
      this.regUserEl,
      this.regPassEl,
      this.regPass2El,
      document.getElementById('reg-email'),
      document.getElementById('cloud-email'),
    ].filter(Boolean).forEach((el) => {
      el.addEventListener('input', () => this.authErrorEl.classList.add('hidden'));
    });

    this.modalOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.modalOverlayEl && this.activeModalKind !== 'trade' && this.activeModalKind !== 'trade-invite') {
        this.closeModal();
      }
    });

    this.navFilter.addEventListener('input', () => this.filterNav());
    this.navFilter.addEventListener('keydown', e => {
      if (e.key === 'Enter' && this.navFilter.value.trim()) {
        this.navEl.querySelector('[data-nav]:not([hidden])')?.click();
      }
      if (e.key === 'Escape' && this.navFilter.value) {
        e.stopPropagation();
        this.navFilter.value = '';
        this.filterNav();
      }
    });
    this.navEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nav]');
      if (!btn) return;
      const navId = btn.dataset.nav;
      if (this.navFilter.value) {
        this.navFilter.value = '';
        this.filterNav();
        this.navFilter.blur();
      }
      this.panelSearch = '';
      toggleMenu(false);
      if (navId === 'quests') {
        openVillage(this,null,true);
        return;
      }
      if (navId === 'village') {
        this.openVillage();
        return;
      }
      if (['attack', 'strength', 'defence', 'ranged', 'magic'].includes(navId)) {
        this.game.setCombatStyle(navId);
        this.setView('combat');
        return;
      }
      if (navId === 'hitpoints') {
        this.setView('combat');
        return;
      }
      if (navId === 'slayer') {
        this.combatTab = 'slayer';
        this.setView('combat');
        return;
      }
      this.setView(navId);
    });

    this.navEl.addEventListener('pointerover', (e) => {
      const tile = e.target.closest('.osrs-skill-tile[data-nav]');
      if (!tile) return;
      this.hoveredSkillId = tile.dataset.nav;
      this.showSkillTooltip(tile);
    });
    this.navEl.addEventListener('pointerout', (e) => {
      if (!e.target.closest('.osrs-skill-tile')) return;
      if (!e.relatedTarget?.closest?.('.osrs-skill-tile')) {
        this.hideSkillTooltip();
      }
    });
    this.navEl.addEventListener('pointerleave', () => this.hideSkillTooltip());
    this.navEl.addEventListener('scroll', () => this.hideSkillTooltip(), { passive: true });

    this.panelBodyEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const d = btn.dataset;
      switch (d.action) {
        case 'journal-plus': this.openJournalPlus(); break;
        case 'green': this.sceneCtrl.green.open(); break;
        case 'cabin': this.openCabin(d.id); break;
        case 'inspect': inspect(this, d.id); break;
        case 'goto': this.panelSearch = ''; this.setView(d.id); break;
        case 'wc': this.game.startWoodcutting(d.id); break;
        case 'mine': this.game.startMining(d.id); break;
        case 'fish': this.game.startFishing(d.id); break;
        case 'fm': this.game.startFiremaking(d.id); break;
        case 'bonfire': this.game.lightBonfire(d.id); break;
        case 'cook': this.game.startCooking(d.id); break;
        case 'artisan': this.game.startArtisan(d.skill, d.id); break;
        case 'thief': this.game.startThieving(d.id); break;
        case 'astro': this.game.startAstrology(d.id); break;
        case 'astro-mod': this.game.upgradeAstrologyMod(d.id, d.kind); break;
        case 'plant': this.game.plantCrop(Number(d.slot), d.id); break;
        case 'harvest': this.game.harvestPlot(Number(d.slot)); break;
        case 'agi-slot': this.agilitySlotIdx = Number(d.slot); this.renderPanel(); break;
        case 'agi-build': this.game.buildAgilityObstacle(this.agilitySlotIdx, d.id); break;
        case 'agi-run': this.game.startAgilityCourse(); break;
        case 'town-map': this.sceneCtrl.town.overview(); this.renderTownship(); break;
        case 'town-locate': this.sceneCtrl.town.find(d.id); this.renderTownship(); break;
        case 'town-build': this.game.buildTownBuilding(d.id); break;
        case 'town-tax': this.game.collectTownTaxes(); break;
        case 'pool-up': this.game.spendMasteryPool(d.skill, d.id); break;
        case 'combat-tab': this.combatTab = d.tab; this.panelSearch = ''; this.renderPanel(); break;
        case 'select-area': this.selectedAreaId = d.id; this.renderPanel(); break;
        case 'select-slayer': this.selectedSlayerAreaId = d.id; this.renderPanel(); break;
        case 'fight': this.game.startCombat(d.id); break;
        case 'dungeon': this.game.startDungeon(d.id); break;
        case 'roll-slayer': this.game.rollSlayerTask(d.tier); break;
        case 'toggle-autoslayer': this.game.state.autoSlayer = !this.game.state.autoSlayer; this.renderPanel(); break;
        case 'toggle-prayer': this.game.togglePrayer(d.id); break;
        case 'set-spell': this.game.setActiveSpell(d.id); break;
        case 'stop': this.game.stopActivity(); break;
        case 'style': this.game.setCombatStyle(d.id); break;
        case 'eat': this.game.eatFood(d.id || undefined); break;
        case 'equip': this.game.equipItem(d.id); break;
        case 'unequip': this.game.unequipSlot(d.slot); break;
        case 'bury': this.game.buryBones(d.id, Number(d.qty)); break;
        case 'open-chest': this.game.openChest(d.id, Number(d.qty)); break;
        case 'drink': this.game.drinkPotion(d.id); break;
        case 'familiar': this.game.equipFamiliar(d.id); break;
        case 'sell': this.game.sellItem(d.id, Number(d.qty)); break;
        case 'gallery': openGallery(); break;
        case 'bank-filter': this.bankFilter = d.tab; this.renderPanel(); break;
        case 'shop-tab': this.shopSubTab = d.tab; this.renderPanel(); break;
        case 'buy-upgrade': this.game.buyUpgrade(d.category, Number(d.tier)); break;
        case 'buy-mat': this.game.buyMaterialPack(d.id); break;
        case 'buy-slayer': this.game.buySlayerItem(d.id); break;
        case 'buy-multitree': this.game.buyMultiTree(); break;
        case 'buy-bank': this.game.buyBankSlots(); break;
        case 'mp-set-name': {
          const inp = document.getElementById('mp-name-input');
          if (inp && this.mp) {
            this.mp.setName(inp.value);
            this.game.setPlayerName(this.mp.name);
            this.showToast(`Name updated to ${this.mp.name}!`, 'info');
          }
          break;
        }
        case 'mp-join-room': {
          const inp = document.getElementById('mp-room-input');
          if (inp && this.mp) {
            this.sceneCtrl.clearRemotePeers();
            this.mp.setRoom(inp.value);
            this.showToast(`Joined island room: ${this.mp.room}`, 'info');
            this.renderPanel();
          }
          break;
        }
        case 'mp-copy-invite': {
          if (!this.mp) break;
          const url = this.mp.getInviteUrl();
          if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(url).then(
              () => this.showToast('Invite link copied!', 'info'),
              () => this.showToast(url, 'info')
            );
          } else {
            this.showToast(url, 'info');
          }
          break;
        }
        case 'mp-locate': {
          this.sceneCtrl.flyToPeer(d.id);
          break;
        }
        case 'mp-interact': {
          this.openPlayerActionModal(d.id);
          break;
        }
        case 'mp-send-chat': {
          const inp = document.getElementById('mp-chat-input');
          if (inp && this.mp && inp.value.trim()) {
            this.mp.sendChat(inp.value, this.game.isAdminAuthorized());
            inp.value = '';
            this.updateMultiplayerLists();
          }
          break;
        }
        case 'admin-tab': this.adminSubTab = d.tab; this.panelSearch = ''; this.renderPanel(); break;
        case 'admin-slot': this.adminGearSlot = d.slot; this.renderPanel(); break;
        case 'admin-qty': this.adminSpawnQty = Number(d.qty) || 1; this.renderPanel(); break;
        case 'admin-max-all': this.game.adminMaxAllSkills(Number(d.lvl) || 99); break;
        case 'admin-reset-stats': this.game.adminResetAllStats(Number(d.hp) || 1); break;
        case 'admin-heal': {
          this.game.state.playerHp = this.game.getPlayerMaxHp();
          this.game.save();
          this.game.emit('state_changed');
          this.showToast('Hero healed to full HP!', 'info');
          break;
        }
        case 'admin-add-cur': this.game.adminAddCurrency(d.key, Number(d.val)); break;
        case 'admin-set-cur': {
          const inp = document.getElementById(`admin-cur-${d.key}`);
          if (inp) this.game.adminSetCurrency(d.key, inp.value);
          break;
        }
        case 'admin-unlock-upgrades': this.game.adminUnlockAllUpgrades(); break;
        case 'admin-set-skill': {
          if (d.lvl) {
            this.game.adminSetSkillLevel(d.skill, Number(d.lvl));
          } else {
            const inp = document.getElementById(`admin-lvl-${d.skill}`);
            if (inp) this.game.adminSetSkillLevel(d.skill, inp.value);
          }
          break;
        }
        case 'admin-spawn': this.game.adminSpawnItem(d.id, Number(d.qty) || this.adminSpawnQty, false); break;
        case 'admin-equip': this.game.adminSpawnItem(d.id, 1, true); break;
      }
    });

    this.panelBodyEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      if (e.target.id === 'mp-chat-input' && this.mp && e.target.value.trim()) {
        this.mp.sendChat(e.target.value, this.game.isAdminAuthorized());
        e.target.value = '';
        this.updateMultiplayerLists();
      } else if (e.target.id === 'mp-name-input' && this.mp) {
        this.mp.setName(e.target.value);
        this.game.setPlayerName(this.mp.name);
        this.showToast(`Name updated to ${this.mp.name}!`, 'info');
      } else if (e.target.id === 'mp-room-input' && this.mp) {
        this.sceneCtrl.clearRemotePeers();
        this.mp.setRoom(e.target.value);
        this.showToast(`Joined island room: ${this.mp.room}`, 'info');
        this.renderPanel();
      }
    });

    this.panelBodyEl.addEventListener('input', (e) => {
      if (e.target.id === 'panel-search-input') {
        const cursor = e.target.selectionStart;
        this.panelSearch = e.target.value;
        this.renderPanel();
        this.panelBodyEl.scrollTop = 0;
        const inp = document.getElementById('panel-search-input');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(cursor, cursor);
        }
      }
    });

    this.panelBodyEl.addEventListener('change', (e) => {
      if (e.target.id === 'town-district') {
        this.sceneCtrl.town.district(Number(e.target.value));
        this.renderTownship();
      }
      if (e.target.id === 'combat-food-select') {
        this.game.setSelectedFood(e.target.value);
      }
    });
  }

  setView(viewId, flyCamera) {
    // Keep the current shot while browsing recipes in follow mode. The new job
    // will take the camera there once, with the player. Map clicks can still fly.
    flyCamera ??= !this.sceneCtrl.following || !SKILLS_META[viewId] || viewId === 'township';
    if (this.currentView !== viewId) {
      this.sound.play('open');
      this.panelBodyEl.scrollTop = 0;
      this.panelSearch = '';
      this.sceneCtrl.chat?.visit(viewId);
    }
    this.currentView = viewId;
    document.body.dataset.view = viewId;
    requestAnimationFrame(() => this.sceneCtrl.updateViewOffset());
    if (document.body.classList.contains('panel-collapsed')) {
      document.body.classList.remove('panel-collapsed');
      document.getElementById('panel-collapse-btn').textContent = '›';
      setTimeout(() => this.sceneCtrl.updateViewOffset(), 40);
    }
    if (flyCamera) this.sceneCtrl.flyToPreset(viewId);
    this.renderAll();
  }

  renderAll() {
    this.gpEl.textContent = this.game.state.gp.toLocaleString();
    this.totalLvlEl.textContent = this.game.getTotalLevel();
    this.scEl.textContent = this.game.state.slayerCoins.toLocaleString();
    this.ppEl.textContent = this.game.state.prayerPoints.toLocaleString();
    if (this.brandSubEl) {
      const diff = this.game.getDifficultyConfig();
      const acct = this.game.state.playerName || this.auth?.currentAccount?.username || 'Guest';
      this.brandSubEl.textContent = `${acct} • ${diff.short}`;
      this.brandSubEl.style.color = diff.color;
    }
    const canAdmin = this.game.isAdminAuthorized();
    if (!canAdmin && this.currentView === 'admin') {
      this.currentView = 'overview';
      document.body.dataset.view = 'overview';
    }
    if (this.adminBtnEl) {
      this.adminBtnEl.classList.toggle('hidden', !canAdmin);
      const adm = canAdmin && Boolean(this.game.state.isAdmin);
      this.adminBtnEl.classList.toggle('active', adm);
      this.adminBtnEl.textContent = adm ? '[ADMIN] ON' : 'Admin';
    }
    this.renderNav();
    this.updateOsrsChatPrompt();
    const typingInMp =
      this.currentView === 'multiplayer' &&
      document.activeElement &&
      this.panelBodyEl.contains(document.activeElement) &&
      document.activeElement.tagName === 'INPUT';
    if (typingInMp) {
      this.updateMultiplayerLists();
    } else {
      this.renderPanel();
    }
    this.updateLiveBars();
  }

  filterNav() {
    const query = this.navFilter.value.trim().toLowerCase();
    this.navEl.classList.toggle('searching', !!query);
    let matches = 0;
    for (const button of this.navEl.querySelectorAll('[data-nav]')) {
      const label = button.querySelector('.nav-label').textContent;
      button.hidden = !(label + ' ' + button.dataset.nav).toLowerCase().includes(query);
      if (!button.hidden) matches++;
    }
    document.getElementById('nav-empty').hidden = !!matches;
  }

  renderNav() {
    const act = this.game.state.activeActivity;
    const isCombat = act?.type === 'combat';
    const isActive = (id) => {
      if (!act) return false;
      if (id === 'combat' || id === 'hitpoints') return isCombat;
      if (['attack', 'strength', 'defence', 'ranged', 'magic'].includes(id)) {
        return isCombat && this.game.state.combatStyle === id;
      }
      if (id === 'prayer') return isCombat && this.game.state.activePrayers.length > 0;
      if (id === 'slayer') {
        const st = this.game.state.slayerTask;
        return isCombat && Boolean(st && this.game.state.combat?.monsterId === st.monsterId);
      }
      return act.type === id;
    };

    const item = (id, iconKey, color, label, skillId = null, rightText = '') => {
      const sel = this.currentView === id ? 'selected' : '';
      const dot = isActive(id) ? '<span class="nav-active-dot"></span>' : '';
      let lvlText = rightText;
      let pct = 0;
      if (skillId) {
        const p = this.game.getSkillProgress(skillId);
        lvlText = `Lv ${p.level}`;
        pct = p.pct;
      }
      return `
        <button class="nav-item ${sel}" data-nav="${id}" ${sel ? 'aria-current="page"' : ''}>
          <div class="nav-item-top">
            <span class="nav-icon">${tradeIcon(id, svgIcon(iconKey, color, 15))}</span>
            <span class="nav-label">${label}</span>
            ${dot}
            <span class="nav-lvl">${lvlText}</span>
          </div>
          ${skillId ? `<div class="nav-xp-bar"><div class="nav-xp-fill" style="width:${pct.toFixed(1)}%"></div></div>` : ''}
        </button>
      `;
    };

    const cbLvl = this.game.getCombatStats().combatLevel;
    const friends = Object.values(this.game.state.friendships);
    const ready = friends.filter(f => f.status === 'ready').length;
    const active = friends.filter(f => f.status === 'active').length;
    const bankCount = `${this.game.getBankUsedSlots()}/${this.game.state.maxBankSlots}`;
    const onlineCount = this.mp ? this.mp.getOnlineCount() : 1;

    const OSRS_SKILL_ORDER = [
      'attack', 'hitpoints', 'mining',
      'strength', 'agility', 'smithing',
      'defence', 'herblore', 'fishing',
      'ranged', 'thieving', 'cooking',
      'prayer', 'crafting', 'firemaking',
      'magic', 'fletching', 'woodcutting',
      'runecrafting', 'slayer', 'farming',
      'township', 'summoning', 'astrology',
    ];

    const osrsTile = (skillId) => {
      const meta = SKILLS_META[skillId];
      const p = this.game.getSkillProgress(skillId);
      const curLvl = skillId === 'hitpoints'
        ? Math.max(0, Math.ceil(this.game.state.playerHp / 10))
        : p.level;
      const isStyleSel =
        ['attack', 'strength', 'defence', 'ranged', 'magic'].includes(skillId) &&
        this.currentView === 'combat' &&
        this.game.state.combatStyle === skillId;
      const sel = this.currentView === skillId || isStyleSel ? 'selected' : '';
      const activeCls = isActive(skillId) ? 'training' : '';
      return `
        <button class="osrs-skill-tile ${sel} ${activeCls}" data-nav="${skillId}" aria-label="${meta.name} Lv ${p.level}" ${sel ? 'aria-current="page"' : ''}>
          <span class="nav-label sr-only">${meta.name}</span>
          ${isActive(skillId) ? '<span class="osrs-active-dot" aria-hidden="true"></span>' : ''}
          <span class="osrs-skill-ico">${osrsSkillIcon(skillId, 21)}</span>
          <span class="osrs-lvls" aria-hidden="true">
            <span class="osrs-lvl-top">${curLvl}</span>
            <span class="osrs-lvl-bot">${p.level}</span>
          </span>
          <span class="osrs-tile-xp" aria-hidden="true"><span class="osrs-tile-xp-fill" style="width:${p.pct.toFixed(1)}%"></span></span>
        </button>
      `;
    };

    const canAdmin = this.game.isAdminAuthorized();
    this.navEl.innerHTML = `
      <div class="nav-quick">
        ${item('overview', 'island', '#22c55e', 'Island guide')}
        ${item('quests', 'star', '#ffd773', 'Active Quests', null, String(active + ready))}
        ${item('village', 'heart', '#f08d80', 'Villagers', null, ready ? ready + ' ready' : active ? active + ' active' : 'Quests')}
        ${item('multiplayer', 'users', '#38bdf8', 'Multiplayer', null, `${onlineCount} online`)}
      </div>
      ${canAdmin && this.game.state.isAdmin ? item('admin', 'settings', '#ef4444', 'Admin Tools', null, 'ON') : ''}
      <div class="nav-utility-grid">
        ${item('combat', 'sword', '#ef4444', 'Combat', null, `CB ${cbLvl}`)}
        ${item('equipment', 'shield', '#60a5fa', 'Equipment')}
        ${item('bank', 'bank', '#fbbf24', 'Bank', null, bankCount)}
        ${item('shop', 'shop', '#f59e0b', 'Shop')}
      </div>
      <div class="osrs-skills-panel" aria-label="Skills">
        <div class="osrs-skills-grid">
          ${OSRS_SKILL_ORDER.map(osrsTile).join('')}
        </div>
        <div class="osrs-total-bar">
          <span>Total level: <strong>${this.game.getTotalLevel()}</strong></span>
          <span class="osrs-total-cb">CB ${cbLvl}</span>
        </div>
      </div>
    `;
    if (this.navFilter.value) this.filterNav();
    if (this.hoveredSkillId) {
      const hoveredTile = this.navEl.querySelector(`.osrs-skill-tile[data-nav="${this.hoveredSkillId}"]`);
      if (hoveredTile && !hoveredTile.hidden) this.showSkillTooltip(hoveredTile);
      else this.hideSkillTooltip();
    }
  }

  showSkillTooltip(tile) {
    if (!this.skillTipEl || !tile) return;
    const skillId = tile.dataset.nav;
    const meta = SKILLS_META[skillId];
    if (!meta) return;
    const p = this.game.getSkillProgress(skillId);
    const remXp = p.level < 120 ? Math.max(0, p.nextXp - p.xp) : 0;
    const hint = ['attack', 'strength', 'defence', 'ranged', 'magic'].includes(skillId)
      ? `Click to train ${meta.name} in Combat Arena`
      : skillId === 'hitpoints'
        ? 'Click to open Combat Arena'
        : skillId === 'slayer'
          ? 'Click to open Slayer tasks & areas'
          : `Click to open ${meta.name}`;

    this.skillTipEl.innerHTML = `
      <div class="skill-tip-head">
        ${osrsSkillIcon(skillId, 24)}
        <strong class="skill-tip-name">${this.esc(meta.name)}</strong>
        <span class="skill-tip-lvl">Lv ${p.level} / 120</span>
      </div>
      <div class="skill-tip-row"><span>Current XP</span><strong>${p.xp.toLocaleString()}</strong></div>
      ${p.level < 120
        ? `<div class="skill-tip-row"><span>Next level</span><strong>${p.nextXp.toLocaleString()} <small>(${remXp.toLocaleString()} left)</small></strong></div>`
        : `<div class="skill-tip-row"><span>Status</span><strong>Max Level (120)</strong></div>`
      }
      <div class="skill-tip-bar"><div class="skill-tip-fill" style="width:${p.pct.toFixed(1)}%"></div></div>
      <div class="skill-tip-hint">${this.esc(hint)}</div>
    `;
    this.skillTipEl.classList.remove('hidden');

    const tileRect = tile.getBoundingClientRect();
    const sidebarRect = document.getElementById('sidebar')?.getBoundingClientRect() || tileRect;
    const tipRect = this.skillTipEl.getBoundingClientRect();
    const left = Math.max(8, Math.min(sidebarRect.right + 8, window.innerWidth - tipRect.width - 8));
    const desiredTop = tileRect.top + tileRect.height / 2 - tipRect.height / 2;
    const top = Math.max(8, Math.min(desiredTop, window.innerHeight - tipRect.height - 8));
    this.skillTipEl.style.left = `${left}px`;
    this.skillTipEl.style.top = `${top}px`;
  }

  hideSkillTooltip() {
    this.hoveredSkillId = null;
    if (this.skillTipEl) this.skillTipEl.classList.add('hidden');
  }

  renderSkillHeader(skillId, subtitle, hasPool = true) {
    const meta = SKILLS_META[skillId];
    const p = this.game.getSkillProgress(skillId);
    const pool = hasPool ? this.game.getMasteryPoolInfo(skillId) : null;
    const tier = workTier(p.level);
    const uniform = professions[skillId]?.[0];
    this.panelHeaderEl.innerHTML = `
      <div class="panel-title-row">
        <h2 class="panel-title">${tradeIcon(skillId, svgIcon(meta.iconKey, meta.color, 19))}<span>${meta.name}</span></h2>
        <span class="badge badge-gold">Lv ${p.level} / 120</span>
      </div>
      <div class="panel-sub">${subtitle}</div>
      ${uniform ? `<div class="work-tier" title="Station upgrades at levels ${milestones.join(', ')}">
        <b>${uniform}</b><span aria-hidden="true">${milestones.map(v => `<i class="${p.level >= v ? 'lit' : ''}"></i>`).join('')}</span>
        <span>${milestones[tier] ? 'Next upgrade · Lv ' + milestones[tier] : 'Fully upgraded'}</span>
      </div>` : ''}
      <div class="skill-xp-wrap">
        <div class="skill-xp-labels"><span>${p.xp.toLocaleString()} XP</span><span>${p.level < 120 ? `Next level at ${p.nextXp.toLocaleString()}` : 'Level cap'}</span></div>
        <div class="xp-track"><div class="xp-fill" style="width:${p.pct.toFixed(1)}%"></div></div>
      </div>
      ${pool ? `
        <div class="skill-xp-wrap">
          <div class="skill-xp-labels"><span>Mastery pool · ${pool.pct.toFixed(1)}%</span><span>${pool.pool.toLocaleString()} / ${pool.cap.toLocaleString()}</span></div>
          <div class="xp-track"><div class="pool-fill" style="width:${pool.pct.toFixed(1)}%"></div></div>
          <div class="pool-markers">
            <span class="${pool.c10 ? 'lit' : ''}">10% M.XP</span>
            <span class="${pool.c25 ? 'lit' : ''}">25% Preserve</span>
            <span class="${pool.c50 ? 'lit' : ''}">50% Speed</span>
            <span class="${pool.c95 ? 'lit' : ''}">95% Double</span>
          </div>
        </div>
      ` : ''}
    `;
  }

  renderPlainHeader(title, iconKey, color, subtitle, badge = '') {
    this.panelHeaderEl.innerHTML = `
      <div class="panel-title-row">
        <h2 class="panel-title">${tradeIcon(this.currentView, svgIcon(iconKey, color, 19))}<span>${title}</span></h2>
        ${badge ? `<span class="badge badge-gold">${badge}</span>` : ''}
      </div>
      <div class="panel-sub">${subtitle}</div>
    `;
  }

  searchBoxHtml(placeholder = 'Search...') {
    return `<input id="panel-search-input" class="search-input" type="search" aria-label="${this.esc(placeholder)}" placeholder="${this.esc(placeholder)}" value="${this.esc(this.panelSearch)}" />`;
  }

  matchesSearch(text) {
    if (!this.panelSearch) return true;
    return text.toLowerCase().includes(this.panelSearch.toLowerCase());
  }

  renderPanel() {
    switch (this.currentView) {
      case 'overview':     this.renderOverview(); break;
      case 'multiplayer':  this.renderMultiplayer(); break;
      case 'admin': {
        const canAdmin = this.game.isAdminAuthorized();
        if (canAdmin && this.game.state.isAdmin) this.renderAdmin();
        else this.renderOverview();
        break;
      }
      case 'woodcutting':  this.renderWoodcutting(); break;
      case 'mining':       this.renderMining(); break;
      case 'fishing':      this.renderFishing(); break;
      case 'firemaking':   this.renderFiremaking(); break;
      case 'cooking':      this.renderCooking(); break;
      case 'smithing':     this.renderArtisanView('smithing', SMITHING_RECIPES, 'Smelt bars and forge armor & weapons.'); break;
      case 'fletching':    this.renderArtisanView('fletching', FLETCHING_RECIPES, 'Craft bows, crossbows, arrows & bolts.'); break;
      case 'crafting':     this.renderArtisanView('crafting', CRAFTING_RECIPES, 'Craft leather, dragonhide & enchanted jewelry.'); break;
      case 'runecrafting': this.renderArtisanView('runecrafting', RUNECRAFTING_RECIPES, 'Craft magic runes, staves & wizard robes.'); break;
      case 'herblore':     this.renderArtisanView('herblore', HERBLORE_POTIONS, 'Brew combat & skilling potions from herbs.'); break;
      case 'summoning':    this.renderSummoning(); break;
      case 'thieving':     this.renderThieving(); break;
      case 'farming':      this.renderFarming(); break;
      case 'agility':      this.renderAgility(); break;
      case 'astrology':    this.renderAstrology(); break;
      case 'township':     this.renderTownship(); break;
      case 'prayer':       this.renderPrayerView(); break;
      case 'combat':       this.renderCombat(); break;
      case 'bank':         this.renderBank(); break;
      case 'shop':         this.renderShop(); break;
      case 'equipment':    this.renderEquipment(); break;
    }
  }

  openCabin(tab = 'house') { openCabin(this, tab); }
  holidayPrize(type) { return holidayPrize(this, type); }
  updateCabin(dt) { updateCompanion(this, dt); }

  mountOutfit() {
    const host = this.panelBodyEl.querySelector('.dressing-room');
    if (host && !document.querySelector('dialog.trinket-view[open]')) {
      this.turntable ??= new Turntable();
      this.turntable.show(host, this.game.state);
    }
  }

  renderOverview() {
    const cStats = this.game.getCombatStats();
    const maxHp = this.game.getPlayerMaxHp();
    this.renderPlainHeader('Island guide', 'island', '#22c55e', 'Pick a destination to visit or explore on foot.', `Total Lv ${this.game.getTotalLevel()}`);

    const groups = [
      ['Explore the isle', ['woodcutting', 'mining', 'fishing', 'farming', 'thieving', 'combat', 'township', 'astrology']],
      ['Around the village', ['agility', 'prayer']],
      ['At the workshops', ['firemaking', 'cooking', 'smithing', 'crafting', 'fletching', 'herblore', 'runecrafting', 'summoning']],
    ];
    const stats = [
      ['Health', `${this.game.state.playerHp}/${maxHp}`],
      ['Combat', `Lv ${cStats.combatLevel}`],
      ['Max hit', cStats.maxHit],
      ['Protection', Math.round(cStats.damageReduction * 100) + '%'],
      ['Kills', this.game.state.stats.totalKills],
      ['Dungeons', this.game.state.stats.totalDungeons],
    ];
    const destination = (id, featured) => {
      const level = id === 'combat' ? cStats.combatLevel : this.game.getSkillLevel(id);
      return `<button type="button" class="${featured ? 'destination' : 'profession-link'}" data-action="goto" data-id="${id}">
        ${tradeIcon(id)}
        <strong>${SKILLS_META[id]?.name || 'Combat'}</strong>
        <small>Lv ${level}</small>
      </button>`;
    };

    this.panelBodyEl.innerHTML = `
      <div class="island-stats">
        ${stats.map(([name, value]) => `<div><strong>${value}</strong>${name}</div>`).join('')}
      </div>
      <div class="cabin-handles">
        <button data-action="green">Village Green · Games</button>
        <button data-action="journal-plus">Journal · Training &amp; quests</button>
      </div>
      <div class="cabin-handles">
        <button data-action="cabin" data-id="house">${tradeIcon('township')} My cottage</button>
        <button data-action="cabin" data-id="pets">${tradeIcon('summoning')} Companions</button>
      </div>
      ${groups.map(([title, ids], index) => `
        <h3 class="atlas-title">${title}</h3>
        <div class="atlas">${ids.map(id => destination(id, index === 0)).join('')}</div>
      `).join('')}
    `;
  }

  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  buildMpPeersHtml() {
    if (!this.mp) return '';
    const cStats = this.game.getCombatStats();
    const maxHp = this.game.getPlayerMaxHp();
    const act = this.game.state.activeActivity;
    const actName = act ? (SKILLS_META[act.type]?.name || act.type) : 'Idle';
    const peers = this.mp.getPeers();

    const myAdminTag = this.game.state.isAdmin ? '<span class="admin-tag">[ADMIN]</span>' : '';

    return `
      <div class="action-card active">
        <div class="card-top">
          <div class="card-icon">${svgIcon('users', '#f59e0b', 18)}</div>
          <div class="card-title-col">
            <div class="card-name">${this.esc(this.mp.name)} ${myAdminTag}(You)</div>
            <div class="card-meta">CB ${cStats.combatLevel} • HP ${this.game.state.playerHp}/${maxHp} • ${actName}</div>
          </div>
          <span class="badge badge-gold">Local</span>
        </div>
      </div>
      ${peers.length === 0
        ? '<div class="action-card"><div class="card-meta">No friends on this island yet. Share your Invite Link above!</div></div>'
        : peers.map((p) => {
          const isPeerAdmin = Boolean(p.isAdmin || p.accountRole === 'admin');
          return `
          <div class="action-card">
            <div class="card-top">
              <div class="card-icon" style="cursor:pointer" data-action="mp-interact" data-id="${this.esc(p.id)}">${svgIcon('users', '#38bdf8', 18)}</div>
              <div class="card-title-col" style="cursor:pointer" data-action="mp-interact" data-id="${this.esc(p.id)}">
                <div class="card-name">${this.esc(p.name || 'Friend')}${isPeerAdmin ? ' <span class="admin-tag">[ADMIN]</span>' : ''}</div>
                <div class="card-meta">CB ${p.combatLvl || 3} • HP ${p.hp ?? 100}/${p.maxHp ?? 100} • ${this.esc(p.activity || 'Idle')}</div>
              </div>
              <div class="mp-peer-actions">
                <button class="btn btn-emerald btn-sm" data-action="mp-interact" data-id="${this.esc(p.id)}">Trade / Actions</button>
                <button class="btn btn-primary btn-sm" data-action="mp-locate" data-id="${this.esc(p.id)}">${p.match ? 'Spectate' : 'Locate'}</button>
              </div>
            </div>
          </div>
        `;
        }).join('')
      }
    `;
  }

  buildMpChatHtml() {
    if (!this.mp || this.mp.chatLog.length === 0) {
      return '<div class="card-meta">No island messages yet. Say hello to your friends!</div>';
    }
    return this.mp.chatLog
      .map((m) => `<div class="chat-line"><span class="chat-author ${m.isSelf ? 'self' : 'peer'}">${m.isAdmin ? this.osrsCrownHtml() : ''}${this.esc(m.name)}:</span><span>${this.esc(m.text)}</span></div>`)
      .join('');
  }

  osrsCrownHtml() {
    return `<span class="osrs-crown" title="Admin" aria-label="Admin"><svg width="13" height="11" viewBox="0 0 14 12" aria-hidden="true"><path d="M1 10L0.5 3.5L4 6.5L7 2L10 6.5L13.5 3.5L13 10H1Z" fill="#facc15" stroke="#422006" stroke-width="1" stroke-linejoin="round"/><rect x="1.5" y="10" width="11" height="1.5" fill="#d97706"/></svg></span>`;
  }

  setOsrsChatCollapsed(collapsed) {
    this.osrsChatCollapsed = Boolean(collapsed);
    if (this.osrsChatEl) this.osrsChatEl.classList.toggle('collapsed', this.osrsChatCollapsed);
    document.body.classList.toggle('osrs-chat-collapsed', this.osrsChatCollapsed);
    if (this.osrsToggleEl) {
      this.osrsToggleEl.textContent = this.osrsChatCollapsed ? 'Chat' : 'Hide';
      if (!collapsed) {
        this.osrsToggleEl.classList.remove('unread');
        this.osrsMsgsEl.scrollTop = this.osrsMsgsEl.scrollHeight;
      }
      this.osrsToggleEl.setAttribute('aria-expanded', String(!this.osrsChatCollapsed));
    }
  }

  clearOsrsChat() {
    this.osrsChatFeed = [];
    this.osrsToggleEl?.classList.remove('unread');
    this.renderOsrsChat();
  }

  updateOsrsChatPrompt() {
    if (!this.osrsPromptEl) return;
    const crown = this.game.isAdminAuthorized() ? this.osrsCrownHtml() : '';
    const name = this.esc(this.mp?.name || this.game.state.playerName || 'Adventurer');
    this.osrsPromptEl.innerHTML = `${crown}${name}:`;
  }

  pushOsrsMessage({ channel = 'game', name = '', text = '', isAdmin = false, isSelf = false } = {}) {
    const clean = String(text || '').trim();
    if (!clean) return;
    if (this.osrsChatCollapsed && !isSelf && channel !== 'game') this.osrsToggleEl?.classList.add('unread');
    this.osrsChatFeed.push({
      channel,
      name: String(name || ''),
      text: clean,
      isAdmin: Boolean(isAdmin),
      isSelf: Boolean(isSelf),
      ts: Date.now(),
    });
    if (this.osrsChatFeed.length > 120) {
      this.osrsChatFeed.splice(0, this.osrsChatFeed.length - 120);
    }
    this.renderOsrsChat();
  }

  renderOsrsChat() {
    this.updateOsrsChatPrompt();
    if (this.osrsTabsEl) {
      this.osrsTabsEl.querySelectorAll('[data-osrs-tab]').forEach((btn) => {
        const active = btn.dataset.osrsTab === this.osrsChatTab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
    if (!this.osrsMsgsEl) return;
    const visible = this.osrsChatTab === 'all'
      ? this.osrsChatFeed
      : this.osrsChatFeed.filter((m) => m.channel === this.osrsChatTab);
    this.osrsMsgsEl.innerHTML = visible.map((m) => {
      if (m.channel === 'public') {
        return `<div class="osrs-msg">${m.isAdmin ? this.osrsCrownHtml() : ''}<span class="osrs-sender">${this.esc(m.name)}:</span> <span class="osrs-pub-text">${this.esc(m.text)}</span></div>`;
      }
      if (m.channel === 'trade') {
        return `<div class="osrs-msg"><span class="osrs-trade-text">${this.esc(m.text)}</span></div>`;
      }
      return `<div class="osrs-msg"><span class="osrs-game-text">${this.esc(m.text)}</span></div>`;
    }).join('');
    this.osrsMsgsEl.scrollTop = this.osrsMsgsEl.scrollHeight;
  }

  updateMultiplayerLists() {
    if (this.currentView !== 'multiplayer' || !this.mp) return;
    const peersEl = document.getElementById('mp-peers-list');
    if (peersEl) {
      const html = this.buildMpPeersHtml();
      if (peersEl._lastMarkup !== html) {
        peersEl.innerHTML = html;
        peersEl._lastMarkup = html;
      }
    }
    const chatEl = document.getElementById('mp-chat-log');
    if (chatEl) {
      const html = this.buildMpChatHtml();
      if (chatEl._lastMarkup !== html) {
        const pinned = chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < 24;
        chatEl.innerHTML = html;
        chatEl._lastMarkup = html;
        if (pinned) chatEl.scrollTop = chatEl.scrollHeight;
      }
    }
  }

  renderMultiplayer() {
    if (!this.mp) return;
    const statusLabel = this.mp.status === 'connected' ? 'Live WSS Sync' : (this.mp.status === 'connecting' ? 'Connecting...' : 'Reconnecting...');
    this.renderPlainHeader(
      'Multiplayer Island',
      'users',
      '#38bdf8',
      `Room: ${this.esc(this.mp.room)} • ${statusLabel} (+ Local Tab Sync)`,
      `Online: ${this.mp.getOnlineCount()}`
    );

    this.panelBodyEl.innerHTML = `
      <div class="action-card">
        <div class="card-meta">Name above your character</div>
        <div class="mp-row">
          <input id="mp-name-input" class="search-input" type="text" maxlength="16" value="${this.esc(this.mp.name)}" placeholder="Display Name" />
          <button class="btn btn-primary btn-sm" data-action="mp-set-name">Update</button>
        </div>
      </div>

      <div class="action-card">
        <div class="card-meta">Island Room & Invite Link</div>
        <div class="mp-row">
          <input id="mp-room-input" class="search-input" type="text" maxlength="24" value="${this.esc(this.mp.room)}" placeholder="room-name" />
          <button class="btn btn-sm" data-action="mp-join-room">Join</button>
          <button class="btn btn-emerald btn-sm" data-action="mp-copy-invite">Copy Invite</button>
        </div>
      </div>

      <div class="nav-section-label" style="padding-left:0">Players on Island (${this.mp.getOnlineCount()})</div>
      <div id="mp-peers-list" class="card-grid">${this.buildMpPeersHtml()}</div>

      <div class="nav-section-label" style="padding-left:0">Island Chat</div>
      <div id="mp-chat-log" class="chat-box">${this.buildMpChatHtml()}</div>
      <div class="mp-row">
        <input id="mp-chat-input" class="search-input" type="text" maxlength="140" placeholder="Type a message..." />
        <button class="btn btn-primary btn-sm" data-action="mp-send-chat">Send</button>
      </div>
    `;
    const chatEl = document.getElementById('mp-chat-log');
    if (chatEl) chatEl.scrollTop = chatEl.scrollHeight;
  }

  renderAdmin() {
    this.renderPlainHeader('Admin Tools', 'settings', '#ef4444', 'Edit skill levels, currencies, and spawn any weapon, armor, or item.', '[ADMIN] ON');

    let tabBody = '';
    if (this.adminSubTab === 'stats') {
      const currencies = [
        { key: 'gp', label: 'Gold Pieces (GP)' },
        { key: 'slayerCoins', label: 'Slayer Coins' },
        { key: 'prayerPoints', label: 'Prayer Points' },
        { key: 'stardust', label: 'Stardust' },
        { key: 'goldenStardust', label: 'Golden Stardust' },
      ];
      tabBody = `
        <div class="action-card">
          <div class="card-meta">Quick Actions</div>
          <div class="bank-actions">
            <button class="btn btn-primary btn-sm" data-action="admin-max-all" data-lvl="99">Max All 99</button>
            <button class="btn btn-primary btn-sm" data-action="admin-max-all" data-lvl="120">Max All 120</button>
            <button class="btn btn-emerald btn-sm" data-action="admin-heal">Full Heal</button>
            <button class="btn btn-emerald btn-sm" data-action="admin-unlock-upgrades">Unlock All Tools</button>
            <button class="btn btn-sm" data-action="admin-add-cur" data-key="gp" data-val="1000000">+1M GP</button>
            <button class="btn btn-sm" data-action="admin-add-cur" data-key="slayerCoins" data-val="10000">+10k SC</button>
            <button class="btn btn-sm" data-action="admin-add-cur" data-key="prayerPoints" data-val="10000">+10k PP</button>
          </div>
        </div>
        <div class="nav-section-label" style="padding-left:0">Reset Stats</div>
        <div class="action-card">
          <div class="card-meta">Reset all 24 skill levels back to Lv 1. Keeps your bank, equipment, GP, and quests.</div>
          <div class="bank-actions" style="margin-top:8px">
            <button class="btn btn-danger btn-sm" data-action="admin-reset-stats" data-hp="1">Reset All Stats to 1</button>
            <button class="btn btn-sm" data-action="admin-reset-stats" data-hp="10">Reset to Starter (HP 10)</button>
          </div>
        </div>
        <div class="nav-section-label" style="padding-left:0">Currencies</div>
        <div class="card-grid">
          ${currencies.map((c) => `
            <div class="action-card">
              <div class="mp-row">
                <span class="card-name" style="flex:1">${c.label}</span>
                <input id="admin-cur-${c.key}" class="admin-num-input" style="width:92px" type="number" min="0" value="${this.game.state[c.key] || 0}" />
                <button class="btn btn-primary btn-sm" data-action="admin-set-cur" data-key="${c.key}">Set</button>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="nav-section-label" style="padding-left:0">Edit All 24 Skill Levels</div>
        <div class="card-grid">
          ${Object.values(SKILLS_META).map((sk) => {
            const lvl = this.game.getSkillLevel(sk.id);
            return `
              <div class="action-card">
                <div class="mp-row">
                  <span>${svgIcon(sk.iconKey, sk.color, 15)}</span>
                  <span class="card-name" style="flex:1">${sk.name}</span>
                  <input id="admin-lvl-${sk.id}" class="admin-num-input" type="number" min="1" max="120" value="${lvl}" />
                  <button class="btn btn-primary btn-sm" data-action="admin-set-skill" data-skill="${sk.id}">Set</button>
                  <button class="btn btn-sm" data-action="admin-set-skill" data-skill="${sk.id}" data-lvl="99">99</button>
                  <button class="btn btn-sm" data-action="admin-set-skill" data-skill="${sk.id}" data-lvl="120">120</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.adminSubTab === 'gear') {
      const slotFilters = [
        { id: 'all', label: 'All' },
        { id: 'weapon', label: 'Weapon' },
        { id: 'shield', label: 'Shield' },
        { id: 'helmet', label: 'Helm' },
        { id: 'body', label: 'Body' },
        { id: 'legs', label: 'Legs' },
        { id: 'acc', label: 'Cape/Acc' },
        { id: 'quiver', label: 'Ammo' },
      ];
      const gear = Object.values(ITEMS).filter((it) => {
        if (it.category !== 'equipment') return false;
        if (!this.matchesSearch(it.name)) return false;
        if (this.adminGearSlot === 'all') return true;
        if (this.adminGearSlot === 'acc') return ['cape', 'amulet', 'ring', 'gloves', 'boots'].includes(it.slot);
        return it.slot === this.adminGearSlot;
      }).slice(0, 60);

      tabBody = `
        ${this.searchBoxHtml('Search weapons & armor (e.g. Dragon, Rune, Bow)...')}
        <div class="subtabs">
          ${slotFilters.map((f) => `<button class="subtab ${this.adminGearSlot === f.id ? 'active' : ''}" data-action="admin-slot" data-slot="${f.id}">${f.label}</button>`).join('')}
        </div>
        <div class="card-grid">
          ${gear.map((it) => `
            <div class="action-card">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml(it, 18)}</div>
                <div class="card-title-col">
                  <div class="card-name">${it.name}</div>
                  <div class="card-meta">${it.slot} • Lv ${it.reqLevel || 1} • Atk +${it.attackBonus || 0} Str +${it.strengthBonus || 0} Def +${it.defenceBonus || 0}</div>
                </div>
                <button class="btn btn-sm" data-action="admin-spawn" data-id="${it.id}" data-qty="1">+1</button>
                <button class="btn btn-emerald btn-sm" data-action="admin-equip" data-id="${it.id}">Equip</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      const qtys = [1, 10, 100, 1000, 10000];
      const list = Object.values(ITEMS).filter((it) => this.matchesSearch(`${it.name} ${it.category}`)).slice(0, 60);
      tabBody = `
        ${this.searchBoxHtml('Search any of the 973 wiki items...')}
        <div class="subtabs">
          ${qtys.map((q) => `<button class="subtab ${this.adminSpawnQty === q ? 'active' : ''}" data-action="admin-qty" data-qty="${q}">×${q.toLocaleString()}</button>`).join('')}
        </div>
        <div class="card-grid">
          ${list.map((it) => `
            <div class="action-card">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml(it, 18)}</div>
                <div class="card-title-col">
                  <div class="card-name">${it.name}</div>
                  <div class="card-meta">${it.category} • Owned: ${(this.game.state.bank[it.id] || 0).toLocaleString()}</div>
                </div>
                <button class="btn btn-primary btn-sm" data-action="admin-spawn" data-id="${it.id}" data-qty="${this.adminSpawnQty}">Spawn ×${this.adminSpawnQty.toLocaleString()}</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    this.panelBodyEl.innerHTML = `
      <div class="subtabs">
        <button class="subtab ${this.adminSubTab === 'stats' ? 'active' : ''}" data-action="admin-tab" data-tab="stats">Stats &amp; GP</button>
        <button class="subtab ${this.adminSubTab === 'gear' ? 'active' : ''}" data-action="admin-tab" data-tab="gear">Weapons &amp; Armor</button>
        <button class="subtab ${this.adminSubTab === 'items' ? 'active' : ''}" data-action="admin-tab" data-tab="items">All Items</button>
      </div>
      ${tabBody}
    `;
  }

  renderWoodcutting() {
    const axeTier = this.game.state.upgrades.axeTier;
    const axeName = axeTier > 0 ? SHOP_UPGRADES.axes[axeTier - 1].name : 'Bronze Axe';
    this.renderSkillHeader('woodcutting', `Using ${axeName}${this.game.state.upgrades.multiTree ? ' • Dual-Tree Active' : ''}`);
    const wcLvl = this.game.getSkillLevel('woodcutting');
    const act = this.game.state.activeActivity;

    this.panelBodyEl.innerHTML = `
      ${this.searchBoxHtml('Filter trees...')}
      <div class="card-grid">
        ${TREES.filter((t) => this.matchesSearch(t.name)).map((t) => {
          const unlocked = wcLvl >= t.level;
          const activeEntry = act?.type === 'woodcutting' ? act.trees.find((x) => x.id === t.id) : null;
          const dur = this.game.getActionDuration('woodcutting', t.id);
          const owned = this.game.state.bank[t.itemId] || 0;
          const mastery = this.game.getMasteryLevel(`woodcutting:${t.id}`);
          const pct = activeEntry ? (activeEntry.elapsed / activeEntry.duration) * 100 : 0;
          return `
            <div class="action-card ${activeEntry ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml(ITEMS[t.itemId], 24)}</div>
                <div class="card-title-col">
                  <div class="card-name">${t.name}</div>
                  <div class="card-meta">Lv ${t.level} • ${dur.toFixed(1)}s • ${t.xp} XP • M.${mastery}</div>
                </div>
                <span class="badge">Owned: ${owned}</span>
              </div>
              <div class="progress-track"><div class="progress-fill" data-bar-id="wc:${t.id}" style="width:${pct.toFixed(1)}%"></div></div>
              <div class="card-footer">
                <button class="btn btn-sm" data-action="pool-up" data-skill="woodcutting" data-id="${t.id}">+Mastery</button>
                <button class="btn ${activeEntry ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="wc" data-id="${t.id}" ${unlocked ? '' : 'disabled'}>${activeEntry ? 'Stop' : 'Chop'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderMining() {
    const pickTier = this.game.state.upgrades.pickaxeTier;
    const pickName = pickTier > 0 ? SHOP_UPGRADES.pickaxes[pickTier - 1].name : 'Bronze Pickaxe';
    this.renderSkillHeader('mining', `${pickName} equipped · Veins replenish after mining.`);
    const minLvl = this.game.getSkillLevel('mining');
    const act = this.game.state.activeActivity;

    this.panelBodyEl.innerHTML = `
      ${this.searchBoxHtml('Filter ores & essences...')}
      <div class="card-grid">
        ${MINING_ORES.filter((o) => this.matchesSearch(o.name)).map((o) => {
          const unlocked = minLvl >= o.level;
          const isActive = act?.type === 'mining' && act.oreId === o.id;
          const rock = this.game.state.miningRocks[o.id];
          const dur = this.game.getActionDuration('mining', o.id);
          const owned = this.game.state.bank[o.itemId] || 0;
          const mastery = this.game.getMasteryLevel(`mining:${o.id}`);
          const pct = isActive && !rock.depleted ? (act.elapsed / act.duration) * 100 : 0;
          const hpPct = rock.depleted ? 0 : (rock.hp / rock.maxHp) * 100;
          return `
            <div class="action-card ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''} ${rock.depleted ? 'depleted' : ''}">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml(ITEMS[o.itemId], 24)}</div>
                <div class="card-title-col">
                  <div class="card-name">${o.name}</div>
                  <div class="card-meta">Lv ${o.level} • ${dur.toFixed(1)}s • ${o.xp} XP • M.${mastery}</div>
                </div>
                <span class="badge">Owned: ${owned}</span>
              </div>
              <div class="card-stats"><span>Rock HP: <strong data-rock-text="${o.id}">${rock.depleted ? `Respawning ${Math.ceil(rock.respawnRemaining)}s` : `${rock.hp}/${rock.maxHp}`}</strong></span></div>
              <div class="progress-track" style="height:5px"><div class="progress-fill rock-hp" data-rock-bar="${o.id}" style="width:${hpPct.toFixed(1)}%"></div></div>
              <div class="progress-track"><div class="progress-fill" data-bar-id="mine:${o.id}" style="width:${pct.toFixed(1)}%"></div></div>
              <div class="card-footer">
                <button class="btn btn-sm" data-action="pool-up" data-skill="mining" data-id="${o.id}">+Mastery</button>
                <button class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="mine" data-id="${o.id}" ${unlocked ? '' : 'disabled'}>${isActive ? 'Stop' : 'Mine'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderFishing() {
    this.renderSkillHeader('fishing', `${FISH_LIST.length} catches · Skeleton fish grant Prayer Points.`);
    const lvl = this.game.getSkillLevel('fishing');
    const act = this.game.state.activeActivity;

    this.panelBodyEl.innerHTML = `
      ${this.searchBoxHtml('Filter fish...')}
      <div class="card-grid">
        ${FISH_LIST.filter((f) => this.matchesSearch(f.name)).map((f) => {
          const unlocked = lvl >= f.level;
          const isActive = act?.type === 'fishing' && act.fishId === f.id;
          const dur = this.game.getActionDuration('fishing', f.id);
          const owned = this.game.state.bank[f.itemId] || 0;
          const pct = isActive ? (act.elapsed / act.duration) * 100 : 0;
          return `
            <div class="action-card ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml(ITEMS[f.itemId], 24)}</div>
                <div class="card-title-col">
                  <div class="card-name">${f.name}</div>
                  <div class="card-meta">Lv ${f.level} • ${dur.toFixed(1)}s • ${f.xp} XP</div>
                </div>
                <span class="badge">Raw: ${owned}</span>
              </div>
              <div class="progress-track"><div class="progress-fill" data-bar-id="fishing:${f.id}" style="width:${pct.toFixed(1)}%"></div></div>
              <div class="card-footer">
                <button class="btn btn-sm" data-action="pool-up" data-skill="fishing" data-id="${f.id}">+Mastery</button>
                <button class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="fish" data-id="${f.id}" ${unlocked ? '' : 'disabled'}>${isActive ? 'Stop' : 'Fish'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderFiremaking() {
    const bon = this.game.state.bonfire;
    this.renderSkillHeader('firemaking', bon ? `Bonfire Active: +${Math.round(bon.bonus * 100)}% XP (${Math.ceil(bon.remaining)}s)` : 'Burn logs for coal or light a bonfire for bonus XP.');
    const lvl = this.game.getSkillLevel('firemaking');
    const act = this.game.state.activeActivity;

    this.panelBodyEl.innerHTML = `
      ${this.searchBoxHtml('Filter logs...')}
      <div class="card-grid">
        ${FIREMAKING_LOGS.filter((l) => this.matchesSearch(l.name)).map((l) => {
          const unlocked = lvl >= l.level;
          const owned = this.game.state.bank[l.itemId] || 0;
          const isActive = act?.type === 'firemaking' && act.logId === l.id;
          const dur = this.game.getActionDuration('firemaking', l.id);
          const pct = isActive ? (act.elapsed / act.duration) * 100 : 0;
          return `
            <div class="action-card ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml(ITEMS[l.itemId], 24)}</div>
                <div class="card-title-col">
                  <div class="card-name">${l.name}</div>
                  <div class="card-meta">Lv ${l.level} • ${dur.toFixed(1)}s • ${l.xp} XP • Bonfire +${Math.round(l.bonfireBonus * 100)}%</div>
                </div>
                <span class="badge">Logs: ${owned}</span>
              </div>
              <div class="progress-track"><div class="progress-fill" data-bar-id="firemaking:${l.id}" style="width:${pct.toFixed(1)}%"></div></div>
              <div class="card-footer">
                <button class="btn btn-sm" data-action="bonfire" data-id="${l.id}" ${unlocked && owned >= 10 ? '' : 'disabled'}>Bonfire (10)</button>
                <button class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="fm" data-id="${l.id}" ${unlocked && owned >= 1 ? '' : 'disabled'}>${isActive ? 'Stop' : 'Burn'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  recipeMaterials(ingredients) {
    const parts = Object.entries(ingredients || {}).map(([id, need]) => {
      const have = this.game.state.bank[id] || 0;
      return `<span class="ingredient ${have < need ? 'missing' : ''}" title="${have} in bank, ${need} needed">
        ${itemIconHtml(ITEMS[id], 18)} ${ITEMS[id]?.name || id} <b>${have.toLocaleString()}/${need}</b>
      </span>`;
    });
    return `<div class="card-stats">${parts.join('') || 'No materials'}</div>`;
  }

  renderCooking() {
    this.renderSkillHeader('cooking', `${COOKING_RECIPES.length} recipes · Prepare a meal to restore health.`);
    const lvl = this.game.getSkillLevel('cooking');
    const act = this.game.state.activeActivity;

    this.panelBodyEl.innerHTML = `
      ${this.searchBoxHtml('Filter food recipes...')}
      <div class="card-grid">
        ${COOKING_RECIPES.filter((r) => this.matchesSearch(r.name)).map((r) => {
          const unlocked = lvl >= r.level;
          const canCook = this.game.hasIngredients(r.ingredients);
          const isActive = act?.type === 'cooking' && act.recipeId === r.id;
          const dur = this.game.getActionDuration('cooking', r.id);
          const owned = this.game.state.bank[r.itemId] || 0;
          const pct = isActive ? (act.elapsed / act.duration) * 100 : 0;
          return `
            <div class="action-card ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml(ITEMS[r.itemId], 24)}</div>
                <div class="card-title-col">
                  <div class="card-name">${r.name}</div>
                  <div class="card-meta">Lv ${r.level} • ${dur.toFixed(1)}s • ${r.xp} XP • Heals ${r.heal} HP</div>
                </div>
                <span class="badge">Owned: ${owned}</span>
              </div>
              ${this.recipeMaterials(r.ingredients)}
              <div class="progress-track"><div class="progress-fill" data-bar-id="cooking:${r.id}" style="width:${pct.toFixed(1)}%"></div></div>
              <div class="card-footer">
                <button class="btn btn-sm" data-action="pool-up" data-skill="cooking" data-id="${r.id}">+Mastery</button>
                <button class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="cook" data-id="${r.id}" ${unlocked && canCook ? '' : 'disabled'}>${isActive ? 'Stop' : 'Cook'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderArtisanView(skillId, recipes, subtitle) {
    this.renderSkillHeader(skillId, `${subtitle} ${recipes.length} recipes`);
    const lvl = this.game.getSkillLevel(skillId);
    const act = this.game.state.activeActivity;
    const filtered = recipes.filter((r) => this.matchesSearch(r.name));

    this.panelBodyEl.innerHTML = `
      ${this.searchBoxHtml(`Search ${SKILLS_META[skillId].name} recipes...`)}
      <div class="card-grid">
        ${filtered.map((r) => {
          const unlocked = lvl >= r.level;
          const canCraft = this.game.hasIngredients(r.ingredients);
          const isActive = act?.type === skillId && act.recipeId === r.id;
          const dur = this.game.getActionDuration(skillId, r.id);
          const owned = this.game.state.bank[r.itemId] || 0;
          const pct = isActive ? (act.elapsed / act.duration) * 100 : 0;
          return `
            <div class="action-card ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml(ITEMS[r.itemId], 24)}</div>
                <div class="card-title-col">
                  <div class="card-name">${r.name}${r.qty > 1 ? ` (×${r.qty})` : ''}</div>
                  <div class="card-meta">Lv ${r.level} • ${dur.toFixed(1)}s • ${r.xp} XP</div>
                </div>
                <span class="badge">Owned: ${owned}</span>
              </div>
              ${this.recipeMaterials(r.ingredients)}
              <div class="progress-track"><div class="progress-fill" data-bar-id="${skillId}:${r.id}" style="width:${pct.toFixed(1)}%"></div></div>
              <div class="card-footer">
                <button class="btn btn-sm" data-action="pool-up" data-skill="${skillId}" data-id="${r.id}">+Mastery</button>
                <button class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="artisan" data-skill="${skillId}" data-id="${r.id}" ${unlocked && canCraft ? '' : 'disabled'}>${isActive ? 'Stop' : 'Craft'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderSummoning() {
    this.renderSkillHeader('summoning', 'Find marks as you train and craft tablets for your familiars.');
    const lvl = this.game.getSkillLevel('summoning');
    const act = this.game.state.activeActivity;

    this.panelBodyEl.innerHTML = `<div class="card-grid">
      ${SUMMONING_FAMILIARS.map((f) => {
        const unlocked = lvl >= f.level;
        const marks = this.game.state.summoningMarks[f.id] || (f.id === 'ent' ? 1 : 0);
        const canCraft = unlocked && marks >= 1 && this.game.hasIngredients(f.ingredients);
        const isActive = act?.type === 'summoning' && act.recipeId === f.id;
        const owned = this.game.state.bank[f.itemId] || 0;
        const pct = isActive ? (act.elapsed / act.duration) * 100 : 0;
        return `
          <div class="action-card ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
            <div class="card-top">
              <div class="card-icon">${itemIconHtml(ITEMS[f.itemId], 24)}</div>
              <div class="card-title-col">
                <div class="card-name">${f.name} (Tier ${f.tier})</div>
                <div class="card-meta">Lv ${f.level} • Marks: ${marks} • Found in: ${f.discoveredIn}</div>
              </div>
              <span class="badge">Tablets: ${owned}</span>
            </div>
            ${this.recipeMaterials(f.ingredients)}
            <div class="progress-track"><div class="progress-fill" data-bar-id="summoning:${f.id}" style="width:${pct.toFixed(1)}%"></div></div>
            <div class="card-footer">
              ${owned > 0 ? `<button class="btn btn-emerald btn-sm" data-action="familiar" data-id="${f.itemId}">Equip Familiar</button>` : '<span></span>'}
              <button class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="artisan" data-skill="summoning" data-id="${f.id}" ${canCraft ? '' : 'disabled'}>${isActive ? 'Stop' : 'Create'}</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>`;
  }

  renderThieving() {
    this.renderSkillHeader('thieving', `${THIEVING_NPCS.length} targets · Pick pockets for coins and rare finds.`);
    const lvl = this.game.getSkillLevel('thieving');
    const act = this.game.state.activeActivity;

    this.panelBodyEl.innerHTML = `
      ${this.searchBoxHtml('Filter NPCs or areas...')}
      <div class="card-grid">
        ${THIEVING_NPCS.filter((n) => this.matchesSearch(`${n.name} ${n.area}`)).map((n) => {
          const unlocked = lvl >= n.level;
          const isActive = act?.type === 'thieving' && act.npcId === n.id;
          const dur = this.game.getActionDuration('thieving', n.id);
          const pct = isActive ? (act.elapsed / act.duration) * 100 : 0;
          return `
            <div class="action-card ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-icon">${svgIcon('thieving', '#a78bfa', 18)}</div>
                <div class="card-title-col">
                  <div class="card-name">${n.name} (${n.area})</div>
                  <div class="card-meta">Lv ${n.level} • ${dur.toFixed(1)}s • ${n.xp} XP • ${n.gpMin}-${n.gpMax} GP</div>
                </div>
              </div>
              <div class="progress-track"><div class="progress-fill" data-bar-id="thieving:${n.id}" style="width:${pct.toFixed(1)}%"></div></div>
              <div class="card-footer">
                <button class="btn btn-sm" data-action="pool-up" data-skill="thieving" data-id="${n.id}">+Mastery</button>
                <button class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="thief" data-id="${n.id}" ${unlocked ? '' : 'disabled'}>${isActive ? 'Stop' : 'Pickpocket'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  openFarmPlot(idx) {
    this.setView('farming');
    const card = this.panelBodyEl.querySelector(`[data-farm-plot="${idx}"]`);
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'center' });
    card?.animate([{ boxShadow: '0 0 0 3px #dca248' }, { boxShadow: 'none' }], 1600);
  }

  renderFarming() {
    this.renderSkillHeader('farming', 'Your six plots keep growing while you train other skills.');
    const lvl = this.game.getSkillLevel('farming');
    const poses = [this.sceneCtrl.cue, ...(this.sceneCtrl.pendingPoses || [])];

    this.panelBodyEl.innerHTML = `<div class="card-grid">
      ${this.game.state.farmingPlots.map((plot, idx) => {
        const crop = plot.cropId ? FARMING_CROPS.find((c) => c.id === plot.cropId) : null;
        const pose = poses.find(p => p?.type === 'farming' && p.plotIdx === idx && !p.applied);
        const status = pose
          ? `${pose.plant ? 'Planting' : 'Harvesting'} ${FARMING_CROPS.find(c => c.id === pose.cropId)?.name}…`
          : crop ? (plot.ready ? `${crop.name} READY!` : `Growing ${crop.name}...`) : 'Empty Soil';
        const matchingCrops = FARMING_CROPS.filter((c) => c.plotType === plot.type && lvl >= c.level && (this.game.state.bank[c.seedId] || 0) > 0);
        const seedButton = c => `<button class="btn btn-primary btn-sm" data-action="plant" data-slot="${idx}" data-id="${c.id}">Plant ${c.name} (×${this.game.state.bank[c.seedId]})</button>`;
        const pct = crop ? (plot.ready ? 100 : (plot.elapsed / plot.duration) * 100) : 0;
        return `
          <div class="action-card ${plot.ready || pose ? 'active' : ''}" data-farm-plot="${idx}" tabindex="-1">
            <div class="card-top">
              <div class="card-icon">${svgIcon('farming', '#84cc16', 18)}</div>
              <div class="card-title-col">
                <div class="card-name">Plot #${idx + 1} (${plot.type.toUpperCase()})</div>
                <div class="card-meta">${status}</div>
              </div>
              ${plot.ready ? `<button class="btn btn-emerald btn-sm" data-action="harvest" data-slot="${idx}">Harvest</button>` : ''}
            </div>
            ${crop && !pose ? `<div class="progress-track"><div class="progress-fill" data-farm-bar="${idx}" style="width:${pct.toFixed(1)}%"></div></div>` : ''}
            ${!crop ? `
              <div class="bank-actions">
                ${matchingCrops.length === 0
                  ? '<span class="card-meta">Buy seeds in Shop -> Materials & Seeds!</span>'
                  : matchingCrops.slice(0, 4).map(seedButton).join('')
                }
                ${matchingCrops.length > 4 ? `<details><summary>More seeds (${matchingCrops.length - 4})</summary><div class="bank-actions">${matchingCrops.slice(4).map(seedButton).join('')}</div></details>` : ''}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>`;
  }

  renderAgility() {
    const agi = this.game.getAgilityBonuses();
    this.renderSkillHeader('agility', `Course bonus · +${Math.round(agi.gpMult * 100)}% GP, −${Math.round(agi.speedMult * 100)}% interval`);
    const lvl = this.game.getSkillLevel('agility');
    const act = this.game.state.activeActivity;
    const isRunning = act?.type === 'agility';
    const obstacle = isRunning && AGILITY_OBSTACLES.find(o => o.id === act.obsId);

    const slotBtns = this.game.state.agilityCourse.map((obsId, i) => {
      const obs = obsId ? AGILITY_OBSTACLES.find((o) => o.id === obsId) : null;
      return `<button class="subtab ${this.agilitySlotIdx === i ? 'active' : ''}" data-action="agi-slot" data-slot="${i}">S${i + 1}: ${obs ? obs.name.split(' ')[0] : 'Empty'}</button>`;
    }).join('');

    const slotObs = AGILITY_OBSTACLES.filter((o) => o.slot === this.agilitySlotIdx + 1);

    this.panelBodyEl.innerHTML = `
      <div class="action-card ${isRunning ? 'active' : ''}">
        <div class="card-top">
          <div class="card-icon">${svgIcon('agility', '#38bdf8', 18)}</div>
          <div class="card-title-col">
            <div class="card-name">Agility Course</div>
            <div class="card-meta">${obstacle ? `Slot ${obstacle.slot} · ${obstacle.name}` : 'Build obstacles and run the course!'}</div>
          </div>
          <button class="btn ${isRunning ? 'btn-danger' : 'btn-emerald'} btn-sm" data-action="agi-run">${isRunning ? 'Stop' : 'Run Course'}</button>
        </div>
        ${isRunning ? `<div class="progress-track"><div class="progress-fill" data-bar-id="agility:run" style="width:${((act.elapsed / act.duration) * 100).toFixed(1)}%"></div></div>` : ''}
      </div>
      <div class="subtabs">${slotBtns}</div>
      <div class="card-grid">
        ${slotObs.map((o) => {
          const built = this.game.state.agilityCourse[this.agilitySlotIdx] === o.id;
          return `
            <div class="action-card ${built ? 'active' : ''}">
              <div class="card-top">
                <div class="card-title-col">
                  <div class="card-name">${o.name}</div>
                  <div class="card-meta">Lv ${o.level} • ${o.interval}s • ${o.xp} XP • ${o.gp + this.game.perk('agility', 'race')} GP</div>
                </div>
                ${built
                  ? '<span class="badge badge-green">Built</span>'
                  : `<button class="btn btn-primary btn-sm" data-action="agi-build" data-id="${o.id}" ${lvl >= o.level && this.game.state.gp >= o.cost ? '' : 'disabled'}>${o.cost.toLocaleString()} GP</button>`
                }
              </div>
              <div class="card-meta">${o.bonuses}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderAstrology() {
    this.renderSkillHeader('astrology', `${this.game.state.stardust.toLocaleString()} Stardust · ${this.game.state.goldenStardust.toLocaleString()} Golden Stardust`);
    const lvl = this.game.getSkillLevel('astrology');
    const act = this.game.state.activeActivity;

    this.panelBodyEl.innerHTML = `<div class="card-grid">
      ${ASTROLOGY_CONSTELLATIONS.map((c) => {
        const unlocked = lvl >= c.level;
        const isActive = act?.type === 'astrology' && act.constId === c.id;
        const mod = this.game.state.astrologyMods[c.id] || { stdLevel: 0, uniLevel: 0 };
        const pct = isActive ? (act.elapsed / act.duration) * 100 : 0;
        return `
          <div class="action-card ${isActive ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
            <div class="card-top">
              <div class="card-icon">${svgIcon('star', '#c084fc', 18)}</div>
              <div class="card-title-col">
                <div class="card-name">${c.name} (${c.skills})</div>
                <div class="card-meta">Lv ${c.level} • ${c.xp} XP • Std Lv ${mod.stdLevel}/5 • Uni Lv ${mod.uniLevel}/5</div>
              </div>
              <button class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="astro" data-id="${c.id}" ${unlocked ? '' : 'disabled'}>${isActive ? 'Stop' : 'Study'}</button>
            </div>
            <div class="card-meta">${c.standardMod}</div>
            <div class="progress-track"><div class="progress-fill" data-bar-id="astrology:${c.id}" style="width:${pct.toFixed(1)}%"></div></div>
            <div class="card-footer">
              <button class="btn btn-sm" data-action="astro-mod" data-id="${c.id}" data-kind="std" ${mod.stdLevel >= 5 ? 'disabled' : ''}>+Std (${(mod.stdLevel + 1) * 15} SD)</button>
              <button class="btn btn-sm" data-action="astro-mod" data-id="${c.id}" data-kind="uni" ${mod.uniLevel >= 5 ? 'disabled' : ''}>+Uni (${(mod.uniLevel + 1) * 10} GSD)</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>`;
  }

  renderTownship() {
    const t = this.game.state.township;
    const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
    this.renderSkillHeader('township', `${seasons[t.seasonIdx]} • Pop ${t.population} • Happiness ${t.happiness}%`, false);
    const lvl = this.game.getSkillLevel('township');
    const { town, world } = this.sceneCtrl;
    const ids = world.townBuildingGroup.userData.ids || [];
    const selected = ids[town.selected];
    const focus = TOWNSHIP_BUILDINGS.find(b => b.id === selected);
    const count = ids.length.toLocaleString();

    this.panelBodyEl.innerHTML = `
      <div class="action-card active">
        <div class="card-top">
          <div class="card-icon">${svgIcon('town', '#fbbf24', 18)}</div>
          <div class="card-title-col">
            <div class="card-name">Township Treasury</div>
            <div class="card-meta">Pending Taxes: <strong>${Math.floor(t.pendingGp).toLocaleString()} GP</strong></div>
          </div>
          <button class="btn btn-emerald btn-sm" data-action="town-tax" ${t.pendingGp >= 1 ? '' : 'disabled'}>Collect GP</button>
        </div>
      </div>
      <div class="town-guide">
        <div class="town-row">
          <strong>${count} ${ids.length === 1 ? 'building' : 'buildings'}</strong>
          <button class="btn btn-sm btn-emerald" data-action="town-map">Town map</button>
        </div>
        <select id="town-district" aria-label="Visit a district" class="search-input">
          ${town.map ? '<option selected disabled>All districts</option>' : ''}
          ${Array.from({length:world.districts.length+1},(_,i) =>
            `<option value="${i-1}" ${!town.map && town.block===i-1?'selected':''}>${districtName(i-1)}</option>`).join('')}
        </select>
        <div class="card-meta">${focus
          ? `${focus.name} · Plot ${town.selected+1} · ${districtName(town.block)}`
          : 'Select a building on the map or find one below.'}</div>
      </div>
      ${this.searchBoxHtml('Filter buildings...')}
      <div class="card-grid">
        ${TOWNSHIP_BUILDINGS.filter((b) => this.matchesSearch(b.name)).map((b) => {
          const built = t.buildings[b.id] || 0;
          const canBuild = lvl >= b.level && built < b.maxBuilt && this.game.state.gp >= b.costGp;
          return `
            <div class="action-card ${lvl < b.level ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-title-col">
                  <div class="card-name">${b.name} (${built}/${b.maxBuilt})</div>
                  <div class="card-meta">Lv ${b.level} • ${b.biome} • ${b.provides || 'Town Growth'}</div>
                  ${built ? `<button class="town-find" data-action="town-locate" data-id="${b.id}">${selected === b.id ? 'Plot '+(town.selected+1)+(built>1?' · Find next':' · Show') : 'Find on map'}</button>` : ''}
                </div>
                <button class="btn btn-primary btn-sm" data-action="town-build" data-id="${b.id}" ${canBuild ? '' : 'disabled'}>${b.costGp.toLocaleString()} GP</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderPrayerView() {
    this.renderSkillHeader('prayer', `${this.game.state.prayerPoints.toLocaleString()} Prayer Points · ${this.game.state.activePrayers.length}/2 prayers active`, false);
    const lvl = this.game.getSkillLevel('prayer');

    this.panelBodyEl.innerHTML = `
      <div class="card-grid">
        ${PRAYERS.map((p) => {
          const active = this.game.state.activePrayers.includes(p.id);
          const unlocked = lvl >= p.level;
          return `
            <div class="action-card ${active ? 'active' : ''} ${!unlocked ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-icon">${svgIcon('prayer', '#fde047', 18)}</div>
                <div class="card-title-col">
                  <div class="card-name">${p.name}</div>
                  <div class="card-meta">Lv ${p.level} • ${p.pointCost} PP/atk • ${p.effects}</div>
                </div>
                <button class="btn ${active ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="toggle-prayer" data-id="${p.id}" ${unlocked ? '' : 'disabled'}>${active ? 'Off' : 'Activate'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderCombat() {
    const pStats = this.game.getCombatStats();
    const maxHp = this.game.getPlayerMaxHp();
    const hp = this.game.state.playerHp;
    this.renderPlainHeader(
      'Combat Arena',
      'sword',
      '#ef4444',
      `${pStats.combatType.toUpperCase()} • Max Hit ${pStats.maxHit} • DR ${Math.round(pStats.damageReduction * 100)}%`,
      `CB Lv ${pStats.combatLevel}`
    );

    const foods = Object.keys(this.game.state.bank).filter((id) => ITEMS[id]?.heal && this.game.state.bank[id] > 0);
    if (foods.length && !this.game.state.bank[this.game.state.selectedFoodId]) this.game.state.selectedFoodId = foods[0];
    const selFood = this.game.state.selectedFoodId;
    const selQty = this.game.state.bank[selFood] || 0;

    const c = this.game.state.combat;
    const activeMon = c ? MONSTERS.find((m) => m.id === c.monsterId) : null;
    const dgInfo = c?.dungeonId ? DUNGEONS.find((d) => d.id === c.dungeonId) : null;

    let duelHtml = '';
    if (c && activeMon) {
      const tri = this.game.getCombatTriangleMod(pStats.combatType, activeMon.attackStyle);
      duelHtml = `
        <div class="combat-duel-box">
          ${dgInfo ? `<div class="badge badge-gold">${dgInfo.name} — Wave ${c.waveIdx + 1}/${c.waveTotal}</div>` : ''}
          <div class="combatant-row">
            <div class="combatant-card">
              <div class="combatant-head"><span>Hero</span><span>${pStats.combatType}</span></div>
              <div class="hp-text"><span>HP</span><span data-combat-text="player-hp">${hp} / ${maxHp}</span></div>
              <div class="progress-track"><div class="progress-fill hp-player" data-combat-bar="player-hp" style="width:${(hp / maxHp) * 100}%"></div></div>
              <div class="progress-track" style="height:5px"><div class="progress-fill atk-bar" data-combat-bar="player-atk" style="width:${(c.playerTimer / pStats.attackSpeed) * 100}%"></div></div>
            </div>
            <div class="combatant-card">
              <div class="combatant-head"><span>${activeMon.name}</span><span>${activeMon.attackStyle}</span></div>
              <div class="hp-text"><span>HP</span><span data-combat-text="enemy-hp">${c.respawning ? 'Respawning...' : `${c.enemyHp} / ${c.enemyMaxHp}`}</span></div>
              <div class="progress-track"><div class="progress-fill hp-enemy" data-combat-bar="enemy-hp" style="width:${(c.enemyHp / c.enemyMaxHp) * 100}%"></div></div>
              <div class="progress-track" style="height:5px"><div class="progress-fill atk-bar" data-combat-bar="enemy-atk" style="width:${(c.enemyTimer / activeMon.attackSpeed) * 100}%"></div></div>
            </div>
          </div>
          <div class="card-footer">
            <span class="card-meta">Triangle: <strong>${tri.label}</strong></span>
            <button class="btn btn-danger btn-sm" data-action="stop">Flee</button>
          </div>
        </div>
      `;
    }

    // Slayer Task Banner
    const st = this.game.state.slayerTask;
    const stMon = st ? MONSTERS.find((m) => m.id === st.monsterId) : null;
    const slayerBanner = `
      <div class="action-card">
        <div class="card-top">
          <div class="card-icon">${stMon ? monsterIcon(stMon) : svgIcon('skull', '#cbd5e1', 17)}</div>
          <div class="card-title-col">
            <div class="card-name">${stMon ? `Slayer Task: ${st.remaining}/${st.total} ${stMon.name}` : 'No Active Slayer Task'}</div>
            <div class="card-meta">Slayer Lv ${this.game.getSkillLevel('slayer')} • ${this.game.state.slayerCoins} SC</div>
          </div>
          ${stMon
            ? `<button class="btn btn-primary btn-sm" data-action="fight" data-id="${stMon.id}">Fight</button>`
            : `<button class="btn btn-primary btn-sm" data-action="roll-slayer" data-tier="easy">New Task</button>`
          }
        </div>
      </div>
    `;

    let bodyContent = '';
    if (this.combatTab === 'areas') {
      const area = COMBAT_AREAS.find((a) => a.id === this.selectedAreaId) || COMBAT_AREAS[0];
      const mons = area.monsterIds.map((id) => MONSTERS.find((m) => m.id === id)).filter(Boolean);
      bodyContent = `
        <div class="subtabs">
          ${COMBAT_AREAS.map((a) => `<button class="subtab ${a.id === area.id ? 'active' : ''}" data-action="select-area" data-id="${a.id}">${a.name}</button>`).join('')}
        </div>
        <div class="card-grid">
          ${mons.map((m) => `
            <div class="action-card ${c?.monsterId === m.id ? 'active' : ''}">
              <div class="card-top">
                <div class="card-icon">${monsterIcon(m)}</div>
                <div class="card-title-col">
                  <div class="card-name">${m.name}</div>
                  <div class="card-meta">Lv ${m.level} • ${m.attackStyle} • ${m.maxHp} HP • Max Hit ${m.maxHit} • ${m.gpMin}-${m.gpMax} GP</div>
                </div>
                <button class="btn ${c?.monsterId === m.id ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="fight" data-id="${m.id}">${c?.monsterId === m.id ? 'Stop' : 'Fight'}</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (this.combatTab === 'slayer') {
      const area = SLAYER_AREAS.find((a) => a.id === this.selectedSlayerAreaId) || SLAYER_AREAS[0];
      const mons = area.monsterIds.map((id) => MONSTERS.find((m) => m.id === id)).filter(Boolean);
      bodyContent = `
        <div class="subtabs">
          ${SLAYER_AREAS.map((a) => `<button class="subtab ${a.id === area.id ? 'active' : ''}" data-action="select-slayer" data-id="${a.id}">${a.name}</button>`).join('')}
        </div>
        <div class="card-meta">Req: ${area.requirements} • Effect: ${area.areaEffect}</div>
        <div class="card-grid">
          ${mons.map((m) => `
            <div class="action-card ${c?.monsterId === m.id ? 'active' : ''}">
              <div class="card-top">
                <div class="card-title-col">
                  <div class="card-name">${m.name} (Lv ${m.level})</div>
                  <div class="card-meta">${m.attackStyle} • ${m.maxHp} HP • Max Hit ${m.maxHit}</div>
                </div>
                <button class="btn btn-primary btn-sm" data-action="fight" data-id="${m.id}">Fight</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (this.combatTab === 'dungeons') {
      bodyContent = `<div class="card-grid">
        ${DUNGEONS.map((d) => `
          <div class="action-card ${c?.dungeonId === d.id ? 'active' : ''}">
            <div class="card-top">
              <div class="card-icon">${svgIcon('chest', '#a855f7', 18)}</div>
              <div class="card-title-col">
                <div class="card-name">${d.name} (${d.difficulty})</div>
                <div class="card-meta">${d.monsterIds.length} Waves • Boss Lv ${d.bossLevel} • Clears: ${this.game.state.dungeonCounts[d.id] || 0}</div>
              </div>
              <button class="btn btn-primary btn-sm" data-action="dungeon" data-id="${d.id}">Enter</button>
            </div>
            <div class="card-meta">Reward: ${d.rewardsText}</div>
          </div>
        `).join('')}
      </div>`;
    } else if (this.combatTab === 'spells') {
      const magLvl = this.game.getSkillLevel('magic');
      bodyContent = `<div class="card-grid">
        ${SPELLS.map((s) => {
          const active = this.game.state.activeSpell === s.id;
          const runesTxt = Object.entries(s.runes).map(([id, q]) => `${this.game.state.bank[id] || 0}/${q} ${ITEMS[id]?.name || id}`).join(', ');
          return `
            <div class="action-card ${active ? 'active' : ''} ${magLvl < s.level ? 'locked' : ''}">
              <div class="card-top">
                <div class="card-icon">${svgIcon('magic', '#a855f7', 18)}</div>
                <div class="card-title-col">
                  <div class="card-name">${s.name} (${s.book})</div>
                  <div class="card-meta">Lv ${s.level} • Max Hit ${s.maxHit} • ${runesTxt || 'No Runes'}</div>
                </div>
                <button class="btn btn-primary btn-sm" data-action="set-spell" data-id="${s.id}" ${magLvl >= s.level ? '' : 'disabled'}>${active ? 'Selected' : 'Cast'}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>`;
    }

    this.panelBodyEl.innerHTML = `
      ${duelHtml}
      ${slayerBanner}
      <div class="combat-controls-row">
        <button class="style-pill ${this.game.state.combatStyle === 'attack' ? 'active' : ''}" data-action="style" data-id="attack">Stab (Atk)</button>
        <button class="style-pill ${this.game.state.combatStyle === 'strength' ? 'active' : ''}" data-action="style" data-id="strength">Slash (Str)</button>
        <button class="style-pill ${this.game.state.combatStyle === 'defence' ? 'active' : ''}" data-action="style" data-id="defence">Block (Def)</button>
        <button class="style-pill ${this.game.state.combatStyle === 'ranged' ? 'active' : ''}" data-action="style" data-id="ranged">Ranged</button>
        <button class="style-pill ${this.game.state.combatStyle === 'magic' ? 'active' : ''}" data-action="style" data-id="magic">Magic</button>
      </div>
      <div class="food-bar">
        ${svgIcon('cooking', '#fb923c', 16)}
        <select id="combat-food-select">
          ${foods.length === 0 ? '<option value="">No food in bank</option>' : foods.map((id) => `<option value="${id}" ${id === selFood ? 'selected' : ''}>${ITEMS[id].name} (+${ITEMS[id].heal} HP) ×${this.game.state.bank[id]}</option>`).join('')}
        </select>
        <button class="btn btn-emerald btn-sm" data-action="eat" ${selQty > 0 ? '' : 'disabled'}>Eat</button>
      </div>
      <div class="subtabs">
        <button class="subtab ${this.combatTab === 'areas' ? 'active' : ''}" data-action="combat-tab" data-tab="areas">Areas (${COMBAT_AREAS.length})</button>
        <button class="subtab ${this.combatTab === 'slayer' ? 'active' : ''}" data-action="combat-tab" data-tab="slayer">Slayer (${SLAYER_AREAS.length})</button>
        <button class="subtab ${this.combatTab === 'dungeons' ? 'active' : ''}" data-action="combat-tab" data-tab="dungeons">Dungeons (${DUNGEONS.length})</button>
        <button class="subtab ${this.combatTab === 'spells' ? 'active' : ''}" data-action="combat-tab" data-tab="spells">Spells</button>
      </div>
      ${bodyContent}
    `;
  }

  renderBank() {
    const used = this.game.getBankUsedSlots();
    const max = this.game.state.maxBankSlots;
    const entries = Object.entries(this.game.state.bank).filter(([, q]) => q > 0);
    const totalVal = entries.reduce((sum, [id, q]) => sum + (ITEMS[id]?.value || 0) * q, 0);
    this.renderPlainHeader('Island Bank', 'bank', '#fbbf24', `Total Value: ${totalVal.toLocaleString()} GP`, `${used}/${max} Slots`);

    const filters = [
      { id: 'all', label: 'All' },
      { id: 'logs', label: 'Logs' },
      { id: 'ore', label: 'Ore/Bar' },
      { id: 'food', label: 'Food' },
      { id: 'equipment', label: 'Gear' },
      { id: 'misc', label: 'Loot/Misc' },
      { id: 'collection', label: 'Collection' },
    ];

    const pending = Object.entries(this.game.state.overflow);
    const log = Object.entries(this.game.state.collectionLog);
    const collection = this.bankFilter === 'collection';
    const filtered = (collection ? log : entries).filter(([id]) => {
      const it = ITEMS[id];
      if (!it || !this.matchesSearch(it.name)) return false;
      if (collection || this.bankFilter === 'all') return true;
      if (this.bankFilter === 'ore') return it.category === 'ore' || it.category === 'bar';
      if (this.bankFilter === 'food') return it.category === 'food' || it.category === 'raw_fish';
      if (this.bankFilter === 'misc') return !['logs', 'ore', 'bar', 'food', 'raw_fish', 'equipment'].includes(it.category);
      return it.category === this.bankFilter;
    });

    this.panelBodyEl.innerHTML = `
      <button class="btn btn-primary gallery-open" data-action="gallery">Browse 3D items &amp; creatures</button>
      ${pending.length ? `<details class="action-card"><summary>Overflow · ${pending.length} stacks</summary>
        <p>These rewards move into your bank automatically when space opens.</p>
        ${pending.map(([id,qty])=>`<div class="card-meta">${this.esc(ITEMS[id]?.name || id)} × ${Number(qty).toLocaleString()}</div>`).join('')}</details>` : ''}
      ${this.searchBoxHtml('Search bank items...')}
      <div class="subtabs">
        ${filters.map((f) => `<button class="subtab ${this.bankFilter === f.id ? 'active' : ''}" data-action="bank-filter" data-tab="${f.id}">${f.label}</button>`).join('')}
      </div>
      ${collection ? `<div class="card-meta">Reward collection · ${log.length} unique items recorded since tracking began. Includes sold and spent items.</div>` : ''}
      ${filtered.length === 0
        ? '<div class="action-card"><div class="card-meta">No items match this filter.</div></div>'
        : `<div class="bank-grid">
            ${filtered.map(([id, qty]) => {
              const it = ITEMS[id];
              if (collection) return `<div class="bank-item"><div class="bank-item-head">
                ${itemButton(it)}<div class="card-title-col"><div class="card-name">${it.name}</div>
                <div class="bank-qty">×${Number(qty).toLocaleString()} collected</div></div></div></div>`;
              return `
                <div class="bank-item">
                  <div class="bank-item-head">
                    ${itemButton(it)}
                    <div class="card-title-col">
                      <div class="card-name" style="font-size:12px">${it.name}</div>
                      <div class="bank-qty">×${qty.toLocaleString()} • ${this.game.saleValue(it)} GP</div>
                    </div>
                  </div>
                  <div class="bank-actions">
                    ${it.category === 'equipment' ? `<button class="btn btn-emerald btn-sm" data-action="equip" data-id="${id}">Equip</button>` : ''}
                    ${it.heal ? `<button class="btn btn-emerald btn-sm" data-action="eat" data-id="${id}">Eat</button>` : ''}
                    ${it.prayerPoints ? `<button class="btn btn-primary btn-sm" data-action="bury" data-id="${id}" data-qty="${qty}">Bury</button>` : ''}
                    ${it.category === 'chest' ? `<button class="btn btn-primary btn-sm" data-action="open-chest" data-id="${id}" data-qty="${qty}">Open</button>` : ''}
                    ${it.category === 'potion' ? `<button class="btn btn-emerald btn-sm" data-action="drink" data-id="${id}">Drink</button>` : ''}
                    <button class="btn btn-sm" data-action="sell" data-id="${id}" data-qty="1">Sell 1</button>
                    <button class="btn btn-sm" data-action="sell" data-id="${id}" data-qty="${qty}">All</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>`
      }
    `;
  }

  renderShop() {
    this.renderPlainHeader('Market Shop', 'shop', '#f59e0b', `${this.game.state.gp.toLocaleString()} GP • ${this.game.state.slayerCoins.toLocaleString()} Slayer Coins`);
    const u = this.game.state.upgrades;

    const tierList = (title, category, ownedTier) => `
      <div class="nav-section-label" style="padding-left:0">${title}</div>
      <div class="card-grid">
        ${SHOP_UPGRADES[category].map((up) => {
          const owned = ownedTier >= up.tier;
          const isNext = up.tier === ownedTier + 1;
          return `
            <div class="action-card ${owned ? 'active' : ''}">
              <div class="card-top">
                <div class="card-icon">${itemIconHtml({...up, category}, 24)}</div>
                <div class="card-title-col">
                  <div class="card-name">${up.name}</div>
                  <div class="card-meta">${up.desc}</div>
                </div>
                ${owned ? '<span class="badge badge-green">Owned</span>' : `<button class="btn ${isNext && this.game.state.gp >= up.cost ? 'btn-primary' : ''} btn-sm" data-action="buy-upgrade" data-category="${category}" data-tier="${up.tier}" ${isNext && this.game.state.gp >= up.cost ? '' : 'disabled'}>${up.cost.toLocaleString()} GP</button>`}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    let content = '';
    if (this.shopSubTab === 'tools') {
      content = tierList('Woodcutting Axes', 'axes', u.axeTier) + tierList('Mining Pickaxes', 'pickaxes', u.pickaxeTier) + tierList('Fishing Rods', 'rods', u.rodTier);
    } else if (this.shopSubTab === 'utility') {
      content = `
        <div class="card-grid">
          <div class="action-card ${u.multiTree ? 'active' : ''}">
            <div class="card-top">
              <div class="card-title-col"><div class="card-name">Multi-Tree Cutting</div><div class="card-meta">Chop 2 trees simultaneously</div></div>
              ${u.multiTree ? '<span class="badge badge-green">Owned</span>' : `<button class="btn btn-primary btn-sm" data-action="buy-multitree" ${this.game.state.gp >= SHOP_UPGRADES.multiTreeCost ? '' : 'disabled'}>${SHOP_UPGRADES.multiTreeCost} GP</button>`}
            </div>
          </div>
          <div class="action-card">
            <div class="card-top">
              <div class="card-title-col"><div class="card-name">+12 Bank Slots</div><div class="card-meta">Capacity: ${this.game.state.maxBankSlots}</div></div>
              <button class="btn btn-primary btn-sm" data-action="buy-bank" ${this.game.state.gp >= SHOP_UPGRADES.bankSlotCost ? '' : 'disabled'}>${SHOP_UPGRADES.bankSlotCost} GP</button>
            </div>
          </div>
        </div>
        ${tierList('Cooking Fires', 'fires', u.fireTier)}
        ${tierList('Auto-Eat Upgrades', 'autoEat', u.autoEatTier)}
      `;
    } else if (this.shopSubTab === 'materials') {
      content = `<div class="card-grid">
        ${SHOP_UPGRADES.materials.map((m) => `
          <div class="action-card">
            <div class="card-top">
              <div class="card-icon">${itemIconHtml(ITEMS[m.itemId], 24)}</div><div class="card-title-col"><div class="card-name">${this.game.packQuantity(m)}× ${ITEMS[m.itemId]?.name || m.itemId}</div><div class="card-meta">${m.desc}</div></div>
              <button class="btn btn-primary btn-sm" data-action="buy-mat" data-id="${m.itemId}" ${this.game.state.gp >= this.game.packCost(m) ? '' : 'disabled'}>${this.game.packCost(m)} GP</button>
            </div>
          </div>
        `).join('')}
      </div>`;
    } else {
      content = `<div class="card-grid">
        ${SHOP_UPGRADES.slayerItems.map((s) => `
          <div class="action-card">
            <div class="card-top">
              <div class="card-title-col"><div class="card-name">${s.name}</div><div class="card-meta">${s.desc}</div></div>
              <button class="btn btn-primary btn-sm" data-action="buy-slayer" data-id="${s.id}" ${this.game.state.slayerCoins >= s.costSC ? '' : 'disabled'}>${s.costSC} SC</button>
            </div>
          </div>
        `).join('')}
      </div>`;
    }

    this.panelBodyEl.innerHTML = `
      <div class="subtabs">
        <button class="subtab ${this.shopSubTab === 'tools' ? 'active' : ''}" data-action="shop-tab" data-tab="tools">Tools</button>
        <button class="subtab ${this.shopSubTab === 'utility' ? 'active' : ''}" data-action="shop-tab" data-tab="utility">Utility</button>
        <button class="subtab ${this.shopSubTab === 'materials' ? 'active' : ''}" data-action="shop-tab" data-tab="materials">Materials/Seeds</button>
        <button class="subtab ${this.shopSubTab === 'slayer' ? 'active' : ''}" data-action="shop-tab" data-tab="slayer">Slayer</button>
      </div>
      ${content}
    `;
  }

  renderEquipment() {
    const pStats = this.game.getCombatStats();
    this.renderPlainHeader('Equipment', 'shield', '#60a5fa', '11 Gear Slots + Potion & Familiar', `CB Lv ${pStats.combatLevel}`);
    const slots = [
      { key: 'helmet', label: 'Helmet' }, { key: 'cape', label: 'Cape' },
      { key: 'amulet', label: 'Amulet' }, { key: 'body', label: 'Platebody' },
      { key: 'legs', label: 'Platelegs' }, { key: 'gloves', label: 'Gloves' },
      { key: 'boots', label: 'Boots' }, { key: 'ring', label: 'Ring' },
      { key: 'weapon', label: 'Weapon' }, { key: 'shield', label: 'Shield' },
      { key: 'quiver', label: 'Quiver' },
    ];
    const bankGear = Object.entries(this.game.state.bank).filter(([id, q]) => q > 0 && ITEMS[id]?.category === 'equipment');

    this.panelBodyEl.innerHTML = `
      <div class="dressing-room"><small>Drag to rotate · Select gear to inspect</small></div>
      <div class="stat-summary">
        <div class="stat-row"><span>Melee Atk/Str</span><strong>+${pStats.atkBonus} / +${pStats.strBonus}</strong></div>
        <div class="stat-row"><span>Ranged / Magic</span><strong>+${pStats.rngBonus} / +${pStats.magBonus}</strong></div>
        <div class="stat-row"><span>Defence Bonus</span><strong>+${pStats.defBonus}</strong></div>
        <div class="stat-row"><span>Damage Red.</span><strong>${Math.round(pStats.damageReduction * 100)}%</strong></div>
      </div>
      <div class="equip-grid">
        ${slots.map((s) => {
          const it = this.game.state.equipment[s.key] ? ITEMS[this.game.state.equipment[s.key]] : null;
          return `
            <div class="equip-slot">
              <div class="card-meta">${s.label}</div>
              <div class="card-top">
                ${itemButton(it)}
                <div class="card-title-col">
                  <div class="card-name" style="font-size:11px">${it ? it.name : 'Empty'}${it && s.key === 'quiver' ? ' ×' + (this.game.state.quiverQty || 1) : ''}</div>
                </div>
              </div>
              ${it ? `<button class="btn btn-sm" data-action="unequip" data-slot="${s.key}">Unequip</button>` : ''}
            </div>
          `;
        }).join('')}
      </div>
      <div class="nav-section-label" style="padding-left:0">Gear in Bank (${bankGear.length})</div>
      <div class="card-grid">
        ${bankGear.slice(0, 30).map(([id, q]) => {
          const it = ITEMS[id];
          return `
            <div class="action-card">
              <div class="card-top">
                ${itemButton(it)}
                <div class="card-title-col">
                  <div class="card-name">${it.name} (×${q})</div>
                  <div class="card-meta">Slot: ${it.slot} • Req Lv ${it.reqLevel || 1}</div>
                </div>
                <button class="btn btn-emerald btn-sm" data-action="equip" data-id="${id}">Equip</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    this.mountOutfit();
  }

  updateLiveBars() {
    const cue = this.sceneCtrl.cue;
    const act = cue?.pet ? null : cue || this.game.state.activeActivity;
    if (!act) {
      if (this.pillIconEl.dataset.icon !== 'overview') {
        this.pillIconEl.innerHTML = tradeIcon('overview');
        this.pillIconEl.dataset.icon = 'overview';
      }
      this.pillTitleEl.textContent = 'Melvor Isle';
      this.pillSubEl.textContent = 'Choose a skill';
      this.pillBarEl.style.width = '0%';
      this.pillMetaEl.textContent = 'Ready';
      this.pillStopBtn.classList.add('hidden');
    } else {
      this.pillStopBtn.classList.toggle('hidden', !!cue);
      const meta = SKILLS_META[act.type] || { iconKey: 'sword', color: '#ef4444', name: act.type };
      if (this.pillIconEl.dataset.icon !== act.type) {
        this.pillIconEl.innerHTML = tradeIcon(act.type, svgIcon(meta.iconKey, meta.color, 18));
        this.pillIconEl.dataset.icon = act.type;
      }

      if (act.type === 'combat' && this.game.state.combat) {
        const c = this.game.state.combat;
        const m = MONSTERS.find((x) => x.id === c.monsterId);
        this.pillTitleEl.textContent = `Fighting ${m?.name || 'Monster'}`;
        this.pillSubEl.textContent = `Hero ${this.game.state.playerHp}/${this.game.getPlayerMaxHp()} HP`;
        this.pillBarEl.style.width = `${c.respawning ? 0 : (c.enemyHp / c.enemyMaxHp) * 100}%`;
        this.pillMetaEl.textContent = c.respawning ? `Respawn ${c.respawnTimer.toFixed(1)}s` : `${c.enemyHp}/${c.enemyMaxHp} HP`;
      } else {
        const elapsed = act.type === 'woodcutting' ? act.trees[0].elapsed : act.elapsed;
        const dur = act.type === 'woodcutting' ? act.trees[0].duration : act.duration;
        const travelling = this.sceneCtrl.hero.isMoving;
        const task = cue?.type === 'farming' ? (cue.plant ? 'Planting' : 'Harvesting') + ' plot ' + (cue.plotIdx + 1)
          : cue?.type === 'township' ? 'Building in town' : cue?.building ? 'Building an obstacle' : cue ? meta.name : 'Training ' + meta.name;
        this.pillTitleEl.textContent = travelling ? 'Walking to ' + meta.name : task;
        this.pillSubEl.textContent = `Lv ${this.game.getSkillLevel(act.type)}`;
        this.pillBarEl.style.width = `${Math.min(100, (elapsed / dur) * 100).toFixed(1)}%`;
        this.pillMetaEl.textContent = travelling ? 'On the way' : `${Math.max(0, dur - elapsed).toFixed(1)}s`;
      }
    }

    // Live bars inside current panel
    if (this.currentView === 'woodcutting' && act?.type === 'woodcutting') {
      for (const t of act.trees) {
        const bar = this.panelBodyEl.querySelector(`[data-bar-id="wc:${t.id}"]`);
        if (bar) bar.style.width = `${((t.elapsed / t.duration) * 100).toFixed(1)}%`;
      }
    } else if (this.currentView === 'mining') {
      for (const o of MINING_ORES) {
        const rock = this.game.state.miningRocks[o.id];
        const rBar = this.panelBodyEl.querySelector(`[data-rock-bar="${o.id}"]`);
        const rTxt = this.panelBodyEl.querySelector(`[data-rock-text="${o.id}"]`);
        if (rBar) rBar.style.width = rock.depleted ? '0%' : `${((rock.hp / rock.maxHp) * 100).toFixed(1)}%`;
        if (rTxt) rTxt.textContent = rock.depleted ? `Respawning ${Math.ceil(rock.respawnRemaining)}s` : `${rock.hp}/${rock.maxHp}`;
      }
      if (act?.type === 'mining') {
        const rock = this.game.state.miningRocks[act.oreId];
        const bar = this.panelBodyEl.querySelector(`[data-bar-id="mine:${act.oreId}"]`);
        if (bar) bar.style.width = rock.depleted ? '0%' : `${((act.elapsed / act.duration) * 100).toFixed(1)}%`;
      }
    } else if (this.currentView === 'farming') {
      this.game.state.farmingPlots.forEach((plot, idx) => {
        if (!plot.cropId) return;
        const bar = this.panelBodyEl.querySelector(`[data-farm-bar="${idx}"]`);
        if (bar) bar.style.width = `${plot.ready ? 100 : ((plot.elapsed / plot.duration) * 100).toFixed(1)}%`;
      });
    } else if (this.currentView === 'combat' && act?.type === 'combat' && this.game.state.combat) {
      const c = this.game.state.combat;
      const mon = MONSTERS.find((m) => m.id === c.monsterId);
      const pStats = this.game.getCombatStats();
      const maxHp = this.game.getPlayerMaxHp();
      const setW = (sel, pct) => {
        const el = this.panelBodyEl.querySelector(sel);
        if (el) el.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`;
      };
      setW('[data-combat-bar="player-hp"]', (this.game.state.playerHp / maxHp) * 100);
      setW('[data-combat-bar="enemy-hp"]', c.respawning ? 0 : (c.enemyHp / c.enemyMaxHp) * 100);
      setW('[data-combat-bar="player-atk"]', (c.playerTimer / pStats.attackSpeed) * 100);
      setW('[data-combat-bar="enemy-atk"]', mon ? (c.enemyTimer / mon.attackSpeed) * 100 : 0);
      const pTxt = this.panelBodyEl.querySelector('[data-combat-text="player-hp"]');
      if (pTxt) pTxt.textContent = `${this.game.state.playerHp} / ${maxHp}`;
      const eTxt = this.panelBodyEl.querySelector('[data-combat-text="enemy-hp"]');
      if (eTxt) eTxt.textContent = c.respawning ? `Respawn ${c.respawnTimer.toFixed(1)}s` : `${c.enemyHp} / ${c.enemyMaxHp}`;
    } else if (act) {
      const key = act.recipeId || act.fishId || act.logId || act.npcId || act.constId || (act.type === 'agility' ? 'run' : '');
      const bar = this.panelBodyEl.querySelector(`[data-bar-id="${act.type}:${key}"]`);
      if (bar) bar.style.width = `${Math.min(100, (act.elapsed / act.duration) * 100).toFixed(1)}%`;
    }
  }

  showToast(text, kind = 'info') {
    const div = document.createElement('div');
    div.className = `toast ${kind === 'levelup' ? 'levelup' : ''}`;
    div.textContent = text;
    this.toastEl.appendChild(div);
    setTimeout(() => div.remove(), 3400);
  }

  openOfflineModal(summary) {
    const mins = Math.floor(summary.elapsedSec / 60);
    const secs = summary.elapsedSec % 60;
    const itemsList = Object.entries(summary.items)
      .map(([id, qty]) => `<li>${ITEMS[id]?.name || id}: <strong>+${qty.toLocaleString()}</strong></li>`)
      .join('');
    this.modalCardEl.innerHTML = `
      <h2>Welcome Back!</h2>
      <div class="card-meta">Offline progress (${mins}m ${secs}s):</div>
      <div class="stat-summary">
        <div class="stat-row"><span>XP Gained</span><strong>+${summary.xp.toLocaleString()}</strong></div>
        <div class="stat-row"><span>GP Earned</span><strong>+${summary.gp.toLocaleString()}</strong></div>
        <div class="stat-row"><span>Township taxes ready</span><strong>+${(summary.taxes || 0).toLocaleString()}</strong></div>
        <div class="stat-row"><span>Kills</span><strong>${summary.kills}</strong></div>
      </div>
      ${itemsList ? `<ul style="margin:0;padding-left:18px;font-size:13px;max-height:150px;overflow:auto">${itemsList}</ul>` : ''}
      <div class="modal-actions"><button id="modal-close-btn" class="btn btn-primary">Continue</button></div>
    `;
    this.modalOverlayEl.classList.remove('hidden');
    document.getElementById('modal-close-btn').addEventListener('click', () => this.closeModal());
  }

  syncPaceButtons() {
    document.querySelectorAll('#welcome-diff-grid .diff-card').forEach((el) => {
      const selected = el.dataset.diff === this.welcomeDiff;
      el.classList.toggle('selected', selected);
      el.setAttribute('aria-pressed', String(selected));
    });
  }

  setAuthTab(tab) {
    const isLogin = tab === 'login';
    this.authOverlayEl.querySelector('.welcome-title').textContent = isLogin ? 'Welcome back' : 'Welcome to the isle';
    this.authTabLoginEl.setAttribute('aria-pressed', String(isLogin));
    this.authTabRegEl.setAttribute('aria-pressed', String(!isLogin));
    this.authTabLoginEl.classList.toggle('active', isLogin);
    this.authTabRegEl.classList.toggle('active', !isLogin);
    this.authLoginFormEl.classList.toggle('hidden', !isLogin);
    this.authRegFormEl.classList.toggle('hidden', isLogin);
    this.authErrorEl.classList.add('hidden');
    document.getElementById('confirm-mail').classList.add('hidden');
    if (matchMedia('(pointer: fine)').matches) {
      (isLogin ? (this.localOnly.checked ? this.loginUserEl : document.getElementById("cloud-email")) : this.regUserEl).focus({ preventScroll: true });
    }
  }

  showAuthScreen(defaultTab = 'login', { preferCloud = false } = {}) {
    document.getElementById('remember-cloud').checked=false;
    this.localOnly.checked = !preferCloud;
    this.localOnly.onchange();
    document.getElementById('reg-email').value='';
    this.welcomeDiff = 'medium';
    document.getElementById('cloud-email').value='';
    this.loginPassEl.value = '';
    this.regPassEl.value = '';
    this.regPass2El.value = '';
    this.syncPaceButtons();
    this.authOverlayEl.classList.remove('hidden');
    this.authOverlayEl.scrollTop = 0;
    this.setAuthTab(defaultTab);
  }

  hideAuthScreen() {
    this.authOverlayEl.classList.add('hidden');
  }

  showAuthError(msg) {
    this.authErrorEl.textContent = msg;
    this.authErrorEl.classList.remove('hidden');
  }

  async requestAccountMail(recover) {
    if(this.authBusy || this.localOnly.checked) return;
    const input=document.getElementById('cloud-email');
    if(!input.reportValidity()) return;
    const notice=document.getElementById('confirm-mail');
    this.authErrorEl.classList.add('hidden');
    notice.classList.remove('hidden');
    notice.textContent='Requesting email…';
    this.authBusy=true;
    try {
      await this.sendAccountMail(input.value.trim(),recover);
      notice.textContent=recover ? 'If you have a cloud account, check your inbox for a password reset link.' :
        'If your email still needs confirming, check your inbox for a new link.';
    } catch(e) {
      notice.classList.add('hidden');
      this.showAuthError(e.message);
    } finally { this.authBusy=false; }
  }

  showPasswordReset(token) {
    const reset=this.passwordReset(token);
    const form=document.getElementById('reset-form');
    const cancel=document.getElementById('reset-cancel');
    const toggle=active=>{
      form.classList.toggle('hidden',!active);
      this.authLoginFormEl.classList.toggle('hidden',active);
      this.authTabLoginEl.parentElement.classList.toggle('hidden',active);
      this.localOnly.closest('.welcome-sub').classList.toggle('hidden',active);
      this.authOverlayEl.querySelector('.welcome-title').textContent=active?'Choose a new password':'Welcome back';
      this.authErrorEl.classList.add('hidden');
      if(!active){
        form.reset();
        form.onsubmit=cancel.onclick=null;
        this.setAuthTab('login');
      }
    };
    toggle(true);
    cancel.onclick=()=>{if(!this.authBusy) toggle(false)};
    form.onsubmit=async e=>{
      e.preventDefault();
      if(this.authBusy) return;
      const password=document.getElementById('reset-pass').value;
      if(password!==document.getElementById('reset-repeat').value) return this.showAuthError('Passwords do not match.');
      this.authBusy=true;
      try {
        const email=await reset(password);
        toggle(false);
        document.getElementById('cloud-email').value=email;
        const notice=document.getElementById('confirm-mail');
        notice.textContent='Password updated. Sign in with your new password.';
        notice.classList.remove('hidden');
      } catch(err) { this.showAuthError(err.message); }
      finally { this.authBusy=false; }
    };
  }

  submitLogin() { return this.submitAccount(false); }
  submitRegister() { return this.submitAccount(true); }

  async submitAccount(create) {
    if (!this.auth || this.authBusy) return;
    const username = (create ? this.regUserEl : this.loginUserEl).value.trim();
    const password = (create ? this.regPassEl : this.loginPassEl).value;
    const email = document.getElementById(create ? 'reg-email' : 'cloud-email').value.trim();
    const local = this.localOnly.checked;
    const notice = document.getElementById('confirm-mail');
    notice.classList.add('hidden');
    this.authErrorEl.classList.add('hidden');
    if (create && !/^[a-zA-Z0-9_-]{3,16}$/.test(username)) {
      return this.showAuthError('Username must be 3–16 characters (letters, numbers, _ or -).');
    }
    if (create && password !== this.regPass2El.value) return this.showAuthError('Passwords do not match.');
    if (!local && (!email || !password)) return this.showAuthError('Enter your email and password.');
    if (create && !local && password.length < 8) return this.showAuthError('Choose a password with at least 8 characters.');
    const controls = this.authOverlayEl.querySelectorAll('button,input:not([disabled])');
    this.authBusy = true;
    controls.forEach(el=>el.disabled=true);
    try {
      const account = !local
        ? await this.cloudLogin(username,email,password,create ? this.welcomeDiff : undefined,!create && document.getElementById("remember-cloud").checked)
        : create
          ? await this.auth.register({username,password,confirmPassword:this.regPass2El.value,difficulty:this.welcomeDiff})
          : await this.auth.login({username,password});
      this.loginPassEl.value = this.regPassEl.value = this.regPass2El.value = '';
      this.hideAuthScreen();
      this.hooks.onAccountReady?.(account,create);
      if (!local) this.showToast('Cloud saves active', 'info');
    } catch(err) {
      if (err.pendingConfirmation) {
        this.loginPassEl.value = this.regPassEl.value = this.regPass2El.value = '';
        this.setAuthTab('login');
        this.loginUserEl.value=username;
        document.getElementById('cloud-email').value=email;
        notice.textContent=err.message;
        notice.classList.remove('hidden');
      } else this.showAuthError(err.message || 'Could not access your character.');
    } finally {
      controls.forEach(el=>el.disabled=false);
      this.authBusy=false;
    }
  }

  openResetConfirmModal() {
    let chosenDiff = this.game.state.difficulty || 'medium';
    this.modalCardEl.innerHTML = `
      <h2>Reset Account?</h2>
      <div class="card-meta">Resetting <strong>${this.esc(this.game.state.playerName || this.auth?.currentAccount?.username || 'this account')}</strong> erases all skill levels, bank items, and GP. Pick your new XP rate:</div>
      <div class="combat-controls-row" id="reset-diff-row">
        ${Object.values(DIFFICULTY_MODES).map((d) => `
          <button type="button" class="style-pill ${chosenDiff === d.id ? 'active' : ''}" data-reset-diff="${d.id}">${d.name} (${d.xpMult}×)</button>
        `).join('')}
      </div>
      <div class="modal-actions">
        <button id="modal-close-btn" class="btn">Cancel</button>
        <button id="btn-confirm-reset" class="btn btn-reset-account" style="width:auto;padding:7px 14px">Yes, Reset Account</button>
      </div>
    `;
    this.modalOverlayEl.classList.remove('hidden');
    document.getElementById('reset-diff-row').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-reset-diff]');
      if (!btn) return;
      chosenDiff = btn.dataset.resetDiff;
      document.querySelectorAll('#reset-diff-row [data-reset-diff]').forEach((el) => {
        el.classList.toggle('active', el.dataset.resetDiff === chosenDiff);
      });
    });
    document.getElementById('modal-close-btn').addEventListener('click', () => this.closeModal());
    document.getElementById('btn-confirm-reset').addEventListener('click', () => {
      if (!this.game.resetSave(chosenDiff)) return this.showToast('Resolve pending trades and save issues before resetting.', 'warn');
      this.closeModal();
      this.showToast(`Account reset! (${DIFFICULTY_MODES[chosenDiff].short})`, 'info');
    });
  }

  refreshSoundButtons() {
    const muted = this.sound.muted;
    const button = document.getElementById('btn-sound');
    button.innerHTML = svgIcon(muted ? 'soundOff' : 'soundOn', '#f1f5f9', 16);
    button.title = muted ? 'Unmute sound' : 'Mute sound';
    button.setAttribute('aria-label', button.title);
    const toggle = document.getElementById('audio-toggle');
    if (toggle) toggle.textContent = muted ? 'Unmute' : 'Mute all';
  }

  toggleSound() {
    this.sound.toggleMute();
    this.refreshSoundButtons();
  }

  openSettingsModal() {
    const saveJson = this.game.exportSave();
    const curDiff = this.game.state.difficulty;
    this.modalCardEl.innerHTML = `
      <h2>Save &amp; Settings</h2>
      <section class="sound-mix" aria-label="Sound settings">
        <div><strong>Island sound</strong><button id="audio-toggle" class="btn btn-sm"></button></div>
        ${Object.entries(this.sound.levels).map(([name, level]) => `
          <label>${name[0].toUpperCase()+name.slice(1)}
            <input type="range" min="0" max="100" value="${level}" data-volume="${name}">
            <span>${level}%</span>
          </label>`).join('')}
        <label class="voice-option"><input type="checkbox" id="read-lines" ${this.sound.readAloud?'checked':''}>Read dialogue aloud when a local English voice is available</label>
      </section>
      <h3 class="atlas-title">Training pace</h3>
      <div class="combat-controls-row" id="settings-diff-row">
        ${Object.values(DIFFICULTY_MODES).map((d) => `
          <button type="button" class="style-pill ${curDiff === d.id ? 'active' : ''}" data-set-diff="${d.id}">${d.name} (${d.xpMult}×)</button>
        `).join('')}
      </div>
      <details class="save-tools">
        <summary>Back up or restore a save</summary>
        <p id="save-message" class="card-meta">${this.esc(this.game.saveMessage || '')}</p>
        <div id="save-backups" class="modal-actions"></div>
        <p class="card-meta">Copy this save somewhere safe. To restore an earlier save, paste it here and choose Import.</p>
        <textarea id="save-json-area" aria-label="Save data" class="modal-textarea" spellcheck="false">${this.esc(saveJson)}</textarea>
        <div class="modal-actions">
          <button id="btn-copy-save" class="btn btn-primary">Copy save</button>
          <button id="btn-import-save" class="btn btn-emerald">Import</button>
        </div>
      </details>
      <div class="card-meta">Your progress saves in this browser every 15 seconds.</div>
      <div class="modal-actions">
        <button id="btn-reset-save" class="btn btn-reset-account" style="width:auto;padding:7px 14px">Reset Account</button>
        <button id="modal-close-btn" class="btn btn-primary">Close</button>
      </div>
    `;
    this.modalOverlayEl.classList.remove('hidden');
    this.refreshSoundButtons();
    this.cloudSettings?.(this.modalCardEl.querySelector('.save-tools').parentElement);
    this.displaySettings?.(this.modalCardEl);
    document.getElementById('read-lines').onchange = e => {
      this.sound.readAloud=e.target.checked;
      this.sound.save();
      this.sound.speak('shop','Come in and warm up!',0);
    };
    document.getElementById('audio-toggle').onclick = () => this.toggleSound();
    for (const slider of this.modalCardEl.querySelectorAll('[data-volume]')) {
      slider.oninput = () => {
        this.sound.setLevel(slider.dataset.volume, slider.valueAsNumber);
        slider.nextElementSibling.textContent = slider.value + '%';
      };
      slider.onchange = () => {
        if (slider.dataset.volume === 'effects') this.sound.play('open');
      };
    }
    document.getElementById('settings-diff-row').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-set-diff]');
      if (!btn) return;
      this.game.setDifficulty(btn.dataset.setDiff);
      this.openSettingsModal();
    });
    document.getElementById('modal-close-btn').addEventListener('click', () => this.closeModal());
    for (const backup of this.game.listBackups()) {
      const button = document.createElement('button');
      button.className = 'btn btn-primary';
      button.textContent = 'Preview ' + new Date(backup.lastSavedAt).toLocaleString();
      button.onclick = () => {
        document.getElementById('save-json-area').value = backup.raw;
        this.showToast('Backup selected. Choose Import to restore it.', 'info');
      };
      document.getElementById('save-backups').append(button);
    }
    document.getElementById('btn-copy-save').onclick = async () => {
      const field = document.getElementById('save-json-area');
      field.select();
      try {
        await navigator.clipboard.writeText(field.value);
        this.showToast('Save copied.', 'info');
      } catch {
        this.showToast('Copy the selected save using your device’s Copy command.', 'info');
      }
    };
    document.getElementById('btn-import-save').addEventListener('click', () => {
      try {
        this.game.importSave(document.getElementById('save-json-area').value.trim());
        this.closeModal();
        this.showToast('Save imported!', 'info');
      } catch {
        this.showToast('Import failed. Check the save, storage and pending trades.', 'warn');
      }
    });
    document.getElementById('btn-reset-save').addEventListener('click', () => {
      this.openResetConfirmModal();
    });
  }

  openPlayerActionModal(peerId) {
    if (!this.mp) return;
    const peer = this.mp.peers.get(peerId);
    if (!peer) {
      this.showToast('Player is no longer online.', 'warn');
      return;
    }
    const isPeerAdmin = Boolean(peer.isAdmin || peer.accountRole === 'admin');
    const peerUserLower = String(peer.username || peer.name || '').trim().toLowerCase();
    const isBuiltInAdmin = ADMIN_ALLOWED_NAMES.includes(peerUserLower);
    const canLocalAdmin = this.game.isAdminAuthorized();

    this.activeModalKind = 'player-actions';
    this.modalCardEl.classList.remove('modal-card-wide');
    this.modalCardEl.innerHTML = `
      <div class="card-top">
        <div class="card-icon">${svgIcon('users', '#38bdf8', 22)}</div>
        <div class="card-title-col">
          <h2 style="margin:0;font-size:18px">${this.esc(peer.name || 'Friend')}${isPeerAdmin ? ' <span class="admin-tag">[ADMIN]</span>' : ''}</h2>
          <div class="card-meta">Combat Lv ${Number(peer.combatLvl) || 3} • HP ${Number(peer.hp ?? 100)}/${Number(peer.maxHp ?? 100)} • ${this.esc(String((peer.match && peer.activity) || peer.detail || peer.activity || 'Idle').slice(0, 150))}</div>
        </div>
      </div>
      <div class="player-action-grid">
        <button id="pa-trade-btn" class="btn btn-emerald">Trade Items / GP</button>
        <button id="pa-locate-btn" class="btn btn-primary">${peer.match ? 'Spectate match' : 'Locate &amp; follow'}</button>
        <button class="btn btn-primary" data-invite="grid">Noughts &amp; crosses</button>
        <button class="btn btn-primary" data-invite="rps">Rock paper scissors</button>
        <button id="pa-dance-btn" class="btn btn-primary" data-invite="dance">Invite to dance-off</button>
        ${this.sceneCtrl.environment?.snow > 0.16 ? '<button id="pa-snowball-btn" class="btn btn-primary" data-invite="snowball">Throw a snowball</button>' : ''}
        <small style="grid-column:1 / -1">Play starts only if they accept within 5 seconds.</small>
        ${canLocalAdmin && !isPeerAdmin ? `<button id="pa-set-admin-btn" class="btn btn-reset-account" style="grid-column:1 / -1">Set Admin</button>` : ''}
        ${canLocalAdmin && isPeerAdmin && !isBuiltInAdmin ? `<button id="pa-revoke-admin-btn" class="btn btn-danger" style="grid-column:1 / -1">Revoke Admin</button>` : ''}
      </div>
      <div class="modal-actions">
        <button id="modal-close-btn" class="btn">Close</button>
      </div>
    `;
    this.modalOverlayEl.classList.remove('hidden');

    document.getElementById('pa-trade-btn').addEventListener('click', () => this.initiateTrade(peerId));
    document.getElementById('pa-locate-btn').addEventListener('click', () => {
      this.sceneCtrl.flyToPeer(peerId);
      this.closeModal();
    });
    for (const button of this.modalCardEl.querySelectorAll('[data-invite]')) {
      button.addEventListener('click', () => {
        this.closeModal();
        this.sceneCtrl.social.invite(peerId, button.dataset.invite);
      });
    }
    const setAdminBtn = document.getElementById('pa-set-admin-btn');
    if (setAdminBtn) setAdminBtn.addEventListener('click', () => this.sendSetAdmin(peerId, true));
    const revokeAdminBtn = document.getElementById('pa-revoke-admin-btn');
    if (revokeAdminBtn) revokeAdminBtn.addEventListener('click', () => this.sendSetAdmin(peerId, false));
    document.getElementById('modal-close-btn').addEventListener('click', () => this.closeModal());
    this.sceneCtrl.islandSocial?.decorate(peerId);
  }

  sendSetAdmin(peerId, grant) {
    if (!this.mp || !this.game.isAdminAuthorized()) return;
    const peer = this.mp.peers.get(peerId);
    if (!peer) {
      this.showToast('Player went offline.', 'warn');
      this.closeModal();
      return;
    }
    const targetName = peer.username || peer.name;
    const newRole = grant ? 'admin' : 'player';
    this.mp.sendDirect(peerId, {
      type: 'set_admin',
      grant: Boolean(grant),
      targetUsername: targetName,
    });
    if (this.auth && targetName) {
      this.auth.setAccountRole(targetName, newRole);
    }
    peer.accountRole = newRole;
    this.closeModal();
    this.updateMultiplayerLists();
    this.showToast(
      grant ? `Granted Admin rights to ${peer.name}!` : `Revoked Admin rights from ${peer.name}.`,
      grant ? 'levelup' : 'info'
    );
  }

  offerSignature(offer) {
    const cleanGp = Math.max(0, Math.floor(Number(offer?.gp) || 0));
    const entries = Object.entries(offer?.items || {})
      .map(([id, q]) => [id, Math.max(0, Math.floor(Number(q) || 0))])
      .filter(([, q]) => q > 0)
      .sort((a, b) => a[0].localeCompare(b[0]));
    return JSON.stringify({ gp: cleanGp, items: entries });
  }

  sanitizeOffer(rawOffer) {
    const gp = Math.max(0, Math.floor(Number(rawOffer?.gp) || 0));
    const items = {};
    if (rawOffer?.items && typeof rawOffer.items === 'object') {
      for (const [id, q] of Object.entries(rawOffer.items)) {
        const qty = Math.max(0, Math.floor(Number(q) || 0));
        if (qty > 0 && Object.hasOwn(ITEMS, id)) items[id] = qty;
      }
    }
    return { gp, items };
  }

  tradePartner(id) {
    const name = this.mp.peers.get(id)?.username;
    return typeof name === 'string' ? name.toLowerCase() : null;
  }

  retryTrade() {
    const s = this.tradeSession;
    if (this.incomingTrade && this.incomingTrade.owner !== this.game.saveKey) this.incomingTrade = null;
    if (s && s.owner !== this.game.saveKey) this.tradeSession = null;
    else if (s && Date.now() >= s.expires) this.cancelActiveTrade();
    const hold = this.game.state.tradeEscrow;
    if (hold?.cloud) {
      if (this.tradeSession?.myConfirmed) this.sendConfirmation();
      return pollCloudTrade(this);
    }
    if (hold && this.game.saveKey) {
      const matches = [...this.mp.peers.keys()].filter(id => this.tradePartner(id) === hold.partner);
      const peer = matches.length === 1 ? matches[0] : null;
      if (peer) this.mp.sendDirect(peer, { type: 'trade_reserved', tradeId: hold.tradeId,
        mySig: this.offerSignature(hold.myOffer), theirSig: this.offerSignature(hold.theirOffer) });
    } else if (this.tradeSession?.myConfirmed) this.sendConfirmation();
  }

  sendConfirmation() {
    const s = this.tradeSession;
    this.mp.sendDirect(s.peerId, {
      type: 'trade_confirm', tradeId: s.tradeId,
      mySig: this.offerSignature(s.myOffer), theirSig: this.offerSignature(s.theirOffer),
    });
  }

  finishTrade(ok) {
    this.tradeSession = null;
    if (this.activeModalKind === 'trade') this.closeModal();
    this.game.emit('state_changed');
    if (ok) this.sound?.play('buy');
    const text = ok ? 'Trade completed.' : 'Trade cancelled. Nothing exchanged.';
    this.pushOsrsMessage({ channel: 'trade', text });
    this.showToast(text, ok ? 'levelup' : 'warn');
  }

  pendingTradeMessage() {
    const hold=this.game.state.tradeEscrow;
    return hold.cloud ? 'Trade pending. Cloud settlement resumes automatically when connected.' :
      'Reconnect with '+hold.partner+' to settle the previous trade.';
  }

  initiateTrade(peerId) {
    if (!this.mp) return;
    const partner = this.tradePartner(peerId);
    if (!this.game.saveKey || !partner || partner === this.auth?.currentAccount?.usernameLower) return this.showToast('Waiting for player details.', 'warn');
    if (this.game.state.tradeEscrow) return this.showToast(this.pendingTradeMessage(), 'warn');
    if (this.tradeSession || this.incomingTrade) {
      this.showToast('Finish or cancel your current trade first.', 'warn');
      return;
    }
    const peer = this.mp.peers.get(peerId);
    if (!peer) {
      this.showToast('Player is no longer online.', 'warn');
      return;
    }
    const cloud = cloudPair(this,peer);
    if ((this.hasCloudSession?.() || this.cloudClient?.() || peer.cloudOwner) && !cloud)
      return this.showToast('Both players must sync distinct cloud accounts, or both use local mode.', 'warn');
    const tradeId = crypto.randomUUID();
    this.tradeSession = {
      tradeId, cloud, partner, coordinator: true, owner: this.game.saveKey, expires: Date.now()+120000,
      peerId,
      peerName: peer.name || 'Friend',
      status: 'pending',
      myOffer: { gp: 0, items: {} },
      theirOffer: { gp: 0, items: {} },
      myConfirmed: false,
      theirConfirmed: false,
      search: '',
      addQty: 1,
      completed: false,
    };
    this.mp.sendDirect(peerId, { type: cloud ? 'trade_cloud' : 'trade_request_v2', tradeId });
    this.pushOsrsMessage({ channel: 'trade', text: `Sending trade offer to ${peer.name || 'Friend'}...` });

    this.activeModalKind = 'trade-invite';
    this.modalCardEl.classList.remove('modal-card-wide');
    this.modalCardEl.innerHTML = `
      <h2>Trade Request Sent</h2>
      <div class="card-meta">Waiting for <strong>${this.esc(peer.name || 'Friend')}</strong> to accept your trade request...</div>
      <div class="modal-actions">
        <button id="trade-cancel-pending-btn" class="btn btn-danger">Cancel Request</button>
      </div>
    `;
    this.modalOverlayEl.classList.remove('hidden');
    document.getElementById('trade-cancel-pending-btn').addEventListener('click', () => this.cancelActiveTrade());
  }

  openIncomingTradeModal() {
    const req = this.incomingTrade;
    if (!req) return;
    this.activeModalKind = 'trade-invite';
    this.modalCardEl.classList.remove('modal-card-wide');
    this.modalCardEl.innerHTML = `
      <h2>Incoming Trade Request</h2>
      <div class="card-meta"><strong>${this.esc(req.peerName)}</strong> wants to trade items &amp; GP with you.</div>
      <div class="modal-actions">
        <button id="trade-decline-btn" class="btn btn-danger">Decline</button>
        <button id="trade-accept-btn" class="btn btn-emerald">Accept Trade</button>
      </div>
    `;
    this.modalOverlayEl.classList.remove('hidden');

    document.getElementById('trade-decline-btn').addEventListener('click', () => {
      if (this.incomingTrade && this.mp) {
        this.mp.sendDirect(this.incomingTrade.peerId, { type: 'trade_decline', tradeId: this.incomingTrade.tradeId });
      }
      this.incomingTrade = null;
      this.closeModal();
    });

    document.getElementById('trade-accept-btn').addEventListener('click', () => {
      const accepted = this.incomingTrade;
      if (!accepted || !this.mp || accepted.owner !== this.game.saveKey) return;
      this.incomingTrade = null;
      this.tradeSession = {
        tradeId: accepted.tradeId, cloud: accepted.cloud, partner: accepted.partner, owner: accepted.owner, expires: Date.now()+120000,
        peerId: accepted.peerId,
        peerName: accepted.peerName,
        status: 'active',
        myOffer: { gp: 0, items: {} },
        theirOffer: { gp: 0, items: {} },
        myConfirmed: false,
        theirConfirmed: false,
        search: '',
        addQty: 1,
        completed: false,
      };
      this.mp.sendDirect(accepted.peerId, { type: 'trade_accept', tradeId: accepted.tradeId });
      this.renderTradeModal();
    });
  }

  cancelActiveTrade(notifyPeer = true) {
    if(this.tradeSession?.cloud) cancelCloudTrade(this);
    if (notifyPeer && this.tradeSession && this.mp) {
      this.mp.sendDirect(this.tradeSession.peerId, {
        type: 'trade_cancel',
        tradeId: this.tradeSession.tradeId,
      });
    }
    this.tradeSession = null;
    this.closeModal();
    if (this.game.state.tradeEscrow) this.showToast(this.pendingTradeMessage(), 'info');
  }

  pushTradeOfferUpdate() {
    const s = this.tradeSession;
    if (!s || s.status !== 'active' || s.completed || !this.mp) return;
    s.myConfirmed = false;
    s.theirConfirmed = false;
    this.mp.sendDirect(s.peerId, {
      type: 'trade_offer',
      tradeId: s.tradeId,
      offer: s.myOffer, revision: s.revision = (s.revision || 0) + 1,
    });
    this.refreshTradeModalParts();
  }

  confirmActiveTrade() {
    const s = this.tradeSession;
    if (!s || s.status !== 'active' || s.completed || !this.mp) return;
    if (s.myOffer.gp > this.game.state.gp) {
      this.showToast('You do not have enough GP!', 'warn');
      return;
    }
    for (const [id, q] of Object.entries(s.myOffer.items)) {
      if ((this.game.state.bank[id] || 0) < q) {
        this.showToast(`Not enough ${ITEMS[id]?.name || id} in bank!`, 'warn');
        return;
      }
    }
    if (s.owner !== this.game.saveKey || s.myConfirmed) return;
    s.myConfirmed = true;
    this.sendConfirmation();
    this.refreshTradeModalParts();
    this.tryFinalizeTrade();
  }

  tryFinalizeTrade() {
    const s = this.tradeSession;
    if (s?.cloud && s.myConfirmed && s.theirConfirmed) return prepareCloudTrade(this,s);
    if (!s || s.coordinator || !s.myConfirmed || !s.theirConfirmed || s.completed || s.owner !== this.game.saveKey) return;
    if (!reserve(this.game, s)) {
      this.cancelActiveTrade();
      return this.showToast('Could not reserve your offer. Check inventory and save status.', 'warn');
    }
    s.completed = true;
    this.game.emit('state_changed');
    this.retryTrade();
  }

  renderTradeModal() {
    const s = this.tradeSession;
    if (!s || s.status !== 'active') return;
    this.activeModalKind = 'trade';
    this.modalCardEl.classList.add('modal-card-wide');

    this.modalCardEl.innerHTML = `
      <div class="panel-title-row">
        <h2 style="margin:0;font-size:18px">Trading with ${this.esc(s.peerName)}</h2>
        <span class="badge badge-gold" id="trade-gp-avail">Your GP: ${this.game.state.gp.toLocaleString()}</span>
      </div>
      <div class="trade-grid">
        <div class="trade-col">
          <div class="trade-col-head">
            <strong>Your Offer</strong>
            <span id="trade-my-status" class="trade-status-badge">Editing</span>
          </div>
          <div class="trade-gp-box">
            <label class="card-meta" for="trade-gp-input">Add Currency (GP)</label>
            <div class="mp-row">
              <input id="trade-gp-input" class="search-input" type="number" min="0" max="${this.game.state.gp}" value="${s.myOffer.gp}" style="width:120px" />
              <button type="button" class="btn btn-sm" data-trade-gp="100">+100</button>
              <button type="button" class="btn btn-sm" data-trade-gp="1000">+1k</button>
              <button type="button" class="btn btn-sm" data-trade-gp="10000">+10k</button>
              <button type="button" class="btn btn-sm" data-trade-gp="clear">0</button>
            </div>
          </div>
          <div id="trade-my-items" class="trade-offer-box"></div>
          <div class="trade-picker-head">
            <input id="trade-bank-search" class="search-input" type="text" placeholder="Search bank items to offer..." value="${this.esc(s.search)}" />
            <div id="trade-qty-row" class="combat-controls-row" style="margin-top:6px">
              ${[1, 10, 100, 'all'].map((q) => `
                <button type="button" class="style-pill ${s.addQty === q ? 'active' : ''}" data-trade-qty="${q}">${q === 'all' ? 'All' : `×${q}`}</button>
              `).join('')}
            </div>
          </div>
          <div id="trade-bank-list" class="trade-bank-list"></div>
        </div>

        <div class="trade-col">
          <div class="trade-col-head">
            <strong>${this.esc(s.peerName)}'s Offer</strong>
            <span id="trade-their-status" class="trade-status-badge">Editing</span>
          </div>
          <div class="trade-gp-display">
            <span>Offered Currency</span>
            <strong id="trade-their-gp">0 GP</strong>
          </div>
          <div id="trade-their-items" class="trade-offer-box trade-offer-box-tall"></div>
          <div class="card-meta">Both players must click <strong>Confirm Trade</strong> after the final change. Changing either offer resets both confirmations.</div>
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" id="trade-cancel-btn" class="btn btn-danger">Cancel Trade</button>
        <button type="button" id="trade-confirm-btn" class="btn btn-emerald">Confirm Trade</button>
      </div>
    `;
    this.modalOverlayEl.classList.remove('hidden');

    const gpInput = document.getElementById('trade-gp-input');
    gpInput.addEventListener('input', () => {
      if (!this.tradeSession) return;
      const val = Math.max(0, Math.min(this.game.state.gp, Math.floor(Number(gpInput.value) || 0)));
      this.tradeSession.myOffer.gp = val;
      this.pushTradeOfferUpdate();
    });

    this.modalCardEl.querySelectorAll('[data-trade-gp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.tradeSession) return;
        const raw = btn.dataset.tradeGp;
        if (raw === 'clear') {
          this.tradeSession.myOffer.gp = 0;
        } else {
          this.tradeSession.myOffer.gp = Math.min(this.game.state.gp, this.tradeSession.myOffer.gp + Number(raw));
        }
        gpInput.value = String(this.tradeSession.myOffer.gp);
        this.pushTradeOfferUpdate();
      });
    });

    const searchInput = document.getElementById('trade-bank-search');
    searchInput.addEventListener('input', () => {
      if (!this.tradeSession) return;
      this.tradeSession.search = searchInput.value;
      this.refreshTradeModalParts();
    });

    document.getElementById('trade-qty-row').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-trade-qty]');
      if (!btn || !this.tradeSession) return;
      this.tradeSession.addQty = btn.dataset.tradeQty === 'all' ? 'all' : Number(btn.dataset.tradeQty);
      document.querySelectorAll('#trade-qty-row [data-trade-qty]').forEach((el) => {
        el.classList.toggle('active', el.dataset.tradeQty === btn.dataset.tradeQty);
      });
    });

    document.getElementById('trade-my-items').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-trade-remove]');
      if (!btn || !this.tradeSession) return;
      const id = btn.dataset.tradeRemove;
      delete this.tradeSession.myOffer.items[id];
      this.pushTradeOfferUpdate();
    });

    document.getElementById('trade-bank-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-trade-add]');
      if (!btn || !this.tradeSession) return;
      const id = btn.dataset.tradeAdd;
      const owned = this.game.state.bank[id] || 0;
      const already = this.tradeSession.myOffer.items[id] || 0;
      const avail = Math.max(0, owned - already);
      if (avail <= 0) return;
      const add = this.tradeSession.addQty === 'all' ? avail : Math.min(avail, Number(this.tradeSession.addQty) || 1);
      this.tradeSession.myOffer.items[id] = already + add;
      this.pushTradeOfferUpdate();
    });

    document.getElementById('trade-cancel-btn').addEventListener('click', () => this.cancelActiveTrade(true));
    document.getElementById('trade-confirm-btn').addEventListener('click', () => this.confirmActiveTrade());

    this.refreshTradeModalParts();
  }

  refreshTradeModalParts() {
    const s = this.tradeSession;
    if (!s || this.activeModalKind !== 'trade') return;

    const myItemsEl = document.getElementById('trade-my-items');
    const bankListEl = document.getElementById('trade-bank-list');
    const theirGpEl = document.getElementById('trade-their-gp');
    const theirItemsEl = document.getElementById('trade-their-items');
    const myStatusEl = document.getElementById('trade-my-status');
    const theirStatusEl = document.getElementById('trade-their-status');
    const confirmBtn = document.getElementById('trade-confirm-btn');
    const gpAvailEl = document.getElementById('trade-gp-avail');

    if (gpAvailEl) gpAvailEl.textContent = `Your GP: ${this.game.state.gp.toLocaleString()}`;

    if (myItemsEl) {
      const myEntries = Object.entries(s.myOffer.items).filter(([, q]) => q > 0);
      myItemsEl.innerHTML = myEntries.length === 0
        ? '<div class="card-meta">No items added yet. Pick items from your Bank below.</div>'
        : myEntries.map(([id, qty]) => {
          const it = ITEMS[id];
          return `
            <div class="trade-item-row">
              <span>${itemIconHtml(it, 20)}</span>
              <span class="trade-item-name">${this.esc(it?.name || id)} ×${qty.toLocaleString()}</span>
              <button type="button" class="btn btn-danger btn-sm" data-trade-remove="${this.esc(id)}">Remove</button>
            </div>
          `;
        }).join('');
    }

    if (bankListEl) {
      const q = s.search.trim().toLowerCase();
      const bankEntries = Object.entries(this.game.state.bank)
        .filter(([id, qty]) => {
          if (qty <= 0) return false;
          const avail = qty - (s.myOffer.items[id] || 0);
          if (avail <= 0) return false;
          if (!q) return true;
          return (ITEMS[id]?.name || id).toLowerCase().includes(q);
        });
      bankListEl.innerHTML = bankEntries.length === 0
        ? '<div class="card-meta">No matching available items in Bank.</div>'
        : bankEntries.slice(0, 60).map(([id, qty]) => {
          const it = ITEMS[id];
          const avail = qty - (s.myOffer.items[id] || 0);
          return `
            <div class="trade-item-row">
              <span>${itemIconHtml(it, 20)}</span>
              <span class="trade-item-name">${this.esc(it?.name || id)} <small style="color:var(--text-muted)">(${avail.toLocaleString()} avail)</small></span>
              <button type="button" class="btn btn-primary btn-sm" data-trade-add="${this.esc(id)}">Add</button>
            </div>
          `;
        }).join('');
    }

    if (theirGpEl) theirGpEl.textContent = `${s.theirOffer.gp.toLocaleString()} GP`;

    if (theirItemsEl) {
      const theirEntries = Object.entries(s.theirOffer.items).filter(([, q]) => q > 0);
      theirItemsEl.innerHTML = theirEntries.length === 0
        ? `<div class="card-meta">Waiting for ${this.esc(s.peerName)} to add items or GP...</div>`
        : theirEntries.map(([id, qty]) => {
          const it = ITEMS[id];
          return `
            <div class="trade-item-row">
              <span>${itemIconHtml(it, 20)}</span>
              <span class="trade-item-name">${this.esc(it?.name || id)} ×${qty.toLocaleString()}</span>
            </div>
          `;
        }).join('');
    }

    if (myStatusEl) {
      myStatusEl.textContent = s.myConfirmed ? 'Confirmed ✓' : 'Editing';
      myStatusEl.classList.toggle('confirmed', s.myConfirmed);
    }
    if (theirStatusEl) {
      theirStatusEl.textContent = s.theirConfirmed ? 'Confirmed ✓' : 'Editing';
      theirStatusEl.classList.toggle('confirmed', s.theirConfirmed);
    }
    if (confirmBtn) {
      for (const control of this.modalCardEl.querySelectorAll('button,input')) {
        if (!['trade-cancel-btn','trade-confirm-btn'].includes(control.id)) control.disabled = s.myConfirmed;
      }
      confirmBtn.disabled = s.myConfirmed;
      confirmBtn.textContent = s.myConfirmed ? 'Waiting for Partner...' : 'Confirm Trade';
    }
  }

  handlePeerLeft(peerId) {
    if (this.tradeSession && this.tradeSession.peerId === peerId) {
      this.tradeSession = null;
      this.closeModal();
      this.showToast(this.game.state.tradeEscrow ? this.pendingTradeMessage() : 'Trade cancelled: player disconnected.', 'warn');
    }
    if (this.incomingTrade && this.incomingTrade.peerId === peerId) {
      this.incomingTrade = null;
      this.closeModal();
      this.showToast('Trade request cancelled: player disconnected.', 'warn');
    }
  }

  handleDirectMessage(msg) {
    if (!msg || !msg.type) return;

    if (msg.type === 'set_admin') {
      const sender = this.mp?.peers.get(msg.from);
      if (!sender || !(sender.isAdmin || sender.accountRole === 'admin')) return;
      const newRole = msg.grant ? 'admin' : 'player';
      if (this.auth) this.auth.setCurrentAccountRole(newRole);
      this.game.setAccountRole(newRole);
      this.showToast(
        msg.grant ? `${sender.name} granted you [ADMIN] status!` : `${sender.name} revoked your Admin status.`,
        msg.grant ? 'levelup' : 'warn'
      );
      return;
    }

    const partner = this.tradePartner(msg.from);
    if (!partner || !this.game.saveKey || typeof msg.tradeId !== 'string' || msg.tradeId.length > 64) return;
    const current = this.tradeSession;
    if (current && current.owner !== this.game.saveKey) this.tradeSession = null;
    const same = this.tradeSession && current.tradeId === msg.tradeId && current.partner === partner;
    if ((same && current.cloud || this.game.state.tradeEscrow?.cloud) &&
        ['trade_reserved','trade_commit','trade_abort'].includes(msg.type)) return;
    if (msg.type === 'trade_reserved') {
      let ok = hasReceipt(this.game, msg.tradeId, partner);
      if (!ok && same && current.coordinator && current.myConfirmed && current.peerId === msg.from &&
          msg.mySig === this.offerSignature(current.theirOffer) && msg.theirSig === this.offerSignature(current.myOffer)) {
        ok = commit(this.game, current);
      }
      this.mp.sendDirect(msg.from, { type: ok ? 'trade_commit' : 'trade_abort', tradeId: msg.tradeId });
      if (same && current.coordinator) this.finishTrade(!!ok);
      return;
    }
    if (msg.type === 'trade_commit' || msg.type === 'trade_abort') {
      const accepted = msg.type === 'trade_commit';
      if (settle(this.game, msg.tradeId, partner, accepted)) this.finishTrade(accepted);
      return;
    }
    if (msg.type === 'trade_request_v2' || msg.type === 'trade_invite' || msg.type === 'trade_cloud') {
      const peer = this.mp.peers.get(msg.from);
      const cloud = cloudPair(this,peer);
      if (msg.type === 'trade_cloud' ? !cloud : this.hasCloudSession?.() || this.cloudClient?.() || peer.cloudOwner)
        return this.mp.sendDirect(msg.from, {type:'trade_decline',tradeId:msg.tradeId});
      if (partner === this.auth?.currentAccount?.usernameLower || msg.type === 'trade_invite' || this.tradeSession || this.incomingTrade || this.game.state.tradeEscrow) {
        this.mp?.sendDirect(msg.from, { type: 'trade_decline', tradeId: msg.tradeId, reason: 'busy' });
        return;
      }
      this.incomingTrade = {
        tradeId: msg.tradeId, cloud, partner, owner: this.game.saveKey,
        peerId: msg.from,
        peerName: msg.fromName || 'Friend',
      };
      this.sound?.play('buy');
      this.pushOsrsMessage({ channel: 'trade', text: `${msg.fromName || 'Friend'} wishes to trade with you.` });
      this.openIncomingTradeModal();
      return;
    }

    if (msg.type === 'trade_accept') {
      if (this.tradeSession?.status !== 'pending') return;
      if (this.tradeSession && this.tradeSession.tradeId === msg.tradeId && this.tradeSession.peerId === msg.from) {
        this.tradeSession.status = 'active';
        this.renderTradeModal();
      }
      return;
    }

    if (msg.type === 'trade_decline') {
      if (this.tradeSession && this.tradeSession.tradeId === msg.tradeId && this.tradeSession.peerId === msg.from) {
        const name = this.tradeSession.peerName;
        this.tradeSession = null;
        this.closeModal();
        this.showToast(msg.reason === 'busy' ? `${name} is busy in another trade.` : `${name} declined the trade.`, 'warn');
      }
      return;
    }

    if (msg.type === 'trade_offer') {
      const s = this.tradeSession;
      if (!s || s.tradeId !== msg.tradeId || s.peerId !== msg.from || s.completed) return;
      if (s.preparing) return this.cancelActiveTrade();
      if (!Number.isSafeInteger(msg.revision) || msg.revision <= (s.remoteRevision || 0)) return;
      s.remoteRevision = msg.revision;
      s.theirOffer = this.sanitizeOffer(msg.offer);
      s.myConfirmed = false;
      s.theirConfirmed = false;
      this.refreshTradeModalParts();
      return;
    }

    if (msg.type === 'trade_confirm') {
      const s = this.tradeSession;
      if (!s || s.tradeId !== msg.tradeId || s.peerId !== msg.from || s.completed) return;
      if (msg.mySig === this.offerSignature(s.theirOffer) && msg.theirSig === this.offerSignature(s.myOffer)) {
        s.theirConfirmed = true;
        this.refreshTradeModalParts();
        this.tryFinalizeTrade();
      }
      return;
    }

    if (msg.type === 'trade_cancel') {
      if(same && current.cloud) return this.cancelActiveTrade(false);
      if (same && this.game.state.tradeEscrow) return this.retryTrade();
      if (this.tradeSession && this.tradeSession.tradeId === msg.tradeId && this.tradeSession.peerId === msg.from) {
        const name = this.tradeSession.peerName;
        this.tradeSession = null;
        this.closeModal();
        this.showToast(`${name} cancelled the trade.`, 'warn');
      } else if (this.incomingTrade && this.incomingTrade.tradeId === msg.tradeId && this.incomingTrade.peerId === msg.from) {
        this.incomingTrade = null;
        this.closeModal();
        this.showToast('Trade request was cancelled.', 'info');
      }
    }
  }

  openVillage(skill = null) {
    this.sceneCtrl.chat?.stop();
    openVillage(this, skill);
  }

  closeModal() {
    this.sound.stopSpeech();
    this.refreshVillage = null;
    this.activeModalKind = null;
    this.modalCardEl.classList.remove('modal-card-wide');
    this.modalOverlayEl.classList.add('hidden');
  }
}
