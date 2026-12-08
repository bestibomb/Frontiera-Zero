// Operazioni di Kairon. Match time drives every deadline and capture.
const KAIRON_TYPES = [
  { id: 'bounty', name: 'Taglia', icon: '⊕', time: 95, xp: 95, gold: 55 },
  { id: 'recon', name: 'Ricognizione', icon: '◎', time: 65, xp: 65, gold: 35 },
  { id: 'cargo', name: 'Recupero', icon: '▣', time: 70, xp: 75, gold: 40 },
  { id: 'defense', name: 'Resistenza', icon: '⬡', time: 85, xp: 105, gold: 55 },
  { id: 'treasure', name: 'Caccia al tesoro', icon: '◇', time: 105, xp: 90, gold: 45 }
];
const KAIRON_RADIUS = 88;
const KAIRON_USE = 62;
const KAIRON_COLOR = '#ffd083';

class KaironOperations {
  constructor(match) {
    this.match = match;
    this.enabled = !match.sandbox && match.mode !== 'custom';
    this.active = new Map();
    this.targets = new Map();
    this.terminals = [];
    this.patrols = new Map();
    this.notice = null;
    this.xp = 0;
    this.nextCheck = 0;
    this.nextPatrol = 0;
    this.playerSuccesses = 0;
    if (!this.enabled) return;
    const { island } = match;
    for (const [i, poi] of island.pois.entries()) {
      const point = this.site(poi, 115, 290, 0, i);
      if (point) this.terminals.push({ ...point, type: i % KAIRON_TYPES.length });
    }
    for (const npc of island.props.filter(p => p.kind === 'npc')) {
      const point = this.site(npc, 0, 100, 0, this.terminals.length);
      if (point) this.terminals.push({ ...point, type: npc.x < island.size / 2 ? 0 : 1, npc: true });
    }
  }

  valid(point, margin = 30, seconds = 0) {
    const { storm, island } = this.match;
    if (storm.closed || !island.free(point.x, point.y) || island.isMountain(point.x, point.y) ||
        this.match.blocked(point.x, point.y, 17, 0)) return false;
    const travel = seconds * storm.speed - (storm.closing ? 0 : storm.clock);
    const fraction = storm.closing
      ? clamp(1 - (storm.clock - seconds * storm.speed) / storm.duration, 0, 1)
      : clamp(travel / storm.duration, 0, 1);
    const future = {
      x: storm.from.x + (storm.to.x - storm.from.x) * fraction,
      y: storm.from.y + (storm.to.y - storm.from.y) * fraction,
      r: storm.from.r + (storm.to.r - storm.from.r) * fraction
    };
    return dist(point, storm) + margin < storm.r && dist(point, future) + margin < future.r;
  }

  site(origin, minimum, maximum, forecast, seed, margin = 52) {
    const { island } = this.match;
    for (let i = 0; i < 36; i++) {
      const angle = seed + i * 2.39996323;
      const radius = minimum + (maximum - minimum) * ((i * 13 % 36) / 35);
      const point = { x: origin.x + Math.cos(angle) * radius, y: origin.y + Math.sin(angle) * radius };
      if (!this.valid(point, margin, forecast)) continue;
      // Require two clear ground approaches so markers stay out of enclosed scenery.
      let exits = 0;
      for (let direction = 0; direction < 8; direction++) {
        const heading = direction * tau / 8;
        if ([24, 48, 72].every(d => {
          const x = point.x + Math.cos(heading) * d, y = point.y + Math.sin(heading) * d;
          return !island.water(x, y) && !this.match.blocked(x, y, 12, 0);
        })) exits++;
      }
      if (exits >= 2 && this.terminals.every(other => dist(other, point) > 85)) return point;
    }
    return null;
  }

  ready(a) {
    return !a?.layer && a.alive && !a.down && a.state === 'ground' && !a.vehicle && a.task?.kind !== 'zip';
  }

  offer(terminal) {
    return this.enabled && !this.match.ended && !terminal.used && !this.match.storm.outside(terminal);
  }

