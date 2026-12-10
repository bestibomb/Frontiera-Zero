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
    if (a.layer || !this.canBuild || !this.sandbox && a.mats[mat] < 10 || this.island.water(p.x, p.y) && kind === 'wall') return false;
    if (p.x < 32 || p.y < 32 || p.x > this.s - 32 || p.y > this.s - 32) return false;
    if (this.operations?.protects(p) || this.island.links.some(o => !o.layer && dist(o, p) < 70)) return false;
    const objects = this.static.near(p.x, p.y, 32);
    for (const o of objects) {
      if (o.built && o.hp > 0 && o.x === p.x && o.y === p.y && o.kind === kind && o.level === level) return false;
      if (!o.layer && (o.fixed && rectHits(p.x, p.y, 25, o) || o.solid && o.hp > 0 && dist(o, p) < o.r + 14)) return false;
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
      for (const b of this.agents.near(p.x, p.y, 53)) if (b.alive && sameLayer(a, b) && this.obstacle(s, b.x, b.y, 10, b.height)) return false;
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
    const s = this.closest(this.static.near(a.x, a.y, 133), this.aimCell(a, input.aimWorld), 145, o => sameLayer(a, o) && o.built && o.kind === 'wall' && o.hp > 0 && o.owner === a.team && dist(o, a) < 141);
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
  crush(o, amount, a, shot = null) {
    if (!o || o.fixed || o.hp <= 0) return;
    const destruct = o.built || o.solid || ['chest', 'pump', 'vending', 'bunker', 'secret'].includes(o.kind);
    if (!destruct) return;
    o.hp -= amount;
    this.burst(o, o.kind === 'rock' ? '#bcc0b6' : '#bfa67a', 3);
    if (o.hp <= 0) {
      if (['chest', 'bunker', 'secret'].includes(o.kind) && !o.open) this.scatter(o, 3, 1);
      if (o.built && a?.player) this.ascentJournal.count('demolished');
      if (o.kind === 'pump') this.blast(o, 88, 50, a, shot);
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
  harvest(a, shot = null) {
    const p = {
      x: a.x + Math.cos(a.angle) * 40,
      y: a.y + Math.sin(a.angle) * 40
    };
    const o = this.closest(this.static.near(p.x, p.y, 69), p, 64, o => sameLayer(a, o) && !o.fixed && o.hp > 0 && (o.solid || o.built || ['pump', 'chest', 'vending'].includes(o.kind)));
    const enemy = this.closest(this.agents.near(p.x, p.y, 51), p, 44, b => sameLayer(a, b) && b.alive && b.team !== a.team);
    if (enemy) this.damage(enemy, 30, a, false, shot);else if (o) {
      const mat = o.kind === 'rock' ? 'stone' : ['pump', 'vending', 'crate'].includes(o.kind) ? 'metal' : 'wood';
      if (!o.built) {
        a.mats[mat] += 16;
        if (a.player) {
          if (mat === 'wood') this.count('wood', 16);
          this.label(o, '+16 ' + MATNAME[mat], '#ffd28b');
        }
      }
      this.crush(o, 41, a, shot);
    } else {
      const v = this.closest(this.vehicles, p, 50, v => !a.layer && v.hp > 0);
      if (v) this.hitVehicle(v, 36, a, shot);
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
    a.cd = w.rate;
    a.emote = 0;
    this.sound(w.id, a, a.player ? .9 : .5);
    const shot = a.player ? this.ascentJournal.fire(a, w.id) : null;
    if (w.id === 'pickaxe') {
      this.harvest(a, shot);
      a.recoil = .2;
      return;
    }
    this.emitBotNoise?.(a, w.blast ? 670 : 520, a);
    it.rounds--;
    a.flashUntil = this.time + .075;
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
        ascentShot: shot,
        damage: w.dmg * (1 + .07 * (it.rarity - w.rarity)),
        blast: w.blast,
        kind: w.id,
        h: a.height,
        layer: a.layer || '',
        crit: Math.random() < (aimFine ? .18 : .08),
        col: w.blast ? '#ff9b50' : w.id === 'arc' ? '#78eff5' : '#ffd78b'
      });
    }
    this.burst({
      x: a.x + Math.cos(a.angle) * 23,
      y: a.y + Math.sin(a.angle) * 23,
      layer: a.layer
    }, '#ffd998', 2);
  }
  hitVehicle(v, n, src, shot = null) {
    if (v.hp <= 0) return;
    v.hp -= n;
    if (v.hp <= 0) {
      const rider = v.driver;
      if (rider) this.exitVehicle(rider);
      this.blast(v, 78, 42, src, shot);
    }
  }
  blast(p, r, damage, src, shot = null) {
    this.burst(p, '#ff9944', 18);
    this.burst(p, '#ffde84', 8);
    this.sound('explode', p);
    this.emitBotNoise?.(p, 820, src);
    for (const a of this.agents.near(p.x, p.y, r + 15)) {
      const d = dist(a, p);
      if (d < r && a.alive && sameLayer(a, p)) this.damage(a, damage * (1 - .58 * d / r), src, false, shot);
    }
    for (const o of this.static.near(p.x, p.y, r)) if (sameLayer(p, o) && !o.fixed && o.hp > 0 && dist(o, p) < r) this.crush(o, damage * 1.35, src, shot);
  }
  advanceShot(o, dt) {
    const len = Math.hypot(o.vx, o.vy) * dt,
      n = Math.ceil(len / 13);
    for (let i = 0; i < n; i++) {
      o.x += o.vx * dt / n;
      o.y += o.vy * dt / n;
      o.remaining -= len / n;
      const obj = this.blocked(o.x, o.y, 2, o.h, true, o.layer);
      let hit = !!obj;
      if (obj && !o.blast) this.crush(obj, o.damage, o.who, o.ascentShot);
      if (!hit) {
        for (const a of this.agents.near(o.x, o.y, 16)) {
          if (!a.alive || !sameLayer(a, o) || a.team === o.who.team || Math.abs(a.height - o.h) > 1.3 || dist(o, a) > 13) continue;
          hit = true;
          if (!o.blast) this.damage(a, o.damage * (o.crit ? 1.5 : 1), o.who, false, o.ascentShot);
          break;
        }
      }
      if (!hit) {
        for (const v of this.vehicles) {
          if (!o.layer && v.hp > 0 && v.driver !== o.who && Math.abs(v.x - o.x) < 19 && Math.abs(v.y - o.y) < 15) {
            this.hitVehicle(v, o.damage, o.who, o.ascentShot);
            hit = true;
            break;
          }
        }
      }
      if (hit || o.remaining <= 0) {
        if (o.blast) this.blast(o, o.blast, o.damage, o.who, o.ascentShot);
        return false;
      }
    }
  }
  enterVehicle(a, v) {
    if (a.layer || !v || v.driver || v.hp <= 0 || v.fuel <= 0 || a.down || a.vehicle) return;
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
    if (wall || !a.player && this.island.hazardAt(nx, ny, 'lava') || kind === 'boat' && !wet || kind !== 'boat' && kind !== 'rover' && wet) {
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
      if (a.player) {
        const meters = v.speed * dt / 24;
        this.traveled += meters;
        this.ascentJournal.count('vehicleTravel', meters);
      }
      if (v.speed > 140) {
        for (const b of this.agents.near(v.x, v.y, 29)) if (b.alive && !b.layer && b.team !== a.team && dist(b, v) < 25) {
          this.damage(b, v.speed * .15, a);
          v.speed *= .5;
        }
      }
    }
    if (a.vehicle) {
      a.x = v.x;
      a.y = v.y;
      if (v.speed > 35 && (v.botNoiseAt || 0) <= this.time) {
        v.botNoiseAt = this.time + .55;
        this.emitBotNoise?.(v, 290 + v.speed * .65, a);
      }
    }
  }
  nearby(a) {
    if (a.vehicle) {
      const repair = this.closest(this.static.near(a.x, a.y, 82), a, 82, o => o.kind === 'repair' && o.hp > 0);
      if (repair && a.vehicle.hp < a.vehicle.maxHp) return {kind: 'repair', o: repair, label: 'Ripara veicolo · 15 metallo'};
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
    const mate = this.closest(this.agents.near(a.x, a.y, 60), a, 60, b => sameLayer(a, b) && b !== a && b.team === a.team && b.down && b.alive);
    if (mate) return {
      kind: 'revive',
      o: mate,
      label: 'Rianima ' + mate.name
    };
    const contract = this.operations.interaction(a);
    if (contract) return contract;
    const opts = [];
    const add = (kind, o, label, bias = 0) => {
      if (o) opts.push({
        kind,
        o,
        label,
        d: dist(a, o) + bias
      });
    };
    const l = this.closest(this.goods.near(a.x, a.y, 59), a, 59, v => sameLayer(a, v) && !v.used && (v.id !== 'card' || v.who.team === a.team && !v.who.alive));
    add('loot', l, l && (a.inv.slot >= 0 && !a.inv.slots.includes(null) && WEAPONS[l.id] ? 'Scambia ' + itemName(a.inv.held.id) + ' con ' + itemName(l.id) : 'Raccogli ' + itemName(l.id)), -5);
    const v = !a.layer && this.closest(this.vehicles, a, 66, v => !v.driver && v.hp > 0 && v.fuel > 0);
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
      vending: 'Usa distributore',
      van: 'Riavvia i compagni',
      pump: 'Stazione carburante'
    };
    for (const o of this.static.near(a.x, a.y, 67)) {
      if (!sameLayer(a, o) || o.fall > 0 || o.hp <= 0 || o.open || dist(a, o) >= 67) continue;
      const label = o.frontier || o.name && o.pair ? frontierPrompt(o, a, this.time) : names[o.kind];
      if (label) add(o.kind, o, label, o.pair && (a.layer || dist(a, o) < 22) ? -16 : 0);
    }
    return opts.sort((a, b) => a.d - b.d)[0];
  }
  interact(a = this.player, act = this.nearby(a)) {
    if (a.state === 'bus') return this.dive(a);
    if (a.state !== 'ground' || !a.alive || a.down || a.task || !act) return;
    const {
      kind,
      o
    } = act;
    if (!sameLayer(a, o) || o.pair && (this.time < (a.transitionAt || 0) || a.vehicle)) return;
    if (o.frontier && kind !== 'zip') return frontierInteract(this, a, o);
    if (kind === 'contract-terminal') return this.operations.start(a, o);
    if (kind === 'contract-objective') return this.operations.collect(a, o);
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
      if (kind === 'revive' && (!o.alive || !o.down || o.team !== a.team || !sameLayer(a, o) ||
          dist(a, o) >= 60 || this.reviveOwner?.(o))) {
        if (a.player) toast('Alleato già assistito o fuori portata');
        return;
      }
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
      o.openedAt = this.time;
      this.scatter(o, kind === 'supply' ? 6 : 4, o.quality ?? 1);
      a.gold += 5;
      if (a.player) {
        this.count('chests');
        if (kind === 'secret') this.ascentJournal.secrets.add('Cassa ' + Math.round(o.x) + ', ' + Math.round(o.y));
        this.sound('chest');
        toast('Bottino scoperto · +5 monete');
      }
      return;
    }
    if (kind === 'portal' || kind === 'tunnel') {
      if (!o.pair) return;
      a.transitionAt = this.time + 1.15;
      Object.assign(a, this.island.safePoint(o.pair.x + 24, o.pair.y + 16));
      this.sound('portal', a);
      this.burst(a, '#95e3fa', 16);
      return;
    }
    if (kind === 'zip') {
      if (!o.pair) return;
      a.transitionAt = this.time + 3;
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
      a.roadRoute = null;
      a.roadDestination = null;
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
    if (kind === 'vending') openVending();else if (kind === 'pump') toast('Avvicinati con un veicolo per fare rifornimento');
  }
}

// Intelligenza artificiale e simulazione
