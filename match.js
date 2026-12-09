const nicks = ['Corvo', 'Lince', 'Ferro', 'Vela', 'Quarzo', 'Selce', 'Iride', 'Echo', 'Nube', 'Mako', 'Falco', 'Duna', 'Sasso', 'Nadir', 'Argo', 'Zefiro', 'Cobalto', 'Orsa', 'Puma', 'Vega'];
class Actor {
  constructor(id, team, point) {
    Object.assign(this, point);
    this.id = id;
    this.team = team;
    this.player = id === 0;
    this.outfit = this.player ? ascentOutfit(profile.s) : null;
    this.name = this.player ? (this.outfit.title?.name || 'Recluta') : nicks[(id - 1) % 20] + ' ' + (1 + Math.floor((id - 1) / 20));
    this.hp = 100;
    this.shield = 0;
    this.stamina = 100;
    this.alive = true;
    this.state = 'bus';
    this.angle = 0;
    this.color = this.player ? profile.color('skin') : pick(['#ae7050', '#547e78', '#627d9a', '#99728d', '#c69b58']);
    this.skin = this.color;
    this.bag = this.player ? profile.color('bag') : '#49545c';
    this.inv = new Inventory(!this.player);
    this.mats = {
      wood: 40,
      stone: 15,
      metal: 10
    };
    this.kills = 0;
    this.gold = 0;
    this.cards = [];
    this.cd = 0;
    this.recoil = 0;
    this.jump = 0;
    this.jumpT = 0;
    this.slide = 0;
    this.walk = 0;
    this.emote = 0;
    this.height = 0;
    this.angle = 0;
    this.botWait = rand(0, .35);
    this.landAt = rand(1, 14);
    this.strategy = pick(['guard', 'roam', 'push']);
    this.wish = {
      x: 0,
      y: 0
    };
    this.protect = 0;
    this.threat = 0;
    this.down = 0;
    this.vehicle = null;
    this.task = null;
    this.weapon = 'pistol';
    this.buildWait = 0;
    this.skinId = profile.s.equip.skin;
  }
  select(n) {
    if (n >= -1 && n < 5) {
      if (n !== this.inv.slot) this.task = null;
      this.inv.slot = n;
    }
  }
}
class Storm {
  constructor(size, speed = 1, island = null) {
    this.island = island;
    this.x = size * .50;
    this.y = size * .50;
    this.r = size * .75;
    this.from = {
      x: this.x,
      y: this.y,
      r: this.r
    };
    const firstRadius = size * .43;
    const angle = rand(0, tau), offset = size * .04 * Math.sqrt(Math.random());
    this.to = {
      x: this.x + Math.cos(angle) * offset,
      y: this.y + Math.sin(angle) * offset,
      r: firstRadius
    };
    this.findGround(this.to, {x: this.x, y:this.y}, size * .04);
    this.phase = 1;
    this.clock = 100;
    this.closing = false;
    this.speed = speed;
    this.closed = false;
    this.duration = this.travelDuration();
  }
  findGround(candidate, center, limit) {
    if (!this.island) return;
    const valid = (x, y) => !this.island.water(x, y) && !this.island.hazardAt(x, y, 'lava') && !this.island.hazardAt(x, y, 'anomaly');
    if (valid(candidate.x, candidate.y)) return;
    for (let i = 0; i < 36; i++) {
      const angle = i * 2.399963, r = limit * Math.sqrt((i + 1) / 36);
      const x = center.x + Math.cos(angle) * r, y = center.y + Math.sin(angle) * r;
      if (!valid(x, y)) continue;
      candidate.x = x;
      candidate.y = y;
      return;
    }
    candidate.x = center.x;
    candidate.y = center.y;
  }
  travelDuration() {
    // The farthest point of the current circle has time to reach the next one.
    return Math.max(26 * this.speed, (this.from.r - this.to.r + dist(this.from, this.to)) * this.speed / 60);
  }
  tick(dt) {
    if (this.closed) return;
    this.clock -= dt * this.speed;
    if (this.closing) {
      const t = clamp(1 - this.clock / this.duration, 0, 1);
      for (const k of ['x', 'y', 'r']) this[k] = this.from[k] + (this.to[k] - this.from[k]) * t;
    }
    if (this.clock > 0) return;
    if (this.closing) {
      if (this.to.r <= 1) {
        this.closed = true;
        this.clock = 0;
        return;
      }
      this.phase++;
      this.from = {
        x: this.x,
        y: this.y,
        r: this.r
      };
      const r = this.r < 55 ? 0 : this.r * .55,
        ang = rand(0, tau),
        d = (this.r - r) * rand(.12, .70);
      this.to = {
        x: this.x + Math.cos(ang) * d,
        y: this.y + Math.sin(ang) * d,
        r
      };
      this.findGround(this.to, this.from, (this.from.r - r) * .70);
      this.duration = this.travelDuration();
      this.clock = Math.max(20, 70 - this.phase * 8);
      this.closing = false;
    } else {
      this.closing = true;
      this.clock = this.duration;
    }
  }
  outside(a) {
    return Math.hypot(a.x - this.x, a.y - this.y) > this.r;
  }
}
const MATERIAL = ['wood', 'stone', 'metal'],
  MATNAME = {
    wood: 'Legno',
    stone: 'Pietra',
    metal: 'Metallo'
  },
  PARTS = ['wall', 'floor', 'ramp', 'roof'],
  PARTNAME = {
    wall: 'Muro',
    floor: 'Pavimento',
    ramp: 'Rampa',
    roof: 'Tetto'
  },
  VEHN = {
    car: 'Auto',
    bike: 'Moto',
    truck: 'Camion',
    boat: 'Barca',
    rover: 'Rover'
  };