  interaction(a) {
    if (!this.enabled || !this.ready(a)) return null;
    const op = this.active.get(a.team);
    if (op && this.pickupReady(op, a)) {
      return { kind: 'contract-objective', o: op.point, label: op.type.id === 'cargo' ? 'Recupera il carico classificato' : 'Apri la cassa nascosta' };
    }
    if (op) return null;
    const terminal = this.match.closest(this.terminals, a, KAIRON_USE, t => this.offer(t));
    return terminal && { kind: 'contract-terminal', o: terminal, label: (terminal.npc ? 'Ricognitore · ' : 'Accetta · ') + KAIRON_TYPES[terminal.type].name };
  }

  start(a, terminal) {
    const g = this.match;
    if (!this.ready(a) || !this.terminals.includes(terminal) || !this.offer(terminal) ||
        g.storm.outside(a) || dist(a, terminal) >= KAIRON_USE || this.active.has(a.team)) return false;
    const isPlayerTeam = a.team === g.player.team;
    if ((!a.player && isPlayerTeam) || (isPlayerTeam && this.playerSuccesses >= 3) ||
        (!isPlayerTeam && this.active.size - Number(this.active.has(g.player.team)) >= 3)) {
      if (a.player) toast('Limite di tre operazioni completate per partita');
      return false;
    }
    const type = KAIRON_TYPES[terminal.type];
    const duration = Math.round(type.time + (1 - g.skill) * 20);
    const op = { team: a.team, owner: a, type, terminal, until: g.time + duration, duration, stage: 0, progress: 0, rivalProgress: 0 };
    if (type.id === 'bounty') {
      op.target = g.closest(g.agents.near(a.x, a.y, 1500), a, 1500,
        b => b.team !== a.team && this.ready(b) && !this.targets.has(b) && !g.storm.outside(b));
      if (!op.target) return this.unavailable(a);
    } else {
      const area = type.id === 'recon' || type.id === 'defense';
      const forecast = type.id === 'defense' ? 42 : 29;
      op.point = this.site(terminal, 180, 680, forecast, g.time, area ? KAIRON_RADIUS + 15 : 45);
      if (!op.point) return this.unavailable(a);
      if (type.id === 'defense' && !g.closest(g.agents.near(op.point.x, op.point.y, 1350), op.point, 1350,
        b => b.team !== a.team && this.ready(b) && !g.storm.outside(b))) return this.unavailable(a);
      if (type.id === 'treasure') {
        const first = this.site(op.point, 290, 420, forecast, g.time + 3);
        if (!first) return this.unavailable(a);
        const midpoint = { x: (first.x + op.point.x) / 2, y: (first.y + op.point.y) / 2 };
        const trail = this.site(midpoint, 0, 68, forecast, g.time + 1);
        if (!trail) return this.unavailable(a);
        op.clues = [first, trail];
      }
      op.goal = type.id === 'defense' ? Math.round(14 + g.skill * 10 + (g.teamSize - 1) * 2) : Math.round(6 + g.skill * 4);
    }
    terminal.used = true;
    this.active.set(a.team, op);
    if (op.target) this.targets.set(op.target, op);
    if (isPlayerTeam) {
      g.count('contractsStarted');
      this.notice = null;
      g.sound('contract-start');
    }
    return true;
  }

  unavailable(a) {
    if (a.player) toast('Nessun obiettivo sicuro disponibile per questo terminale');
    return false;
  }

  pickupReady(op, a) {
    return this.ready(a) && op.until > this.match.time && !this.match.storm.outside(a) &&
      (op.type.id === 'cargo' || op.type.id === 'treasure' && op.stage === 2) &&
      dist(a, op.point) < KAIRON_USE && this.valid(op.point);
  }

  collect(a, point) {
    const op = this.active.get(a.team);
    if (op?.point === point && this.pickupReady(op, a)) this.resolve(op, true, '');
  }

  eliminate(target, source) {
    const op = this.targets.get(target);
    if (!op) return;
    const win = source?.team === op.team && this.match.time < op.until && !this.match.storm.outside(target);
    this.resolve(op, win, win ? '' : 'Bersaglio perduto');
  }

