// Profilo, armi e dati condivisi
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  rand = (a, b) => a + Math.random() * (b - a),
  pick = a => a[Math.floor(Math.random() * a.length)],
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  tau = Math.PI * 2;
const RAR = ['Comune', 'Non comune', 'Raro', 'Epico', 'Leggendario', 'Mitico', 'Esotico'],
  RC = ['#b2bcc5', '#74d27b', '#68adff', '#c987fc', '#ff9e4b', '#ffda5b', '#68ebe5'];
const MODES = [['solo', 'Singolo', 'Battle Royale', 'Un solo vincitore tra 100 partecipanti.', 'user', 100, 1], ['duo', 'Coppie', 'Battle Royale', 'Un compagno bot al tuo fianco.', 'users', 100, 2], ['squad', 'Squadre', 'Battle Royale', 'Squadre da quattro con rianimazione.', 'users', 100, 4], ['zero', 'Zero costruzioni', 'Battle Royale', 'Affidati alle coperture dell’isola.', 'shield', 100, 1], ['death', 'Deathmatch', 'Scontro a punti', 'Rientri immediati. Vince chi arriva a 10 eliminazioni.', 'target', 16, 1], ['arena', 'Arena competitiva', 'Competitiva', 'Bot esperti e punti arena in palio.', 'badge', 64, 1], ['creative', 'Creativa', 'Laboratorio', 'Modifica l’isola con materiali illimitati.', 'box', 1, 1], ['training', 'Allenamento', 'Poligono', 'Otto avversari e rientri illimitati.', 'target', 9, 1], ['custom', 'Personalizzata', 'Regole personalizzate', 'Scegli partecipanti, squadra e velocità della tempesta.', 'gear', 32, 1]];
const MOD = Object.fromEntries(MODES.map(m => [m[0], m]));
const AMMO = {
  light: 'leggere',
  medium: 'medie',
  shell: 'cartucce',
  heavy: 'pesanti',
  blast: 'esplosive'
};
const WEAPONS = {};
for (const [id, name, dmg, spread, kick, rate, range, mag, ammo, reload, rarity, pellets, blast] of [['pistol', 'Pistola Faro', 22, .045, .055, .29, 560, 12, 'light', 1.25, 0, 1, 0], ['rifle', 'Assalto K-7', 19, .060, .05, .135, 770, 30, 'medium', 1.95, 2, 1, 0], ['shotgun', 'Pompa Basalto', 11, .28, .16, .85, 270, 5, 'shell', 2.4, 1, 7, 0], ['smg', 'Mitra Vortice', 13, .105, .034, .084, 450, 28, 'light', 1.68, 1, 1, 0], ['sniper', 'Occhio d’ambra', 77, .013, .21, 1.3, 1240, 4, 'heavy', 2.85, 3, 1, 0], ['rocket', 'Lanciarazzi Cometa', 73, .035, .23, 1.18, 810, 1, 'blast', 3.15, 4, 1, 112], ['grenade', 'Granata a impulsi', 60, .08, .08, .9, 340, 2, 'blast', 2.05, 2, 1, 95], ['nova', 'Carabina Solare', 29, .033, .048, .155, 860, 24, 'medium', 1.7, 5, 1, 0], ['arc', 'Arco ionico', 46, .023, .09, .47, 940, 8, 'heavy', 1.85, 6, 1, 32], ['pickaxe', 'Piccone', 30, 0, 0, .40, 75, 0, null, 0, 0, 1, 0]]) WEAPONS[id] = {
  id,
  name,
  dmg,
  spread,
  kick,
  rate,
  range,
  mag,
  ammo,
  reload,
  rarity,
  pellets,
  blast
};
const CONSUM = {
  bandage: ['Benda', 18, 1.4, 0],
  medkit: ['Medikit', 100, 3.8, 1],
  mini: ['Scudo piccolo', 25, 1.5, 1],
  shield: ['Scudo grande', 50, 2.7, 2],
  dash: ['Nucleo cinetico', 0, .35, 3]
};
const COS = {
  skin: [['Ranger di frontiera', '#dd824d', 0], ['Avanguardia', '#b36140', 100], ['Sentinella polare', '#6ebbc8', 180], ['Spettro viola', '#9865b1', 240]],
  pick: [['Lama di recupero', '#b8c5c6', 0], ['Dente solare', '#f2a04f', 90], ['Prisma ionico', '#84dfe2', 160]],
  bag: [['Modulo da ricognizione', '#39424a', 0], ['Sacca del deserto', '#bc7c49', 80], ['Modulo orbita', '#7e84a7', 140]],
  glider: [['Ala di frontiera', '#ef8752', 0], ['Ala boreale', '#71d2c1', 100], ['Ala notturna', '#9a8ad5', 155]],
  emote: [['Saluto del ranger', '#feb565', 0], ['Giro di vittoria', '#9ed8ff', 75], ['Passo lunare', '#dca2f8', 125]]
};
const CAT = {
  skin: 'Skin',
  pick: 'Picconi',
  bag: 'Zaini',
  glider: 'Deltaplani',
  emote: 'Emote'
};
const METRICS = ['kills', 'chests', 'wood', 'travel', 'games', 'wins', 'builds', 'revives', 'contractsStarted', 'contractsCompleted', 'contractsFailed'];
function periods() {
  const n = new Date();
  const day = n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate();
  const monday = new Date(n);
  monday.setDate(n.getDate() - (n.getDay() + 6) % 7);
  return [day, monday.getFullYear() + '-' + (monday.getMonth() + 1) + '-' + monday.getDate()];
}
const quests = [['chests', 3, 'Apri 3 forzieri', 75], ['travel', 900, 'Percorri 900 metri', 50], ['kills', 3, 'Elimina 3 avversari', 100], ['games', 5, 'Completa 5 partite', 150], ['builds', 20, 'Posiziona 20 costruzioni', 160], ['wins', 2, 'Vinci 2 partite', 220],
  ['contractsCompleted', 1, 'Completa un’Operazione di Kairon', 85],
  ['contractsCompleted', 6, 'Completa 6 Operazioni di Kairon', 260]];
