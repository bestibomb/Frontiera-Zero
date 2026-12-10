(async () => {
  const cases = [];
  const test = async (name, execute) => {
    try { await execute(); cases.push({name: 'Neo Frontiera · ' + name}); }
    catch (error) { cases.push({name: 'Neo Frontiera · ' + name, error: error.stack || String(error)}); }
  };
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const official = new Island(731);

  await test('tredici località, livelli, coste e connessioni', () => {
    check(FRONTIER_SITES.length === 13 && official.layers.size === 13, 'Località o piani mancanti');
    for (const [name, x, y] of FRONTIER_SITES) {
      check(official.pois.some(p => p.name === name && p.x === x && p.y === y), 'Località spostata: ' + name);
      check(official.landmarks.some(p => p.name === name && p.x === x && p.y === y), 'Punto di riferimento mancante: ' + name);
    }
    const rng = official.seed;
    const wet = official.wet.slice();
    const cache = official.terrainChunk(15, 13);
    check(cache === official.terrainChunk(15, 13), 'Cache non riusata');
    official.terrainChunk(15, 13, 0);
    check(official.chunkCache.get('15,13').detail === 0, 'Dettaglio non aggiornato');
    check(official.seed === rng && wet.every((value, i) => value === official.wet[i]), 'Il rendering ha mutato il terreno');
    check(official.links.some(link => link.hidden && link.pair), 'Collegamenti segreti assenti');
  });

  await test('cache dei blocchi con limite e ordine di accesso', () => {
    for (let i = 0; i < 50; i++) official.terrainChunk(i % 35, Math.floor(i / 35), 0);
    check(official.chunkCache.size === 48, 'Cache oltre il budget');
    const oldest = official.chunkCache.keys().next().value;
    const [x, y] = oldest.split(',').map(Number);
    const preserved = official.terrainChunk(x, y, 0);
    official.terrainChunk(17, 15, 0);
    check(official.chunkCache.get(oldest)?.canvas === preserved, 'Blocco appena usato eliminato');
  });

  await test('sei preset, profilo schema 3 e riduzione delle animazioni', () => {
    const initial = profile.status;
    try {
      check(Object.keys(GRAPHICS_PRESETS).length === 5 && sanitizeSettings({quality: 'Personalizzata'}).quality === 'Personalizzata',
        'Opzioni grafiche incomplete');
      openSettings();
      const select = $('dbody').querySelector('[data-setting=quality]');
      select.value = 'Prestazioni';
      select.dispatchEvent(new Event('change', {bubbles: true}));
      check(!profile.status.shadows && !profile.status.atmosphere && profile.status.particles === 0 && profile.status.resolution === .65,
        'Preset Prestazioni inattivo');
      const toggle = $('dbody').querySelector('[data-setting=reduceMotion]');
      toggle.checked = true;
      toggle.dispatchEvent(new Event('change', {bubbles: true}));
      check(motionReduced() && visualTime(3.4) === 0 && document.documentElement.classList.contains('reduce-motion'),
        'Riduzione animazioni inattiva');
      const encoded = profile.encode(), decoded = decodeProfile(encoded);
      check(JSON.parse(encoded).version === 3 && decoded.settings.reduceMotion && decoded.coins === profile.s.coins,
        'Preferenza nuova o saldo precedente non conservati');
    } finally { profile.s.settings = initial; profile.save(); closeDialog(); }
  });

  await test('zoom, accesso da tastiera e punti secondari', () => {
    action('atlas');
    try {
      check($('atlas-out').disabled && atlasView.zoom === 1, 'Zoom iniziale errato');
      $('atlas-in').click();
      $('atlas-in').click();
      check(atlasView.zoom === 2.25 && $('atlas-zoom').value === '2.3×', 'Zoom da pulsante non attivo');
      const x = atlasView.x;
      $('atlas').dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
      check(atlasView.x > x, 'Spostamento da tastiera assente');
      $('atlas-center').click();
      check(atlasView.x === .5 && atlasView.y === .5, 'Ricentraggio assente');
      let labels = [];
      const c = $('atlas').getContext('2d'), fill = c.fillText;
      c.fillText = (...args) => { labels.push(args[0]); fill.apply(c, args); };
      try {
        drawMap(c, official);
        check(FRONTIER_SITES.every(([name]) => labels.includes(name)) && !labels.includes('PIANA DEL VENTO'), 'Legenda a zoom base errata');
        labels = [];
        drawMap(c, official, null, true, null, atlasView);
        check(labels.includes('PIANA DEL VENTO'), 'Punto secondario assente con zoom');
      } finally { c.fillText = fill; }
    } finally { closeDialog(); }
  });

  await test('report locale esportabile e senza progressione', async () => {
    const before = profile.encode(), click = HTMLAnchorElement.prototype.click, create = URL.createObjectURL;
    let file;
    try {
      action('neo-news');
      check(dialogView === 'neo-news' && $('dtitle').textContent.includes('2.0 Test'), 'Novità non disponibili');
      action('diagnostic-report');
      check(dialogView === 'diagnostic-report', 'Pannello non disponibile');
      HTMLAnchorElement.prototype.click = () => {};
      URL.createObjectURL = blob => { file = blob; return create.call(URL, blob); };
      action('diagnostic-export');
      const report = JSON.parse(await file.text());
      check(report.version === '2.0 Test' && report.render.samples === 0 && report.entities === null,
        'Report dalla lobby errato');
      check(profile.encode() === before, 'La diagnostica ha scritto nel profilo');
    } finally { HTMLAnchorElement.prototype.click = click; URL.createObjectURL = create; closeDialog(); }
  });

  await test('avvio e vittoria con schermata risultati', () => {
    startGame(decodeCustomMap({format: 'frontiera-zero-map', version: 1, name: 'Verifica Neo', objects: []}), 'solo');
    const g = game;
    try {
      check(!$('arena').hidden && g.mode === 'solo', 'Partita non avviata');
      g.time = 60;
      g.player.state = 'ground';
      for (const a of g.actors) if (a !== g.player) a.alive = false;
      g.step(1 / 60);
      check(g.ended && g.result.win && dialogView === 'result' && $('dbody').querySelector('.neo-result-win'),
        'Vittoria o risultati non visualizzati');
      check(g.reward.coins === 0, 'Partita di prova con ricompensa');
    } finally { leaveGame(); closeDialog(); }
  });
  return cases;
})()