  resolve(op, success, reason) {
    if (this.active.get(op.team) !== op) return;
    const g = this.match;
    this.active.delete(op.team);
    if (op.target) this.targets.delete(op.target);
    const playerTeam = op.team === g.player.team;
    if (success) {
      const teammate = g.actors.find(a => a.team === op.team && this.ready(a)) ||
        g.actors.find(a => a.team === op.team && a.alive && !a.down);
      const receiver = playerTeam ? g.player : teammate;
      const field = receiver?.alive && !receiver.down ? receiver : teammate;
      if (receiver) receiver.gold += op.type.gold;
      if (field) {
        const weapon = field.inv.make(op.type.id === 'treasure' ? 'nova' : op.type.id === 'cargo' ? 'shotgun' : 'rifle',
          op.type.id === 'treasure' ? 5 : op.type.id === 'defense' ? 3 : 2);
        // Keep rewards usable with a full inventory and use existing loot rules.
        field.inv.ammo.medium += 36;
        field.inv.ammo[WEAPONS[weapon.id].ammo] += 12;
        if (!field.inv.take(weapon).ok) g.drop(field.x, field.y, weapon);
        g.burst(field, '#87e7b5', 12);
      }
    }
    if (!playerTeam) return;
    if (success) {
      this.playerSuccesses++;
      this.xp += op.type.xp;
      g.count('contractsCompleted');
      g.count('operation_' + op.type.id);
    } else g.count('contractsFailed');
    this.notice = {
      success,
      title: (success ? 'Operazione completata · ' : 'Operazione fallita · ') + op.type.name,
      detail: success ? '+' + op.type.gold + ' monete · +' + op.type.xp + ' PE · equipaggiamento e munizioni' : reason,
      until: g.time + 6
    };
    if (!success) g.burst(this.ready(g.player) ? g.player : op.terminal, '#ff997f', 8);
    g.sound(success ? 'reward' : 'contract-fail');
  }

  end(reason) {
    for (const op of this.active.values()) this.resolve(op, false, reason);
  }

  waypoint(op) {
    return op.target || op.clues?.[op.stage] || op.point;
  }

  tick(dt) {
    if (!this.enabled) return;
    const g = this.match;
    const check = g.time >= this.nextCheck;
    if (check) this.nextCheck = g.time + .4;
    for (const op of this.active.values()) {
      if (g.time >= op.until) {
        this.resolve(op, false, 'Tempo scaduto');
        continue;
      }
      if (check && !g.actors.some(a => a.alive && a.team === op.team && !a.down)) {
        this.resolve(op, false, 'Squadra fuori combattimento');
        continue;
      }
      if (op.target) {
        if (g.storm.outside(op.target)) op.outsideSince ??= g.time;
        else op.outsideSince = null;
        if (op.outsideSince != null && g.time - op.outsideSince >= 10) this.resolve(op, false, 'Bersaglio oltre la tempesta');
        continue;
      }
      const point = this.waypoint(op);
      if (check && (!this.valid(op.point, op.type.id === 'defense' || op.type.id === 'recon' ? KAIRON_RADIUS : 30) ||
          op.clues?.slice(op.stage).some(clue => !this.valid(clue)))) {
        this.resolve(op, false, 'Obiettivo irraggiungibile · zona chiusa');
        continue;
      }
      const area = op.type.id === 'defense' || op.type.id === 'recon';
      const radius = area ? KAIRON_RADIUS : op.clues && op.stage < 2 ? 72 : KAIRON_USE;
      let ally = null, rival = null;
      for (const a of g.agents.near(point.x, point.y, radius + 16)) {
        if (!this.ready(a) || dist(a, point) >= radius || g.storm.outside(a)) continue;
        if (a.team === op.team) {
          if (!ally || a.player) ally = a;
        }
        else rival = a;
      }
      if (area) {
        op.contested = Boolean(rival && ally);
        if (rival && !ally) {
          if (op.rivalTeam !== rival.team) op.rivalProgress = 0;
          op.rivalTeam = rival.team;
          op.rivalProgress += dt;
          if (op.rivalProgress >= (op.type.id === 'defense' ? 8 : op.goal)) {
            this.intercept(op, rival, 'Zona conquistata da una squadra rivale');
          }
        } else if (!rival) {
          op.rivalProgress = Math.max(0, op.rivalProgress - dt);
          if (ally) {
            op.progress += dt;
            if (op.progress >= op.goal) this.resolve(op, true, '');
          }
        }
      } else if (op.clues && op.stage < 2) {
        if (ally) {
          op.stage++;
          if (op.team === g.player.team) g.sound('contract-start');
        }
      } else if (ally && !ally.player && this.pickupReady(op, ally)) {
        this.collect(ally, point);
      } else if (rival && !rival.player && op.type.id === 'cargo' && !ally) {
        // Rivals must stay at the package long enough to secure it.
        if (op.rivalTeam !== rival.team) op.rivalProgress = 0;
        op.rivalTeam = rival.team;
        op.rivalProgress += dt;
        if (op.rivalProgress >= 5) this.intercept(op, rival, 'Carico intercettato da una squadra rivale');
      } else op.rivalProgress = Math.max(0, op.rivalProgress - dt);
    }
    if (g.time >= this.nextPatrol) {
      this.nextPatrol = g.time + 2;
      this.assignPatrols();
    }
  }

