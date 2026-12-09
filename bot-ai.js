const BOT_PROFILES = [
  {name: 'Aggressivo', range: .30, retreat: 47, loot: 155},
  {name: 'Cecchino', range: .86, retreat: 57, loot: 175},
  {name: 'Costruttore', range: .54, retreat: 64, build: true, cover: true, loot: 180},
  {name: 'Esploratore', range: .52, retreat: 65, loot: 285},
  {name: 'Prudente', range: .62, retreat: 83, cover: true, loot: 195},
  {name: 'Medico', range: .56, retreat: 64, medic: true, loot: 190},
  {name: 'Tattico', range: .60, retreat: 67, cover: true, wait: 1.4, loot: 180},
  {name: 'Opportunista', range: .46, retreat: 66, hearing: true, loot: 225}
];
const BOT_VISION = 540;
const SQUAD_ORDERS = {
  follow: 'Seguimi', rally: 'Raggruppati', attack: 'Attacca', defend: 'Difendi',
  gather: 'Raccogli', revive: 'Rianima', retreat: 'Ritirata', scout: 'Esplora'
};

function botPoint(p) {
  return {x: p.x, y: p.y, layer: p.layer || ''};
}

function sightRect(a, b, x, y, w, h) {
  let first = 0, last = 1;
  for (const [start, delta, min, max] of [[a.x, b.x - a.x, x, x + w], [a.y, b.y - a.y, y, y + h]]) {
    if (delta === 0) {
      if (start < min || start > max) return false;
      continue;
    }
    const p = (min - start) / delta, q = (max - start) / delta;
    first = Math.max(first, Math.min(p, q));
    last = Math.min(last, Math.max(p, q));
    if (first > last) return false;
  }
  return last > 0 && first < 1;
}

