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
  return profile.status.touch === 'Attivi' || profile.status.touch === 'Auto' && activeInput !== 'controller' &&
    (activeInput === 'touch' || matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && innerWidth < 950);
}
function sizeScreen() {
  const settings = profile.status;
  const dpr = Math.min(devicePixelRatio || 1, settings.resolution) * autoRes * (settings.power ? .75 : 1),
    w = Math.max(1, Math.round(innerWidth * dpr)),
    h = Math.max(1, Math.round(innerHeight * dpr));
  if (screenCanvas.width !== w || screenCanvas.height !== h) {
    screenCanvas.width = w;
    screenCanvas.height = h;
  }
  return w / innerWidth;
}
function drawRoomMap(c, room, g, left, top, width, height) {
  const scale = Math.min(width / (room.w + 60), height / (room.h + 56));
  c.save();
  c.beginPath();
  c.rect(left, top, width, height);
  c.clip();
  c.translate(left + (width - room.w * scale) / 2, top + (height - room.h * scale) / 2);
  c.scale(scale, scale);
  c.translate(-room.x, -room.y);
  drawFrontierRoom(c, room, {x: room.x - width / scale, y: room.y - height / scale, w: 3 * width / scale, h: 3 * height / scale}, true);
  for (const o of g.island.links) if (o.layer === room.id && (!o.hidden || g.discovered?.has(o))) dot(c, o.x, o.y, 13, '#8de8d9', '#1d333e', 4);
  if (!g.sandbox) dot(c, g.storm.x, g.storm.y, g.storm.r, null, '#d7afff', 6);
  for (const a of g.actors) if (a.alive && a.team === g.player.team && a.layer === room.id) dot(c, a.x, a.y, 12, a.player ? '#fff' : '#87dfff', '#193946', 4);
  const f = g.focus();
  dot(c, f.x, f.y, 14, '#fff', '#224255', 5);
  c.restore();
  c.strokeStyle = '#9dded7';
  c.strokeRect(left + 1, top + 1, width - 2, height - 2);
  txt(c, room.name, left + width / 2, top + height - 10, '#fff', width < 220 ? 10 : 14);
}

