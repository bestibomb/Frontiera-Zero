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

const renderSamples = new Float32Array(180);
let sampleCursor = 0, sampleCount = 0;

function resetDiagnosticSamples() {
  sampleCursor = 0;
  sampleCount = 0;
}

function trackDiagnosticFrame(ms) {
  renderSamples[sampleCursor] = ms;
  sampleCursor = (sampleCursor + 1) % renderSamples.length;
  sampleCount = Math.min(sampleCount + 1, renderSamples.length);
}

function diagnosticSnapshot(g) {
  const values = renderSamples.slice(0, sampleCount).sort();
  const settings = profile.status;
  const alive = g?.actors.reduce((count, actor) => count + Number(actor.alive), 0);
  const props = g?.island.props.reduce((count, prop) => count + Number(prop.hp > 0), 0);
  const chunks = g?.island.chunkCache.size || 0;
  const frameLimit = settings.power ? Math.min(30, settings.fpsLimit || 30) : settings.fpsLimit || 60;
  const heap = performance.memory?.usedJSHeapSize;
  return {
    version: '2.0 Test',
    browser: navigator.userAgent,
    viewport: {width: innerWidth, height: innerHeight, canvasWidth: screenCanvas.width, canvasHeight: screenCanvas.height},
    graphics: {preset: settings.quality, adaptiveResolutionScale: autoRes, reducedMotion: motionReduced(settings),
      ...Object.fromEntries(Object.keys(GRAPHICS_PRESETS.Alta).map(key => [key, settings[key]]))},
    fps: sampleCount ? Math.round(frameMetrics.fps) : null,
    simulationMs: sampleCount ? Number(frameMetrics.simulation.toFixed(2)) : null,
    render: {
      samples: sampleCount,
      lastMs: sampleCount ? Number(frameMetrics.render.toFixed(2)) : null,
      medianMs: sampleCount ? Number(values[Math.floor((sampleCount - 1) / 2)].toFixed(2)) : null,
      p95Ms: sampleCount ? Number(values[Math.ceil(sampleCount * .95) - 1].toFixed(2)) : null,
      budgetMs: Number((1000 / frameLimit).toFixed(2))
    },
    entities: g ? {
      actors: alive,
      bots: alive - Number(g.player.alive),
      props,
      buildings: g.island.buildings.length,
      builds: g.builds.reduce((n, o) => n + Number(o.hp > 0), 0),
      vehicles: g.vehicles.reduce((n, o) => n + Number(o.hp > 0), 0),
      loot: g.loot.reduce((n, o) => n + Number(!o.used), 0),
      shots: g.shots.items.length,
      effects: g.fx.items.length
    } : null,
    memory: {
      jsHeapBytes: Number.isFinite(heap) ? heap : null,
      terrainChunks: chunks,
      terrainChunkPixelBytes: g ? chunks * g.island.chunkSize ** 2 * 4 : 0,
      roofCachePixelBytes: g ? g.island.roofPixels * 4 : 0
    },
    errors: [...diagnosticErrors]
  };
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
  const {entities, render, simulationMs, memory} = diagnosticSnapshot(g);
  const budget = render.p95Ms === null ? '' : render.p95Ms > render.budgetMs ? ' · oltre budget' : ' · entro budget';
  panel.textContent = [
    fps + ' · Sim. ' + (simulationMs ?? '—') + ' ms · Canvas ' + (render.lastMs ?? '—') + ' ms',
    'Canvas p95 ' + (render.p95Ms ?? '—') + ' ms' + budget + ' · Blocchi ' + memory.terrainChunks,
    'Entità ' + (entities.actors + entities.props + entities.buildings + entities.builds + entities.vehicles +
      entities.loot + entities.shots) + ' · Bot ' + entities.bots + ' · Proiettili ' + entities.shots,
    'X ' + Math.round(g.player.x) + ' · Y ' + Math.round(g.player.y) + ' · Z ' + g.player.height.toFixed(2),
    ...diagnosticErrors.map(error => 'Errore · ' + error)
  ].join('\n');
}

function openDiagnosticReport() {
  const report = diagnosticSnapshot(game);
  const measure = (label, value, unit) => '<div class="setting"><span>' + label + '</span><strong>' +
    (value === null ? '—' : value + ' ' + unit) + '</strong></div>';
  const errors = report.errors.length ? report.errors.map(error => '<p class="soft">' + escapeHtml(error) + '</p>').join('') :
    '<p class="soft">Nessun errore JavaScript registrato in questa sessione.</p>';
  const summary = report.render.samples ? '<p class="soft">Ultimi ' + report.render.samples + ' fotogrammi campionati.</p>' :
    '<p class="soft">Avvia una partita e apri il pannello dalla pausa per misurare il rendering.</p>';
  dialog('diagnostic-report', 'Pannello diagnostico', summary +
    measure('Fotogrammi al secondo', report.fps, 'FPS') +
    measure('Tempo Canvas mediano', report.render.medianMs, 'ms') +
    measure('Tempo Canvas p95', report.render.p95Ms, 'ms') +
    measure('Budget per fotogramma', report.render.budgetMs, 'ms') +
    measure('Blocchi terreno in cache', report.memory.terrainChunks, '') +
    (report.entities ? measure('Bot attivi', report.entities.bots, '') + measure('Proiettili', report.entities.shots, '') : '') +
    '<h3 class="titleline">Errori</h3>' + errors + '<div class="row opts">' +
    button('diagnostic-export', 'Esporta report JSON', 'act hot') + button('settings', 'Impostazioni') + '</div>', 'NEO FRONTIERA');
}

function diagnosticsAction(command) {
  if (command === 'diagnostic-report') {
    openDiagnosticReport();
    return true;
  }
  if (command === 'diagnostic-export') {
    downloadJson('frontiera-zero-2.0-test-report.json', JSON.stringify(diagnosticSnapshot(game), null, 2));
    return true;
  }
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