  intercept(op, rival, reason) {
    if (this.active.get(op.team) !== op) return;
    if (rival.team !== this.match.player.team) {
      rival.gold += 12;
      rival.inv.ammo.medium += 18;
    }
    this.resolve(op, false, reason);
  }

  assignPatrols() {
    this.patrols.clear();
    const g = this.match;
    for (const op of this.active.values()) {
      if (!['recon', 'defense', 'cargo'].includes(op.type.id)) continue;
      const point = op.point;
      const range = op.type.id === 'defense' ? 1350 : 780;
      const patrol = [...g.agents.near(point.x, point.y, range)].filter(a => !a.player && this.ready(a) &&
        a.team !== op.team && a.team !== g.player.team && !this.active.has(a.team) && !this.patrols.has(a) &&
        dist(a, point) < range && !g.storm.outside(a));
      patrol.sort((a, b) => dist(a, point) - dist(b, point));
      const count = op.type.id === 'defense' ? Math.round(1 + g.skill + g.teamSize / 2) : 1;
      for (const a of patrol.slice(0, count)) this.patrols.set(a, op);
    }
  }

  botGoal(a) {
    if (!this.enabled || !a.alive || a.down || a.state !== 'ground') return null;
    const g = this.match;
    const op = this.active.get(a.team);
    if (op) return this.waypoint(op);
    const patrol = this.patrols.get(a);
    if (patrol && this.active.get(patrol.team) === patrol) return patrol.point;
    if (a.vehicle || a.team === g.player.team || a.id % g.teamSize !== 0 || a.operationRetry > g.time) return null;
    const available = t => this.offer(t) && dist(t, g.player) > 220;
    const terminal = a.operationTerminal && available(a.operationTerminal) ? a.operationTerminal :
      g.closest(this.terminals, a, 350, available);
    if (terminal && dist(a, terminal) >= KAIRON_USE) {
      a.operationTerminal = terminal;
      return terminal;
    }
    a.operationTerminal = null;
    a.operationRetry = g.time + 5;
    if (terminal && this.start(a, terminal)) return this.waypoint(this.active.get(a.team));
    return null;
  }

  protects(point) {
    for (const terminal of this.terminals) if (!terminal.used && dist(terminal, point) < 90) return true;
    for (const op of this.active.values()) {
      if (op.point && dist(op.point, point) < 94) return true;
      if (op.clues?.slice(op.stage).some(clue => dist(clue, point) < 90)) return true;
    }
    return false;
  }

  drawMap(ctx, xScale, yScale, zoom) {
    const op = this.active.get(this.match.player.team);
    for (const terminal of this.terminals) {
      if (this.offer(terminal)) this.mapIcon(ctx, terminal, '!', xScale, yScale, zoom);
    }
    if (!op) return;
    const point = this.waypoint(op);
    if (op.clues && op.stage === 2) return; // The final clue uses a bearing, not a pin.
    this.mapIcon(ctx, point, op.type.icon, xScale, yScale, zoom, true,
      op.clues ? 72 : ['recon', 'defense'].includes(op.type.id) ? KAIRON_RADIUS : 0);
  }