class BotMatch extends CombatMatch {
  clearSight(a, b) {
    if (!sameLayer(a, b)) return false;
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
    if (!d2) return true;
    if (!a.layer && b.crouch && !b.walk && d2 > 160 ** 2 &&
        this.closest(this.static.near(b.x, b.y, 38), b, 27, o => o.kind === 'bush' && o.hp > 0)) return false;
    const obstacles = this.static.nearRect(Math.min(a.x, b.x), Math.min(a.y, b.y),
      Math.max(a.x, b.x), Math.max(a.y, b.y), this.sightObstacles ||= new Set());
    for (const o of obstacles) {
      if (!sameLayer(a, o)) continue;
      if (o.fixed) {
        if (!o.open && sightRect(a, b, o.x, o.y, o.w, o.h)) return false;
      } else if (o.hp > 0 && o.built) {
        if (o.kind !== 'wall' || (a.height || 0) > o.level + .55) continue;
        const vertical = o.rot % 2, gap = o.edit === 1 ? 16 : o.edit === 2 ? 17 : 0;
        const hits = (lo, hi) => vertical ? sightRect(a, b, o.x - 4, o.y + lo, 8, hi - lo) :
          sightRect(a, b, o.x + lo, o.y - 4, hi - lo, 8);
        if (gap ? hits(-31, -gap) || hits(gap, 31) : hits(-31, 31)) return false;
      } else if (o.hp > 0 && o.solid && !((a.height || 0) > .55 && ['crate', 'rock'].includes(o.kind))) {
        const t = clamp(((o.x - a.x) * dx + (o.y - a.y) * dy) / d2, 0, 1);
        if ((a.x + t * dx - o.x) ** 2 + (a.y + t * dy - o.y) ** 2 < o.r ** 2) return false;
      }
    }
    return true;
  }
  emitBotNoise(p, radius, source) {
    const sounds = this.botSounds ||= [];
    sounds.push({...botPoint(p), radius, team: source?.team, time: this.time});
    if (sounds.length > 128) sounds.shift();
  }
  botObserve(a, near, personality) {
    const isFoe = b => b.alive && !b.down && b.protect <= 0 && b.team !== a.team && sameLayer(a, b);
    const preferred = a.team === this.player.team && this.order?.kind === 'attack' && this.order.target;
    let visible = null, nearest = BOT_VISION ** 2;
    if (preferred && isFoe(preferred) && dist(a, preferred) < BOT_VISION && this.clearSight(a, preferred)) {
      visible = preferred;
    } else {
      for (const b of near) {
        if (!isFoe(b)) continue;
        const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (d2 >= nearest || !this.clearSight(a, b)) continue;
        nearest = d2;
        visible = b;
      }
    }
    if (visible) {
      if (a.observed !== visible) a.reactAt = this.time + .30 / this.skill;
      a.observed = visible;
      a.memory = {...botPoint(visible), time: this.time};
      a.searchArrived = null;
    } else a.observed = null;
    const sounds = this.botSounds || [];
    for (let i = sounds.length - 1; i >= 0; i--) {
      const sound = sounds[i];
      if (this.time - sound.time > 2.4 || sound.time < (a.heard?.time ?? -1)) break;
      if (sound.team === a.team || !sameLayer(a, sound) || dist(a, sound) > sound.radius) continue;
      if (sound === a.heard?.source) break;
      const error = personality.hearing ? 18 : 35;
      const x = clamp(sound.x + rand(-error, error), 16, this.s - 16);
      const y = clamp(sound.y + rand(-error, error), 16, this.s - 16);
      a.heard = {x, y, layer: sound.layer, time: sound.time, source: sound};
      a.searchArrived = null;
      break;
    }
    return visible && this.time >= a.reactAt ? visible : null;
  }
  botSearch(a, personality) {
    const seen = a.memory, heard = a.heard;
    const hint = heard && (!seen || heard.time > seen.time) ? heard : seen;
    if (!hint || !sameLayer(a, hint) || this.time - hint.time > 3 + this.skill * 3 + (personality.hearing ? 1 : 0)) return null;
    if (dist(a, hint) < 28) a.searchArrived ??= this.time;
    return a.searchArrived != null && this.time > a.searchArrived + (personality.wait || .65) ? null : hint;
  }
  stormRisk(point, margin = 30) {
    return !this.sandbox && (dist(point, this.storm) > this.storm.r - margin ||
      this.storm.clock < Math.max(12, (dist(point, this.storm.to) - this.storm.to.r) / 85) &&
      dist(point, this.storm.to) > this.storm.to.r - margin);
  }
  botSafe(a) {
    const s = this.storm.to;
    return {...this.island.safePoint(s.x + Math.cos(a.id) * s.r * .15, s.y + Math.sin(a.id) * s.r * .15), layer: ''};
  }
  botPosition(a, point, reach) {
    return sameLayer(a, point) && dist(a, point) <= reach &&
      !this.blocked(point.x, point.y, 10, a.height, false, a.layer) &&
      (a.layer || !this.island.hazardAt(point.x, point.y, 'lava'));
  }
  botDetour(a, goal) {
    if (a.layer || !goal || dist(a, goal) < 54) return goal;
    const angle = this.look(a, goal);
    const step = (heading, d) => ({
      x: a.x + Math.cos(heading) * d, y: a.y + Math.sin(heading) * d, layer: a.layer
    });
    if ([22, 38, 53].every(d => this.botPosition(a, step(angle, d), 54))) return goal;
    const side = a.id % 2 ? 1 : -1;
    for (const turn of [.82 * side, -.82 * side, 1.53 * side, -1.53 * side, 2.25 * side, -2.25 * side]) {
      if ([18, 35, 54].every(d => this.botPosition(a, step(angle + turn, d), 55))) return step(angle + turn, 54);
    }
    return goal;
  }
  botCover(a, danger) {
    if (!danger) return null;
    let best = null, distance = Infinity;
    for (const o of this.static.near(a.x, a.y, 155)) {
      if (!sameLayer(a, o) || !(o.fixed && !o.open || o.hp > 0 && (o.solid || o.kind === 'wall' && o.built))) continue;
      const center = o.fixed ? {x: o.x + o.w / 2, y: o.y + o.h / 2} : o;
      const r = o.fixed ? Math.hypot(o.w, o.h) / 2 : o.r || 34;
      const angle = this.look(danger, center);
      const p = {x: center.x + Math.cos(angle) * (r + 18), y: center.y + Math.sin(angle) * (r + 18), layer: a.layer};
      const d = dist(a, p);
      if (d >= distance || !this.botPosition(a, p, 220) || this.stormRisk(p) ||
          this.clearSight({...danger, height: 0}, p)) continue;
      best = p;
      distance = d;
    }
    return best;
  }
  usefulLoot(a, o) {
    return sameLayer(a, o) && !o.used && !this.stormRisk(o) && (o.id === 'card' ?
      o.who.team === a.team && !o.who.alive : o.id === 'materials' ? this.canBuild :
      ['ammo', 'coins'].includes(o.id) || a.inv.slots.includes(null) ||
      CONSUM[o.id] && a.inv.slots.some(i => i?.id === o.id && i.n < 7) ||
      WEAPONS[o.id] && a.inv.slots.some(i => WEAPONS[i?.id] && i.rarity < o.rarity));
  }
  botPickup(a, loot) {
    if (this.pickup(a, loot) || !WEAPONS[loot.id]) return;
    const slot = a.inv.slots.findIndex(i => WEAPONS[i?.id] && i.rarity < loot.rarity);
    if (slot >= 0) {
      a.select(slot);
      this.pickup(a, loot, true);
    }
  }
  reviveOwner(mate) {
    return this.actors.find(a => a.alive && !a.down && a.task?.kind === 'revive' && a.task.who === mate);
  }
  botRevive(a, mate) {
    a.target = null;
    a.goal = mate;
    if (dist(a, mate) < 55 && (!a.task || a.task.kind === 'reload')) {
      if (a.vehicle) this.exitVehicle(a);
      if (a.task?.kind === 'reload') a.task = null;
      this.interact(a, {kind: 'revive', o: mate});
    }
  }
  squadMembers() {
    return this.actors.filter(a => a.team === this.player.team && a !== this.player && a.alive && !a.down && a.state === 'ground');
  }
  squadOrder(kind, aim) {
    const player = this.player;
    if (this.teamSize < 2 || !player.alive || this.ended || !Object.hasOwn(SQUAD_ORDERS, kind)) return false;
    const members = this.squadMembers();
    if (!members.length) return this.tell('Nessun compagno disponibile'), false;
    const marker = !player.layer ? this.ping : null;
    const focus = aim && sameLayer(player, aim) ? aim : player;
    const local = this.agents.near(player.x, player.y, BOT_VISION);
    const op = this.operations.active.get(player.team);
    const objective = op && this.operations.waypoint(op);
    let point = marker || focus, target, message = SQUAD_ORDERS[kind];
    if (kind === 'attack') {
      const visible = b => b.alive && !b.down && b.team !== player.team && dist(player, b) < BOT_VISION && this.clearSight(player, b);
      target = this.closest(local, marker || focus, 170, visible) || this.closest(local, player, BOT_VISION, visible);
      if (!target) return this.tell('Nessun avversario avvistato'), false;
      point = target;
      message = 'Avanzo verso l’ultimo avvistamento';
    }
    if (kind === 'revive') {
      const available = b => b !== player && b.alive && b.down && b.team === player.team && sameLayer(player, b);
      target = this.closest(this.actors, marker || focus, 650, available) || this.closest(local, player, BOT_VISION, available);
      if (!target || this.reviveOwner(target)) return this.tell('Nessun alleato a terra da assistere'), false;
      point = target;
      message = 'Un compagno rianima, gli altri coprono';
    }
    if (kind === 'defend' && !player.layer) {
      const terminal = this.closest(this.operations.terminals, point, 115, t => !t.used || t === op?.terminal);
      if (objective && (!marker || dist(point, objective) < 120 || terminal === op.terminal)) {
        point = objective;
        message = 'Difendo l’operazione Kairon';
      } else if (terminal) {
        point = terminal;
        message = 'Difendo il terminale';
      }
    }
    if (kind === 'gather') {
      target = this.closest(this.goods.near(point.x, point.y, 150), point, 150,
        o => members.some(a => this.usefulLoot(a, o)));
      if (!target) return this.tell('Nessuna risorsa utile nel punto indicato'), false;
      point = target;
      message = 'Recupero ' + itemName(target.id);
    }
    if (kind === 'retreat' && (!marker || this.stormRisk(marker, 90))) point = this.botSafe(player);
    if (kind === 'follow' || kind === 'rally') point = player;
    if (!['follow', 'rally', 'revive', 'gather', 'attack'].includes(kind) && !point.layer &&
        this.blocked(point.x, point.y, 11, 0)) point = this.island.safePoint(point.x, point.y);
    const previous = this.order;
    if (previous?.assigned?.task?.kind === 'revive' && previous.assigned.task.who === previous.target) {
      previous.assigned.task = null;
    }
    this.order = {kind, point: botPoint(point), target, began: this.time, members};
    for (const a of members) {
      a.botWait = Math.min(a.botWait, a.id % 4 * .04);
      a.stuckT = 0;
    }
    this.tell(message);
    return true;
  }
  squadFormation(a, order, center, radius, heading = 0) {
    const index = Math.max(0, order.members.indexOf(a));
    const angle = heading + tau * index / order.members.length;
    for (const turn of [0, .6, -.6, 1.2, -1.2]) {
      const p = {x: center.x + Math.cos(angle + turn) * radius,
        y: center.y + Math.sin(angle + turn) * radius, layer: center.layer || ''};
      if (this.botPosition(a, p, Infinity) && !this.stormRisk(p, 14)) return p;
    }
    return center;
  }
  finishSquadOrder(order, message) {
    if (this.order === order) {
      this.order = null;
      this.tell(message);
    }
  }
  botOrder(a, foe) {
    const o = this.order;
    if (!o || a.team !== this.player.team) return false;
    const player = this.player;
    if (!player.alive) {
      this.order = null;
      return false;
    }
    let center = o.kind === 'follow' ? player : o.point;
    if (o.kind !== 'retreat' && this.stormRisk(center, o.kind === 'defend' ? 78 : 32)) {
      o.kind = 'retreat';
      o.point = this.botSafe(a);
      o.target = null;
      center = o.point;
      this.tell('Tempesta in arrivo · abbandono l’ordine e ripiego nella zona sicura');
    }
    if (o.kind === 'retreat' && this.stormRisk(center, 20)) {
      center = o.point = this.botSafe(a);
    }
    if (!sameLayer(a, center)) {
      if (a.vehicle) this.exitVehicle(a);
      const link = this.closest(this.island.links, a, Infinity, p => sameLayer(a, p) &&
        p.pair && sameLayer(p.pair, center) && !p.hidden);
      a.target = null;
      if (link) {
        a.goal = link;
        if (dist(a, link) < 46 && this.time >= (a.transitionAt || 0)) this.interact(a, {kind: link.kind, o: link});
      } else {
        a.goal = null;
        if (!o.layerNotice) {
          this.tell('Percorso bloccato · destinazione su un altro livello');
          o.layerNotice = true;
        }
      }
      return true;
    }
    if (a.vehicle && (o.kind !== 'retreat' || dist(a, center) < 180)) this.exitVehicle(a);
    if (o.kind === 'revive') {
      const mate = o.target;
      if (!mate.alive || !mate.down) {
        this.finishSquadOrder(o, mate.alive ? 'Alleato già assistito' : 'Rianimazione non più disponibile');
        return false;
      }
      const current = this.reviveOwner(mate);
      const viable = b => b.alive && !b.down && sameLayer(b, mate) && !this.stormRisk(b) &&
        (b.reviveBlockedUntil || 0) <= this.time && (!b.task || b.task.kind === 'reload');
      const assigned = current || (o.assigned && viable(o.assigned) ? o.assigned :
        this.closest(this.squadMembers(), mate, Infinity, viable));
      if (assigned && o.assigned && o.assigned !== assigned && !current) this.tell('Soccorritore interrotto · subentra ' + assigned.name);
      o.assigned = assigned;
      if (assigned === a) {
        this.botRevive(a, mate);
        return true;
      }
      center = mate;
    }
    if (o.kind === 'gather') {
      if (o.target.used) {
        this.finishSquadOrder(o, 'Risorsa recuperata');
        return false;
      }
      const assigned = this.closest(this.squadMembers(), center, Infinity, b => this.usefulLoot(b, o.target));
      if (!assigned) {
        this.finishSquadOrder(o, 'Risorsa non disponibile');
        return false;
      }
      if (assigned === a) {
        a.goal = center;
        if (dist(a, center) < 40) this.botPickup(a, o.target);
        return true;
      }
    }
    if (o.kind === 'attack') {
      if (foe === o.target) a.goal = {...botPoint(foe)};
      else a.goal = center;
      if (this.time - o.began > 14 || !foe && dist(a, center) < 28) {
        this.finishSquadOrder(o, 'Controllo dell’avvistamento concluso');
        return false;
      }
      return true;
    }
    if (o.kind === 'scout' && (dist(a, center) < 105 || this.time - o.began > 22)) {
      const loot = this.closest(this.goods.near(a.x, a.y, 140), a, 140, l => this.usefulLoot(a, l) && this.clearSight(a, l));
      this.finishSquadOrder(o, foe ? 'Ricognizione · avversario avvistato' : loot ?
        'Ricognizione · ' + itemName(loot.id) + ' individuato' :
        dist(a, center) < 105 ? 'Ricognizione · area controllata' : 'Ricognizione interrotta · percorso troppo lungo');
      if (foe || loot) this.ping = botPoint(foe || loot);
      return false;
    }
    if (o.kind === 'retreat' || o.kind === 'rally') {
      if (this.squadMembers().every(b => sameLayer(b, center) && dist(b, center) < 110)) {
        this.finishSquadOrder(o, o.kind === 'retreat' ? 'Squadra in zona sicura' : 'Squadra riunita');
        return false;
      }
      a.target = null;
      a.goal = this.squadFormation(a, o, center, 42);
      return true;
    }
    a.goal = this.squadFormation(a, o, center, o.kind === 'defend' ? 76 : 56,
      o.kind === 'follow' ? player.angle + Math.PI * .72 : 0);
    return true;
  }

}
