const object = x => x && typeof x === 'object' && !Array.isArray(x);
const amount = n => Number.isFinite(n) && n >= 0;
const counts = x => object(x) && Object.values(x).every(n => Number.isSafeInteger(n) && n >= 0);

export function parseSave(raw) {
  const data = JSON.parse(raw);
  if (!object(data) || !object(data.skills) || !Object.keys(data.skills).length ||
      !Object.values(data.skills).every(amount) ||
      (data.version !== undefined && data.version > 2) ||
      ['gp','maxBankSlots','lastSavedAt','prayerPoints','slayerCoins'].some(k => k in data && !amount(data[k])) ||
      ('quiverQty' in data && (!Number.isSafeInteger(data.quiverQty) || data.quiverQty < 0)) ||
      ['bank','overflow','collectionLog'].some(k => k in data && !counts(data[k])) ||
      ['township','equipment','upgrades','miningRocks','stats'].some(k => k in data && !object(data[k])) ||
      (data.township && 'buildings' in data.township && !counts(data.township.buildings)) ||
      ('activePrayers' in data && !Array.isArray(data.activePrayers)) ||
      ('farmingPlots' in data && (!Array.isArray(data.farmingPlots) || !data.farmingPlots.length ||
        !data.farmingPlots.every(p => object(p) && amount(p.elapsed) && amount(p.duration)))) ||
      (data.activeActivity != null && typeof data.activeActivity.type !== 'string') ||
      (data.activeActivity?.type === 'woodcutting' && (!Array.isArray(data.activeActivity.trees) ||
        !data.activeActivity.trees.length || !data.activeActivity.trees.every(t=>typeof t?.id==='string'))) ||
      (data.tradeReceipts != null && (!Array.isArray(data.tradeReceipts) ||
        !data.tradeReceipts.every(r=>typeof r?.tradeId==='string' && typeof r.partner==='string'))) ||
      (data.tradeEscrow != null && (!object(data.tradeEscrow.myOffer) || !object(data.tradeEscrow.theirOffer))))
    throw new Error('Invalid or unsupported save');
  return data;
}

// Compare the exact last read value before each write. Never let a stale tab
// silently overwrite another tab's character when it closes or autosaves.
export class SaveStore {
  constructor(key, report) {
    this.key = key;
    this.report = report;
    this.raw = undefined;
    this.lastBackup = 0;
    this.blocked = false;
    this.onStorage = e => {
      if ((e.key === key || e.key === null) && e.newValue !== this.raw) this.conflict();
    };
    globalThis.addEventListener?.('storage', this.onStorage);
  }
  close() {
    globalThis.removeEventListener?.('storage', this.onStorage);
  }
  conflict() {
    this.blocked = true;
    this.report('conflict','This character changed in another tab. Saving paused. Export your progress before reloading.');
    return false;
  }
  backups() {
    const copies = [];
    for (let i = 0; i < 3; i++) {
      try {
        const key = this.key + ':backup:' + i;
        const raw = localStorage.getItem(key);
        if (raw) copies.push({ key, raw, lastSavedAt: parseSave(raw).lastSavedAt || 0 });
      } catch { /* Try the next independent backup. */ }
    }
    return copies.sort((a,b) => b.lastSavedAt - a.lastSavedAt);
  }
  write(state, forceBackup) {
    if (this.blocked || this.raw === undefined) return false;
    const now = Math.max(Date.now(), (this.previousTime || 0) + 1);
    try {
      if (localStorage.getItem(this.key) !== this.raw) return this.conflict();
      const next = JSON.stringify({...state, lastSavedAt: now});
      if (this.damaged) {
        localStorage.setItem(this.key + ':damaged', this.raw);
      } else if (this.raw && (forceBackup || now - this.lastBackup >= 60000)) {
        const copies = this.backups();
        const slot = [0,1,2].map(i=>this.key + ':backup:' + i).find(k=>!copies.some(c=>c.key===k));
        localStorage.setItem(slot || copies.at(-1).key, this.raw);
        this.lastBackup = now;
      }
      if (localStorage.getItem(this.key) !== this.raw) return this.conflict();
      localStorage.setItem(this.key, next);
      this.previousTime = now; this.raw = next;
      this.damaged = false;
      state.lastSavedAt = now;
    } catch {
      this.report('error','Save failed. Check browser storage and export your progress before closing.');
      return false;
    }
    this.report('saved','Saved on this device');
    return true;
  }
}
