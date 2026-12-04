const nicks = ['Corvo', 'Lince', 'Ferro', 'Vela', 'Quarzo', 'Selce', 'Iride', 'Echo', 'Nube', 'Mako', 'Falco', 'Duna', 'Sasso', 'Nadir', 'Argo', 'Zefiro', 'Cobalto', 'Orsa', 'Puma', 'Vega'];
class Actor {
  constructor(id, team, point) {
    Object.assign(this, point);
    this.id = id;
    this.team = team;
    this.player = id === 0;
    this.name = this.player ? 'Recluta' : nicks[(id - 1) % 20] + ' ' + (1 + Math.floor((id - 1) / 20));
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
  constructor(size, speed = 1) {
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
    this.phase = 1;
    this.clock = 100;
    this.closing = false;
    this.speed = speed;
    this.closed = false;
    this.duration = this.travelDuration();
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
  constructor(mode) {
    this.mode = mode;
    const def = MOD[mode],
      custom = profile.s.custom;
    this.teamSize = mode === 'custom' ? custom.team : def[6];
    this.total = mode === 'custom' ? custom.count : def[5];
    this.skill = severity[mode === 'arena' ? 'Esperto' : profile.status.diff];
    this.sandbox = ['creative', 'training', 'death'].includes(mode);
    this.canBuild = mode !== 'zero';
    this.time = 0;
    this.nextEvent = 46;
    this.eventNo = 0;
    this.island = new Island(731);
    this.s = this.island.size;
    this.storm = new Storm(this.s, mode === 'custom' ? custom.storm : 1);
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
    this.quest = null;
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
    }
    for (const p of this.island.lootSpots) {
      if (Math.random() < .82) this.scatter(p, 1);
    }
    const start = this.focus();
    this.cam.x = start.x;
    this.cam.y = start.y;
    this.indexActors();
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
    if (this.mode === 'creative') {
      profile.s.map = this.mapEdits;
      profile.save();
    }
  }
  focus() {
    return this.spec?.alive ? this.spec : this.player;
  }
  count(k, n = 1) {
    this.tally[k] = (this.tally[k] || 0) + n;
    if (this.job && !this.job.done && this.job.key === k) {
      this.job.progress += n;
      if (this.job.progress >= this.job.goal) {
        this.job.done = true;
        this.player.gold += this.job.reward;
        toast('Contratto completato · +' + this.job.reward + ' monete');
        this.sound('reward');
      }
    }
  }
  tell(msg) {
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
    for (const b of this.island.buildings) for (const p of b.parts) this.static.put(p, p.x, p.y, p.w, p.h);
    for (const o of this.island.props) if (o.hp > 0) this.addObject(o);
    for (const s of this.builds) this.static.put(s, s.x - 32, s.y - 32, 64, 64);
  }
  sound(name, a = this.player, power = 1) {
    const f = this.focus(),
      d = dist(a, f);
    if (d < 760) audio.play(name, clamp((a.x - f.x) / 450, -1, 1), power * (1 - d / 860));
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
  drop(x, y, item) {
    if (this.blocked(x, y, 5, 0)) {
      const p = this.island.safePoint(x, y);
      x = p.x;
      y = p.y;
    }
    const l = {
      ...item,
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
      this.drop(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, item);
    }
  }
  pickup(a, l, swap = false) {
    if (!l || l.used) return false;
    if (l.id === 'ammo') a.inv.ammo[l.ammo] += l.n;else if (l.id === 'coins') a.gold += l.n;else if (l.id === 'materials') a.mats[l.mat || 'wood'] += l.n;else if (l.id === 'card') {
      if (l.who.team !== a.team || l.who.alive) return false;
      a.cards.push(l.who);
    } else {
      const res = a.inv.take(l, swap);
      if (!res.ok) return false;
      if (res.old) this.drop(a.x + Math.cos(a.angle + 2) * 28, a.y + Math.sin(a.angle + 2) * 28, { ...res.old, ammoCollected: true });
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
    this.drop(a.x + Math.cos(a.angle) * 33, a.y + Math.sin(a.angle) * 33, { ...it, ammoCollected: true });
    a.inv.slots[i] = null;
    a.task = null;
  }
  obstacle(o, x, y, r, height = 0, bullet = false) {
    if (o.fixed) return rectHits(x, y, r, o);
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
  blocked(x, y, r, h, bullet = false) {
    for (const o of this.static.near(x, y, r + 2)) if (this.obstacle(o, x, y, r, h, bullet)) return o;
    return null;
  }
  move(a, dx, dy) {
    const oldX = a.x,
      oldY = a.y,
      h = a.height + (a.jump > .42 ? .7 : 0);
    for (const axis of ['x', 'y']) {
      const d = axis === 'x' ? dx : dy;
      if (!d) continue;
      const v = clamp(a[axis] + d, 15, this.s - 15),
        x = axis === 'x' ? v : a.x,
        y = axis === 'y' ? v : a.y;
      if (!this.blocked(x, y, 10, h)) a[axis] = v;
    }
    const delta = Math.hypot(a.x - oldX, a.y - oldY);
    if (a.player) this.traveled += delta / 24;
    return delta;
  }
  elevate(a, dt) {
    let target = 0;
    for (const o of this.static.near(a.x, a.y, 1)) {
      if (!o.built || o.hp <= 0 || Math.abs(a.x - o.x) > 33 || Math.abs(a.y - o.y) > 33) continue;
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
    a.glideT = 12;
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
    if (t.kind === 'revive' && (!t.who.alive || !t.who.down || dist(a, t.who) > 64)) {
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
    for (let i = 0; i < n; i++) {
      const a = rand(0, tau),
        v = rand(15, 100);
      this.fx.add({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: rand(.16, .42),
        col,
        text: null,
        size: rand(1.4, 4)
      });
    }
  }
  label(a, text, col) {
    this.fx.add({
      x: a.x,
      y: a.y - 22,
      vx: rand(-9, 9),
      vy: -28,
      life: .65,
      text,
      col,
      size: 14
    });
  }
  damage(a, n, src, storm = false) {
    if (this.ended || !a.alive || a.state !== 'ground' || a.protect > 0 || this.mode === 'creative' || src && src.team === a.team) return;
    if (a.down) {
      a.down -= n * .23;
      if (a.down <= 0) this.eliminate(a, src || a.lastEnemy);
      return;
    }
    if (src) {
      a.lastEnemy = src;
      a.threat = 3;
      a.target = src;
    }
    if (a.task && ['heal', 'revive', 'reboot'].includes(a.task.kind)) a.task = null;
    const shielded = !storm && a.shield > 0,
      used = shielded ? Math.min(n, a.shield) : 0;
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
      } else this.eliminate(a, src);
    }
  }
  eliminate(a, src) {
    if (!a.alive) return;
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
        if (this.quest?.target === a) {
          src.gold += 75;
          this.quest.done = true;
          toast('Taglia completata · +75 monete');
        }
      }
    }
    this.tell((src ? src.name : 'Tempesta') + '  ›  ' + a.name);
    this.burst(a, '#ffb479', 9);
    for (const it of a.inv.slots) if (it) this.drop(a.x + rand(-22, 22), a.y + rand(-22, 22), { ...it, ammoCollected: true });
    this.drop(a.x, a.y, {
      id: 'ammo',
      ammo: 'light',
      n: 24
    });
    if (a.gold && !a.player) this.drop(a.x + 10, a.y, {
      id: 'coins',
      n: a.gold
    });
    if (this.teamSize > 1) {
      this.drop(a.x, a.y, {
        id: 'card',
        who: a,
        n: 1
      });
      if (a.cards.length) {
        for (const mate of a.cards) this.drop(a.x + rand(-15, 15), a.y, {
          id: 'card',
          who: mate,
          n: 1
        });
        a.cards = [];
      }
    }
    if (['training', 'death'].includes(this.mode)) {
      if (this.mode === 'death' && src?.kills >= 10) {
        this.finish(src === this.player, 'Limite eliminazioni raggiunto');
        return;
      }
      this.respawn(a, this.island.safePoint(9480 + rand(-300, 300), 5000 + rand(-320, 320)));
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
    Object.assign(a, p);
    a.alive = true;
    a.hp = 100;
    a.shield = 25;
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
    this.saved = true;
    const p = this.player;
    const graded = this.mode !== 'creative' && this.mode !== 'training';
    this.tally.travel += Math.floor(this.traveled);
    let xp = 0,
      coins = 0;
    if (graded) {
      for (const [k, v] of Object.entries(this.tally)) profile.count(k, v);
      if (complete) profile.count('games');
      if (this.result?.win) {
        profile.count('wins');
        profile.s.best = 1;
      }
      if (complete) profile.s.best = profile.s.best ? Math.min(profile.s.best, this.place) : this.place;
      xp = Math.floor(this.time / 4) + p.kills * 42 + (complete ? 35 : 0) + (this.result?.win ? 160 : 0) + this.tally.chests * 8;
      coins = p.gold + (complete ? 12 : 0) + (this.result?.win ? 65 : 0);
      profile.s.xp += xp;
      profile.s.coins += coins;
      if (this.mode === 'arena') profile.s.arena += p.kills * 6 + (this.result?.win ? 40 : 0);
      if (complete) {
        profile.s.history.unshift({
          mode: MOD[this.mode][1],
          rank: this.place,
          kills: p.kills,
          xp,
          date: new Date().toLocaleDateString('it-IT')
        });
        profile.s.history = profile.s.history.slice(0, 60);
      }
    }
    this.reward = {
      xp,
      coins
    };
    profile.save();
  }
}

// Combattimento, veicoli e costruzioni
class CombatMatch extends Match {
  playerAim() {
    return {
      x: this.player.x + Math.cos(this.player.angle) * 90,
      y: this.player.y + Math.sin(this.player.angle) * 90
    };
  }
  aimCell(a = this.player, point = null) {
    point = point || this.playerAim();
    const d = dist(point, a),
      max = a.player ? 170 : 105,
      k = d > max ? max / d : 1;
    return {
      x: Math.floor((a.x + (point.x - a.x) * k) / 64) * 64 + 32,
      y: Math.floor((a.y + (point.y - a.y) * k) / 64) * 64 + 32
    };
  }
  canPlace(a, p, kind, mat, level) {
    if (!this.canBuild || !this.sandbox && a.mats[mat] < 10 || this.island.water(p.x, p.y) && kind === 'wall') return false;
    if (p.x < 32 || p.y < 32 || p.x > this.s - 32 || p.y > this.s - 32) return false;
    const objects = this.static.near(p.x, p.y, 32);
    for (const o of objects) {
      if (o.built && o.hp > 0 && o.x === p.x && o.y === p.y && o.kind === kind && o.level === level) return false;
      if (o.fixed && rectHits(p.x, p.y, 25, o) || o.solid && o.hp > 0 && dist(o, p) < o.r + 14) return false;
    }
    return true;
  }
  construct(a, p, kind, mat, rot) {
    const level = Math.floor(a.height + .22);
    if (!this.canPlace(a, p, kind, mat, level)) return false;
    const hp = {
        wood: 130,
        stone: 235,
        metal: 340
      }[mat],
      s = {
        ...p,
        kind,
        mat,
        rot,
        level,
        edit: 0,
        built: true,
        hp,
        maxHp: hp,
        owner: a.team
      };
    if (kind === 'wall') {
      for (const b of this.agents.near(p.x, p.y, 53)) if (b.alive && this.obstacle(s, b.x, b.y, 10, b.height)) return false;
    }
    this.builds.push(s);
    this.static.put(s, s.x - 32, s.y - 32, 64, 64);
    if (!this.sandbox) a.mats[mat] -= 10;
    if (a.player) {
      this.count('builds');
      if (this.mode === 'creative') {
        this.mapEdits.push({
          ...s,
          op: 'build'
        });
        this.saveMap();
      }
    }
    this.sound('build', a);
    this.burst(p, '#e7c490', 4);
    return true;
  }
  edit(a = this.player) {
    const s = this.closest(this.static.near(a.x, a.y, 133), this.aimCell(a, input.aimWorld), 145, o => o.built && o.kind === 'wall' && o.hp > 0 && o.owner === a.team && dist(o, a) < 141);
    if (!s) {
      if (a.player) toast('Avvicinati a un muro della squadra');
      return;
    }
    s.edit = (s.edit + 1) % 3;
    if (this.mode === 'creative') {
      const e = this.mapEdits.find(o => o.op === 'build' && o.x === s.x && o.y === s.y && o.kind === s.kind);
      if (e) e.edit = s.edit;
      this.saveMap();
    }
    this.sound('edit', a);
    if (a.player) toast(['Muro intero', 'Porta aperta', 'Finestra aperta'][s.edit]);
  }
  crush(o, amount, a) {
    if (!o || o.fixed || o.hp <= 0) return;
    const destruct = o.built || o.solid || ['chest', 'pump', 'vending', 'bunker', 'secret'].includes(o.kind);
    if (!destruct) return;
    o.hp -= amount;
    this.burst(o, o.kind === 'rock' ? '#bcc0b6' : '#bfa67a', 3);
    if (o.hp <= 0) {
      if (['chest', 'bunker', 'secret'].includes(o.kind) && !o.open) this.scatter(o, 3, 1);
      if (o.kind === 'pump') this.blast(o, 88, 50, a);
      if (o.kind === 'vending') this.drop(o.x, o.y, {
        id: 'coins',
        n: 12
      });
      if (a?.player && this.mode === 'creative' && o.built) {
        this.mapEdits = this.mapEdits.filter(e => !(e.op === 'build' && e.x === o.x && e.y === o.y && e.kind === o.kind));
        this.saveMap();
      }
    }
  }
  harvest(a) {
    const p = {
      x: a.x + Math.cos(a.angle) * 40,
      y: a.y + Math.sin(a.angle) * 40
    };
    const o = this.closest(this.static.near(p.x, p.y, 69), p, 64, o => !o.fixed && o.hp > 0 && (o.solid || o.built || ['pump', 'chest', 'vending'].includes(o.kind)));
    const enemy = this.closest(this.agents.near(p.x, p.y, 51), p, 44, b => b.alive && b.team !== a.team);
    if (enemy) this.damage(enemy, 30, a);else if (o) {
      const mat = o.kind === 'rock' ? 'stone' : ['pump', 'vending', 'crate'].includes(o.kind) ? 'metal' : 'wood';
      if (!o.built) {
        a.mats[mat] += 16;
        if (a.player) {
          if (mat === 'wood') this.count('wood', 16);
          this.label(o, '+16 ' + MATNAME[mat], '#ffd28b');
        }
      }
      this.crush(o, 41, a);
    } else {
      const v = this.closest(this.vehicles, p, 50, v => v.hp > 0);
      if (v) this.hitVehicle(v, 36, a);
    }
  }
  attack(a, aimFine = false) {
    if (a.state !== 'ground' || !a.alive || a.down || a.cd > 0 || a.task || this.ended) return;
    const it = a.inv.held;
    if (!it) return;
    if (CONSUM[it.id]) {
      this.consume(a, it);
      a.cd = .4;
      return;
    }
    const w = WEAPONS[it.id];
    if (!w) return;
    if (w.ammo && it.rounds <= 0) {
      this.reload(a);
      if (a.player && !a.task) {
        toast('Munizioni esaurite');
        a.cd = .65;
      }
      return;
    }
    a.cd = w.rate * (a.player ? 1 : 1.55 / this.skill);
    a.emote = 0;
    this.sound(w.id, a, a.player ? .9 : .5);
    if (w.id === 'pickaxe') {
      this.harvest(a);
      a.recoil = .2;
      return;
    }
    it.rounds--;
    const currentRecoil = a.recoil;
    a.recoil = Math.min(.32, a.recoil + w.kick);
    const spread = (w.spread + currentRecoil * .3) * (aimFine ? .43 : 1) * (a.crouch ? .65 : 1);
    for (let i = 0; i < w.pellets; i++) {
      const angle = a.angle + rand(-spread * .5, spread * .5),
        vel = w.id === 'grenade' ? 400 : w.id === 'rocket' ? 510 : 1050;
      this.shots.add({
        x: a.x + Math.cos(angle) * 15,
        y: a.y + Math.sin(angle) * 15,
        vx: Math.cos(angle) * vel,
        vy: Math.sin(angle) * vel,
        remaining: w.range,
        life: w.range / vel + .4,
        who: a,
        damage: w.dmg * (1 + .07 * (it.rarity - w.rarity)),
        blast: w.blast,
        kind: w.id,
        h: a.height,
        crit: Math.random() < (aimFine ? .18 : .08),
        col: w.blast ? '#ff9b50' : w.id === 'arc' ? '#78eff5' : '#ffd78b'
      });
    }
    this.burst({
      x: a.x + Math.cos(a.angle) * 23,
      y: a.y + Math.sin(a.angle) * 23
    }, '#ffd998', 2);
  }
  hitVehicle(v, n, src) {
    v.hp -= n;
    if (v.hp <= 0) {
      const rider = v.driver;
      if (rider) this.exitVehicle(rider);
      this.blast(v, 78, 42, src);
    }
  }
  blast(p, r, damage, src) {
    this.burst(p, '#ff9944', 18);
    this.burst(p, '#ffde84', 8);
    this.sound('explode', p);
    for (const a of this.agents.near(p.x, p.y, r + 15)) {
      const d = dist(a, p);
      if (d < r && a.alive) this.damage(a, damage * (1 - .58 * d / r), src);
    }
    for (const o of this.static.near(p.x, p.y, r)) if (!o.fixed && o.hp > 0 && dist(o, p) < r) this.crush(o, damage * 1.35, src);
  }
  advanceShot(o, dt) {
    const len = Math.hypot(o.vx, o.vy) * dt,
      n = Math.ceil(len / 13);
    for (let i = 0; i < n; i++) {
      o.x += o.vx * dt / n;
      o.y += o.vy * dt / n;
      o.remaining -= len / n;
      const obj = this.blocked(o.x, o.y, 2, o.h, true);
      let hit = !!obj;
      if (obj && !o.blast) this.crush(obj, o.damage, o.who);
      if (!hit) {
        for (const a of this.agents.near(o.x, o.y, 16)) {
          if (!a.alive || a.team === o.who.team || Math.abs(a.height - o.h) > 1.3 || dist(o, a) > 13) continue;
          hit = true;
          if (!o.blast) this.damage(a, o.damage * (o.crit ? 1.5 : 1), o.who);
          break;
        }
      }
      if (!hit) {
        for (const v of this.vehicles) {
          if (v.hp > 0 && v.driver !== o.who && Math.abs(v.x - o.x) < 19 && Math.abs(v.y - o.y) < 15) {
            this.hitVehicle(v, o.damage, o.who);
            hit = true;
            break;
          }
        }
      }
      if (hit || o.remaining <= 0) {
        if (o.blast) this.blast(o, o.blast, o.damage, o.who);
        return false;
      }
    }
  }
  enterVehicle(a, v) {
    if (!v || v.driver || v.hp <= 0 || v.fuel <= 0 || a.down || a.vehicle) return;
    v.driver = a;
    a.vehicle = v;
    a.x = v.x;
    a.y = v.y;
    this.sound('vehicle', a);
  }
  exitVehicle(a) {
    const v = a.vehicle;
    if (!v) return;
    v.driver = null;
    v.speed = 0;
    a.vehicle = null;
    const h = v.angle + Math.PI / 2;
    let x = v.x + Math.cos(h) * 33,
      y = v.y + Math.sin(h) * 33;
    if (this.blocked(x, y, 10, 0)) {
      const p = this.island.safePoint(x, y);
      x = p.x;
      y = p.y;
    }
    a.x = x;
    a.y = y;
  }
  drive(a, dx, dy, dt, brake) {
    const v = a.vehicle;
    if (!v) return;
    if (v.fuel <= 0 || v.hp <= 0) {
      this.exitVehicle(a);
      return;
    }
    const kind = v.kind,
      desired = Math.hypot(dx, dy) > .1,
      top = {
        car: 355,
        bike: 420,
        truck: 270,
        boat: 345,
        rover: 340
      }[kind];
    if (desired) {
      const heading = Math.atan2(dy, dx),
        delta = Math.atan2(Math.sin(heading - v.angle), Math.cos(heading - v.angle));
      v.angle += clamp(delta, -3 * dt, 3 * dt);
    }
    v.speed = clamp(v.speed + (brake ? -450 : desired ? 155 : -145) * dt, 0, top);
    const nx = v.x + Math.cos(v.angle) * v.speed * dt,
      ny = v.y + Math.sin(v.angle) * v.speed * dt,
      wet = this.island.water(nx, ny),
      wall = this.blocked(nx, ny, kind === 'bike' ? 9 : 15, 0);
    if (wall || kind === 'boat' && !wet || kind !== 'boat' && kind !== 'rover' && wet) {
      if (v.speed > 100) {
        const impact = v.speed;
        v.speed = 0;
        this.hitVehicle(v, impact * .12, a);
        if (wall) this.crush(wall, impact * .25, a);
      }
      v.speed = 0;
    } else {
      v.x = clamp(nx, 22, this.s - 22);
      v.y = clamp(ny, 22, this.s - 22);
      v.fuel -= dt * (v.speed / top) * .85;
      if (a.player) this.traveled += v.speed * dt / 24;
      if (v.speed > 140) {
        for (const b of this.agents.near(v.x, v.y, 29)) if (b.alive && b.team !== a.team && dist(b, v) < 25) {
          this.damage(b, v.speed * .15, a);
          v.speed *= .5;
        }
      }
    }
    if (a.vehicle) {
      a.x = v.x;
      a.y = v.y;
    }
  }
  nearby(a) {
    if (a.vehicle) {
      const pump = this.closest(this.static.near(a.x, a.y, 78), a, 78, o => o.kind === 'pump' && o.hp > 0);
      if (pump && a.vehicle.fuel < 92) return {
        kind: 'refuel',
        o: pump,
        label: 'Fai rifornimento'
      };
      return {
        kind: 'exit',
        o: a.vehicle,
        label: 'Scendi dal veicolo'
      };
    }
    const mate = this.closest(this.agents.near(a.x, a.y, 60), a, 60, b => b !== a && b.team === a.team && b.down && b.alive);
    if (mate) return {
      kind: 'revive',
      o: mate,
      label: 'Rianima ' + mate.name
    };
    const opts = [];
    const add = (kind, o, label, bias = 0) => {
      if (o) opts.push({
        kind,
        o,
        label,
        d: dist(a, o) + bias
      });
    };
    const l = this.closest(this.goods.near(a.x, a.y, 59), a, 59, v => !v.used && (v.id !== 'card' || v.who.team === a.team && !v.who.alive));
    add('loot', l, l && (a.inv.slot >= 0 && !a.inv.slots.includes(null) && WEAPONS[l.id] ? 'Scambia ' + itemName(a.inv.held.id) + ' con ' + itemName(l.id) : 'Raccogli ' + itemName(l.id)), -5);
    const v = this.closest(this.vehicles, a, 66, v => !v.driver && v.hp > 0 && v.fuel > 0);
    add('ride', v, v && 'Sali · ' + VEHN[v.kind]);
    const names = {
      chest: 'Apri forziere',
      supply: 'Apri rifornimento',
      bunker: 'Apri deposito del bunker',
      secret: 'Esplora la cassa segreta',
      portal: 'Attraversa il portale',
      zip: 'Usa la zipline',
      pad: 'Usa trampolino',
      tunnel: 'Percorri il tunnel',
      npc: 'Accetta una taglia',
      vending: 'Usa distributore',
      van: 'Riavvia i compagni',
      pump: 'Stazione carburante'
    };
    for (const o of this.static.near(a.x, a.y, 67)) if (names[o.kind] && !(o.fall > 0) && o.hp > 0 && !o.open && dist(a, o) < 67) add(o.kind, o, o.kind === 'npc' && o.x > 1800 ? 'Parla con il ricognitore' : names[o.kind]);
    return opts.sort((a, b) => a.d - b.d)[0];
  }
  interact(a = this.player, act = this.nearby(a)) {
    if (a.state === 'bus') return this.dive(a);
    if (a.state !== 'ground' || !a.alive || a.down || a.task || !act) return;
    const {
      kind,
      o
    } = act;
    if (kind === 'loot') {
      if (!this.pickup(a, o, a.player) && a.player) toast('Inventario pieno · seleziona uno slot da scambiare');
      return;
    }
    if (kind === 'ride') return this.enterVehicle(a, o);
    if (kind === 'exit') return this.exitVehicle(a);
    if (kind === 'refuel') {
      a.vehicle.fuel = 100;
      this.sound('pickup', a);
      return;
    }
    if (kind === 'revive' || kind === 'van') {
      if (kind === 'van' && !a.cards.length) {
        if (a.player) toast('Raccogli una carta di riavvio alleata');
        return;
      }
      a.task = {
        kind: kind === 'van' ? 'reboot' : 'revive',
        who: o,
        t: 3,
        total: 3
      };
      return;
    }
    if (['chest', 'supply', 'bunker', 'secret'].includes(kind)) {
      if (o.open) return;
      o.open = true;
      this.scatter(o, kind === 'supply' ? 6 : 4, 1);
      a.gold += 5;
      if (a.player) {
        this.count('chests');
        this.sound('chest');
        toast('Bottino scoperto · +5 monete');
      }
      return;
    }
    if (kind === 'portal' || kind === 'tunnel') {
      Object.assign(a, this.island.safePoint(o.pair.x + 24, o.pair.y + 16));
      this.sound('portal', a);
      this.burst(a, '#95e3fa', 16);
      return;
    }
    if (kind === 'zip') {
      a.task = {
        kind: 'zip',
        from: {
          x: a.x,
          y: a.y
        },
        to: o.pair,
        t: 1.8,
        total: 1.8
      };
      this.sound('dive', a);
      return;
    }
    if (kind === 'pad') {
      a.state = 'glide';
      a.glideT = 2.5;
      a.glideEnd = null;
      this.sound('jump', a);
      return;
    }
    if (!a.player) return;
    if (kind === 'npc') {
      if (o.x > 1800) {
        if (!this.job || this.job.done) {
          const harvest = Math.random() < .5;
          this.job = {
            key: harvest ? 'wood' : 'chests',
            name: harvest ? 'Recupera legno' : 'Apri forzieri',
            goal: harvest ? 40 : 2,
            progress: 0,
            reward: 40,
            done: false
          };
        }
        toast(this.job.name + ' · ' + this.job.progress + ' / ' + this.job.goal);
        return;
      }
      if (this.quest && !this.quest.done) {
        toast('Taglia attiva · ' + this.quest.target.name);
        return;
      }
      const target = pick(this.actors.filter(b => b.alive && b.team !== a.team));
      if (target) {
        this.quest = {
          target,
          done: false
        };
        toast('Taglia accettata · ' + target.name + ' · 75 monete');
      } else toast('Nessun bersaglio disponibile');
    } else if (kind === 'vending') openVending();else if (kind === 'pump') toast('Avvicinati con un veicolo per fare rifornimento');
  }
}

// Intelligenza artificiale e simulazione
class Game extends CombatMatch {
  look(a, b) {
    return Math.atan2(b.y - a.y, b.x - a.x);
  }
  clearSight(a, b) {
    const d = dist(a, b),
      steps = Math.ceil(d / 30);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.blocked(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1, a.height, true)) return false;
    }
    return true;
  }
  botThink(a) {
    const radius = 350 + this.skill * 115,
      near = this.agents.near(a.x, a.y, radius),
      mate = this.teamSize > 1 && this.closest(near, a, 370, b => b !== a && b.alive && b.team === a.team && b.down);
    let foe = this.closest(near, a, radius, b => b.alive && b.team !== a.team && !b.down && b.protect <= 0);
    if (a.lastEnemy?.alive && a.threat > 0 && dist(a, a.lastEnemy) < 650 && !a.lastEnemy.down) foe = a.lastEnemy;
    const outside = !this.sandbox && (dist(a, this.storm) > this.storm.r - 42 ||
      dist(a, this.storm.to) > this.storm.to.r - 100 && this.storm.clock < Math.max(15, (dist(a, this.storm.to) - this.storm.to.r) / 85));
    if (mate && !outside && (!foe || dist(a, foe) > 150)) {
      a.goal = mate;
      a.target = null;
      if (dist(a, mate) < 55 && !a.task) this.interact(a, {
        kind: 'revive',
        o: mate
      });
      return;
    }
    if (a.cards.length && !outside && !foe) {
      const van = this.closest(this.island.props, a, 6000, o => o.kind === 'van' && o.hp > 0);
      if (van) {
        a.goal = van;
        a.target = null;
        if (dist(a, van) < 55 && !a.task) this.interact(a, {
          kind: 'van',
          o: van
        });
        return;
      }
    }
    if (!a.task && !a.down && (a.hp < 76 || a.shield < 25) && (!foe || dist(a, foe) > 220) && !outside) {
      const idx = a.inv.slots.findIndex(it => it && (a.hp < 76 ? ['medkit', 'bandage'] : ['shield', 'mini']).includes(it.id));
      if (idx >= 0) {
        a.select(idx);
        this.consume(a, a.inv.held);
        a.goal = null;
        return;
      }
    }
    if (a.task?.kind === 'heal' || a.task?.kind === 'revive' || a.task?.kind === 'reboot') return;
    a.target = foe;
    if (foe) {
      const d = dist(a, foe);
      let best = -1,
        score = -1;
      for (let i = 0; i < 5; i++) {
        const it = a.inv.slots[i],
          w = WEAPONS[it?.id];
        if (!w || !w.ammo || !it.rounds && !a.inv.ammo[w.ammo]) continue;
        const s = (w.range >= d ? 25 : -15) + it.rarity * 3 + (d < 190 && w.id === 'shotgun' ? 32 : 0) + (d > 340 && w.id === 'sniper' ? 22 : 0) + Math.min(3, it.rounds);
        if (s > score) {
          best = i;
          score = s;
        }
      }
      if (!a.task) a.select(best);
      if (a.inv.held?.rounds === 0) this.reload(a);
      a.sight = this.clearSight(a, foe);
      a.goal = foe;
      if (!outside && a.sight && a.strategy !== 'push' && d < 255) {
        const ang = this.look(a, foe) + Math.PI / 2 * (Math.sin(this.time * .7 + a.id) > 0 ? 1 : -1);
        a.goal = {
          x: a.x + Math.cos(ang) * 90,
          y: a.y + Math.sin(ang) * 90
        };
      }
      if (a.threat > 0 && a.buildWait <= 0 && !a.vehicle && this.canBuild && a.mats.wood >= 10 && Math.random() < .30) {
        const ang = this.look(a, foe),
          pos = this.aimCell(a, {
            x: a.x + Math.cos(ang) * 52,
            y: a.y + Math.sin(ang) * 52
          });
        if (this.construct(a, pos, 'wall', 'wood', Math.abs(Math.cos(ang)) > .7 ? 1 : 0)) {
          a.buildWait = rand(7, 14);
          a.goal = {
            x: a.x - Math.cos(ang) * 80,
            y: a.y - Math.sin(ang) * 80
          };
        }
      }
      if (a.threat > 0 && a.hp < 55 && a.strategy === 'guard') {
        const cover = this.closest(this.static.near(a.x, a.y, 135), a, 140, o => o.solid && o.hp > 0);
        if (cover) {
          const ang = this.look(foe, cover);
          a.goal = {
            x: cover.x + Math.cos(ang) * (cover.r + 18),
            y: cover.y + Math.sin(ang) * (cover.r + 18)
          };
        }
      }
    } else if (!outside) {
      const options = this.goods.near(a.x, a.y, 180),
        l = this.closest(options, a, 180, o => !o.used && (o.id === 'card' ? o.who.team === a.team && !o.who.alive : ['ammo', 'materials', 'coins'].includes(o.id) || a.inv.slots.includes(null) || CONSUM[o.id] && a.inv.slots.some(i => i?.id === o.id && i.n < 7) || WEAPONS[o.id] && a.inv.slots.some(i => WEAPONS[i?.id] && i.rarity < o.rarity)));
      const chest = this.closest(this.static.near(a.x, a.y, 235), a, 235, o => o.hp > 0 && !(o.fall > 0) && !o.open && ['chest', 'supply', 'secret'].includes(o.kind));
      if (l) {
        a.goal = l;
        if (dist(a, l) < 40) {
          if (!this.pickup(a, l) && WEAPONS[l.id]) {
            const k = a.inv.slots.findIndex(i => WEAPONS[i?.id] && i.rarity < l.rarity);
            if (k >= 0) {
              a.select(k);
              this.pickup(a, l, true);
            }
          }
        }
      } else if (chest) {
        a.goal = chest;
        if (dist(a, chest) < 54) this.interact(a, {
          kind: chest.kind,
          o: chest
        });
      } else if (a.mats.wood < 35 && this.canBuild) {
        const o = this.closest(this.static.near(a.x, a.y, 130), a, 131, o => ['pine', 'tree'].includes(o.kind) && o.hp > 0);
        if (o) {
          a.goal = o;
          if (dist(a, o) < 58) {
            a.angle = this.look(a, o);
            a.select(-1);
            this.attack(a);
          }
        }
      } else if (a.team === this.player.team && this.player.alive && dist(a, this.player) > 156) a.goal = this.player;else if (!a.goal || a.goal === this.player || a.goal.alive === false || a.goal.used || a.goal.open || dist(a, a.goal) < 47 || Math.random() < .08) {
        const anchor = this.sandbox ? {
          x: 9440,
          y: 5000
        } : a;
        const p = this.island.safePoint(anchor.x + rand(-340, 340), anchor.y + rand(-340, 340));
        a.goal = p;
      }
      if (!a.task) {
        const it = a.inv.held,
          w = WEAPONS[it?.id];
        if (w?.ammo && it.rounds < w.mag * .5) this.reload(a);
      }
    }
    if (outside) a.goal = {
      x: this.storm.to.x + Math.cos(a.id) * this.storm.to.r * .18,
      y: this.storm.to.y + Math.sin(a.id) * this.storm.to.r * .18
    };
    if (!a.vehicle && !foe && a.goal && dist(a, a.goal) > 260) {
      const v = this.closest(this.vehicles, a, 90, v => v.hp > 0 && !v.driver && v.fuel > 5 && v.kind !== 'boat');
      if (v) {
        if (dist(a, v) < 57) this.enterVehicle(a, v);else a.goal = v;
      }
    }
    if (a.vehicle && (foe && dist(a, foe) < 160 || a.vehicle.speed < 12 && Math.random() < .16)) this.exitVehicle(a);
  }
  bot(a, dt) {
    a.botWait -= dt;
    if (a.botWait <= 0) {
      a.botWait = dist(a, this.player) > 2500 ? rand(.8, 1.3) : rand(.24, .47);
      this.botThink(a);
    }
    let g = a.goal;
    if (g && !a.target && !a.task && dist(a, g) > 900) {
      if (!a.roadDestination || dist(a.roadDestination, g) > 600 || this.time > (a.routeUntil || 0)) {
        a.roadDestination = {x:g.x, y:g.y};
        a.roadRoute = this.island.roadRoute(a, g);
        a.routeUntil = this.time + 25;
      }
      while (a.roadRoute?.length && dist(a, a.roadRoute[0]) < 110) a.roadRoute.shift();
      if (a.roadRoute?.length) g = a.roadRoute[0];
    } else {
      a.roadDestination = null;
      a.roadRoute = null;
    }
    let dx = 0,
      dy = 0;
    if (g && dist(a, g) > 16) {
      const angle = this.look(a, g) + (a.avoidT > 0 ? a.avoid : 0);
      dx = Math.cos(angle);
      dy = Math.sin(angle);
    }
    if (a.task && ['heal', 'revive', 'reboot'].includes(a.task.kind)) {
      dx = 0;
      dy = 0;
    }
    if (a.target?.alive && a.sight && !a.down) {
      a.angle = this.look(a, a.target) + Math.sin(a.id * 5 + this.time * 2.7) * (.21 / this.skill);
      if (Math.random() < dt * (5 + this.skill * 3)) this.attack(a);
    } else if (dx || dy) a.angle = Math.atan2(dy, dx);
    if (a.vehicle) return this.drive(a, dx, dy, dt, false);
    const speed = a.down ? 21 : this.island.water(a.x, a.y) ? 66 : 91 + (a.strategy === 'push' ? 16 : 0) + (!this.sandbox && this.storm.outside(a) ? 43 : 0);
    const moved = this.move(a, dx * speed * dt, dy * speed * dt);
    a.walk = moved > .1 ? 1 : 0;
    a.avoidT = (a.avoidT || 0) - dt;
    if ((dx || dy) && moved < dt * speed * .32) {
      if (a.avoidT <= 0) {
        a.avoid = pick([-1.45, 1.45, -1.05, 1.05]);
        a.avoidT = rand(.35, .8);
        this.jump(a);
      }
      if (a.stuckT === undefined) a.stuckT = 0;
      a.stuckT += dt;
      if (a.stuckT > 1.3) {
        a.roadRoute = null;
        a.roadDestination = null;
        a.goal = this.island.safePoint(a.x + rand(-150, 150), a.y + rand(-150, 150));
        a.stuckT = 0;
      }
    } else a.stuckT = 0;
  }
  playerStep(a, dt) {
    const key = input.keys;
    let dx = +key.has('KeyD') - key.has('KeyA') + input.stick.x,
      dy = +key.has('KeyS') - key.has('KeyW') + input.stick.y;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }
    if (dialogView === 'inventory') {
      // The match continues, but inventory pointer movement must not change aim.
    } else if (input.touchAim != null) a.angle = input.touchAim;else if (input.hasMouse) {
      const p = this.screenWorld(input.mouse.x, input.mouse.y);
      input.aimWorld = p;
      a.angle = this.look(a, p);
    }
    if (a.vehicle) {
      this.drive(a, dx, dy, dt, key.has('ControlLeft') || input.crouch);
      if (input.fire || input.tapFire) {
        input.tapFire = false;
        this.attack(a);
      }
      return;
    }
    const wet = this.island.water(a.x, a.y),
      mount = this.island.isMountain(a.x, a.y),
      climb = mount && mag > .1 && a.stamina > 2 && (a.jump > 0 || key.has('Space') || input.climb),
      crouch = key.has('ControlLeft') || key.has('ControlRight') || input.crouch,
      shift = key.has('ShiftLeft') || key.has('ShiftRight') || input.sprint,
      sprinting = shift && mag > .1 && a.stamina > 2 && !a.down && !wet && !crouch && !a.exhausted;
    if (sprinting) a.stamina = Math.max(0, a.stamina - dt * 18);else a.stamina = Math.min(100, a.stamina + dt * 13);
    if (a.stamina < 2) a.exhausted = true;
    if (a.stamina > 20) a.exhausted = false;
    if (crouch && !a.crouch && shift && mag > .15 && a.stamina > 12 && !wet && !a.down) {
      a.slide = .57;
      a.slideAngle = Math.atan2(dy, dx);
      a.stamina -= 10;
      a.boost = false;
    }
    a.crouch = crouch;
    a.swim = wet;
    a.climb = climb;
    if (climb) a.stamina = Math.max(0, a.stamina - dt * 18);
    let speed = a.down ? 23 : wet ? 82 : mount && !climb ? 91 : crouch ? 69 : sprinting ? 229 : input.precise ? 85 : 151;
    if (mount && mag > .1) {
      const slope = (this.island.elevation(a.x + dx * 18, a.y + dy * 18) - this.island.elevation(a.x, a.y)) / 18;
      if (slope > .10) speed *= climb ? 1.12 : .52;else if (slope < -.10) speed *= 1.18;
    }
    if (a.task) speed *= a.task.kind === 'revive' || a.task.kind === 'reboot' ? 0 : .55;
    if (a.slide > 0) {
      dx = Math.cos(a.slideAngle);
      dy = Math.sin(a.slideAngle);
      speed = a.boost ? 490 : 304;
      a.slide -= dt;
    }
    a.walk = this.move(a, dx * speed * dt, dy * speed * dt) > .1 ? 1 : 0;
    if (input.fire || input.tapFire) {
      input.tapFire = false;
      if (this.mode === 'creative' && this.creativeTool !== 'build' && a.cd <= 0) {
        this.editMap(input.aimWorld || this.playerAim());
        a.cd = .3;
      } else if (this.building) {
        if (a.cd <= 0) {
          const ok = this.construct(a, this.aimCell(a, input.aimWorld), this.shape, this.mat, this.rot);
          if (!ok) toast('Posizione o materiali insufficienti');
          a.cd = .25;
        }
      } else this.attack(a, input.precise);
    }
  }
  screenWorld(x, y) {
    return {
      x: this.cam.x + (x - innerWidth / 2) / this.cam.zoom,
      y: this.cam.y + (y - innerHeight / 2) / this.cam.zoom
    };
  }
  event() {
    const focus = this.sandbox ? this.player : this.storm,
      p = this.island.safePoint(focus.x + rand(-.4, .4) * (this.storm.r || 300), focus.y + rand(-.4, .4) * (this.storm.r || 300));
    const o = {
      kind: 'supply',
      ...p,
      r: 21,
      hp: 120,
      maxHp: 120,
      solid: false,
      open: false,
      fall: 3.5
    };
    this.island.props.push(o);
    this.addObject(o);
    this.supply = o;
    this.eventNo++;
    this.tell('Rifornimento aereo segnalato sulla mappa');
    if (this.eventNo % 2 === 0) {
      this.weather = 18;
      this.tell('Fronte di pioggia in arrivo');
    }
    if (!this.testing) toast('Rifornimento aereo in arrivo');
  }
  step(dt) {
    if (this.paused || this.ended) return;
    this.time += dt;
    if (this.time >= this.cleanupAt) {
      this.compactWorld();
      this.cleanupAt += 20;
    }
    this.gridT -= dt;
    if (this.gridT <= 0) {
      this.indexActors();
      this.gridT = .095;
    }
    this.bus.x = 3160 + Math.min(1, this.time / 16) * 9320;
    this.bus.y = 9120 - Math.min(1, this.time / 16) * 4560;
    if (!this.sandbox) this.storm.tick(dt);
    this.weather = Math.max(0, (this.weather || 0) - dt);
    if (this.time >= this.nextEvent) {
      this.event();
      this.nextEvent += rand(40, 58);
    }
    if (this.supply?.fall > 0) this.supply.fall -= dt;
    this.hitMark = Math.max(0, (this.hitMark || 0) - dt);
    this.messages = this.messages.filter(m => m.t > this.time);
    for (const a of this.actors) {
      if (!a.alive) continue;
      if (a.state === 'bus') {
        a.x = this.bus.x;
        a.y = this.bus.y;
        if (!a.player && a.team !== this.player.team && this.time >= a.landAt || this.time >= 16) this.dive(a);
        continue;
      }
      if (a.state === 'glide') {
        a.glideT -= dt;
        if (a.glideEnd) {
          const f = Math.min(1, dt / Math.max(.15, a.glideT));
          a.angle = this.look(a, a.glideEnd);
          a.x += (a.glideEnd.x - a.x) * f;
          a.y += (a.glideEnd.y - a.y) * f;
        } else if (a.player) {
          const dx = +input.keys.has('KeyD') - input.keys.has('KeyA') + input.stick.x,
            dy = +input.keys.has('KeyS') - input.keys.has('KeyW') + input.stick.y;
          a.x += dx * 480 * dt;
          a.y += dy * 480 * dt;
          if (dx || dy) a.angle = Math.atan2(dy, dx);
        }
        if (a.glideT <= 0) {
          Object.assign(a, this.island.safePoint(a.x, a.y));
          a.state = 'ground';
          a.protect = 1.6;
          a.jumpT = .25;
          if (a.player) {
            this.sound('land');
            this.tell('Atterraggio completato');
          }
        }
        continue;
      }
      a.cd = Math.max(0, a.cd - dt);
      a.recoil = Math.max(0, a.recoil - dt * .24);
      a.emote = Math.max(0, a.emote - dt);
      a.protect = Math.max(0, a.protect - dt);
      a.threat -= dt;
      a.buildWait -= dt;
      a.jumpT = Math.max(0, a.jumpT - dt);
      a.jump = a.jumpT > 0 ? Math.max(0, Math.sin(Math.PI * clamp(a.jumpT / .62, 0, 1))) : 0;
      a.weapon = a.inv.held?.id || '';
      this.tasks(a, dt);
      if (a.down > 0) {
        a.down -= dt;
        if (a.down <= 0) {
          this.eliminate(a, a.lastEnemy);
          continue;
        }
      }
      if (!this.sandbox && this.storm.outside(a)) {
        a.stormT = (a.stormT || 0) + dt;
        if (a.stormT >= 1) {
          a.stormT = 0;
          this.damage(a, Math.min(32, 2 + this.storm.phase * 2), null, true);
        }
      } else a.stormT = 0;
      if (!a.alive || this.ended || a.task?.kind === 'zip') continue;
      if (a.player) this.playerStep(a, dt);else this.bot(a, dt);
      this.elevate(a, dt);
    }
    this.shots.tick(dt, (o, t) => this.advanceShot(o, t));
    this.fx.tick(dt, (p, t) => {
      p.x += p.vx * t;
      p.y += p.vy * t;
    });
    if (this.quest && !this.quest.done && !this.quest.target.alive) {
      this.quest.done = true;
      this.tell('Bersaglio eliminato');
    }
    if (!this.sandbox && !this.ended) {
      const alive = this.actors.filter(a => a.alive),
        teams = new Set(alive.map(a => a.team));
      if (teams.size <= 1) this.finish(teams.has(this.player.team), teams.has(this.player.team) ? 'La tua squadra controlla l’isola' : 'Ultima squadra in campo');else if (!teams.has(this.player.team) && !this.watching) this.finish(false, 'La tua squadra è stata eliminata');else if (!this.player.alive && !this.spec?.alive) this.spec = alive.find(a => a.team === this.player.team) || alive[0];
    }
    const f = this.focus(),
      z = (f.state === 'bus' ? .59 : f.state === 'glide' ? .70 : input.precise ? 1.19 : 1.04) * (innerWidth < 600 ? .80 : 1) * input.zoom;
    this.cam.zoom += (z - this.cam.zoom) * (1 - Math.exp(-dt * 3));
    this.cam.x += (f.x - this.cam.x) * (1 - Math.exp(-dt * 9));
    this.cam.y += (f.y - this.cam.y) * (1 - Math.exp(-dt * 9));
  }
}

