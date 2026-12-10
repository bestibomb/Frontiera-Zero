const REPLAY_KEY = 'frontiera-zero.replays.v1';
const REPLAY_PERIOD = .25;
const replayLimit = () => Math.floor(profile.status.replayBudget * 1024 * 1024 / 2);
const replayByteSize = item => JSON.stringify(item).length;
const encodeAngle = angle => Math.round(angle * 100);
const replayWeapons = ['', ...Object.keys(WEAPONS)];
const replayVehicles = Object.keys(VEHN);

function replayArchive() {
  try {
    const raw = profile.storage?.getItem(REPLAY_KEY);
    if (!raw || raw.length > 1.6 * 1024 * 1024) return [];
    const items = JSON.parse(raw);
    return items.filter(item => item?.format === 'frontiera-zero-replay' && item.version === 1 &&
      typeof item.id === 'string' && Object.hasOwn(MOD, item.mode) && Array.isArray(item.actors) &&
      item.actors.length && item.actors.every(a => Array.isArray(a) && typeof a[0] === 'string') &&
      Array.isArray(item.events) && item.events.every(e => Array.isArray(e) && Number.isFinite(e[0]) && typeof e[2] === 'string') &&
      Array.isArray(item.frames) && item.frames.length > 1 && item.frames.every((f, index) =>
        Array.isArray(f) && Number.isFinite(f[0]) && (!index || f[0] > item.frames[index - 1][0]) &&
        Array.isArray(f[1]) && f[1].length === item.actors.length && Array.isArray(f[2]) && Array.isArray(f[3]) &&
        Array.isArray(f[4]) && f[4].length === 3 && f[4].every(Number.isFinite))).slice(0, 12);
  } catch { return []; }
}

function persistReplays(items) {
  while (items.length && (items.length > 12 || replayByteSize(items) > replayLimit())) items.pop();
  try {
    profile.storage.setItem(REPLAY_KEY, JSON.stringify(items));
    return true;
  } catch {
    // The browser may share its quota with the profile and map archives.
    while (items.length > 1) {
      items.pop();
      try {
        profile.storage.setItem(REPLAY_KEY, JSON.stringify(items));
        return true;
      } catch { /* Try with one fewer old replay. */ }
    }
    toast('Spazio insufficiente per salvare il replay');
    return false;
  }
}

class MatchRecorder {
  constructor(game, budget) {
    this.budget = budget;
    this.sampleAt = 0;
    this.size = 0;
    this.head = 0;
    this.sealed = false;
    this.replay = {
      format: 'frontiera-zero-replay', version: 1,
      id: Date.now().toString(36) + '-' + Math.floor(performance.now()).toString(36),
      date: new Date().toISOString(), mode: game.mode, sandbox: game.sandbox,
      map: game.customMap, mapRevision: 2, actors: game.actors.map(a => [a.name, a.color, a.team, a.glider, a.bag]),
      frames: [], events: []
    };
    this.size = replayByteSize(this.replay);
    this.event(game, 'start', 'Schieramento');
    this.sample(game);
  }
  event(game, type, text, actor = null, source = null) {
    if (this.sealed) return;
    const event = [Math.round(game.time * 1000), type, text, actor, source], events = this.replay.events;
    events.push(event);
    this.size += replayByteSize(event) + 1;
    if (events.length > 320) this.size -= replayByteSize(events.shift()) + 1;
  }
  sample(game, force = false) {
    if (this.sealed || !force && game.time + 1e-6 < this.sampleAt) return;
    const time = Math.round(game.time * 1000);
    if (this.replay.frames.at(-1)?.[0] === time) return;
    this.sampleAt = game.time + REPLAY_PERIOD;
    const actors = game.actors.map(a => a.alive ? [
      Math.round(a.x), Math.round(a.y), encodeAngle(a.angle),
      (a.state === 'bus' ? 1 : a.state === 'glide' ? 2 : 0) |
        (a.vehicle ? 4 : 0) | (a.down ? 8 : 0) | (a.crouch ? 16 : 0) | (a.walk ? 32 : 0),
      replayWeapons.indexOf(a.weapon), Math.round(a.height * 10), a.layer || ''
    ] : null);
    const vehicles = game.vehicles.flatMap(v => v.hp > 0 ? [[
      Math.round(v.x), Math.round(v.y), encodeAngle(v.angle), replayVehicles.indexOf(v.kind)
    ]] : []);
    const builds = game.builds.filter(s => s.hp > 0).slice(-180).map(s => [
      s.x, s.y, PARTS.indexOf(s.kind), MATERIAL.indexOf(s.mat), s.rot, s.edit, Math.round(s.hp / s.maxHp * 100)
    ]);
    const ring = [Math.round(game.storm.x), Math.round(game.storm.y), Math.round(game.storm.r)];
    const frame = [time, actors, vehicles, builds, ring];
    const frames = this.replay.frames;
    frames.push(frame);
    this.size += replayByteSize(frame) + 1;
    while (this.size > this.budget && this.head < frames.length - 1) {
      this.size -= replayByteSize(frames[this.head]) + 1;
      frames[this.head++] = null;
    }
    if (this.head >= 60) {
      frames.splice(0, this.head);
      this.head = 0;
    }
  }
  finish(game, completed) {
    if (this.sealed) return;
    this.sample(game, true);
    this.event(game, 'end', completed ? game.result.reason : 'Partita abbandonata');
    this.sealed = true;
    const frames = this.replay.frames.slice(this.head);
    if (frames.length < 2) return;
    this.replay.frames = frames;
    this.replay.events = this.replay.events.filter(e => e[0] >= frames[0][0]);
    persistReplays([this.replay, ...replayArchive()]);
  }
}