function drawMap(c, island, g = null, labels = true, ping = null, view = null) {
  const w = c.canvas.width,
    h = c.canvas.height;
  c.fillStyle = '#15354b';
  c.fillRect(0, 0, w, h);
  const focus = g?.focus(), room = island.layers?.get(focus?.layer);
  if (room && !labels) {
    drawRoomMap(c, room, g, 0, 0, w, h);
    return;
  }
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
  if (labels) {
    const unit = island.size / 8;
    c.save();
    c.beginPath();
    for (let i = 1; i < 8; i++) {
      c.moveTo(unit * i * k, 0);
      c.lineTo(unit * i * k, h);
      c.moveTo(0, unit * i * ky);
      c.lineTo(w, unit * i * ky);
    }
    c.strokeStyle = '#c9f8f51b';
    c.lineWidth = .75 / (view?.zoom || 1);
    c.stroke();
    c.restore();
  }
  if (labels) for (const [index, p] of island.pois.entries()) {
    const zoom = view?.zoom || 1;
    const minor = index >= 9 && !p.major;
    if (minor && zoom < 1.6) continue;
    const size = Math.max(8, w / (minor ? 78 : 57)) / zoom;
    if (p.major) dot(c, p.x * k, p.y * ky + size * .82, 2.5 / zoom, '#83f0e2');
    txt(c, p.name, p.x * k, p.y * ky - size * .6, p.major ? '#aff8ef' : '#fff2d6', size);
  }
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
    g.operations.drawMap(c, k, ky, view?.zoom || 1);
    for (const o of g.discovered || []) if (o.hidden && !o.layer) dot(c, o.x * k, o.y * ky, 2.8 / (view?.zoom || 1), '#8de8d9', '#1d333e');
    const f = g.focus();
    c.save();
    c.translate(f.x * k, f.y * ky);
    c.rotate(f.angle);
    const markerScale = 1 / (view?.zoom || 1);
    c.scale(markerScale, markerScale);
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
  const orderPoint = g?.order && g.order.kind !== 'follow' && !g.order.point.layer && g.order.point;
  if (orderPoint) {
    const x = orderPoint.x * k, y = orderPoint.y * ky, r = 6 / (view?.zoom || 1);
    line(c, x - r, y, x + r, y, '#8de8d9', 2);
    line(c, x, y - r, x, y + r, '#8de8d9', 2);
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
  if (room) drawRoomMap(c, room, g, 7, h * .71 - 7, w * .41, h * .29);
}
const renderObjects = new Set();
const renderLoot = new Set();
function drawGame(g, interpolation = 0) {
  const dpr = sizeScreen(),
    w = innerWidth,
    h = innerHeight,
    z = g.cam.zoom,
    c = ctx,
    f = g.focus(),
    graphics = profile.status,
    room = g.island.layers.get(f.layer),
    t = g.time,
    animationTime = visualTime(t + interpolation, graphics),
    view = {
      x: g.cam.x - w / (2 * z),
      y: g.cam.y - h / (2 * z),
      w: w / z,
      h: h / z
    },
    seen = (o, extra = 50) => o.x > view.x - extra && o.x < view.x + view.w + extra && o.y > view.y - extra && o.y < view.y + view.h + extra;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(z, z);
  c.translate(-g.cam.x, -g.cam.y);
  if (room) drawFrontierRoom(c, room, view);
  else {
    g.island.drawGround(c, view);
    drawNeoWater(c, g.island, view, animationTime, graphics);
    g.island.drawBuildings(c, view, f);
    drawFrontierScenery(c, g.island, seen, animationTime, graphics);
  }
  for (const s of g.builds) if (sameLayer(s, f) && s.hp > 0 && s.kind !== 'wall' && seen(s)) Art.build(c, s);
  const visibleStatic = g.static.nearRect(view.x - 160, view.y - 160, view.x + view.w + 160, view.y + view.h + 160, renderObjects);
  for (const o of visibleStatic) {
    if (!sameLayer(f, o) || !o.kind || o.built || o.fixed || !Number.isFinite(o.r) || o.hp <= 0 || !seen(o) || o.fall > 0) continue;
    if (o.decorative && o.decorationRank >= graphics.decoration) continue;
    if (!o.decorative && (o.kind === 'tree' || o.kind === 'pine') && ((o.x * 17 + o.y * 31) % 100) < graphics.decoration) {
      Art.grass(c, o.x - o.r - 3, o.y + 9);
    }
    if (!drawFrontierDevice(c, o, animationTime)) Art.prop(c, o, animationTime);
    if (!motionReduced(graphics) && o.openedAt != null && t - o.openedAt < .35) {
      const age = (t - o.openedAt) / .35;
      c.globalAlpha = 1 - age;
      dot(c, o.x, o.y, o.r + age * 19, null, '#ffe4a0', 2);
      c.globalAlpha = 1;
    }
    if (o.detail === 'crystal') {
      g.island.fill(c, [[o.x - 9, o.y + 5], [o.x - 7, o.y - 15], [o.x + 2, o.y - 28], [o.x + 12, o.y - 16], [o.x + 13, o.y + 3]], o.accent);
      g.island.fill(c, [[o.x - 9, o.y + 5], [o.x + 2, o.y - 28], [o.x + 3, o.y - 4]], '#fff0ff7c');
      g.island.fill(c, [[o.x + 3, o.y - 4], [o.x + 12, o.y - 16], [o.x + 13, o.y + 3]], '#49305159');
    }
    if (o.detail === 'snow') g.island.oval(c, o.x - 2, o.y - o.r * .36, o.r * .44, o.r * .19, '#dfefea');
  }
  if (!room) g.operations.drawWorld(c, seen);
  const visibleLoot = g.goods.nearRect(view.x - 50, view.y - 50, view.x + view.w + 50, view.y + view.h + 50, renderLoot);
  for (const l of visibleLoot) if (sameLayer(f, l) && !l.used && seen(l)) Art.loot(c, l, animationTime);
  if (!room) for (const v of g.vehicles) if (v.hp > 0 && seen(v)) Art.vehicle(c, v, animationTime);
  for (const a of g.actors) {
    if (!a.alive || !sameLayer(f, a) || a.state === 'bus' || a.vehicle || !seen(a, 80)) continue;
    c.save();
    if (a.height) c.translate(0, -a.height * 5);
    if (a.climb) c.translate(0, -2 - Math.abs(Math.sin(animationTime * 9)) * 2);
    if (a.protect > .1) dot(c, a.x, a.y, 20, '#a5eff924', '#b7ffff99', 1);
    if (a.swim) dot(c, a.x, a.y + 3, 18, null, '#c8fff688', 1.4);
    const covered = a.crouch && !a.walk && g.closest(visibleStatic, a, 26, o => o.kind === 'bush' && o.hp > 0);
    if (covered) c.globalAlpha = .67;
    Art.actor(c, a, animationTime, {
      player: a.player,
      ally: a.team === g.player.team,
      shadow: graphics.shadows,
      flash: graphics.lighting && a.flashUntil > t
    });
    c.globalAlpha = 1;
    if (a.state === 'glide') Art.glider(c, a, animationTime);
    if (graphics.particles && !motionReduced(graphics) && a.outfit?.trail && (a.state === 'glide' || a.sprint && a.walk)) {
      const [color, accent] = a.outfit.trail.colors;
      const dx = Math.cos(a.angle), dy = Math.sin(a.angle);
      for (let i = 1; i < 7; i++) {
        const length = i * 7 + animationTime * 28 % 7;
        c.globalAlpha = (7 - i) / 9;
        dot(c, a.x - dx * length + Math.sin(i + animationTime * 9) * dy * 6,
          a.y - dy * length - Math.sin(i + animationTime * 9) * dx * 6, 4 - i / 2, i % 2 ? color : accent);
      }
      c.globalAlpha = 1;
    }
    if (a.boss || a.down || a.team === g.player.team && !a.player) txt(c, a.down ? '✚ ' + Math.ceil(a.down) : a.name, a.x, a.y - 24, a.boss ? '#ffd27b' : '#a7f1e8');
    if (a.task?.kind === 'heal') {
      const progress = 1 - a.task.t / a.task.total;
      dot(c, a.x, a.y, 19, null, '#75dbaf', 1);
      c.fillStyle = '#75dbaf';
      c.fillRect(a.x - 15, a.y - 25, 30 * progress, 3);
    }
    if (a.emote > 0) txt(c, a.outfit?.emote?.icon || '✦', a.x, a.y - 27, a.outfit?.emote?.colors[1] || '#ffd77d', 18);
    c.restore();
  }
  for (const s of g.builds) if (sameLayer(s, f) && s.hp > 0 && s.kind === 'wall' && seen(s)) Art.build(c, s);
  if (!room && g.time < 18 && !g.sandbox && seen(g.bus, 160)) Art.bus(c, g.bus.x, g.bus.y, g.bus.angle, animationTime);
  for (const b of g.shots.items) if (sameLayer(f, b) && seen(b)) {
    const tailX = b.x - b.vx * .012, tailY = b.y - b.vy * .012;
    line(c, b.x, b.y, tailX, tailY, '#3a233a99', b.blast ? 6 : 3.4);
    line(c, b.x, b.y, tailX, tailY, b.col, b.blast ? 3.5 : 1.8);
    if (graphics.lighting) dot(c, b.x, b.y, b.blast ? 2.5 : 1.3, '#fff0d3');
  }
  for (const p of g.fx.items) if (sameLayer(f, p) && seen(p)) {
    c.globalAlpha = Math.min(1, p.life * 5);
    if (p.text) txt(c, p.text, p.x, p.y, p.col, p.size);
    else if (!motionReduced(graphics)) line(c, p.x, p.y, p.x - p.vx * .028, p.y - p.vy * .028, p.col, p.size * .75);
  }
  c.globalAlpha = 1;
  if (!room && g.supply?.fall > 0 && seen(g.supply, 200)) {
    const o = g.supply,
      y = o.y - o.fall * 40;
    dot(c, o.x, o.y, 16, '#1117');
    Art.prop(c, {
      ...o,
      y
    }, animationTime);
    Art.glider(c, {
      x: o.x,
      y: y - 9,
      color: '#eaa849',
      angle: -Math.PI / 2
    }, animationTime);
  }
  if (!room && g.building && g.player.alive && g.player.state === 'ground') {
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
    if (graphics.lighting) dot(c, s.x, s.y, s.r, null, '#be8ed542', 18);
    dot(c, s.x, s.y, s.r, null, '#c6a9f3', 3.5);
    if (graphics.atmosphere && graphics.particles && s.r > 4) {
      c.save();
      c.setLineDash([6, 27]);
      c.lineDashOffset = -animationTime * 20 % 33;
      dot(c, s.x, s.y, s.r + 6, null, '#f4daff9a', 1.5);
      c.restore();
    }
  }
  if (!room && g.ping && seen(g.ping, 30)) {
    dot(c, g.ping.x, g.ping.y, 8, null, profile.status.marker, 2);
    line(c, g.ping.x, g.ping.y, g.ping.x, g.ping.y - 29, profile.status.marker, 2);
    dot(c, g.ping.x, g.ping.y - 28, 5, profile.status.marker);
  }
  drawDiagnostics(c, g, seen, visibleStatic);
  c.restore();
  const night = (1 - Math.cos(t / 45)) * .155;
  if (graphics.lighting && night > .004) {
    c.fillStyle = 'rgba(25,34,81,' + night + ')';
    c.fillRect(0, 0, w, h);
  }
  if (!room) drawNeoWeather(c, g, w, h, animationTime, graphics);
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
  if (activeInput === 'keyboard' && !touchMode() && input.hasMouse && g.player.alive && !g.ended) {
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
  AscentUI.screenLoading(c, g, w, h);
}
function drawNeoWeather(c, g, w, h, t, graphics) {
  if (!graphics.atmosphere || !graphics.particles || motionReduced(graphics)) return;
  const {x, y} = g.focus();
  const snow = y < 3000 && Math.abs(x - 10470) < 1670;
  const ash = y > 14100 && Math.abs(x - 10350) < 1550;
  const dust = Math.hypot(x - 11840, y - 7340) < 970;
  if (!snow && !ash && !dust && g.weather <= 0) return;
  const count = Math.ceil((snow || ash ? 42 : dust ? 27 : 60) * graphics.particles / 100);
  if (graphics.lighting && (snow || g.weather > 0) && graphics.particles >= 60) {
    const mist = c.createLinearGradient(0, h * .65, 0, h);
    mist.addColorStop(0, '#d7eaff00');
    mist.addColorStop(1, '#d7eaff18');
    c.fillStyle = mist;
    c.fillRect(0, h * .65, w, h * .35);
  }
  if (snow || ash || dust) {
    const color = snow ? '#e6f9ff8c' : ash ? '#f5bc8b72' : '#f6d79b59';
    for (let i = 0; i < count; i++) {
      const px = (i * 167 + t * (dust ? 44 : 24) + Math.sin(i + t) * 12) % w;
      const py = (i * 241 + t * (snow ? 41 : dust ? 17 : 31)) % h;
      dot(c, px, py, 1 + i % 3 * .35, color);
    }
    return;
  }
  c.strokeStyle = '#d5f3ff66';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i < count; i++) {
    const x = (i * 167 + t * 210) % w, y = (i * 241 + t * 390) % h;
    c.moveTo(x, y);
    c.lineTo(x - 3, y - 8);
  }
  c.stroke();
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
  }[g.creativeTool]) + ' · ' + controlHint('Tab', 'Zaino') + ' per gli strumenti' : g.mode === 'death' ? 'Primo a 10 · In testa ' + g.actors.reduce((a, b) => a.kills >= b.kills ? a : b).kills + '/10' : '';
  if (a.layer) $('objective').textContent = g.island.layers.get(a.layer).name;
  g.operations.hud();
  let msg = '';
  const action = controlHint('KeyE', 'Usa');
  $('map-hotkey').textContent = controlHint('KeyM', 'Mappa');
  if (a === p && p.alive) {
    if (p.state === 'bus') msg = (controlHint('Space', 'Salta') + ' per lanciarti') + ' · ' + Math.max(0, Math.ceil(16 - g.time)) + ' s';else if (p.state === 'glide') msg = 'Deltaplano · ' + (activeInput === 'keyboard' ? ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyHint).join(' ') : 'Stick sinistro') + ' per dirigerti';else if (p.down) msg = 'A terra · ' + Math.ceil(p.down) + ' s';else if (p.task) msg = {
      reload: 'Ricarica',
      heal: 'Utilizzo',
      revive: 'Rianimazione',
      reboot: 'Riavvio',
      zip: 'Zipline'
    }[p.task.kind] + ' · ' + p.task.t.toFixed(1) + ' s';else if (g.building) msg = PARTNAME[g.shape] + ' · ' + MATNAME[g.mat] + ' · ' + (touchMode() ? 'Costruisci con Fuoco' : controlHint('KeyR', 'R') + ' ruota · ' + controlHint('KeyG', '✦') + ' materiale · ' + (activeInput === 'controller' ? 'RT' : 'clic') + ' costruisci');else {
      const act = g.nearby(p);
      if (act) msg = action + ' · ' + act.label;else if (g.time < 28) msg = touchMode() ? 'Trascina per mirare · Fuoco per attaccare' : (activeInput === 'controller' ? 'Stick sinistro muovi · RT spara' : ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyHint).join(' ') + ' muovi · clic spara') + ' · ' + action + ' raccogli · ' + controlHint('KeyM', 'Mappa') + ' mappa';
    }
  }
  const orders = $('squad-orders');
  orders.hidden = g.teamSize < 2 || !g.player.alive || g.ended;
  orders.title = g.order ? 'Ordine attivo · ' + SQUAD_ORDERS[g.order.kind] : 'Ordini di squadra · ' + keyHint('KeyT');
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