// Rendering e interfaccia di partita
const input = {
  keys: new Set(),
  mouse: {
    x: 0,
    y: 0
  },
  hasMouse: false,
  aimWorld: null,
  touchAim: null,
  fire: false,
  precise: false,
  stick: {
    x: 0,
    y: 0
  },
  sprint: false,
  crouch: false,
  zoom: 1
};
let game = null,
  mapPreview = null,
  dialogView = '',
  lastFocus = null,
  toastTimer = 0,
  frameId = 0,
  portraitFrame = 0,
  hudTimer = 0,
  lastTime = 0,
  autoRes = 1,
  avgFrame = .016,
  slowTimer = 0,
  lastHud = '';
const screenCanvas = $('screen'),
  ctx = screenCanvas.getContext('2d', {
    alpha: false
  }),
  miniCtx = $('mini').getContext('2d');
function dot(c, x, y, r, fill, line = null, w = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = w;
    c.stroke();
  }
}
function txt(c, s, x, y, color = '#fff', size = 11) {
  c.save();
  c.textAlign = 'center';
  c.font = 'bold ' + size + 'px Consolas, monospace';
  c.lineWidth = 3;
  c.strokeStyle = '#15202df0';
  c.strokeText(s, x, y);
  c.fillStyle = color;
  c.fillText(s, x, y);
  c.restore();
}
function line(c, x, y, bx, by, color, w) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(bx, by);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function touchMode() {
  return profile.status.touch === 'Attivi' || profile.status.touch === 'Auto' && (matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && innerWidth < 950);
}
function sizeScreen() {
  const cap = {
      'Bassa': .8,
      'Media': 1,
      'Alta': 1.55,
      'Ultra': 2
    }[profile.status.quality] || 1,
    dpr = Math.min(devicePixelRatio || 1, cap) * autoRes,
    w = Math.max(1, Math.round(innerWidth * dpr)),
    h = Math.max(1, Math.round(innerHeight * dpr));
  if (screenCanvas.width !== w || screenCanvas.height !== h) {
    screenCanvas.width = w;
    screenCanvas.height = h;
  }
  return w / innerWidth;
}
function drawMap(c, island, g = null, labels = true, ping = null, view = null) {
  const w = c.canvas.width,
    h = c.canvas.height;
  c.clearRect(0, 0, w, h);
  c.save();
  if (view) {
    c.translate(w / 2, h / 2);
    c.scale(view.zoom, view.zoom);
    c.translate(-view.x * w, -view.y * h);
  }
  island.drawMap(c, 0, 0, w, h);
  const k = w / island.size,
    ky = h / island.size;
  if (g && !g.sandbox) {
    const s = g.storm;
    c.save();
    c.fillStyle = '#653a8359';
    c.beginPath();
    c.rect(0, 0, w, h);
    c.moveTo((s.x + s.r) * k, s.y * ky);
    c.arc(s.x * k, s.y * ky, s.r * k, 0, tau, true);
    c.fill('evenodd');
    dot(c, s.x * k, s.y * ky, s.r * k, null, '#e2cbff', 1.8);
    c.setLineDash([4, 3]);
    dot(c, s.to.x * k, s.to.y * ky, s.to.r * k, null, '#fffa', 1);
    c.restore();
  }
  if (labels) for (const p of island.pois) txt(c, p.name, p.x * k, p.y * ky, '#fff2d6', Math.max(9, w / 48));
  if (g) {
    if (g.time < 16 && !g.sandbox) {
      c.save();
      c.setLineDash([3, 5]);
      line(c, 3160 * k, 9120 * ky, 12480 * k, 4560 * ky, '#ffdc94', 1.5);
      c.restore();
      dot(c, g.bus.x * k, g.bus.y * ky, 3, '#ffbe72');
    }
    for (const a of g.actors) if (a.alive && a.team === g.player.team && !a.player) dot(c, a.x * k, a.y * ky, 3, '#87dfff', '#193946');
    if (g.supply && !g.supply.open) dot(c, g.supply.x * k, g.supply.y * ky, 3.8, '#ffc251', '#41332a');
    if (g.quest && !g.quest.done) dot(c, g.quest.target.x * k, g.quest.target.y * ky, 6, null, '#fd916b', 2);
    const f = g.focus();
    c.save();
    c.translate(f.x * k, f.y * ky);
    c.rotate(f.angle);
    c.fillStyle = '#fff';
    c.strokeStyle = '#152631';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(7, 0);
    c.lineTo(-4, -4);
    c.lineTo(-2, 0);
    c.lineTo(-4, 4);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }
  const marker = g?.ping || ping;
  if (marker) {
    const x = marker.x * k,
      y = marker.y * ky;
    c.save();
    c.translate(x, y);
    c.fillStyle = profile.status.marker;
    c.beginPath();
    c.moveTo(0, 1);
    c.lineTo(-5, -6);
    c.arc(0, -7, 5, Math.PI, 0);
    c.closePath();
    c.fill();
    c.restore();
  }
  c.restore();
}
function drawGame(g) {
  const dpr = sizeScreen(),
    w = innerWidth,
    h = innerHeight,
    z = g.cam.zoom,
    c = ctx,
    f = g.focus(),
    t = g.time,
    view = {
      x: g.cam.x - w / (2 * z),
      y: g.cam.y - h / (2 * z),
      w: w / z,
      h: h / z
    },
    seen = (o, extra = 50) => o.x > view.x - extra && o.x < view.x + view.w + extra && o.y > view.y - extra && o.y < view.y + view.h + extra;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#246378';
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(z, z);
  c.translate(-g.cam.x, -g.cam.y);
  g.island.drawGround(c, view, t);
  g.island.drawBuildings(c, view, f);
  for (const s of g.builds) if (s.hp > 0 && s.kind !== 'wall' && seen(s)) Art.build(c, s);
  const visibleStatic = g.static.near(g.cam.x, g.cam.y, Math.max(view.w, view.h) / 2 + 160);
  for (const o of visibleStatic) {
    if (!o.kind || o.built || o.fixed || !Number.isFinite(o.r) || o.hp <= 0 || !seen(o) || o.fall > 0) continue;
    Art.prop(c, o, t);
  }
  for (const l of g.loot) if (!l.used && seen(l)) Art.loot(c, l, t);
  for (const v of g.vehicles) if (v.hp > 0 && seen(v)) Art.vehicle(c, v, t);
  for (const a of g.actors) {
    if (!a.alive || a.state === 'bus' || a.vehicle || !seen(a, 80)) continue;
    c.save();
    if (a.height) c.translate(0, -a.height * 5);
    if (a.climb) c.translate(0, -2 - Math.abs(Math.sin(t * 9)) * 2);
    if (a.protect > .1) dot(c, a.x, a.y, 20, '#a5eff924', '#b7ffff99', 1);
    if (a.swim) dot(c, a.x, a.y + 3, 18, null, '#c8fff688', 1.4);
    Art.actor(c, a, t, {
      player: a.player,
      ally: a.team === g.player.team,
      shadow: profile.status.quality !== 'Bassa'
    });
    if (a.state === 'glide') Art.glider(c, a, t);
    if (a.boss || a.down || a.team === g.player.team && !a.player) txt(c, a.down ? '✚ ' + Math.ceil(a.down) : a.name, a.x, a.y - 24, a.boss ? '#ffd27b' : '#a7f1e8');
    if (a.task?.kind === 'heal') {
      const progress = 1 - a.task.t / a.task.total;
      dot(c, a.x, a.y, 19, null, '#75dbaf', 1);
      c.fillStyle = '#75dbaf';
      c.fillRect(a.x - 15, a.y - 25, 30 * progress, 3);
    }
    if (a.emote > 0) txt(c, ['✦', '★', '♫'][a.player ? profile.s.equip.emote : 0], a.x, a.y - 27, '#ffd77d', 18);
    c.restore();
  }
  for (const s of g.builds) if (s.hp > 0 && s.kind === 'wall' && seen(s)) Art.build(c, s);
  if (g.time < 18 && !g.sandbox && seen(g.bus, 160)) Art.bus(c, g.bus.x, g.bus.y, g.bus.angle, t);
  for (const b of g.shots.items) if (seen(b)) line(c, b.x, b.y, b.x - b.vx * .012, b.y - b.vy * .012, b.col, b.blast ? 4 : 2.2);
  for (const p of g.fx.items) if (seen(p)) {
    c.globalAlpha = Math.min(1, p.life * 5);
    if (p.text) txt(c, p.text, p.x, p.y, p.col, p.size);else {
      c.fillStyle = p.col;
      c.fillRect(p.x, p.y, p.size, p.size);
    }
  }
  c.globalAlpha = 1;
  if (g.supply?.fall > 0 && seen(g.supply, 200)) {
    const o = g.supply,
      y = o.y - o.fall * 40;
    dot(c, o.x, o.y, 16, '#1117');
    Art.prop(c, {
      ...o,
      y
    }, t);
    Art.glider(c, {
      x: o.x,
      y: y - 9,
      color: '#eaa849',
      angle: -Math.PI / 2
    }, t);
  }
  if (g.building && g.player.alive && g.player.state === 'ground') {
    const a = g.player,
      p = g.aimCell(a, input.aimWorld),
      ok = g.canPlace(a, p, g.shape, g.mat, Math.floor(a.height + .22));
    c.globalAlpha = .5;
    Art.build(c, {
      ...p,
      kind: g.shape,
      rot: g.rot,
      mat: g.mat,
      edit: 0,
      hp: 100,
      maxHp: 100
    });
    c.fillStyle = ok ? '#76e7ab44' : '#ff553955';
    c.fillRect(p.x - 32, p.y - 32, 64, 64);
    c.strokeStyle = ok ? '#80fac3' : '#ff8b76';
    c.strokeRect(p.x - 32, p.y - 32, 64, 64);
    c.globalAlpha = 1;
  }
  if (!g.sandbox) {
    const s = g.storm;
    c.beginPath();
    c.rect(view.x - 3, view.y - 3, view.w + 6, view.h + 6);
    c.moveTo(s.x + s.r, s.y);
    c.arc(s.x, s.y, s.r, 0, tau, true);
    c.fillStyle = 'rgba(102,51,149,.36)';
    c.fill('evenodd');
    dot(c, s.x, s.y, s.r, null, '#ba97eb', 4);
  }
  if (g.ping && seen(g.ping, 30)) {
    dot(c, g.ping.x, g.ping.y, 8, null, profile.status.marker, 2);
    line(c, g.ping.x, g.ping.y, g.ping.x, g.ping.y - 29, profile.status.marker, 2);
    dot(c, g.ping.x, g.ping.y - 28, 5, profile.status.marker);
  }
  c.restore();
  const night = (1 - Math.cos(t / 45)) * .155;
  if (night > .004) {
    c.fillStyle = 'rgba(25,34,81,' + night + ')';
    c.fillRect(0, 0, w, h);
  }
  if (g.weather > 0 && profile.status.quality !== 'Bassa') {
    c.strokeStyle = '#d5f3ff66';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 60; i++) {
      let x = (i * 167 + t * 210) % w,
        y = (i * 241 + t * 390) % h;
      c.moveTo(x, y);
      c.lineTo(x - 3, y - 8);
    }
    c.stroke();
  }
  if (g.lastHurt?.t > t) {
    const alpha = clamp(g.lastHurt.t - t, 0, 1) * .52;
    const ang = g.lastHurt.angle;
    if (ang != null) {
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate(ang);
      c.fillStyle = 'rgba(253,82,63,' + alpha + ')';
      c.beginPath();
      c.moveTo(53, 0);
      c.lineTo(42, -7);
      c.lineTo(42, 7);
      c.fill();
      c.restore();
    } else {
      c.strokeStyle = 'rgba(187,116,249,' + alpha + ')';
      c.lineWidth = 12;
      c.strokeRect(0, 0, w, h);
    }
  }
  if (!touchMode() && input.hasMouse && g.player.alive && !g.ended) {
    const {
        x,
        y
      } = input.mouse,
      gap = 4 + g.player.recoil * 41 + (input.precise ? 0 : 3),
      color = g.hitMark ? '#ffc861' : '#fff';
    c.save();
    c.shadowColor = '#17232b';
    c.shadowBlur = 3;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + (g.hitMark ? Math.PI / 4 : 0);
      line(c, x + Math.cos(a) * gap, y + Math.sin(a) * gap, x + Math.cos(a) * (gap + 6), y + Math.sin(a) * (gap + 6), color, 2);
    }
    c.restore();
  }
}
function meter(value, color, label, thin = false) {
  return '<div class="meter ' + (thin ? 'st' : '') + '"><i style="width:' + clamp(value, 0, 100) + '%;background:' + color + '"></i><span>' + label + '</span></div>';
}
function updateHud(g) {
  const f = g.focus(),
    p = g.player,
    a = p.alive ? p : f,
    alive = g.actors.filter(a => a.alive).length;
  $('phase').textContent = g.sandbox ? MOD[g.mode][1].toUpperCase() : '◉ ' + (g.storm.closing ? 'Chiusura' : 'Tempesta') + '  ' + timeText(g.storm.clock);
  const bearing = Math.round((a.angle * 180 / Math.PI + 450) % 360) % 360,
    points = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    dir = Math.round(bearing / 45) % 8;
  $('compass').textContent = points[(dir + 7) % 8] + '  ·  ' + points[dir] + '  ·  ' + points[(dir + 1) % 8] + '   ' + String(bearing).padStart(3, '0') + '°';
  $('matchcounts').textContent = '♟ ' + alive + '   ✛ ' + p.kills;
  $('feed').innerHTML = g.messages.map(m => '<span>' + m.msg + '</span>').join('');
  $('objective').textContent = !p.alive ? 'Spettatore · ' + a.name : g.mode === 'creative' ? 'Editor · ' + (g.creativeTool === 'build' ? 'Costruzioni' : {
    tree: 'Albero',
    rock: 'Roccia',
    chest: 'Forziere',
    erase: 'Rimuovi'
  }[g.creativeTool]) + ' · Tab per gli strumenti' : g.mode === 'death' ? 'Primo a 10 · In testa ' + g.actors.reduce((a, b) => a.kills >= b.kills ? a : b).kills + '/10' : [g.quest && !g.quest.done ? 'Taglia · ' + g.quest.target.name : '', g.job && !g.job.done ? g.job.name + ' · ' + g.job.progress + '/' + g.job.goal : ''].filter(Boolean).join(' | ');
  let msg = '';
  const action = touchMode() ? 'Interagisci' : 'E';
  if (a === p && p.alive) {
    if (p.state === 'bus') msg = (touchMode() ? 'Tocca Salta' : 'SPAZIO per lanciarti') + ' · ' + Math.max(0, Math.ceil(16 - g.time)) + ' s';else if (p.state === 'glide') msg = 'Deltaplano · ' + (touchMode() ? 'Joystick per dirigerti' : 'WASD per dirigerti');else if (p.down) msg = 'A terra · ' + Math.ceil(p.down) + ' s';else if (p.task) msg = {
      reload: 'Ricarica',
      heal: 'Utilizzo',
      revive: 'Rianimazione',
      reboot: 'Riavvio',
      zip: 'Zipline'
    }[p.task.kind] + ' · ' + p.task.t.toFixed(1) + ' s';else if (g.building) msg = PARTNAME[g.shape] + ' · ' + MATNAME[g.mat] + ' · ' + (touchMode() ? 'Costruisci con Fuoco' : 'R ruota · G materiale · clic costruisci');else {
      const act = g.nearby(p);
      if (act) msg = action + ' · ' + act.label;else if (g.time < 28) msg = touchMode() ? 'Trascina per mirare · Fuoco per attaccare' : 'WASD muovi · clic spara · E raccogli · M mappa';
    }
  }
  if (g.ping) msg = (msg ? msg + ' · ' : '') + 'Indicatore ' + Math.round(dist(a, g.ping)) + ' m';
  $('midprompt').textContent = msg;
  $('midprompt').classList.toggle('visible', !!msg);
  $('hpblock').innerHTML = '<div class="hbox"><b>' + a.name.toUpperCase() + (a.vehicle ? ' · ' + VEHN[a.vehicle.kind] : '') + '</b>' + meter(a.shield, '#46a7d8', '◆ ' + Math.ceil(a.shield)) + meter(a.hp, '#59aa78', '✚ ' + Math.ceil(a.hp)) + meter(a.stamina, '#e1ba64', '', true) + '</div>';
  const it = a.inv.held,
    w = WEAPONS[it?.id],
    state = JSON.stringify([a.id, a.inv.slots, a.inv.slot, a.inv.ammo, a.mats, it?.id, g.building, a.vehicle ? Math.ceil(a.vehicle.fuel) : null]);
  if (state !== lastHud) {
    lastHud = state;
    $('invhud').innerHTML = '<div class="hudtext">' + (a.vehicle ? 'Carburante ' + Math.ceil(a.vehicle.fuel) + '% · ' : '') + (w?.ammo ? itemName(it.id) + ' · ' + it.rounds + ' / ' + a.inv.ammo[w.ammo] : it ? itemName(it.id) : 'Slot libero') + '</div><div class="slots">' + a.inv.slots.map((v, i) => '<button data-slot="' + i + '" aria-label="Slot ' + (i + 1) + '" class="slot ' + (a.inv.slot === i ? 'sel' : '') + '" style="--rar:' + RC[v?.rarity || 0] + '"><b>' + (i + 1) + '</b><canvas width="76" height="48"></canvas><small>' + (v && CONSUM[v.id] ? '×' + v.n : '') + '</small></button>').join('') + '</div><div class="hudtext">Legno ' + a.mats.wood + ' · Pietra ' + a.mats.stone + ' · Metallo ' + a.mats.metal + '</div>';
    document.querySelectorAll('.slot canvas').forEach((el, i) => {
      const v = a.inv.slots[i];
      if (v) Art.weapon(el.getContext('2d'), v.id, 38, 24, 46, RC[v.rarity]);
    });
  }
  drawMap(miniCtx, g.island, g, false, null, {zoom: 7, x: a.x / g.s, y: a.y / g.s});
}
function frame(stamp) {
  if (!game) return;
  const raw = lastTime ? Math.max(.001, (stamp - lastTime) / 1000) : .016;
  lastTime = stamp;
  avgFrame = avgFrame * .965 + Math.min(.1, raw) * .035;
  slowTimer += Math.min(.05, raw);
  if (slowTimer > 2) {
    slowTimer = 0;
    if (!game.paused) {
      if (avgFrame > .024) autoRes = Math.max(.56, autoRes - .1);else if (avgFrame < .018) autoRes = Math.min(1, autoRes + .04);
    }
  }
  if (!game.paused) {
    let dt = Math.min(.09, raw);
    while (dt > .0001) {
      const piece = Math.min(dt, 1 / 40);
      game.step(piece);
      dt -= piece;
    }
    drawGame(game);
    hudTimer -= raw;
    if (hudTimer <= 0) {
      hudTimer = .13;
      updateHud(game);
    }
  }
  frameId = requestAnimationFrame(frame);
}

