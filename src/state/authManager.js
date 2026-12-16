import { ADMIN_ALLOWED_NAMES, DIFFICULTY_MODES } from '../data/gameData.js';

const ACCOUNTS_KEY = 'melvor3d_accounts_v1';
const SESSION_KEY = 'melvor3d_session_v1';

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash when subtle crypto is unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x1000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619);
    h2 = Math.imul(h2 ^ (c + i), 2654435761);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function makeSalt() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export class AuthManager {
  constructor() {
    this.currentAccount = null;
  }

  readAccounts() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  writeAccounts(accounts) {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); } catch {}
  }

  getSaveKey(usernameLower) {
    return `melvor3d_save_acct_${usernameLower}`;
  }

  getRegisteredUsernames() {
    return Object.values(this.readAccounts()).map((a) => a.username);
  }

  hasAnyAccounts() {
    return Object.keys(this.readAccounts()).length > 0;
  }

  isAdminUsername(username) {
    return ADMIN_ALLOWED_NAMES.includes(String(username || '').trim().toLowerCase());
  }

  async register({ username, password, confirmPassword, difficulty = 'medium' }) {
    const clean = String(username || '').trim();
    if (!/^[a-zA-Z0-9_-]{3,16}$/.test(clean)) {
      throw new Error('Username must be 3–16 characters (letters, numbers, _ or -).');
    }
    const pwd = String(password || '');
    if (pwd.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }
    if (pwd !== String(confirmPassword ?? '')) {
      throw new Error('Passwords do not match.');
    }

    const lower = clean.toLowerCase();
    const accounts = this.readAccounts();
    if (accounts[lower]) {
      throw new Error('An account with that username already exists. Sign in instead.');
    }

    const salt = makeSalt();
    const passwordHash = await hashPassword(pwd, salt);
    const diff = DIFFICULTY_MODES[difficulty] ? difficulty : 'medium';
    const role = this.isAdminUsername(lower) ? 'admin' : 'player';

    const record = {
      username: clean,
      usernameLower: lower,
      passwordHash,
      salt,
      role,
      difficulty: diff,
      createdAt: Date.now(),
      lastLoginAt: Date.now(),
    };

    accounts[lower] = record;
    this.writeAccounts(accounts);
    this.saveSession(lower);
    this.currentAccount = record;
    return record;
  }

  async login({ username, password }) {
    const clean = String(username || '').trim();
    const lower = clean.toLowerCase();
    const accounts = this.readAccounts();
    const record = accounts[lower];
    if (!record) {
      throw new Error('Account not found. Please check your username or register.');
    }
    const checkHash = await hashPassword(String(password || ''), record.salt);
    if (checkHash !== record.passwordHash) {
      throw new Error('Incorrect password.');
    }
    record.role = (record.role === 'admin' || this.isAdminUsername(lower)) ? 'admin' : 'player';
    record.lastLoginAt = Date.now();
    accounts[lower] = record;
    this.writeAccounts(accounts);
    this.saveSession(lower);
    this.currentAccount = record;
    return record;
  }

  saveSession(usernameLower) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ usernameLower })); } catch {}
  }

  restoreSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const lower = parsed?.usernameLower;
      if (!lower) return null;
      const accounts = this.readAccounts();
      const record = accounts[lower];
      if (!record) return null;
      record.role = (record.role === 'admin' || this.isAdminUsername(lower)) ? 'admin' : 'player';
      this.currentAccount = record;
      return record;
    } catch {
      return null;
    }
  }

  setAccountRole(username, role) {
    const lower = String(username || '').trim().toLowerCase();
    if (!lower) return null;
    const accounts = this.readAccounts();
    const record = accounts[lower];
    if (!record) return null;
    const resolvedRole = (role === 'admin' || this.isAdminUsername(lower)) ? 'admin' : 'player';
    record.role = resolvedRole;
    accounts[lower] = record;
    this.writeAccounts(accounts);
    if (this.currentAccount?.usernameLower === lower) {
      this.currentAccount.role = resolvedRole;
    }
    return resolvedRole;
  }

  setCurrentAccountRole(role) {
    if (!this.currentAccount) return null;
    return this.setAccountRole(this.currentAccount.usernameLower, role);
  }

  logout() {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
    this.currentAccount = null;
  }
}
