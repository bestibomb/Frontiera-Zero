class Game extends BotMatch {
  look(a, b) {
    return Math.atan2(b.y - a.y, b.x - a.x);
  }
  botThink(a) {
    const personality = BOT_PROFILES[a.id % BOT_PROFILES.length];
    const near = this.agents.near(a.x, a.y, BOT_VISION);
    const foe = a.down ? null : this.botObserve(a, near, personality);
    const outside = this.stormRisk(a, 42);
    const search = this.botSearch(a, personality);
    if (!search && a.goal === a.searchGoal) a.goal = null;
    const task = a.task?.kind;
    a.target = null;
    if (outside && ['heal', 'revive', 'reboot'].includes(task)) a.task = null;
    if (!outside && ['heal', 'revive', 'reboot'].includes(task)) return;

    a.target = foe;
    if (!a.down && this.botOrder(a, foe)) {
      if (a.target) this.botEquip(a, a.target);
      if (outside && this.order?.kind !== 'retreat') {
        a.target = null;
        a.goal = this.botSafe(a);
      }
      return;
    }
    const transit = ((!foe && !search) || outside) && frontierBotLink(this, a, outside);
    if (transit && !a.down && (!a.task || task === 'reload')) {
      a.target = null;
      a.goal = transit;
      if (dist(a, transit) < 46 && this.time >= (a.transitionAt || 0)) {
        a.task = null;
        this.interact(a, {kind: transit.kind, o: transit});
      }
      return;
    }
    if (outside || a.down) {
      a.target = null;
      a.goal = outside ? this.botSafe(a) : null;
      return;
    }
    const mate = this.teamSize > 1 && this.closest(near, a, personality.medic ? 430 : 260,
      b => sameLayer(a, b) && b !== a && b.alive && b.team === a.team && b.down && !this.reviveOwner(b) &&
        !this.stormRisk(b) && (this.clearSight(a, b) || dist(a, b) < 85));
    if (mate && (a.reviveBlockedUntil || 0) <= this.time &&
        (!foe || dist(a, foe) > (personality.medic ? 120 : 200))) {
      this.botRevive(a, mate);
      return;
    }
    if (!a.layer && a.cards.length && !foe) {
      const van = this.closest(this.static.near(a.x, a.y, 680), a, 680, o => o.kind === 'van' && o.hp > 0 && !this.stormRisk(o));
      if (van) {
        a.goal = van;
        if (dist(a, van) < 55 && !a.task) this.interact(a, {kind: 'van', o: van});
        return;
      }
    }

    const health = a.hp + a.shield * .65;
    const danger = foe || search;
    if (foe) this.botEquip(a, foe);
    const loaded = WEAPONS[a.inv.held?.id]?.ammo && a.inv.held.rounds > 0;
    const heal = a.inv.slots.findIndex(it => it && (a.hp < 76 ? ['medkit', 'bandage'] :
      a.shield < 50 ? ['shield', 'mini'] : a.shield < 76 ? ['shield'] : []).includes(it.id));
    if (foe && (health < personality.retreat || !loaded && !a.task)) {
      a.fallbackUntil = this.time + 2.4;
    }
    if ((a.fallbackUntil || 0) > this.time && danger) {
      a.target = null;
      if (!a.fallback || (a.coverRetry || 0) <= this.time) {
        const angle = this.look(danger, a);
        a.fallback = this.botCover(a, danger) || this.squadFormation(a, {members: [a]}, a, 104, angle);
        a.coverRetry = this.time + 1.5;
      }
      a.goal = a.fallback;
      if (a.vehicle && dist(a, a.goal) < 130) this.exitVehicle(a);
    }
    const covered = !danger || sameLayer(a, danger) && !this.clearSight({...danger, height: 0}, a);
    if ((!a.task || a.task.kind === 'reload') && heal >= 0 && covered && a.threat < 2.25) {
      a.task = null;
      if (a.vehicle) this.exitVehicle(a);
      a.select(heal);
      this.consume(a, a.inv.held);
      a.target = null;
      a.goal = null;
      return;
    }
    if (!a.target && danger && (a.fallbackUntil || 0) > this.time) return;
    a.fallback = null;
    if (!foe && search && (!personality.hearing || health >= personality.retreat)) {
      a.goal = a.searchGoal = search;
      return;
    }
    const operationGoal = (!foe && !a.observed || personality.loot >= 280 && !foe) && !a.task && this.operations.botGoal(a);
    if (operationGoal) {
      if (a.vehicle && dist(a, operationGoal) < 125) this.exitVehicle(a);
      a.goal = operationGoal;
      return;
    }
    if (foe) {
      const d = dist(a, foe);
      const ang = this.look(a, foe);
      const desired = (WEAPONS[a.inv.held?.id]?.range || 110) * personality.range;
      const heading = d > desired * 1.15 ? ang : d < desired * .72 ? ang + Math.PI :
        ang + Math.PI / 2 * (a.id % 2 ? 1 : -1);
      if (personality.cover && a.threat > 0 && (a.engageAgain || 0) <= this.time && (a.coverRetry || 0) <= this.time) {
        a.engageCover = this.botCover(a, foe);
        a.engageAgain = this.time + 1.4;
      }
      a.goal = a.engageAgain > this.time && a.engageCover ||
        this.squadFormation(a, {members: [a]}, a, 85, heading);
      if (a.vehicle && d < 180) this.exitVehicle(a);
      if (personality.build && a.threat > 0 && a.buildWait <= 0 && !a.vehicle && this.canBuild) {
        const material = Object.keys(a.mats).sort((m, n) => a.mats[n] - a.mats[m])[0];
        const pos = this.aimCell(a, {x: a.x + Math.cos(ang) * 52, y: a.y + Math.sin(ang) * 52});
        if (a.mats[material] >= 10 && this.construct(a, pos, 'wall', material, Math.abs(Math.cos(ang)) > .7 ? 1 : 0)) {
          a.buildWait = rand(7, 14);
          a.target = null;
          a.goal = this.squadFormation(a, {members: [a]}, a, 84, ang + Math.PI);
        }
      }
    } else {
      const range = personality.loot;
      const l = this.closest(this.goods.near(a.x, a.y, range), a, range,
        o => this.usefulLoot(a, o) && this.clearSight(a, o));
      const chest = !l && this.closest(this.static.near(a.x, a.y, range), a, range,
        o => sameLayer(a, o) && o.hp > 0 && !(o.fall > 0) && !o.open && !o.locked &&
          ['chest', 'supply', 'secret', 'vault'].includes(o.kind) && !this.stormRisk(o) && this.clearSight(a, o));
      if (l) {
        a.goal = l;
        if (dist(a, l) < 40) this.botPickup(a, l);
      } else if (chest) {
        a.goal = chest;
        if (dist(a, chest) < 54) this.interact(a, {
          kind: chest.kind,
          o: chest
        });
      } else if (a.layer) {
        const tool = this.closest(this.island.devices, a, 540, o => sameLayer(a, o) && o.kind === 'generator' && o.target.locked);
        const room = this.island.layers.get(a.layer);
        a.goal = tool || (a.goal && sameLayer(a, a.goal) && !a.goal.open && dist(a, a.goal) > 28 ? a.goal :
          (Math.sin(this.time + a.id) > 0 ? room.east : room.west));
        if (tool && dist(a, tool) < 55) this.interact(a, {kind: tool.kind, o: tool});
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
      } else if (a.team === this.player.team && this.player.alive && !this.player.layer && dist(a, this.player) > 156) a.goal = this.player;else if (!a.goal || a.goal === this.player || a.goal.alive === false || a.goal.used || a.goal.open || dist(a, a.goal) < 47 || Math.random() < .08) {
        const anchor = a.guard || (this.sandbox ? {
          x: 9440,
          y: 5000
        } : a);
        const p = this.island.safePoint(anchor.x + rand(-340, 340), anchor.y + rand(-340, 340));
        a.goal = p;
      }
      if (!a.task) {
        const it = a.inv.held,
          w = WEAPONS[it?.id];
        if (w?.ammo && it.rounds < w.mag * .5) this.reload(a);
      }
    }
    if (!a.layer && !a.vehicle && !foe && a.goal && dist(a, a.goal) > 260) {
      const v = this.closest(this.vehicles, a, 90, v => v.hp > 0 && !v.driver && v.fuel > 5 && v.kind !== 'boat');
      if (v) {
        if (dist(a, v) < 57) this.enterVehicle(a, v);else a.goal = v;
      }
    }
    if (a.vehicle && (foe && dist(a, foe) < 160 || a.vehicle.speed < 12 && Math.random() < .16)) this.exitVehicle(a);
  }
  botEquip(a, foe) {
    const d = dist(a, foe);
    let best = -1, score = 0;
    for (let i = 0; i < a.inv.slots.length; i++) {
      const it = a.inv.slots[i], w = WEAPONS[it?.id];
      if (!w?.ammo || !it.rounds && !a.inv.ammo[w.ammo]) continue;
      const value = (w.range >= d ? 25 : 0) + it.rarity * 3 +
        (d < 190 && w.id === 'shotgun' ? 32 : 0) + (d > 340 && w.id === 'sniper' ? 22 : 0) +
        (it.rounds > 0 ? 14 : 0);
      if (value > score) {
        best = i;
        score = value;
      }
    }
    if (!a.task) {
      a.select(best);
      if (a.inv.held?.rounds === 0) this.reload(a);
    }
  }
  bot(a, dt) {
    a.botWait -= dt;
    if (a.botWait <= 0) {
      this.botThink(a);
      const tracking = a.observed || a.goal && a.goal === a.searchGoal ||
        this.order && a.team === this.player.team;
      const active = a.threat > 0 || this.stormRisk(a);
      a.botWait = tracking ? rand(.19, .29) : active ? rand(.37, .61) : rand(.62, .98);
    }
    let g = a.layer ? frontierRoomWaypoint(this, a, a.goal) : a.goal;
    if (a.layer && g && !a.down && !a.task) {
      const door = this.closest(this.static.near(a.x, a.y, 56), a, 56, o => o.kind === 'door' && sameLayer(a, o) &&
        !o.wall.open && (a.x - o.x) * (g.x - o.x) <= 0);
      if (door) this.interact(a, {kind: 'door', o: door});
    }
    if (!a.layer && g && !a.target && !a.task && dist(a, g) > 900) {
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
    if (!a.vehicle && !a.layer && g && a.stuckT > .12 && (a.pathCheckAt || 0) <= this.time) {
      a.pathGoal = g;
      a.pathStep = this.botDetour(a, g);
      a.pathCheckAt = this.time + .55;
    }
    if (!a.vehicle && g && a.pathGoal === g && a.pathStep && this.time < a.pathCheckAt &&
        dist(a, a.pathStep) > 16) g = a.pathStep;
    let dx = 0,
      dy = 0;
    if (g && dist(a, g) > (a.layer ? 7 : 16)) {
      const angle = this.look(a, g) + (a.avoidT > 0 ? a.avoid : 0);
      dx = Math.cos(angle);
      dy = Math.sin(angle);
    }
    if (a.task && ['heal', 'revive', 'reboot'].includes(a.task.kind)) {
      dx = 0;
      dy = 0;
    }
    const target = a.target;
    if (target?.alive && !target.down && !a.down && !a.task && !a.cd &&
        dist(a, target) < Math.min(BOT_VISION, WEAPONS[a.inv.held?.id]?.range || 53) &&
        Math.random() < dt * 10 && this.clearSight(a, target)) {
      a.angle = this.look(a, target) + Math.sin(a.id * 5 + this.time * 2.7) * (.21 / this.skill);
      this.attack(a);
    } else if (a.memory && target) a.angle = this.look(a, a.memory);
    else if (dx || dy) a.angle = Math.atan2(dy, dx);
    if (a.vehicle) return this.drive(a, dx, dy, dt, false);
    const speed = a.down ? 21 : !a.layer && this.island.water(a.x, a.y) ? 66 : 98 + (!this.sandbox && this.storm.outside(a) ? 43 : 0);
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
        if (this.order && a.team === this.player.team && (a.pathNoticeAt || 0) <= this.time) {
          this.tell(a.name + ' · percorso bloccato, cerco un passaggio');
          a.pathNoticeAt = this.time + 8;
          if (a === this.order.assigned) a.reviveBlockedUntil = this.time + 4;
        }
        a.roadRoute = null;
        a.roadDestination = null;
        const room = this.island.layers.get(a.layer);
        a.goal = room ? (dist(a, room.west) < dist(a, room.east) ? room.west : room.east) :
          this.island.safePoint(a.x + rand(-150, 150), a.y + rand(-150, 150));
        a.stuckT = 0;
      }
    } else a.stuckT = 0;
  }
  playerStep(a, dt) {
    const key = input.keys;
    let dx = +key.has('KeyD') - key.has('KeyA') + input.stick.x + controllerState.x,
      dy = +key.has('KeyS') - key.has('KeyW') + input.stick.y + controllerState.y;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }
    if (dialogView === 'inventory') {
      // The match continues, but inventory pointer movement must not change aim.
    } else if (activeInput === 'controller' && controllerState.aim != null) {
      a.angle = controllerState.aim;
      input.aimWorld = {x: a.x + Math.cos(a.angle) * 108, y: a.y + Math.sin(a.angle) * 108};
    } else if (activeInput === 'touch' && input.touchAim != null) a.angle = input.touchAim;else if (activeInput === 'keyboard' && input.hasMouse) {
      const p = this.screenWorld(input.mouse.x, input.mouse.y);
      input.aimWorld = p;
      a.angle = this.look(a, p);
    }
    if (a.vehicle) {
      this.drive(a, dx, dy, dt, key.has('ControlLeft') || input.crouch || controllerState.crouch);
      if (input.fire || input.tapFire || controllerState.fire) {
        input.tapFire = false;
        this.attack(a);
      }
      return;
    }
    const wet = !a.layer && this.island.water(a.x, a.y),
      mount = !a.layer && this.island.isMountain(a.x, a.y),
      climb = mount && mag > .1 && a.stamina > 2 && (a.jump > 0 || key.has('Space') || input.climb),
      crouch = key.has('ControlLeft') || key.has('ControlRight') || input.crouch || controllerState.crouch,
      shift = key.has('ShiftLeft') || key.has('ShiftRight') || input.sprint || controllerState.sprint,
      sprinting = shift && mag > .1 && a.stamina > 2 && !a.down && !wet && !crouch && !a.exhausted;
    a.sprint = sprinting;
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
    let speed = a.down ? 23 : wet ? 82 : mount && !climb ? 91 : crouch ? 69 : sprinting ? 229 : (input.precise || controllerState.precise) ? 85 : 151;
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
    if (!a.layer && this.island.hazardAt(a.x, a.y, 'ice')) {
      a.iceX = (a.iceX ?? dx) + (dx - (a.iceX ?? dx)) * Math.min(1, dt * 5);
      a.iceY = (a.iceY ?? dy) + (dy - (a.iceY ?? dy)) * Math.min(1, dt * 5);
      dx = a.iceX;
      dy = a.iceY;
      speed *= 1.07;
    } else a.iceX = a.iceY = undefined;
    a.walk = this.move(a, dx * speed * dt, dy * speed * dt) > .1 ? 1 : 0;
    if (input.fire || input.tapFire || controllerState.fire) {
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
      } else this.attack(a, input.precise || controllerState.precise);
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
    while (this.messages.length && this.messages.at(-1).t <= this.time) this.messages.pop();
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
          const dx = +input.keys.has('KeyD') - input.keys.has('KeyA') + input.stick.x + controllerState.x,
            dy = +input.keys.has('KeyS') - input.keys.has('KeyW') + input.stick.y + controllerState.y;
          a.x += dx * 585 * dt;
          a.y += dy * 585 * dt;
          if (dx || dy) a.angle = Math.atan2(dy, dx);
        }
        if (a.glideT <= 0) {
          const station = this.island.layers.get(a.guardLayer);
          const safe = station && !this.storm.outside(station.east) ? {...station.east, enteredLayerAt: this.time} : this.island.safePoint(a.x, a.y);
          Object.assign(a, safe);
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
          this.eliminate(a, a.lastEnemy, a.lastAscentShot);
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
      if (!a.layer && a.task?.kind !== 'zip' && (this.island.hazardAt(a.x, a.y, 'lava') || this.island.hazardAt(a.x, a.y, 'anomaly'))) {
        a.hazardT = (a.hazardT || 0) + dt;
        if (a.hazardT >= .5) {
          a.hazardT = 0;
          const lava = this.island.hazardAt(a.x, a.y, 'lava');
          if (a.vehicle) this.hitVehicle(a.vehicle, lava ? 18 : 6);
          this.damage(a, lava ? 12 : 4, null, !this.sandbox);
          if (a.player && (a.hazardNotice || 0) <= this.time) {
            a.hazardNotice = this.time + 3;
            this.tell(lava ? 'Pericolo · lava' : 'Pericolo · anomalia Eco');
          }
        }
      } else a.hazardT = 0;
      if (!a.alive || this.ended || a.task?.kind === 'zip') continue;
      if (a.player) {
        this.playerStep(a, dt);
        this.ascentJournal.track(this, a, dt);
      } else this.bot(a, dt);
      this.elevate(a, dt);
    }
    this.shots.tick(dt, (o, t) => this.advanceShot(o, t));
    this.fx.tick(dt, (p, t) => {
      p.x += p.vx * t;
      p.y += p.vy * t;
    });
    this.operations.tick(dt);
    if (!this.sandbox && !this.ended) {
      let first = null, ally = null, severalTeams = false;
      for (const alive of this.actors) {
        if (!alive.alive) continue;
        first ||= alive;
        if (alive.team !== first.team) severalTeams = true;
        if (alive.team === this.player.team) ally ||= alive;
        if (ally && severalTeams) break;
      }
      if (!severalTeams) this.finish(Boolean(ally), ally ? 'La tua squadra controlla l’isola' : 'Ultima squadra in campo');
      else if (!ally && !this.watching) this.finish(false, 'La tua squadra è stata eliminata');
      else if (!this.player.alive && !this.spec?.alive) this.spec = ally || first;
    }
    const f = this.focus(),
      z = (f.state === 'bus' ? .59 : f.state === 'glide' ? .70 : (input.precise || controllerState.precise) ? 1.19 : 1.04) * (innerWidth < 600 ? .80 : 1) * input.zoom;
    this.cam.zoom += (z - this.cam.zoom) * (1 - Math.exp(-dt * 3));
    this.cam.x += (f.x - this.cam.x) * (1 - Math.exp(-dt * 9));
    this.cam.y += (f.y - this.cam.y) * (1 - Math.exp(-dt * 9));
  }
}