// Lobby e pannelli
const glyphs = {
  user: '<circle cx="12" cy="8" r="3.3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2z"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 6 0 0 1 14 0v2zm13-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 5 5"/>',
  coin: '<path d="m12 2 8.5 5v10L12 22l-8.5-5V7z"/><path d="m12 6 4.5 3v6L12 18l-4.5-3V9z"/>',
  gear: '<path d="m9 3 1-1h4l1 3 2 1 3-.1 2 4-2 2v2l1.5 2-2 4-3-1-2 1-1 2h-4l-1-2-2-1-3 1-2-4 2-2v-3L2 9l2-4 3 1 2-1z"/><circle cx="12" cy="12" r="3"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  map: '<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zm6-2v15m8-12v15"/>',
  signal: '<path d="M3 19v-3m5 3v-6m5 6V9m5 10V5"/>',
  bars: '<path d="M4 19v-3m5 3v-7m5 7V8m5 11V4"/>',
  play: '<path d="m6 3 15 9-15 9z" fill="currentColor" stroke="none"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  badge: '<path d="M4 3h16v10l-8 8-8-8z"/><path d="m8 10 3 3 5-6"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10m-5-17 10 6"/>',
  keys: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1m-11 4h10"/>',
  audio: '<path d="m3 9 4 0 5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="m3 9 4 0 5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
  pause: '<path d="M7 5v14m10-14v14" stroke-width="4"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  shield: '<path d="m12 2 9 4-1 8c-1 4-6 7-8 8-2-1-7-4-8-8L3 6z"/>'
};
function iconHTML(key) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + glyphs[key] + '</svg>';
}
function icons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach(i => i.innerHTML = iconHTML(i.dataset.icon));
}
function toast(s) {
  const el = $('toast');
  el.textContent = s;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}