// Mission IDs are persisted in existing saves. Keep their indexes stable.
const questPeriod = index => index < 3 || index === 6 ? 0 : 1;
class Profile {
  constructor() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem('kairon.frontier.v1')) || {};
    } catch {
      saved = {};
    }
    this.s = {
      xp: 0,
      coins: 0,
      arena: 0,
      best: 0,
      owned: {},
      equip: {},
      stats: {},
      history: [],
      claims: {},
      quests: {},
      custom: {
        count: 32,
        team: 1,
        storm: 1
      },
      settings: {
        mode: 'solo',
        diff: 'Normale',
        quality: 'Alta',
        volume: .62,
        music: true,
        sfx: true,
        touch: 'Auto',
        left: false,
        buttons: 1,
        marker: '#ff934e'
      },
      ...saved
    };
    const s = this.s;
    for (const k of Object.keys(COS)) {
      s.owned[k] ??= [0];
      s.equip[k] ??= 0;
    }
    for (const k of METRICS) s.stats[k] ??= 0;
    this.refresh();
  }
  refresh() {
    const keys = periods();
    for (let i = 0; i < 2; i++) {
      if (this.s.quests[i]?.key !== keys[i]) this.s.quests[i] = {
        key: keys[i],
        values: {},
        claimed: {}
      };
    }
  }
  save() {
    try {
      localStorage.setItem('kairon.frontier.v1', JSON.stringify(this.s));
    } catch {
      if (typeof toast === 'function') toast('Salvataggio locale non disponibile');
    }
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
const profile = new Profile(),
  audio = new GameAudio();
class Pool {
  constructor(limit) {
    this.items = [];
    this.free = [];
    this.limit = limit;
  }
  add(data) {
    if (this.items.length >= this.limit) return;
    const o = Object.assign(this.free.pop() || {}, data);
    this.items.push(o);
    return o;
  }
  tick(dt, fn) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const o = this.items[i];
      o.life -= dt;
      if (o.life <= 0 || fn(o, dt) === false) {
        this.free.push(o);
        this.items[i] = this.items[this.items.length - 1];
        this.items.pop();
      }
    }
  }
}
class SpatialGrid {
  constructor(cell = 128) {
    this.cell = cell;
    this.cells = new Map();
  }
  clear() {
    this.cells.clear();
  }
  put(o, x = o.x, y = o.y, w = 0, h = 0) {
    const s = this.cell;
    for (let j = Math.floor(y / s); j <= Math.floor((y + h) / s); j++) for (let i = Math.floor(x / s); i <= Math.floor((x + w) / s); i++) {
      const k = i + j * 512;
      let list = this.cells.get(k);
      if (!list) this.cells.set(k, list = []);
      list.push(o);
    }
  }
  near(x, y, r) {
    const s = this.cell,
      out = new Set();
    for (let j = Math.floor((y - r) / s); j <= Math.floor((y + r) / s); j++) for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++) {
      const list = this.cells.get(i + j * 512);
      if (list) for (const o of list) out.add(o);
    }
    return out;
  }
}