  mapIcon(ctx, point, icon, xScale, yScale, zoom, active = false, radius = 0) {
    ctx.save();
    ctx.translate(point.x * xScale, point.y * yScale);
    if (radius) dot(ctx, 0, 0, radius * xScale, '#ffd08329', KAIRON_COLOR, 1 / zoom);
    ctx.scale(1 / zoom, 1 / zoom);
    dot(ctx, 0, 0, active ? 9 : 6, '#171d23', KAIRON_COLOR, 1.4);
    txt(ctx, icon, 0, 0, KAIRON_COLOR, active ? 14 : 11);
    ctx.restore();
  }

  drawWorld(ctx, seen) {
    const g = this.match;
    for (const terminal of this.terminals) if (seen(terminal) && this.offer(terminal)) {
      dot(ctx, terminal.x, terminal.y, 14, '#17232b', KAIRON_COLOR, 2);
      txt(ctx, '!', terminal.x, terminal.y, KAIRON_COLOR, 16);
    }
    const op = this.active.get(g.player.team);
    if (!op) return;
    const p = this.waypoint(op);
    if (!seen(p, KAIRON_RADIUS)) return;
    if (op.clues && op.stage === 2 && dist(g.player, p) > 115) return;
    const zone = ['recon', 'defense'].includes(op.type.id);
    if (zone) dot(ctx, p.x, p.y, KAIRON_RADIUS, '#ffd08320', KAIRON_COLOR, 2);
    dot(ctx, p.x, p.y, 15 + Math.sin(g.time * 4) * 3, '#202832', KAIRON_COLOR, 2);
    txt(ctx, op.type.icon, p.x, p.y, KAIRON_COLOR, 18);
  }

  hud() {
    const g = this.match, panel = $('contract-tracker');
    const op = this.active.get(g.player.team);
    const notice = this.notice?.until > g.time ? this.notice : null;
    panel.hidden = !op && !notice;
    if (panel.hidden) return;
    let title, detail, status, progress;
    if (op) {
      const point = this.waypoint(op);
      const distance = Math.round(dist(g.player, point));
      const angle = Math.atan2(point.y - g.player.y, point.x - g.player.x);
      const direction = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'][(Math.round(angle / (Math.PI / 4)) + 8) % 8];
      title = op.type.icon + ' ' + op.type.name;
      detail = {
        bounty: 'Elimina ' + op.target?.name,
        recon: 'Presidia la zona di ricognizione',
        defense: 'Difendi il perimetro dagli avversari',
        cargo: 'Raggiungi e recupera il carico',
        treasure: ['Raggiungi il settore segnalato', 'Segui il secondo indizio', 'Cerca la cassa verso ' + direction][op.stage]
      }[op.type.id];
      status = timeText(Math.ceil(op.until - g.time)) + ' · ' +
        (op.clues && op.stage === 2 ? (distance <= 115 ? 'Segnale forte · entro 115 m' : 'Segnale debole · oltre 115 m') : distance + ' m');
      if (op.target) status += ' · ' + (op.target.down ? 'bersaglio a terra' : '0/1 eliminazioni');
      if (op.type.id === 'cargo') status += ' · 0/1 carichi';
      if (op.clues) status += ' · indizio ' + (op.stage + 1) + '/3';
      if (op.contested) status += ' · contesa';
      else if (op.rivalProgress >= .5) status += ' · rivali sul posto';
      if (op.type.id === 'defense' || op.type.id === 'recon') status += ' · ' + Math.floor(op.progress) + '/' + op.goal + ' s';
      progress = op.target || op.type.id === 'cargo' ? 0 : op.clues ? (op.stage + 1) / 4 : op.progress / op.goal;
    } else {
      ({ title, detail } = notice);
      status = '';
      progress = Number(notice.success);
    }
    panel.dataset.state = op ? 'active' : notice.success ? 'success' : 'failure';
    $('contract-title').textContent = title;
    $('contract-detail').textContent = detail;
    $('contract-status').textContent = status;
    $('contract-progress').value = progress;
  }
}