function syncHome() {
  profile.refresh();
  const s = profile.s,
    m = MOD[s.settings.mode] || MOD.solo;
  $('balance').textContent = s.coins;
  $('headLevel').textContent = 'LIV. ' + profile.level;
  $('cardpass').textContent = 'Livello ' + profile.level + ' / 100';
  $('xpbar').style.width = (profile.level === 100 ? 100 : s.xp % 300 / 3) + '%';
  $('cardmission').textContent = quests.slice(0, 3).filter(([k, n]) => (s.quests[0].values[k] || 0) >= n).length + ' / 3 giornaliere';
  $('cardskin').textContent = COS.skin[s.equip.skin][0];
  $('modeval').textContent = m[1];
  $('modehint').textContent = m[2];
  $('modeicon').innerHTML = iconHTML(m[4]);
  $('population').textContent = (m[0] === 'custom' ? s.custom.count : m[5]) + ' partecipant' + (m[5] === 1 ? 'e' : 'i');
  $('difficulty').value = m[0] === 'arena' ? 'Esperto' : s.settings.diff;
  $('difficulty').disabled = ['arena', 'creative'].includes(m[0]);
  $('soundbtn').innerHTML = '<i data-icon="' + (s.settings.sfx || s.settings.music ? 'audio' : 'mute') + '"></i> ' + (s.settings.sfx || s.settings.music ? 'Audio attivo' : 'Audio spento');
  icons($('soundbtn'));
  audio.settings(s.settings);
}
function button(name, label, cls = 'act', extra = '') {
  return '<button class="' + cls + '" data-action="' + name + '" ' + extra + '>' + label + '</button>';
}
function dialog(view, title, body, kicker = 'CENTRO OPERATIVO', wide = false) {
  const prev = dialogView;
  cancelAnimationFrame(portraitFrame);
  if (!prev) lastFocus = document.activeElement;
  dialogView = view;
  $('dkicker').textContent = kicker;
  $('dtitle').textContent = title;
  $('dbody').innerHTML = body;
  $('dialog').classList.toggle('wide', wide);
  $('overlay').hidden = false;
  document.body.style.overflow = 'hidden';
  icons($('dbody'));
  if (game) {
    game.paused = view !== 'inventory';
    resetInput();
  }
  if (prev !== view) {
    $('dbody').scrollTop = 0;
    $('dialog').querySelector('.dialoghead button').focus({
      preventScroll: true
    });
  }
}
function closeDialog(resume = true) {
  cancelAnimationFrame(portraitFrame);
  dialogView = '';
  $('overlay').hidden = true;
  document.body.style.overflow = '';
  if (game && resume) {
    game.paused = false;
    lastTime = 0;
    screenCanvas.focus({
      preventScroll: true
    });
  } else if (lastFocus?.isConnected) lastFocus.focus({
    preventScroll: true
  });
  syncHome();
}
function closeForView() {
  if (dialogView === 'result') {
    leaveGame();
    return;
  }
  if (game && ['controls', 'settings'].includes(dialogView)) {
    openPause();
    return;
  }
  closeDialog();
}
function openModes() {
  const m = profile.status.mode;
  let html = '<div class="grid3">' + MODES.map(a => '<button class="tile ' + (a[0] === m ? 'on' : '') + '" data-mode="' + a[0] + '"><i data-icon="' + a[4] + '"></i><b>' + a[1] + '</b><small>' + a[3] + '</small></button>').join('') + '</div>';
  if (m === 'custom') html += '<h3 class="titleline">Regole personalizzate</h3>' + settingNumber('Partecipanti', 'count', profile.s.custom.count, 2, 100) + settingSelect('Dimensione squadra', 'team', [1, 2, 4], profile.s.custom.team) + settingSelect('Velocità tempesta', 'storm', [.5, 1, 1.5, 2], profile.s.custom.storm);
  html += '<div class="opts">' + button('close', 'Conferma modalità', 'act hot') + '</div>';
  dialog('modes', 'Modalità di gioco', html, 'SCHIERAMENTO', true);
}
function settingSelect(label, id, values, val) {
  return '<label class="setting">' + label + '<select data-setting="' + id + '">' + values.map(x => '<option ' + (x === val ? 'selected' : '') + '>' + x + '</option>').join('') + '</select></label>';
}
function settingNumber(label, id, val, lo, hi) {
  return '<label class="setting">' + label + '<input type="number" data-setting="' + id + '" value="' + val + '" min="' + lo + '" max="' + hi + '"></label>';
}
function checkbox(label, id, val) {
  return '<label class="setting">' + label + '<input type="checkbox" data-setting="' + id + '" ' + (val ? 'checked' : '') + '></label>';
}
function openSettings() {
  const s = profile.status;
  dialog('settings', 'Impostazioni', '<h3 class="titleline">Grafica e audio</h3>' + settingSelect('Qualità grafica', 'quality', ['Bassa', 'Media', 'Alta', 'Ultra'], s.quality) + '<label class="setting">Volume <input type="range" min="0" max="1" step=".01" data-setting="volume" value="' + s.volume + '"></label>' + checkbox('Musica della lobby', 'music', s.music) + checkbox('Effetti sonori', 'sfx', s.sfx) + '<h3 class="titleline">Controlli e mappa</h3>' + settingSelect('Controlli touch', 'touch', ['Auto', 'Attivi', 'Disattivi'], s.touch) + checkbox('Joystick a destra', 'left', s.left) + '<label class="setting">Dimensione pulsanti touch<input type="range" min=".8" max="1.35" step=".05" data-setting="buttons" value="' + s.buttons + '"></label><label class="setting">Colore indicatore mappa<input type="color" data-setting="marker" value="' + s.marker + '"></label>' + button('controls', 'Visualizza comandi'), 'PREFERENZE');
}
const controls = [['W A S D', 'Movimento'], ['Mouse', 'Mira'], ['Clic sinistro', 'Attacco / usa / costruisci'], ['Clic destro', 'Mira precisa e camminata'], ['Shift', 'Sprint'], ['Ctrl', 'Accovacciati'], ['Shift + Ctrl', 'Scivolata in corsa'], ['Spazio', 'Lancio, salto, scavalcamento'], ['Spazio + movimento', 'Arrampicata in montagna'], ['E', 'Interagisci / sali / scendi'], ['R', 'Ricarica / ruota struttura'], ['Q', 'Costruzioni'], ['Z X C V', 'Muro / suolo / rampa / tetto'], ['G', 'Cambia materiale'], ['F', 'Muro / porta / finestra'], ['1–5', 'Seleziona slot'], ['6', 'Piccone'], ['Tab', 'Zaino ed editor creativo'], ['M', 'Mappa e indicatore'], ['B', 'Emote'], ['Rotella', 'Zoom'], ['Esc', 'Pausa / chiudi']];
function openControls() {
  dialog('controls', 'Comandi', '<div class="ctrlgrid">' + controls.map(c => '<div><span>' + c[1] + '</span><kbd>' + c[0] + '</kbd></div>').join('') + '</div><h3 class="titleline">Touch</h3><p class="soft">Usa il joystick per muoverti. Trascina sul campo per mirare oppure tieni premuto Fuoco e trascina per orientare il tiro. Tocca uno slot per equipaggiarlo. Il menu ✦ raccoglie gli altri comandi.</p>', 'GUIDA DI CAMPO', true);
}
let category = 'skin',
  careerTab = 'stats',
  invSlot = 0,
  atlasPing = null;