let replayPlayer = null;
document.addEventListener('visibilitychange', () => {
  if (replayPlayer) replayPlayer.lastStamp = 0;
});

function stopReplay() {
  if (replayPlayer) cancelAnimationFrame(replayPlayer.raf);
  replayPlayer = null;
}

function openReplays() {
  if (game) return;
  stopReplay();
  const items = replayArchive();
  dialog('replays', 'Replay',
    (items.length ? items.map((item, index) => {
      const first = item.frames[0][0], last = item.frames.at(-1)[0];
      return '<div class="box replay-record"><div><strong>' + escapeHtml(MOD[item.mode][1]) + '</strong> · ' +
        escapeHtml(new Date(item.date).toLocaleString('it-IT')) + ' · ' + timeText((last - first) / 1000) +
        (first > 0 ? ' · Segmento finale' : '') + '</div><div class="row replay-toolbar">' +
        button('replay-watch-' + index, 'Riproduci', 'act hot') + button('replay-export-' + index, 'Esporta') +
        button('replay-delete-' + index, 'Elimina') + '</div></div>';
    }).join('') : '<p class="soft">Le registrazioni delle partite compariranno qui.</p>') +
    '<p class="soft">Budget locale ' + profile.status.replayBudget + ' MiB. L’archivio sostituisce le registrazioni più vecchie quando raggiunge il limite.</p>',
    'ARCHIVIO PARTITE', true);
}

