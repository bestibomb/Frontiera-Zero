const PROFILE_KEY = 'kairon.frontier.v1';
const PROFILE_BACKUP = PROFILE_KEY + '.backup';
const PROFILE_VERSION = 2;
const PROFILE_MAX = 2 * 1024 * 1024;
const plainRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const amount = value => Number.isFinite(value) && value >= 0 ? Math.min(value, Number.MAX_SAFE_INTEGER) : 0;
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const numericRecord = data => Object.fromEntries(Object.entries(plainRecord(data) ? data : {}).filter(([k, v]) =>
  /^[a-z][a-z0-9_]{0,62}$/i.test(k) && !Object.hasOwn(Object.prototype, k) && Number.isFinite(v) && v >= 0).slice(0, 200));
const claimRecord = (data, max) => Object.fromEntries(Object.entries(plainRecord(data) ? data : {}).filter(([k, v]) =>
  /^(0|[1-9]\d*)$/.test(k) && Number(k) <= max && v === true));

function normalizeCreativeMap(data) {
  if (!Array.isArray(data)) return [];
  return data.slice(0, 14000).flatMap(e => {
    if (!plainRecord(e) || ![e.x, e.y].every(v => Number.isFinite(v) && v >= 0 && v <= 15360)) return [];
    const {op, kind, x, y} = e;
    if (op === 'place' && ['tree', 'rock', 'chest', 'crate'].includes(kind)) return [{op, kind, x, y}];
    if (op === 'remove' && typeof kind === 'string' && /^[a-z]+$/.test(kind)) return [{op, kind, x, y}];
    if (op !== 'build' || !['wall', 'floor', 'ramp', 'roof'].includes(kind) || !['wood', 'stone', 'metal'].includes(e.mat)) return [];
    const maxHp = clamp(amount(e.maxHp), 1, 1000);
    return [{op, kind, x, y, mat: e.mat, rot: amount(e.rot) % 4, level: clamp(amount(e.level), 0, 10),
      edit: amount(e.edit) % 3, owner: amount(e.owner), hp: Math.min(amount(e.hp), maxHp), maxHp, built: true}];
  });
}

function normalizeProfile(raw = {}) {
  const owned = {}, equip = {};
  for (const [key, catalog] of Object.entries(COS)) {
    const ids = Array.isArray(raw.owned?.[key]) ? raw.owned[key] : [];
    owned[key] = [...new Set([0, ...ids.filter(id => Number.isInteger(id) && id >= 0 && id < catalog.length)])];
    equip[key] = owned[key].includes(raw.equip?.[key]) ? raw.equip[key] : 0;
  }
  const stats = {...Object.fromEntries(METRICS.map(key => [key, 0])), ...numericRecord(raw.stats)};
  const history = (Array.isArray(raw.history) ? raw.history : []).slice(0, 60).filter(row =>
    plainRecord(row) && typeof row.mode === 'string' && typeof row.date === 'string').map(row => ({
      mode: row.mode.slice(0, 80), date: row.date.slice(0, 40),
      rank: amount(row.rank), kills: amount(row.kills), xp: amount(row.xp)
    }));
  const savedQuests = {};
  for (const i of [0, 1]) {
    const q = raw.quests?.[i];
    if (q && typeof q.key === 'string') savedQuests[i] = {
      key: q.key.slice(0, 24), values: numericRecord(q.values), claimed: claimRecord(q.claimed, quests.length - 1)
    };
  }
  return {
    xp: amount(raw.xp), coins: amount(raw.coins), arena: amount(raw.arena), best: amount(raw.best),
    owned, equip, stats, history, claims: claimRecord(raw.claims, 100), quests: savedQuests,
    custom: {
      count: clamp(Math.round(amount(raw.custom?.count) || 32), 2, 100),
      team: [1, 2, 4].includes(raw.custom?.team) ? raw.custom.team : 1,
      storm: [.5, 1, 1.5, 2].includes(raw.custom?.storm) ? raw.custom.storm : 1
    },
    settings: sanitizeSettings(raw.settings), map: normalizeCreativeMap(raw.map)
  };
}