function tabs(data, current, key) {
  return '<div class="tabs">' + Object.entries(data).map(([v, n]) => '<button class="pill ' + (v === current ? 'on' : '') + '" data-' + key + '="' + v + '">' + n + '</button>').join('') + '</div>';
}
function portrait() {
  const el = $('portrait');
  if (!el) return;
  const c = el.getContext('2d');
  const draw = ts => {
    if (!el.isConnected) return;
    c.clearRect(0, 0, el.width, el.height);
    Art.avatar(c, el.width / 2, el.height * .49, el.height * .79, profile.color('skin'), ts / 1000, profile.color('bag'), profile.color('pick'), profile.color('glider'));
    portraitFrame = requestAnimationFrame(draw);
  };
  portraitFrame = requestAnimationFrame(draw);
}
function openCos(shop = false) {
  const s = profile.s,
    items = COS[category];
  let body = tabs(CAT, category, 'cat') + '<div class="lockergrid"><canvas id="portrait" class="portrait" width="300" height="320"></canvas><div>' + items.map(([name, color, price], i) => {
    const owned = s.owned[category].includes(i),
      equipped = s.equip[category] === i;
    return '<button class="gearitem ' + (equipped ? 'on' : '') + '" data-gear="' + i + '"><span class="swatch" style="background:' + color + '"></span><b>' + name + '</b><small>' + (equipped ? 'Equipaggiato' : owned ? 'Equipaggia' : shop ? price + ' monete' : 'Sblocca nel negozio · ' + price + ' monete') + '</small></button>';
  }).join('') + '<p class="soft">Saldo · ' + s.coins + ' monete</p></div></div>';
  dialog(shop ? 'shop' : 'locker', shop ? 'Negozio oggetti' : 'Armadietto', body, shop ? 'EMPORIO DI KAIRON' : 'EQUIPAGGIAMENTO', true);
  portrait();
}
function gear(i) {
  const s = profile.s,
    owned = s.owned[category],
    price = COS[category][i][2];
  if (owned.includes(i)) {
    s.equip[category] = i;
    audio.play('edit');
  } else if (dialogView !== 'shop') {
    openCos(true);
    return;
  } else if (s.coins < price) {
    toast('Servono altre ' + (price - s.coins) + ' monete');
    return;
  } else {
    s.coins -= price;
    owned.push(i);
    s.equip[category] = i;
    audio.play('reward');
  }
  profile.save();
  syncHome();
  openCos(dialogView === 'shop');
}
function openMissions() {
  profile.refresh();
  let html = '';
  for (let j = 0; j < 2; j++) {
    const q = profile.s.quests[j];
    html += '<h3 class="titleline">' + (j ? 'Settimanali' : 'Giornaliere') + '</h3>';
    for (let i = j * 3; i < j * 3 + 3; i++) {
      const [key, max, name, reward] = quests[i],
        v = Math.min(max, Math.floor(q.values[key] || 0)),
        done = q.claimed[i];
      html += '<div class="missionrow"><div><b>' + name + '</b><div class="bar"><i style="width:' + v / max * 100 + '%"></i></div><small>' + v + ' / ' + max + ' · ' + reward + ' monete</small></div><button class="act ' + (v >= max && !done ? 'hot' : '') + '" data-claim="' + i + '" ' + (v < max || done ? 'disabled' : '') + '>' + (done ? 'Riscossa' : v >= max ? 'Riscuoti' : 'In corso') + '</button></div>';
    }
  }
  dialog('missions', 'Missioni', html, 'CONTRATTI DI FRONTIERA');
}
function passGift(i) {
  return i % 10 === 0 ? 100 : 20;
}
let passStart = 1;
function openPass() {
  const s = profile.s,
    l = profile.level,
    per = clamp(s.xp % 300 / 3, 0, 100);
  let html = '<div class="box"><div class="spread"><strong>Livello ' + l + ' / 100</strong><small>' + s.xp + ' PE totali</small></div><div class="bar"><i style="width:' + (l === 100 ? 100 : per) + '%"></i></div><small>' + (l === 100 ? 'Pass completato' : 300 - s.xp % 300 + ' PE al prossimo livello') + '</small></div><h3 class="titleline">Ricompense · livelli ' + passStart + '–' + (passStart + 9) + '</h3><div class="grid2">';
  for (let i = passStart; i < passStart + 10; i++) {
    html += '<button class="tile ' + (i <= l && !s.claims[i] ? 'on' : '') + '" data-pass="' + i + '" ' + (i > l || s.claims[i] ? 'disabled' : '') + '><b>Livello ' + i + '</b><small>' + passGift(i) + ' monete · ' + (s.claims[i] ? 'Riscosso' : i <= l ? 'Riscuoti' : 'Bloccato') + '</small></button>';
  }
  html += '</div><div class="row opts">' + button('passprev', 'Precedenti', 'act', passStart === 1 ? 'disabled' : '') + button('passnext', 'Successivi', 'act', passStart === 91 ? 'disabled' : '') + '</div>';
  dialog('pass', 'Pass battaglia', html, 'STAGIONE 01 · FRONTIERA ZERO');
}
function openCareer() {
  const s = profile.s,
    st = s.stats;
  let html = tabs({
    stats: 'Statistiche',
    rank: 'Classifica locale'
  }, careerTab, 'career');
  if (careerTab === 'stats') {
    html += '<div class="grid3">' + [['Vittorie', st.wins], ['Eliminazioni', st.kills], ['Partite concluse', st.games], ['Miglior piazzamento', s.best ? '#' + s.best : '—'], ['Livello pass', profile.level], ['Punti arena', s.arena]].map(([k, v]) => '<div class="box"><div class="bigvalue">' + v + '</div><small>' + k + '</small></div>').join('') + '</div>';
  } else {
    const hist = s.history.slice().sort((a, b) => a.rank - b.rank || b.kills - a.kills || b.xp - a.xp);
    html += '<p class="soft">I tuoi risultati su questo dispositivo, ordinati per piazzamento ed eliminazioni.</p><div class="tableline"><b>Partita</b><b>Posizione</b><b>Eliminazioni</b></div>' + hist.map(a => '<div class="tableline"><span>' + a.mode + ' · ' + a.date + '</span><span>#' + a.rank + '</span><span>' + a.kills + '</span></div>').join('');
    if (!hist.length) html += '<p class="soft">Completa la prima partita per entrare in classifica.</p>';
  }
  dialog('career', 'Carriera', html, 'PROFILO RECLUTA');
}
let atlasView = {x: .5, y: .5, zoom: 1, dragged: false};
function openAtlas() {
  let island = game?.island;
  if (!island) {
    if (!mapPreview) mapPreview = new Island(731);
    island = mapPreview;
  }
  dialog(game ? 'map' : 'atlas', 'Isola di Kairon', '<canvas id="atlas" class="atlas" width="600" height="600" aria-label="Mappa di Kairon"></canvas><p class="soft">Trascina per spostare la mappa, usa la rotellina per ingrandire e tocca un punto per segnalarlo.</p><div class="row opts">' + button('unping', 'Rimuovi indicatore') + button('close', game ? 'Torna in partita' : 'Torna alla lobby', 'act hot') + '</div>', 'MAPPA TATTICA');
  atlasView = {x: .5, y: .5, zoom: 1, dragged: false};
  const canvas = $('atlas');
  canvas.style.touchAction = 'none';
  const redraw = () => drawMap(canvas.getContext('2d'), island, game, true, atlasPing, atlasView);
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    drag = {x:e.clientX, y:e.clientY, startX:e.clientX, startY:e.clientY};
    atlasView.dragged = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = canvas.getBoundingClientRect();
    atlasView.x = clamp(atlasView.x - (e.clientX-drag.x) / r.width / atlasView.zoom, 0, 1);
    atlasView.y = clamp(atlasView.y - (e.clientY-drag.y) / r.height / atlasView.zoom, 0, 1);
    if (Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4) atlasView.dragged = true;
    drag.x=e.clientX; drag.y=e.clientY;
    redraw();
  });
  canvas.addEventListener('pointerup', () => {drag=null;});
  canvas.addEventListener('pointercancel', () => {drag=null;});
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    atlasView.zoom = clamp(atlasView.zoom * Math.exp(-e.deltaY * .001), 1, 8);
    redraw();
  }, {passive:false});
  redraw();
}
function openPause() {
  if (!game) return;
  let html = '<div class="grid2">' + button('resume', 'Riprendi la partita', 'act hot') + button('map', 'Mappa tattica') + button('inventory', 'Inventario') + button('settings', 'Impostazioni') + button('controls', 'Comandi') + button('leave', game.sandbox ? 'Concludi sessione' : 'Abbandona partita') + '</div>';
  if (!game.player.alive) html += '<div class="opts">' + button('nextspec', 'Cambia spettatore') + '</div>';
  dialog('pause', 'In pausa', html, MOD[game.mode][1].toUpperCase());
}
function openResult() {
  const g = game;
  if (!g) return;
  const r = g.result;
  dialog('result', r.win ? 'Vittoria reale' : 'Partita conclusa', '<div class="box"><div class="bigvalue">#' + g.place + '</div><strong>' + r.reason + '</strong></div><div class="grid3 opts">' + [['Eliminazioni', g.player.kills], ['Esperienza', '+' + g.reward.xp], ['Monete', '+' + g.reward.coins]].map(([n, v]) => '<div class="box"><div class="bigvalue">' + v + '</div><small>' + n + '</small></div>').join('') + '</div><div class="row opts">' + button('leave', 'Torna alla lobby', 'act hot') + button('again', 'Gioca ancora') + (!r.win && !g.sandbox && new Set(g.actors.filter(a => a.alive).map(a => a.team)).size > 1 ? button('spectate', 'Osserva partita') : '') + '</div>', 'RISULTATO · ' + MOD[g.mode][1].toUpperCase());
}
function openVending() {
  const a = game.player;
  dialog('vending', 'Distributore', '<p class="soft">Credito partita · ' + a.gold + ' monete</p><div class="grid2 opts">' + button('buyheal', 'Medikit · 5 monete') + button('upgrade', 'Potenzia arma attiva · 15 monete') + '</div>', 'OFFICINE DI KAIRON');
}
function resetInput() {
  input.keys.clear();
  input.fire = false;
  input.tapFire = false;
  input.climb = false;
  input.precise = false;
  input.stick = {
    x: 0,
    y: 0
  };
  input.crouch = false;
  input.sprint = false;
  input.aimWorld = null;
  document.querySelector('.stick b')?.style.removeProperty('transform');
}
function startGame() {
  if (game) leaveGame();
  closeDialog(false);
  resetInput();
  audio.unlock();
  audio.lobby(false);
  audio.play('start');
  lastHud = '';
  autoRes = 1;
  lastTime = 0;
  hudTimer = 0;
  input.touchAim = null;
  input.hasMouse = false;
  input.zoom = 1;
  const mode = profile.status.mode;
  game = new Game(mode);
  game.ping = atlasPing ? {
    ...atlasPing
  } : null;
  mapPreview = null;
  $('lobby').hidden = true;
  $('arena').hidden = false;
  setupTouch();
  screenCanvas.focus();
  drawGame(game);
  updateHud(game);
  frameId = requestAnimationFrame(frame);
}
function leaveGame() {
  if (!game) {
    closeDialog();
    return;
  }
  const g = game;
  g.bank(false);
  cancelAnimationFrame(frameId);
  game = null;
  resetInput();
  closeDialog(false);
  $('arena').hidden = true;
  $('lobby').hidden = false;
  audio.lobby(true);
  syncHome();
  $('play').focus({
    preventScroll: true
  });
}

