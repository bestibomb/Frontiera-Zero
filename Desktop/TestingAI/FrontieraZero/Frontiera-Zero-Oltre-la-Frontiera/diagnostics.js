const diagnosticErrors = [];
function logDiagnosticError(message) {
  diagnosticErrors.push(String(message).slice(0, 280));
  if (diagnosticErrors.length > 10) diagnosticErrors.shift();
}
addEventListener('error', event => logDiagnosticError(event.message));
addEventListener('unhandledrejection', event => logDiagnosticError(event.reason));

function drawDiagnostics(c, g, seen, staticObjects) {
  if (!profile.status.debug) return;
  for (const o of staticObjects) {
    if (o.fixed) {
      c.strokeStyle = '#ffee89';
      c.strokeRect(o.x, o.y, o.w, o.h);
    } else if (o.hp > 0) {
      if (o.built && o.kind === 'wall') {
        c.save();
        c.translate(o.x, o.y);
        c.rotate(o.rot * Math.PI / 2);
        c.strokeStyle = '#ffee89';
        const gap = o.edit === 1 ? 16 : 0;
        if (gap) {
          c.strokeRect(-31, -4, 31 - gap, 8);
          c.strokeRect(gap, -4, 31 - gap, 8);
        } else c.strokeRect(-31, -4, 62, 8);
        c.restore();
      } else if (o.solid) dot(c, o.x, o.y, o.r, null, '#ffee89');
    }
  }
  for (const a of g.actors) {
    if (!a.alive || a.state !== 'ground' || !seen(a, 100)) continue;
    dot(c, a.x, a.y, 13, null, a.player ? '#86eeff' : '#f795c1');
    if (!a.player && a.goal) {
      let from = a;
      for (const point of a.roadRoute || []) {
        line(c, from.x, from.y, point.x, point.y, '#7ce9e7', 1);
        from = point;
      }
      line(c, from.x, from.y, a.goal.x, a.goal.y, '#7ce9e7', 1);
    }
  }
  for (const shot of g.shots.items) if (seen(shot)) dot(c, shot.x, shot.y, 2, null, '#fff');
}

function updateDiagnostics(g) {
  const panel = $('diagnostics'), s = profile.status;
  panel.hidden = !s.debug && !s.showFps;
  if (panel.hidden) return;
  const fps = Math.round(frameMetrics.fps) + ' FPS';
  if (!s.debug) {
    panel.textContent = fps;
    return;
  }
  const active = g.actors.reduce((count, actor) => count + Number(actor.alive), 0);
  const props = g.island.props.reduce((count, prop) => count + Number(prop.hp > 0), 0);
  const projectiles = g.shots.items.length;
  panel.textContent = [
    fps + ' · Sim. ' + frameMetrics.update.toFixed(2) + ' ms · Render ' + frameMetrics.render.toFixed(2) + ' ms',
    'Entità ' + (active + props + g.builds.filter(s => s.hp > 0).length + g.vehicles.filter(v => v.hp > 0).length +
      g.loot.filter(l => !l.used).length + projectiles) + ' · Bot ' + (active - Number(g.player.alive)) + ' · Proiettili ' + projectiles,
    'X ' + Math.round(g.player.x) + ' · Y ' + Math.round(g.player.y) + ' · Z ' + g.player.height.toFixed(2),
    ...diagnosticErrors.map(error => 'Errore · ' + error)
  ].join('\n');
}

function diagnosticsAction(command) {
  if (command !== 'debug-checks') return false;
  if (!profile.status.debug) return true;
  const wall = {x: 127, y: 120, w: 12, h: 12};
  const grid = new SpatialGrid();
  grid.put(wall, wall.x, wall.y, wall.w, wall.h);
  const pool = new Pool(1);
  const first = pool.add({life: 1});
  pool.tick(1, () => true);
  let profileValid = false;
  try { profileValid = decodeProfile(profile.encode()).xp === profile.s.xp; } catch { /* Report the failed check below. */ }
  const checks = [
    ['Indicizzazione oggetti tra celle', grid.near(130, 126, 4).size === 1],
    ['Riutilizzo oggetti della simulazione', pool.add({life: 1}) === first],
    ['Serializzazione del profilo', profileValid],
    ['Supporto controller del browser', typeof navigator.getGamepads === 'function']
  ];
  dialog('debug-checks', 'Verifiche diagnostiche', checks.map(([label, passed]) =>
    '<div class="setting"><span>' + label + '</span><strong>' + (passed ? 'OK' : 'Errore') + '</strong></div>').join('') +
    (diagnosticErrors.length ? '<h3 class="titleline">Errori registrati</h3>' + diagnosticErrors.map(error =>
      '<p class="soft">' + escapeHtml(error) + '</p>').join('') : '<p class="soft">Nessun errore JavaScript registrato in questa sessione.</p>') +
    button('settings', 'Impostazioni'), 'MODALITÀ SVILUPPATORE');
  return true;
}