function decodeProfile(text) {
  if (typeof text !== 'string' || text.length > PROFILE_MAX) throw new Error('Salvataggio assente o troppo grande');
  const raw = JSON.parse(text);
  if (!plainRecord(raw)) throw new Error('Salvataggio non valido');
  if (Object.hasOwn(raw, 'version') || Object.hasOwn(raw, 'format')) {
    if (raw.format !== 'frontiera-zero-profile' || ![1, PROFILE_VERSION].includes(raw.version)) {
      throw new Error('Versione del salvataggio non supportata');
    }
    return decodeLegacyProfile(raw.data);
  }
  return decodeLegacyProfile(raw);
}

function decodeLegacyProfile(raw) {
  if (!plainRecord(raw) || !Object.keys(raw).some(k => ['xp', 'coins', 'settings', 'stats', 'owned'].includes(k))) {
    throw new Error('Profilo non riconosciuto');
  }
  for (const k of ['xp', 'coins', 'arena', 'best']) {
    if (Object.hasOwn(raw, k) && (!Number.isFinite(raw[k]) || raw[k] < 0)) throw new Error('Valore non valido: ' + k);
  }
  for (const k of ['settings', 'stats', 'owned', 'equip', 'claims', 'quests', 'custom']) {
    if (Object.hasOwn(raw, k) && !plainRecord(raw[k])) throw new Error('Sezione non valida: ' + k);
  }
  for (const k of ['history', 'map']) {
    if (Object.hasOwn(raw, k) && !Array.isArray(raw[k])) throw new Error('Elenco non valido: ' + k);
  }
  return normalizeProfile(raw);
}

class Profile {
  constructor(storage) {
    this.storage = storage;
    this.serialized = null;
    this.recovered = false;
    this.s = normalizeProfile();
    let migrate = false;
    try {
      const current = storage?.getItem(PROFILE_KEY);
      if (current == null && storage?.getItem(PROFILE_BACKUP)) throw new Error('Profilo principale assente');
      if (current != null) {
        this.s = decodeProfile(current);
        this.serialized = current;
        migrate = JSON.parse(current).version !== PROFILE_VERSION;
      }
    } catch {
      try {
        this.serialized = storage?.getItem(PROFILE_BACKUP);
        this.s = decodeProfile(this.serialized);
        this.recovered = true;
      } catch {
        this.serialized = null;
      }
    }
    this.refresh();
    if (migrate) this.save();
  }
  refresh() {
    const keys = periods();
    for (let i = 0; i < 2; i++) {
      if (this.s.quests[i]?.key !== keys[i]) this.s.quests[i] = {key: keys[i], values: {}, claimed: {}};
    }
  }
  encode(state = this.s) {
    return JSON.stringify({format: 'frontiera-zero-profile', version: PROFILE_VERSION, data: state});
  }
  save(state = this.s) {
    try {
      const payload = this.encode(state);
      if (payload.length > PROFILE_MAX) throw new Error('Profilo troppo grande');
      if (payload !== this.serialized || this.recovered) {
        if (this.serialized && !this.recovered) this.storage.setItem(PROFILE_BACKUP, this.serialized);
        this.storage.setItem(PROFILE_KEY, payload);
        this.serialized = payload;
        this.recovered = false;
      }
      return true;
    } catch {
      if (typeof toast === 'function') toast('Salvataggio locale non disponibile');
      return false;
    }
  }
  replace(state) {
    if (!this.save(state)) return false;
    this.s = state;
    this.refresh();
    return true;
  }
  count(k, n = 1) {
    this.refresh();
    this.s.stats[k] = (this.s.stats[k] || 0) + n;
    for (const q of Object.values(this.s.quests)) q.values[k] = (q.values[k] || 0) + n;
  }
  get level() {
    return Math.min(100, 1 + Math.floor(this.s.xp / 300));
  }
  get status() {
    return this.s.settings;
  }
  color(k) {
    return COS[k][this.s.equip[k]][1];
  }
}

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

const profile = new Profile(browserStorage());
const audio = new GameAudio();