// Input da tastiera, mouse e touch
function toggleBuild() {
  if (!game || !game.canBuild) {
    toast('Costruzioni disattivate in questa modalità');
    return;
  }
  if (!game.player.alive || game.player.down) return;
  game.building = !game.building;
  game.creativeTool = 'build';
  game.player.task = null;
  toast(game.building ? 'Costruzioni attive' : 'Arma equipaggiata');
}
function choosePart(i) {
  if (!game?.canBuild) return;
  game.shape = PARTS[i];
  game.creativeTool = 'build';
  game.building = true;
  game.player.task = null;
}
function cycleMat() {
  game.mat = MATERIAL[(MATERIAL.indexOf(game.mat) + 1) % 3];
  toast(MATNAME[game.mat]);
}
function emote() {
  const a = game?.player;
  if (!a?.alive || a.down || a.state !== 'ground') return;
  a.emote = 2.2;
  audio.play('emote');
  toast(COS.emote[profile.s.equip.emote][0]);
}
function rotateOrReload() {
  if (game.building) {
    game.rot = (game.rot + 1) % 4;
    audio.play('edit');
  } else game.reload(game.player);
}
function spectateNext() {
  const living = game.actors.filter(a => a.alive);
  if (!living.length) return;
  game.spec = living[(living.indexOf(game.spec) + 1) % living.length];
  toast('Spettatore · ' + game.spec.name);
}
function touchMenu() {
  dialog('touchmenu', 'Azioni rapide', '<div class="grid3">' + [['pickaxe', 'Piccone'], ['reload', 'Ricarica / ruota'], ['editwall', 'Porta / finestra'], ['material', 'Materiale'], ['crouch', 'Accovacciati'], ['sprint', 'Sprint'], ['slide', 'Scivolata'], ['climb', 'Arrampicata'], ['emote', 'Emote'], ['inventory', 'Zaino'], ['build', 'Costruzioni'], ['part0', 'Muro'], ['part1', 'Pavimento'], ['part2', 'Rampa'], ['part3', 'Tetto'], ['precise', 'Mira precisa']].map(([k, n]) => button(k, n)).join('') + '</div>', 'COMANDI TOUCH');
}
function action(k) {
  if (k === 'home') {
    if (game) return;
    closeDialog();
    return;
  }
  if (k === 'controls') return openControls();
  if (k === 'settings') return openSettings();
  if (k === 'close') return closeForView();
  if (k === 'resume') return closeDialog();
  if (k === 'modes') return openModes();
  if (k === 'play' || k === 'again') return startGame();
  if (k === 'locker' || k === 'shop') return openCos(k === 'shop');
  if (k === 'missions') return openMissions();
  if (k === 'career') return openCareer();
  if (k === 'pass') {
    passStart = Math.min(91, Math.floor((profile.level - 1) / 10) * 10 + 1);
    return openPass();
  }
  if (k === 'passprev' || k === 'passnext') {
    passStart = clamp(passStart + (k === 'passnext' ? 10 : -10), 1, 91);
    return openPass();
  }
  if (k === 'atlas' || k === 'map') return openAtlas();
  if (k === 'unping') {
    if (game) game.ping = null;
    atlasPing = null;
    return openAtlas();
  }
  if (k === 'sound') {
    const on = !(profile.status.sfx || profile.status.music);
    profile.status.music = on;
    profile.status.sfx = on;
    profile.save();
    syncHome();
    return;
  }
  if (!game) return;
  const a = game.player;
  if (k === 'pause') return openPause();
  if (k === 'leave') return leaveGame();
  if (k === 'inventory') {
    invSlot = Math.max(0, a.inv.slot);
    return openInventory();
  }
  if (k === 'nextspec') {
    spectateNext();
    return closeDialog();
  }
  if (k === 'spectate') {
    game.watching = true;
    game.ended = false;
    spectateNext();
    return closeDialog();
  }
  if (k === 'touchmenu') return touchMenu();
  if (k === 'buyheal' || k === 'upgrade') {
    const cost = k === 'buyheal' ? 5 : 15;
    if (a.gold < cost) return toast('Credito partita insufficiente');
    if (k === 'buyheal') {
      if (!a.inv.take(a.inv.make('medkit')).ok) return toast('Libera uno slot nello zaino');
    } else {
      const it = a.inv.held;
      if (!WEAPONS[it?.id]?.ammo || it.rarity >= 6) return toast('Seleziona un’arma potenziabile');
      it.rarity++;
    }
    a.gold -= cost;
    audio.play('reward');
    return openVending();
  }
  if (k === 'equip') {
    a.select(invSlot);
    game.building = false;
    return closeDialog();
  }
  if (k === 'drop') {
    game.discard(a, invSlot);
    return openInventory();
  }
  if (k === 'swap') {
    const from = a.inv.slot;
    if (from < 0) return toast('Equipaggia prima uno slot');
    [a.inv.slots[from], a.inv.slots[invSlot]] = [a.inv.slots[invSlot], a.inv.slots[from]];
    a.task = null;
    return openInventory();
  }
  if (dialogView === 'touchmenu' || dialogView === 'inventory') closeDialog();
  if (k === 'pickaxe') {
    a.select(-1);
    game.building = false;
  } else if (k === 'reload') rotateOrReload();else if (k === 'build') toggleBuild();else if (k === 'editwall') game.edit();else if (k === 'material') cycleMat();else if (k === 'crouch') input.crouch = !input.crouch;else if (k === 'sprint') input.sprint = !input.sprint;else if (k === 'slide' && a.alive && !a.down && a.stamina > 12 && !a.vehicle) {
    a.slide = .57;
    a.slideAngle = a.angle;
    a.boost = false;
    a.stamina -= 10;
  } else if (k === 'climb') input.climb = !input.climb;else if (k === 'precise') input.precise = !input.precise;else if (k === 'emote') emote();else if (k.startsWith('part')) choosePart(Number(k.slice(-1)));else if (k === 'jump') game.jump();else if (k === 'use') {
    if (!a.alive) spectateNext();else game.interact();
  }
}
document.addEventListener('pointerdown', () => audio.unlock(), {
  once: true
});
document.addEventListener('keydown', () => audio.unlock(), {
  once: true
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (!game || dialogView) audio.play('click', 0, .35);
  if (d.action) return action(d.action);
  if (d.mode) {
    profile.status.mode = d.mode;
    profile.save();
    syncHome();
    return openModes();
  }
  if (d.cat) {
    category = d.cat;
    return openCos(dialogView === 'shop');
  }
  if (d.gear !== undefined) return gear(+d.gear);
  if (d.career) {
    careerTab = d.career;
    return openCareer();
  }
  if (d.pass !== undefined) {
    const i = +d.pass;
    if (i <= profile.level && !profile.s.claims[i]) {
      profile.s.claims[i] = true;
      profile.s.coins += passGift(i);
      profile.save();
      audio.play('reward');
      syncHome();
      openPass();
    }
    return;
  }
  if (d.claim !== undefined) {
    profile.refresh();
    const i = +d.claim,
      [k, n,, reward] = quests[i],
      q = profile.s.quests[Math.floor(i / 3)];
    if (!q.claimed[i] && (q.values[k] || 0) >= n) {
      q.claimed[i] = true;
      profile.s.coins += reward;
      profile.s.xp += reward;
      profile.save();
      audio.play('reward');
      syncHome();
      openMissions();
    }
    return;
  }
  if (!game) return;
  if (d.slot !== undefined) {
    game.player.select(+d.slot);
    game.building = false;
    lastHud = '';
    updateHud(game);
  }
  if (d.inventory !== undefined) {
    invSlot = Number(d.inventory);
    openInventory();
  }
  if (d.editor) {
    game.creativeTool = d.editor;
    game.building = d.editor === 'build';
    closeDialog();
  }
});
document.addEventListener('change', e => {
  const el = e.target,
    k = el.dataset.setting;
  if (el.id === 'difficulty') {
    profile.status.diff = el.value;
    profile.save();
    return;
  }
  if (!k) return;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (['count', 'team', 'storm'].includes(k)) {
    v = Number(v);
    if (k === 'count') v = clamp(Math.round(v) || 2, 2, 100);
    profile.s.custom[k] = v;
    el.value = v;
  } else {
    if (k === 'volume' || k === 'buttons') v = Number(v);
    profile.status[k] = v;
  }
  profile.save();
  syncHome();
  if (game) setupTouch();
});
document.addEventListener('click', e => {
  if (e.target === $('overlay')) closeForView();
  if (e.target.id !== 'atlas') return;
  if (atlasView.dragged) { atlasView.dragged = false; return; }
  const el = e.target,
    r = el.getBoundingClientRect(),
    island = game?.island || mapPreview,
    p = {
      x: clamp(atlasView.x + ((e.clientX - r.left) / r.width - .5) / atlasView.zoom, 0, 1) * island.size,
      y: clamp(atlasView.y + ((e.clientY - r.top) / r.height - .5) / atlasView.zoom, 0, 1) * island.size
    };
  if (game) game.ping = p;else atlasPing = p;
  drawMap(el.getContext('2d'), island, game, true, atlasPing, atlasView);
  audio.play('pickup', 0, .5);
});
function onKey(e) {
  if (dialogView) {
    if (e.code === 'Escape' || dialogView === 'map' && e.code === 'KeyM' || dialogView === 'inventory' && e.code === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      return closeForView();
    }
    if (e.code === 'Tab') {
      const items = [...$('dialog').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')];
      if (e.shiftKey && document.activeElement === items[0]) {
        e.preventDefault();
        items.at(-1)?.focus();
      } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
        e.preventDefault();
        items[0]?.focus();
      }
    }
    return;
  }
  if (!game) return;
  if (['Tab', 'Space', 'ControlLeft', 'ControlRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) e.preventDefault();
  input.keys.add(e.code);
  if (e.repeat) return;
  const a = game.player;
  if (/^Digit[1-5]$/.test(e.code)) {
    a.select(+e.code.slice(-1) - 1);
    game.building = false;
    return;
  }
  const index = ['KeyZ', 'KeyX', 'KeyC', 'KeyV'].indexOf(e.code);
  if (index >= 0) return choosePart(index);
  switch (e.code) {
    case 'Escape':
      openPause();
      break;
    case 'Space':
      game.jump();
      break;
    case 'KeyE':
      if (!a.alive) spectateNext();else game.interact();
      break;
    case 'KeyR':
      rotateOrReload();
      break;
    case 'KeyQ':
      toggleBuild();
      break;
    case 'KeyF':
      game.edit();
      break;
    case 'KeyG':
      cycleMat();
      break;
    case 'KeyM':
      openAtlas();
      break;
    case 'Tab':
      invSlot = Math.max(0, a.inv.slot);
      openInventory();
      break;
    case 'Digit6':
      a.select(-1);
      game.building = false;
      break;
    case 'KeyB':
      emote();
      break;
  }
}
addEventListener('keydown', onKey);
addEventListener('keyup', e => input.keys.delete(e.code));
addEventListener('blur', () => {
  resetInput();
  if (game && !game.ended && !dialogView) openPause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && !dialogView) openPause();
});
screenCanvas.addEventListener('contextmenu', e => e.preventDefault());
let aimPointer = null;
function setAim(e, drag = null) {
  if (!game) return;
  input.mouse = {
    x: e.clientX,
    y: e.clientY
  };
  if (e.pointerType === 'touch') {
    const rect = screenCanvas.getBoundingClientRect();
    const dx = drag ? e.clientX - drag.x : e.clientX - rect.width / 2,
      dy = drag ? e.clientY - drag.y : e.clientY - rect.height / 2;
    if (Math.hypot(dx, dy) > 6) {
      input.touchAim = Math.atan2(dy, dx);
      input.aimWorld = {
        x: game.player.x + Math.cos(input.touchAim) * 108,
        y: game.player.y + Math.sin(input.touchAim) * 108
      };
    }
  } else {
    input.hasMouse = true;
    input.touchAim = null;
    input.aimWorld = game.screenWorld(e.clientX, e.clientY);
  }
}
screenCanvas.addEventListener('pointerdown', e => {
  if (!game || dialogView) return;
  screenCanvas.focus();
  setAim(e);
  if (e.pointerType === 'touch') {
    aimPointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY
    };
    screenCanvas.setPointerCapture(e.pointerId);
  } else if (e.button === 0) {
    input.fire = true;
    input.tapFire = true;
  } else if (e.button === 2) input.precise = true;
});
screenCanvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'touch' || aimPointer?.id === e.pointerId) setAim(e, e.pointerType === 'touch' ? aimPointer : null);
});
addEventListener('pointerup', e => {
  if (e.pointerType !== 'touch') {
    if (e.button === 0) input.fire = false;
    if (e.button === 2) input.precise = false;
  }
  if (aimPointer?.id === e.pointerId) aimPointer = null;
});
screenCanvas.addEventListener('pointercancel', () => {
  input.fire = false;
  aimPointer = null;
});
screenCanvas.addEventListener('wheel', e => {
  if (!game) return;
  e.preventDefault();
  input.zoom = clamp(input.zoom - Math.sign(e.deltaY) * .08, .72, 1.4);
}, {
  passive: false
});
function setupTouch() {
  const area = $('touch'),
    enabled = touchMode();
  $('arena').classList.toggle('touchactive', enabled);
  if (!enabled) {
    area.innerHTML = '';
    return;
  }
  const flip = profile.status.left ? 'left' : 'right',
    other = profile.status.left ? 'right' : 'left',
    scale = profile.status.buttons || 1;
  area.innerHTML = '<div class="stick" role="group" aria-label="Joystick" style="' + other + ':16px;' + flip + ':auto"><b></b></div>' + [['fire', 'Fuoco', 20, 89], ['jump', 'Salta', 86, 134], ['use', 'Usa', 85, 84], ['touchmenu', '✦', 17, 158], ['reload', 'R', 133, 98]].map(([k, s, x, y]) => '<button class="touchbtn ' + (k === 'fire' ? 'fire' : '') + '" ' + (k !== 'fire' ? 'data-action="' + k + '"' : 'id="touchfire"') + ' style="' + flip + ':' + x + 'px;bottom:' + y + 'px;transform:scale(' + scale + ')">' + s + '</button>').join('');
  const stick = area.querySelector('.stick'),
    cap = stick.querySelector('b');
  let stickId = null;
  const drag = e => {
    if (e.pointerId !== stickId) return;
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      n = Math.max(28, Math.hypot(x, y));
    input.stick = {
      x: x / n,
      y: y / n
    };
    cap.style.transform = 'translate(' + x / n * 27 + 'px,' + y / n * 27 + 'px)';
  };
  stick.onpointerdown = e => {
    stickId = e.pointerId;
    stick.setPointerCapture(stickId);
    drag(e);
  };
  stick.onpointermove = drag;
  stick.onlostpointercapture = () => {
    stickId = null;
    input.stick = {
      x: 0,
      y: 0
    };
    cap.style.transform = '';
  };
  const fire = $('touchfire');
  let origin = null;
  fire.onpointerdown = e => {
    input.fire = true;
    input.tapFire = true;
    origin = {
      x: e.clientX,
      y: e.clientY
    };
    fire.setPointerCapture(e.pointerId);
    if (input.touchAim == null) {
      const f = game.closest(game.agents.near(game.player.x, game.player.y, 450), game.player, 450, a => a.team !== game.player.team && a.alive);
      input.touchAim = f ? game.look(game.player, f) : game.player.angle;
    }
  };
  fire.onpointermove = e => {
    if (origin) setAim(e, origin);
  };
  fire.onlostpointercapture = () => {
    input.fire = false;
    origin = null;
  };
}
window.addEventListener('resize', () => {
  if (game) {
    setupTouch();
    drawGame(game);
  }
});
icons();
syncHome();
audio.lobby(true);