function showReplay(item) {
  if (game) return;
  stopReplay();
  const island = new Island(731, item.map ? decodeCustomMap(item.map) : null, item.mapRevision !== 2);
  const props = new SpatialGrid(256);
  for (const o of island.props) props.put(o);
  const start = item.frames[0][0], end = item.frames.at(-1)[0];
  const initial = item.frames[0][1].find(Boolean) || [MAP_SIZE / 2, MAP_SIZE / 2];
  const player = replayPlayer = {item, island, props, position: start, start, end,
    playing: false, speed: 1, follow: 0, x: initial[0], y: initial[1], zoom: .8,
    lastStamp: 0, raf: 0, objects: new Set()};
  dialog('replay-player', 'Riproduzione replay',
    '<canvas id="replay-canvas" class="replay-canvas" width="960" height="540" aria-label="Riproduzione della partita"></canvas>' +
    '<label class="setting">Timeline <input id="replay-time" type="range" min="' + start + '" max="' + end +
      '" step="1" value="' + start + '"><output id="replay-clock"></output></label>' +
    '<div class="row replay-toolbar">' + button('replay-toggle', 'Riproduci', 'act hot') +
    '<label>Velocità <select id="replay-speed">' + [.25, .5, 1, 2, 4].map(v => '<option' + (v === 1 ? ' selected' : '') +
      '>' + v + '</option>').join('') + '</select></label>' +
    '<label>Visuale <select id="replay-camera"><option value="-1">Libera</option>' +
      item.actors.map((a, i) => '<option value="' + i + '"' + (i === 0 ? ' selected' : '') + '>' +
        (i === 0 ? 'Giocatore' : 'Bot · ' + escapeHtml(a[0])) + '</option>').join('') + '</select></label>' +
    '<label>Zoom <input id="replay-zoom" type="range" min=".05" max="2" step=".05" value=".8"></label>' +
    button('replays', 'Torna all’archivio') + '</div>' +
    '<label class="setting">Evento <select id="replay-events"><option value="">Vai a un evento</option>' +
      item.events.map(e => '<option value="' + e[0] + '">' + timeText(e[0] / 1000) + ' · ' + escapeHtml(e[2]) + '</option>').join('') +
      '</select></label><p class="soft" id="replay-event"></p>', 'ARCHIVIO PARTITE', true);
  const canvas = $('replay-canvas');
  let drag = null;
  canvas.onpointerdown = e => {
    if (player.follow !== -1) return;
    drag = {x: e.clientX, y: e.clientY};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => {
    if (!drag) return;
    const scale = canvas.width / canvas.getBoundingClientRect().width / player.zoom;
    player.x = clamp(player.x - (e.clientX - drag.x) * scale, 0, player.island.size);
    player.y = clamp(player.y - (e.clientY - drag.y) * scale, 0, player.island.size);
    drag = {x: e.clientX, y: e.clientY};
    drawReplay(player);
  };
  canvas.onlostpointercapture = () => { drag = null; };
  $('replay-time').oninput = e => { player.position = +e.target.value; drawReplay(player); };
  $('replay-events').onchange = e => {
    if (e.target.value === '') return;
    player.position = +e.target.value;
    drawReplay(player);
  };
  $('replay-speed').onchange = e => { player.speed = +e.target.value; };
  $('replay-camera').onchange = e => { player.follow = +e.target.value; drawReplay(player); };
  $('replay-zoom').oninput = e => { player.zoom = +e.target.value; drawReplay(player); };
  drawReplay(player);
}

function replayFrameIndex(frames, position) {
  let lo = 0, hi = frames.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (frames[mid][0] <= position) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function drawReplay(p) {
  const c = $('replay-canvas').getContext('2d'), {width, height} = c.canvas, {frames, actors, events} = p.item;
  const index = replayFrameIndex(frames, p.position);
  const [stamp, states, vehicles, builds, storm] = frames[index];
  const next = frames[index + 1];
  const fraction = next ? clamp((p.position - stamp) / (next[0] - stamp), 0, 1) : 0;
  const at = id => {
    const a = states[id], b = next?.[1][id];
    if (!a || !b || (a[3] & 7) !== (b[3] & 7) || a[6] !== b[6] || Math.hypot(a[0] - b[0], a[1] - b[1]) > 200) return a;
    return [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction, ...a.slice(2)];
  };
  const tracked = p.follow >= 0 ? at(p.follow) : null;
  if (tracked) [p.x, p.y] = tracked;
  const view = {x: p.x - width / (2 * p.zoom), y: p.y - height / (2 * p.zoom), w: width / p.zoom, h: height / p.zoom};
  const seen = (x, y) => x > view.x - 100 && y > view.y - 100 && x < view.x + view.w + 100 && y < view.y + view.h + 100;
  const t = p.position / 1000, animationTime = visualTime(t);
  c.setTransform(p.zoom, 0, 0, p.zoom, -view.x * p.zoom, -view.y * p.zoom);
  const layer = tracked?.[6] || '';
  const room = p.island.layers?.get(layer);
  if (room) drawFrontierRoom(c, room, view);
  else {
    p.island.drawGround(c, view);
    drawNeoWater(c, p.island, view, animationTime, profile.status);
    p.island.drawBuildings(c, view, {x: p.x, y: p.y});
    drawFrontierScenery(c, p.island, o => seen(o.x, o.y), animationTime, profile.status);
  }
  for (const o of p.props.nearRect(view.x - 100, view.y - 100, view.x + view.w + 100, view.y + view.h + 100, p.objects)) {
    if ((o.layer || '') === layer && seen(o.x, o.y) && (!o.decorative || o.decorationRank < profile.status.decoration) &&
        !drawFrontierDevice(c, o, animationTime)) Art.prop(c, o, animationTime);
  }
  for (const [x, y, kind, mat, rot, edit, hp] of builds) {
    if (!room && seen(x, y)) Art.build(c, {x, y, kind: PARTS[kind], mat: MATERIAL[mat], rot, edit, hp, maxHp: 100});
  }
  for (const [x, y, angle, kind] of vehicles) if (!room && seen(x, y)) Art.vehicle(c, {x, y, angle: angle / 100, kind: replayVehicles[kind]}, animationTime);
  if (!room && !p.item.sandbox && t < 18) {
    Art.bus(c, 3160 + Math.min(1, t / 16) * 9320, 9120 - Math.min(1, t / 16) * 4560, -.45, t);
  }
  for (let id = 0; id < states.length; id++) {
    const a = at(id);
    if (!a || a[3] & 5 || (a[6] || '') !== layer || !seen(a[0], a[1])) continue;
    const [x, y, angle, status, weapon, lift] = a, [name, color, team, glider, bag] = actors[id];
    const actor = {x, y: y - lift * .5, angle: angle / 100, name, color, glider, bag, weapon: replayWeapons[weapon],
      walk: !!(status & 32), crouch: !!(status & 16), down: !!(status & 8)};
    Art.actor(c, actor, animationTime, {player: id === 0, ally: team === actors[0][2]});
    if (status & 2) Art.glider(c, actor, animationTime);
    if (p.zoom >= .4) txt(c, name, actor.x, actor.y - 23);
  }
  if (!p.item.sandbox) dot(c, storm[0], storm[1], storm[2], null, '#ba97eb', 4 / p.zoom);
  c.resetTransform();
  $('replay-time').value = p.position;
  $('replay-clock').textContent = timeText(t) + ' / ' + timeText(p.end / 1000);
  const event = events.findLast(e => e[0] <= p.position);
  $('replay-event').textContent = tracked || p.follow < 0
    ? (event?.[2] || '') : actors[p.follow][0] + ' fuori campo · ' + (event?.[2] || '');
}

function runReplay(stamp) {
  const p = replayPlayer;
  if (!p || !p.playing) return;
  if (p.lastStamp && !document.hidden) p.position = Math.min(p.end, p.position + Math.min(100, stamp - p.lastStamp) * p.speed);
  p.lastStamp = stamp;
  drawReplay(p);
  if (p.position >= p.end) {
    p.playing = false;
    $('dbody').querySelector('[data-action=replay-toggle]').textContent = 'Riproduci';
  } else p.raf = requestAnimationFrame(runReplay);
}

function replayAction(command) {
  if (command === 'replays') { openReplays(); return true; }
  if (command === 'replay-toggle' && replayPlayer) {
    const p = replayPlayer;
    p.playing = !p.playing;
    if (p.playing) {
      if (p.position >= p.end) p.position = p.start;
      p.lastStamp = 0;
      p.raf = requestAnimationFrame(runReplay);
    } else cancelAnimationFrame(p.raf);
    $('dbody').querySelector('[data-action=replay-toggle]').textContent = p.playing ? 'Pausa' : 'Riproduci';
    return true;
  }
  const action = /^replay-(watch|export|delete)-(\d+)$/.exec(command);
  if (action && dialogView === 'replays') {
    const [, op, index] = action, items = replayArchive(), item = items[index];
    if (!item) return true;
    if (op === 'watch') {
      try { showReplay(item); } catch { toast('Replay danneggiato'); openReplays(); }
    } else if (op === 'export') downloadJson('frontiera-zero-replay-' + item.id + '.json', JSON.stringify(item));
    else if (confirm('Eliminare questa registrazione?')) {
      items.splice(Number(index), 1);
      persistReplays(items);
      openReplays();
    }
    return true;
  }
  return false;
}