const severity = {
  'Facile': .63,
  'Normale': .84,
  'Difficile': 1.04,
  'Esperto': 1.28
};
function rectHits(x, y, r, o) {
  return Math.hypot(x - clamp(x, o.x, o.x + o.w), y - clamp(y, o.y, o.y + o.h)) < r;
}
function itemName(id) {
  return WEAPONS[id]?.name || CONSUM[id]?.[0] || {
    ammo: 'Munizioni',
    card: 'Carta di riavvio',
    coins: 'Monete',
    materials: 'Materiali'
  }[id] || id;
}
function timeText(s) {
  return Math.floor(Math.max(0, s) / 60) + ':' + String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0');
}

// Ciclo di partita e progressione
class Match {
  constructor(mode, customMap = null) {
    this.mode = mode;
    this.customMap = customMap;
    const def = MOD[mode],
      custom = profile.s.custom;
    this.teamSize = mode === 'custom' ? custom.team : def[6];
    this.total = mode === 'custom' ? custom.count : def[5];
    this.skill = severity[mode === 'arena' ? 'Esperto' : profile.status.diff];
    this.sandbox = ['creative', 'training', 'death'].includes(mode);
    this.canBuild = mode !== 'zero';
    this.time = 0;
    this.ascentJournal = new AscentJournal(this);
    this.nextEvent = 46;
    this.eventNo = 0;
    this.island = new Island(731, customMap);
    this.s = this.island.size;
    this.storm = new Storm(this.s, mode === 'custom' ? custom.storm : 1, this.island);
    this.bus = {
      x: 3160,
      y: 9120,
      angle: Math.atan2(-1140, 2330)
    };
    this.player = null;
    this.actors = [];
    this.builds = [];
    this.loot = [];
    this.static = new SpatialGrid();
    this.elevationObjects = new Set();
    this.agents = new SpatialGrid();
    this.goods = new SpatialGrid();
    this.shots = new Pool(850);
    this.fx = new Pool(490);
    this.messages = [];
    this.saved = false;
    this.ended = false;
    this.paused = false;
    this.spec = null;
    this.place = null;
    this.ping = null;
    this.building = false;
    this.shape = 'wall';
    this.mat = 'wood';
    this.rot = 0;
    this.gridT = 0;
    this.cleanupAt = 20;
    this.traveled = 0;
    this.result = null;
    this.mapEdits = [];
    this.creativeTool = 'build';
    this.lastHurt = null;
    this.soundTime = 0;
    this.tally = {
      kills: 0,
      chests: 0,
      wood: 0,
      travel: 0,
      builds: 0,
      revives: 0
    };
    this.cam = {
      x: this.bus.x,
      y: this.bus.y,
      zoom: .8
    };
    this.vehicles = this.island.vehicles;
    for (const b of this.island.buildings) for (const p of b.parts) {
      p.fixed = true;
      this.static.put(p, p.x, p.y, p.w, p.h);
    }
    this.indexFrontierWalls();
    for (const o of this.island.props) this.addObject(o);
    for (let i = 0; i < this.total; i++) {
      const a = new Actor(i, Math.floor(i / this.teamSize), this.bus);
      this.actors.push(a);
      if (!i) {
        this.player = a;
        a.glider = profile.color('glider');
        a.pickColor = profile.color('pick');
      }
      this.spawnPoint(a);
    }
    if (this.sandbox) {
      for (const a of this.actors) {
        const p = this.island.safePoint(9400 + rand(-350, 350), 5000 + rand(-370, 370));
        Object.assign(a, p);
        a.state = 'ground';
        a.protect = 2;
        a.shield = 50;
      }
      this.player.inv.slots[1] = this.player.inv.make('rifle');
      this.player.inv.slots[2] = this.player.inv.make('shotgun');
      this.player.inv.slots[3] = this.player.inv.make('shield', 2, 2);
      this.player.inv.slots[4] = this.player.inv.make('dash', 3, 2);
      if (mode === 'creative') {
        this.player.mats = {
          wood: 999,
          stone: 999,
          metal: 999
        };
        this.restoreMap();
      }
    } else {
      const guard = this.actors[this.actors.length - 1];
      if (guard.id > 3 && guard.team !== 0) {
        guard.boss = true;
        guard.name = 'Custode Solare';
        guard.color = '#e8a447';
        guard.shield = 100;
        guard.hp = 175;
        guard.inv.slots[1] = guard.inv.make('nova');
        guard.dest = this.island.safePoint(10880, 4600);
      }
      this.island.guardSpots.forEach((point, i) => {
        const a = this.actors[this.actors.length - 2 - i];
        if (!a || a.team === this.player.team) return;
        a.guard = point;
        a.guardLayer = i === 0 ? 'cripta' : '';
        a.dest = point;
        a.name = 'Pattuglia Kairon ' + (i + 1);
      });
    }
    for (const p of this.island.lootSpots) {
      if (p.layer || Math.random() < .82) this.scatter(p, 1, p.quality ?? 0);
    }
    if (customMap) configureCustomMatch(this);
    const start = this.focus();
    this.cam.x = start.x;
    this.cam.y = start.y;
    this.indexActors();
    this.operations = new KaironOperations(this);
  }
  spawnPoint(a) {
    if (a.id % this.teamSize === 0 || !this.actors[a.id - a.id % this.teamSize]?.dest) {
      const poi = this.island.pois[Math.floor(a.id / this.teamSize) % this.island.pois.length];
      a.dest = this.island.safePoint(poi.x + rand(-300, 300), poi.y + rand(-300, 300));
      a.landAt = clamp(16 * (a.dest.x - 3160) / 9320, 1, 15);
    } else {
      const lead = this.actors[a.id - a.id % this.teamSize];
      a.dest = this.island.safePoint(lead.dest.x + rand(-60, 60), lead.dest.y + rand(-60, 60));
      a.landAt = lead.landAt + rand(-.15, .15);
    }
  }
  indexFrontierWalls() {
    for (const room of this.island.layers.values()) {
      for (const p of room.parts) this.static.put(p, p.x, p.y, p.w, p.h);
    }
  }
  addObject(o) {
    this.static.put(o, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
  }
  restoreMap() {
    for (const e of profile.s.map || []) {
      if (e.op === 'place') {
        const o = this.makeProp(e.kind, e.x, e.y);
        this.island.props.push(o);
        this.addObject(o);
      } else if (e.op === 'remove') {
        const o = this.island.props.find(p => p.x === e.x && p.y === e.y && p.kind === e.kind && p.hp > 0);
        if (o) o.hp = 0;
      } else if (e.op === 'build') {
        const s = {
          ...e
        };
        this.builds.push(s);
        this.static.put(s, s.x - 32, s.y - 32, 64, 64);
      }
    }
    this.mapEdits = [...(profile.s.map || [])];
  }
  makeProp(kind, x, y) {
    const r = kind === 'rock' ? 19 : kind === 'tree' ? 23 : 15;
    return {
      kind,
      x,
      y,
      r,
      hp: 100,
      maxHp: 100,
      solid: ['rock', 'tree', 'crate'].includes(kind),
      open: false
    };
  }
  editMap(point) {
    if (this.player.layer) return;
    const p = {
      x: Math.round(point.x / 32) * 32,
      y: Math.round(point.y / 32) * 32
    };
    if (dist(this.player, p) > 280) {
      toast('Avvicinati al punto da modificare');
      return;
    }
    if (this.creativeTool === 'erase') {
      const o = this.closest([...this.static.near(p.x, p.y, 55)].filter(x => x.kind && x.hp > 0), p, 55);
      if (!o) return;
      o.hp = 0;
      if (o.built) this.mapEdits = this.mapEdits.filter(e => !(e.op === 'build' && e.x === o.x && e.y === o.y));else this.mapEdits.push({
        op: 'remove',
        kind: o.kind,
        x: o.x,
        y: o.y
      });
    } else {
      if (this.blocked(p.x, p.y, 14, 0)) return;
      const o = this.makeProp(this.creativeTool, p.x, p.y);
      this.island.props.push(o);
      this.addObject(o);
      this.mapEdits.push({
        op: 'place',
        kind: o.kind,
        ...p
      });
    }
    this.saveMap();
    audio.play('edit');
  }
  saveMap() {
    if (this.mode === 'creative' && !this.customMap) {
      profile.s.map = this.mapEdits;
      profile.save();
    }
  }
  focus() {
    return this.spec?.alive ? this.spec : this.player;
  }
  count(k, n = 1) {
    this.tally[k] = (this.tally[k] || 0) + n;
  }
  tell(msg, record = true) {
    if (record) this.recorder?.event(this, 'moment', msg);
    this.messages.unshift({
      msg,
      t: this.time + 5
    });
    this.messages.length = Math.min(4, this.messages.length);
  }
  compactWorld() {
    this.loot = this.loot.filter(l => !l.used && l.expires > this.time && (l.id !== 'card' || !l.who.alive));
    this.goods.clear();
    for (const l of this.loot) this.goods.put(l);
    this.builds = this.builds.filter(s => s.hp > 0);
    this.static.clear();
    this.indexFrontierWalls();
    for (const b of this.island.buildings) for (const p of b.parts) this.static.put(p, p.x, p.y, p.w, p.h);
    for (const o of this.island.props) if (o.hp > 0) this.addObject(o);
    for (const s of this.builds) this.static.put(s, s.x - 32, s.y - 32, 64, 64);
  }
  sound(name, a = this.player, power = 1) {
    const f = this.focus(),
      d = dist(a, f);
    if (sameLayer(a, f) && d < 760) audio.play(name, clamp((a.x - f.x) / 450, -1, 1), power * (1 - d / 860));
  }
  indexActors() {
    this.agents.clear();
    for (const a of this.actors) if (a.alive && a.state === 'ground') this.agents.put(a);
  }
  closest(set, a, limit, filter = () => true) {
    let best = null,
      d2 = limit * limit;
    for (const o of set) {
      if (!filter(o)) continue;
      const n = (o.x - a.x) ** 2 + (o.y - a.y) ** 2;
      if (n < d2) {
        best = o;
        d2 = n;
      }
    }
    return best;
  }
  drop(x, y, item, layer = '') {
    if (layer) {
      const room = this.island.layers.get(layer);
      x = clamp(x, room.x + 19, room.x + room.w - 19);
      y = clamp(y, room.y + 19, room.y + room.h - 19);
      if (this.blocked(x, y, 7, 0, false, layer)) {
        const candidates = [[x - 26, y], [x + 26, y], [x, y - 26], [x, y + 26]];
        const p = candidates.find(([px, py]) => px > room.x + 18 && px < room.x + room.w - 18 &&
          py > room.y + 18 && py < room.y + room.h - 18 && !this.blocked(px, py, 7, 0, false, layer));
        [x, y] = p || [room.west.x, room.west.y];
      }
    } else if (this.blocked(x, y, 5, 0)) {
      const p = this.island.safePoint(x, y);
      x = p.x;
      y = p.y;
    }
    const l = {
      ...item,
      layer,
      x: clamp(x, 15, this.s - 15),
      y: clamp(y, 15, this.s - 15),
      r: 8,
      used: false,
      expires: this.time === 0 || item.id === 'card' ? Infinity : this.time + 180
    };
    l.color = RC[l.rarity || 0];
    this.loot.push(l);
    this.goods.put(l);
    return l;
  }
  scatter(p, n = 3, quality = 0) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, tau),
        r = rand(13, 40),
        roll = Math.random();
      let id = roll < .49 ? pick(['pistol', 'rifle', 'shotgun', 'smg', 'sniper', 'grenade', ...(quality ? ['rocket', 'arc'] : [])]) : roll < .74 ? pick(Object.keys(CONSUM)) : roll < .92 ? 'ammo' : 'materials';
      let item = this.player.inv.make(id, undefined, CONSUM[id] ? Math.ceil(rand(0, 2)) : 1);
      if (WEAPONS[id]) item.rarity = Math.min(6, item.rarity + (Math.random() < .27 + quality * .17 ? 1 : 0));
      if (id === 'ammo') {
        item.ammo = pick(Object.keys(AMMO));
        item.n = item.ammo === 'blast' ? 3 : 24;
      }
      if (id === 'materials') item.n = 25;
      this.drop(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, item, p.layer);
    }
  }
  pickup(a, l, swap = false) {
    if (!l || l.used || !sameLayer(a, l)) return false;
    if (l.id === 'ammo') a.inv.ammo[l.ammo] += l.n;else if (l.id === 'coins') a.gold += l.n;else if (l.id === 'materials') a.mats[l.mat || 'wood'] += l.n;else if (l.id === 'card') {
      if (l.who.team !== a.team || l.who.alive) return false;
      a.cards.push(l.who);
    } else {
      const res = a.inv.take(l, swap);
      if (!res.ok) return false;
      if (res.old) this.drop(a.x + Math.cos(a.angle + 2) * 28, a.y + Math.sin(a.angle + 2) * 28, { ...res.old, ammoCollected: true }, a.layer);
      if (WEAPONS[l.id] && !l.ammoCollected) {
        a.inv.ammo[WEAPONS[l.id].ammo] += Math.ceil(WEAPONS[l.id].mag * .55);
        res.item.ammoCollected = true;
      }
    }
    l.used = true;
    if (a.player) {
      this.sound('pickup');
      toast(itemName(l.id));
    }
    return true;
  }
  discard(a, i = a.inv.slot) {
    const it = a.inv.slots[i];
    if (!it) return;
    this.drop(a.x + Math.cos(a.angle) * 33, a.y + Math.sin(a.angle) * 33, { ...it, ammoCollected: true }, a.layer);
    a.inv.slots[i] = null;
    a.task = null;
  }
  obstacle(o, x, y, r, height = 0, bullet = false, layer = '') {
    if ((o.layer || '') !== layer) return false;
    if (o.fixed) return !o.open && rectHits(x, y, r, o);
    if (o.hp <= 0) return false;
    if (o.built) {
      if (o.kind !== 'wall' || height > o.level + .55) return false;
      const u = o.rot % 2 === 0 ? x - o.x : y - o.y,
        v = o.rot % 2 === 0 ? y - o.y : x - o.x;
      if (o.edit === 1 && Math.abs(u) < 16 - r * .3) return false;
      if (o.edit === 2 && bullet && Math.abs(u) < 17) return false;
      return Math.abs(u) < 31 + r && Math.abs(v) < 4 + r;
    }
    if (!o.solid) return false;
    if (height > .55 && ['crate', 'rock'].includes(o.kind)) return false;
    return (x - o.x) ** 2 + (y - o.y) ** 2 < (o.r + r) ** 2;
  }
  blocked(x, y, r, h, bullet = false, layer = '') {
    return this.static.find(x, y, r, 2, this.obstacle, this, h, bullet, layer);
  }
  move(a, dx, dy) {
    const oldX = a.x,
      oldY = a.y,
      h = a.height + (a.jump > .42 ? .7 : 0);
    if (dx) {
      const x = clamp(oldX + dx, 15, this.s - 15);
      if (!this.blocked(x, oldY, 10, h, false, a.layer) && (a.player || a.layer || !this.island.hazardAt(x, oldY, 'lava'))) a.x = x;
    }
    if (dy) {
      const y = clamp(oldY + dy, 15, this.s - 15);
      if (!this.blocked(a.x, y, 10, h, false, a.layer) && (a.player || a.layer || !this.island.hazardAt(a.x, y, 'lava'))) a.y = y;
    }
    const delta = Math.hypot(a.x - oldX, a.y - oldY);
    if (a.player) this.traveled += delta / 24;
    return delta;
  }
  elevate(a, dt) {
    if (!this.builds.length) {
      if (a.height > 0) a.height = Math.max(0, a.height - dt * 2);
      return;
    }
    let target = 0;
    for (const o of this.static.near(a.x, a.y, 1, this.elevationObjects)) {
      if (!sameLayer(a, o) || !o.built || o.hp <= 0 || Math.abs(a.x - o.x) > 33 || Math.abs(a.y - o.y) > 33) continue;
      if (o.kind === 'ramp') {
        const along = [o.y - a.y, a.x - o.x, a.y - o.y, o.x - a.x][o.rot];
        target = Math.max(target, o.level + clamp(.5 + along / 64, 0, 1));
      } else if (o.kind === 'floor' || o.kind === 'roof') {
        const z = o.level + (o.kind === 'roof' ? 1 : 0);
        if (Math.abs(a.height - z) < .55 || a.jump > .65) target = Math.max(target, z);
      }
    }
    a.height += clamp(target - a.height, -dt * 2, dt * 4);
  }
  dive(a = this.player) {
    if (a.state !== 'bus') return;
    a.state = 'glide';
    a.glideT = a.player ? 15 : 12;
    a.glideEnd = a.player ? null : a.dest;
    if (a.player) {
      this.sound('dive');
      for (const mate of this.actors.filter(v => v !== a && a.team === v.team && v.state !== 'ground')) {
        mate.state = 'glide';
        mate.x = a.x;
        mate.y = a.y;
        mate.glideT = 12;
        mate.glideEnd = this.island.safePoint(a.x + rand(-100, 100), a.y + rand(-100, 100));
      }
    }
  }
  jump(a = this.player) {
    if (a.state === 'bus') return this.dive(a);
    if (a.state === 'glide') {
      a.glideT = Math.min(a.glideT, .65);
      return;
    }
    if (a.down || !a.alive || a.task?.kind === 'zip') return;
    if (!a.jumpT && !a.vehicle) {
      a.jumpT = .62;
      this.sound('jump', a, .5);
    }
  }
  reload(a) {
    const it = a.inv.held,
      w = WEAPONS[it?.id];
    if (!a.alive || a.down || a.state !== 'ground' || a.task || !w?.ammo || it.rounds >= w.mag || !a.inv.ammo[w.ammo]) return;
    a.task = {
      kind: 'reload',
      t: w.reload,
      total: w.reload,
      it
    };
    this.sound('reload', a, .4);
  }
  consume(a, it) {
    if (a.task || a.down) return;
    const d = CONSUM[it.id];
    if (['medkit', 'bandage'].includes(it.id) && a.hp >= 100 || it.id === 'mini' && a.shield >= 50 || it.id === 'shield' && a.shield >= 100) {
      if (a.player) toast('Riserva già piena');
      return;
    }
    a.task = {
      kind: 'heal',
      t: d[2],
      total: d[2],
      it
    };
    this.sound('heal', a, .65);
  }
  tasks(a, dt) {
    const t = a.task;
    if (!t) return;
    if (t.kind === 'revive' && (!sameLayer(a, t.who) || !t.who.alive || !t.who.down || dist(a, t.who) > 64)) {
      a.task = null;
      return;
    }
    t.t -= dt;
    if (t.kind === 'zip') {
      const q = clamp(1 - t.t / t.total, 0, 1);
      a.x = t.from.x + (t.to.x - t.from.x) * q;
      a.y = t.from.y + (t.to.y - t.from.y) * q;
    }
    if (t.t > 0) return;
    a.task = null;
    if (t.kind === 'reload') {
      const w = WEAPONS[t.it.id],
        n = Math.min(w.mag - t.it.rounds, a.inv.ammo[w.ammo]);
      t.it.rounds += n;
      a.inv.ammo[w.ammo] -= n;
    } else if (t.kind === 'heal') {
      const id = t.it.id,
        val = CONSUM[id][1];
      if (id === 'dash') {
        a.slide = .8;
        a.slideAngle = a.angle;
        a.boost = true;
        a.jumpT = .7;
      } else if (id === 'mini' || id === 'shield') a.shield = Math.min(id === 'mini' ? 50 : 100, a.shield + val);else a.hp = Math.min(100, a.hp + val);
      if (--t.it.n <= 0) {
        const i = a.inv.slots.indexOf(t.it);
        if (i >= 0) a.inv.slots[i] = null;
      }
      this.burst(a, '#75e0bd', 10);
    } else if (t.kind === 'revive') {
      t.who.down = 0;
      t.who.hp = 45;
      t.who.protect = 3;
      if (a.player) this.count('revives');
      this.tell(t.who.name + ' è di nuovo in piedi');
    } else if (t.kind === 'reboot') {
      for (const mate of a.cards) this.respawn(mate, this.island.safePoint(a.x + 45, a.y));
      a.cards = [];
      this.tell('Riavvio della squadra completato');
    }
  }
  burst(p, col, n = 5) {
    const count = Math.round(n * profile.status.particles / 100);
    for (let i = 0; i < n; i++) {
      const a = rand(0, tau),
        v = rand(15, 100), life = rand(.16, .42), size = rand(1.4, 4);
      if (i >= count) continue;
      this.fx.add({
        x: p.x,
        y: p.y,
        layer: p.layer || '',
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life,
        col,
        text: null,
        size
      });
    }
  }
  label(a, text, col) {
    this.fx.add({
      x: a.x,
      y: a.y - 22,
      layer: a.layer || '',
      vx: rand(-9, 9),
      vy: -28,
      life: .65,
      text,
      col,
      size: 14
    });
  }
  damage(a, n, src, storm = false, shot = null) {
    if (this.ended || !a.alive || a.state !== 'ground' || a.protect > 0 || this.mode === 'creative' || src && src.team === a.team) return;
    if (a.down) {
      this.ascentJournal.damage(this, a, Math.min(n, a.down / .23), src, shot);
      a.down -= n * .23;
      if (a.down <= 0) this.eliminate(a, src || a.lastEnemy, src ? shot : a.lastAscentShot);
      return;
    }
    if (src) {
      a.lastEnemy = src;
      a.lastAscentShot = shot;
      a.threat = 3;
      if (a.player) a.target = src;
    }
    if (a.task && ['heal', 'revive', 'reboot'].includes(a.task.kind)) {
      if (!a.player && a.task.kind === 'revive') a.reviveBlockedUntil = this.time + 3;
      a.task = null;
    }
    const shielded = !storm && a.shield > 0,
      used = shielded ? Math.min(n, a.shield) : 0;
    this.ascentJournal.damage(this, a, Math.min(n, Math.max(0, a.hp) + used), src, shot);
    a.shield -= used;
    a.hp -= n - used;
    if (src?.player) {
      this.label(a, Math.round(n), shielded ? '#7ce4ff' : '#ffe6a1');
      this.hitMark = .14;
      this.sound('hit', this.player, .45);
    }
    if (a.player) {
      this.lastHurt = {
        t: this.time + 1,
        angle: src ? Math.atan2(src.y - a.y, src.x - a.x) : null
      };
      this.sound(shielded ? 'shield' : 'hurt', a, .4);
    }
    if (a.hp <= 0) {
      const mate = this.teamSize > 1 && this.actors.some(b => b !== a && b.team === a.team && b.alive && !b.down);
      if (mate) {
        a.hp = 1;
        a.down = 22;
        a.task = null;
        this.exitVehicle(a);
        this.tell(a.name + ' a terra');
      } else this.eliminate(a, src, shot);
    }
  }
  eliminate(a, src, shot = null) {
    if (!a.alive) return;
    this.ascentJournal.eliminate(this, a, src, shot);
    a.alive = false;
    a.down = 0;
    a.task = null;
    this.exitVehicle(a);
    if (src && src !== a) {
      src.kills++;
      if (src.player) {
        this.count('kills');
        src.gold += 15;
        this.sound('elim');
      }
    }
    this.operations.eliminate(a, src);
    const message = (src ? src.name : 'Tempesta') + '  ›  ' + a.name;
    this.recorder?.event(this, 'elimination', message, a.id, src?.id ?? null);
    this.tell(message, false);
    this.burst(a, '#ffb479', 9);
    if (src?.outfit?.elimination) ascentElimination(this, a, src.outfit.elimination);
    for (const it of a.inv.slots) if (it) this.drop(a.x + rand(-22, 22), a.y + rand(-22, 22), { ...it, ammoCollected: true }, a.layer);
    this.drop(a.x, a.y, {
      id: 'ammo',
      ammo: 'light',
      n: 24
    }, a.layer);
    if (a.gold && !a.player) this.drop(a.x + 10, a.y, {
      id: 'coins',
      n: a.gold
    }, a.layer);
    if (this.teamSize > 1) {
      this.drop(a.x, a.y, {
        id: 'card',
        who: a,
        n: 1
      }, a.layer);
      if (a.cards.length) {
        for (const mate of a.cards) this.drop(a.x + rand(-15, 15), a.y, {
          id: 'card',
          who: mate,
          n: 1
        }, a.layer);
        a.cards = [];
      }
    }
    if (['training', 'death'].includes(this.mode)) {
      if (this.mode === 'death' && src?.kills >= 10) {
        this.finish(src === this.player, 'Limite eliminazioni raggiunto');
        return;
      }
      this.respawn(a, customSpawn(this.island, a.id) || this.island.safePoint(9480 + rand(-300, 300), 5000 + rand(-320, 320)));
      return;
    }
    if (a.player) {
      this.place = Math.max(2, new Set(this.actors.filter(b => b.alive && b.team !== a.team).map(b => b.team)).size + 1);
      this.spec = this.actors.find(b => b.alive && b.team === a.team) || src || this.actors.find(b => b.alive);
    }
    if (this.teamSize > 1 && !this.actors.some(b => b.team === a.team && b.alive && !b.down)) {
      for (const b of this.actors) if (b.alive && b.team === a.team) this.eliminate(b, null);
    }
  }
  respawn(a, p) {
    Object.assign(a, {layer: '', height: 0, goal: null, target: null, transitionAt: 0}, p);
    a.alive = true;
    a.hp = 100;
    a.shield = 25;
    a.ascentContribution = null;
    a.lastAscentShot = null;
    a.lastEnemy = null;
    a.protect = 3;
    a.down = 0;
    a.state = 'ground';
    a.task = null;
    a.target = null;
    a.inv = new Inventory(!a.player);
    a.cd = .4;
    if (a.player) {
      this.spec = null;
      this.place = null;
    }
    this.burst(a, '#91e9ee', 12);
  }
  finish(win, reason) {
    if (this.ended) return;
    this.ended = true;
    this.result = {
      win,
      reason
    };
    this.place = win ? 1 : this.mode === 'death' ? 1 + this.actors.filter(a => a.kills > this.player.kills).length : this.place || Math.max(2, new Set(this.actors.filter(a => a.alive).map(a => a.team)).size);
    this.bank(true);
    this.sound(win ? 'victory' : 'defeat');
    if (!this.testing) openResult();
  }
  bank(complete = false) {
    if (this.saved) return;
    this.completedBank = this.completedBank || complete;
    complete = this.completedBank;
    this.operations.end(complete ? 'Partita conclusa' : 'Partita abbandonata');
    const eligibleCustom = this.mode !== 'custom' || this.total > this.teamSize && this.time >= 45;
    const graded = eligibleCustom && !this.customMap && !['creative', 'training'].includes(this.mode);
    const meaningful = complete || this.time >= 45 || this.tally.kills || this.tally.contractsCompleted ||
      this.ascentJournal.stats.damage || this.ascentJournal.secrets.size || this.ascentJournal.locations.size;
    if (graded && meaningful) {
      const result = profile.transact((state, gained, now) => Ascent.settle(state, this, complete, now, gained));
      if (!result && !profile.s.ascent.settled.includes(this.ascentJournal.id)) {
        this.reward = {xp: 0, coins: 0, pending: true};
        return;
      }
      this.reward = result ? {...result, xp: result.totalXP, breakdown: result.xp} : {xp: 0, coins: 0};
    } else {
      this.reward = {xp: 0, coins: 0};
      if (!this.customMap && !graded && ['training', 'creative'].includes(this.mode) && this.time >= 1) {
        profile.transact(state => Ascent.settlePractice(state, this));
      }
    }
    this.saved = true;
    this.recorder?.finish(this, complete);
  }
}

