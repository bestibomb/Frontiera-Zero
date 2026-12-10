(async () => {
  const cases = [];
  const test = async (name, execute) => {
    try { await execute(); cases.push({name}); }
    catch (error) { cases.push({name, error: error.stack || String(error)}); }
  };
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const errors = fn => { try { fn(); } catch { return true; } return false; };
  const store = () => {
    const data = new Map();
    return {getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v)};
  };
  const official = new Island(731);
  const position = official.safePoint(9450, 4950);
  const at = (x, y) => ({x, y});
  let seed = 231;
  Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  profile.status.recordReplay = false;

  await test('Avvio, asset e script locali', async () => {
    check(location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname), 'Origine di test non locale');
    check($('lobby').hidden === false, 'Lobby non visibile');
    const local = url => url.startsWith('file:') || url.startsWith('data:') || new URL(url).origin === location.origin;
    const requests = performance.getEntriesByType('resource').map(e => e.name);
    check([...document.scripts].some(p => p.src.endsWith('/game.js')) && requests.every(local),
      'Risorsa di rete inattesa: ' + requests.filter(p => !local(p)).join(', '));
    await document.fonts.ready;
    check(document.fonts.check('16px "Barlow Condensed"'), 'Font non caricato');
  });

  await test('Profilo storico, migrazione, impostazioni mancanti e backup', () => {
    const storage = store(), today = periods()[0];
    storage.setItem(PROFILE_KEY, JSON.stringify({
      xp: 1499, coins: 75, arena: 32, best: 2, owned: {skin: [0, 1]}, equip: {skin: 1}, stats: {kills: 8},
      history: [{mode: '<img src=x onerror=alert(1)>', rank: 2, kills: 8, xp: 30, date: '01/12/2026'}],
      claims: {3: true}, quests: {0: {key: today, values: {kills: 2}, claimed: {0: true}}},
      map: [{op: 'build', x: 100, y: 120, kind: 'floor', mat: 'wood', rot: 1, level: 0, hp: 100, maxHp: 180}],
      settings: {mode: 'duo', quality: 'Bassa'}
    }));
    const p = new Profile(storage);
    check(p.s.coins === 75 && p.level === 5 && p.s.claims[3] && p.s.stats.kills === 8 &&
      p.s.quests[0].claimed[0] && p.s.quests[0].values.kills === 2, 'Progressione storica alterata');
    check(p.status.volume === .62 && !p.status.shadows && p.s.equip.skin === 1 && p.s.map[0].kind === 'floor', 'Migrazione incompleta');
    check(p.save() && JSON.parse(storage.getItem(PROFILE_KEY)).version === PROFILE_VERSION, 'Schema non migrato');
    p.s.coins = 99;
    p.save();
    storage.setItem(PROFILE_KEY, '{danneggiato');
    const recovered = new Profile(storage);
    check(recovered.recovered && recovered.s.coins === 75 && recovered.save(), 'Backup inutilizzabile');
    check(new Profile(storage).s.coins === 75, 'Recupero non persistito');
    check(escapeHtml(p.s.history[0].mode).startsWith('&lt;img'), 'Testo non protetto');
    check(errors(() => decodeProfile('{"format":"frontiera-zero-profile","version":99,"data":{"xp":1}}')) &&
      errors(() => decodeProfile('{"xp":"inf"}')) && errors(() => decodeProfile('{"stats":[]}')), 'Import non valido accettato');
    const roundtrip = decodeProfile(p.encode());
    check(roundtrip.coins === 99 && roundtrip.history[0].rank === 2, 'JSON non simmetrico');
    check(recovered.replace({...recovered.s, settings: defaultSettings()}) && recovered.s.coins === 75 && recovered.status.mode === 'solo', 'Reset impostazioni distruttivo');
  });

  await test('Esportazione e importazione profilo dai comandi', async () => {
    const field = $('json-file'), prior = profile.s;
    const clickFile = field.click, clickAnchor = HTMLAnchorElement.prototype.click;
    const createUrl = URL.createObjectURL, ask = window.confirm;
    let exported;
    try {
      URL.createObjectURL = blob => { exported = blob; return createUrl.call(URL, blob); };
      HTMLAnchorElement.prototype.click = () => {};
      field.click = () => {};
      window.confirm = () => true;
      openSettings();
      action('profile-export');
      check(exported && decodeProfile(await exported.text()).coins === prior.coins, 'Esportazione incoerente');
      const transfer = new DataTransfer();
      transfer.items.add(new File([profile.encode({...prior, coins: prior.coins + 3})], 'profilo.json', {type: 'application/json'}));
      action('profile-import');
      field.files = transfer.files;
      field.dispatchEvent(new Event('change'));
      for (let i = 0; i < 40 && profile.s === prior; i++) await new Promise(resolve => setTimeout(resolve, 10));
      check(profile.s.coins === prior.coins + 3, 'Importazione non applicata');
    } finally {
      URL.createObjectURL = createUrl;
      HTMLAnchorElement.prototype.click = clickAnchor;
      field.click = clickFile;
      window.confirm = ask;
      profile.replace(prior);
      closeDialog();
    }
  });

  await test('Pool e griglia spaziale con oggetti su più celle', () => {
    const grid = new SpatialGrid(64), wall = {x: 61, y: 60};
    grid.put(wall, wall.x, wall.y, 10, 10);
    const scratch = new Set([{}]);
    check(grid.nearRect(49, 49, 80, 80, scratch) === scratch && scratch.size === 1 && scratch.has(wall), 'Deduplicazione non valida');
    grid.clear();
    check(grid.near(64, 64, 12).size === 0, 'Griglia non svuotata');
    const pool = new Pool(1), old = pool.add({life: 1, x: 3});
    check(!pool.add({life: 1}), 'Limite pool ignorato');
    pool.tick(1, () => true);
    check(pool.add({life: 2, x: 6}) === old, 'Oggetto non riutilizzato');
  });

  await test('Nove modalità, bot e Operazioni di Kairon', () => {
    for (const [mode, , , , , count, team] of MODES) {
      const match = new Game(mode);
      check(match.actors.length === count && match.teamSize === team, 'Regole errate per ' + mode);
      check(match.canBuild === (mode !== 'zero'), 'Costruzioni errate per ' + mode);
      check(match.operations.enabled === ['solo', 'duo', 'squad', 'zero', 'arena'].includes(mode), 'Operazioni errate per ' + mode);
      if (mode === 'solo') check(match.operations.terminals.length > 0 && match.actors.some(a => a.boss), 'Mancano terminali o boss');
      if (mode === 'training') {
        const bot = match.actors[1];
        const from = {x: bot.x, y: bot.y};
        bot.goal = {x: bot.x + 450, y: bot.y};
        bot.botWait = 5;
        match.bot(bot, .1);
        check(dist(from, bot) > 0 || bot.avoidT > 0, 'IA senza movimento o correzione ostacolo');
      }
    }
  });


  await test('Operazioni di Kairon: taglia, riconquista e scadenza', () => {
    const g = new Game('solo'), p = g.player, enemy = g.actors[1];
    const operations = g.operations;
    const terminal = operations.terminals.find(t => t.type === 0);
    check(terminal, 'Manca il terminale della taglia');
    Object.assign(p, {x: terminal.x, y: terminal.y, state: 'ground'});
    Object.assign(enemy, {x: terminal.x + 30, y: terminal.y, state: 'ground'});
    g.indexActors();
    check(operations.start(p, terminal), 'Taglia rifiutata');
    const op = operations.active.get(p.team);
    g.eliminate(op.target, p);
    const gold = p.gold;
    operations.resolve(op, true, '');
    check(g.tally.contractsCompleted === 1 && operations.xp === KAIRON_TYPES[0].xp && p.gold === gold,
      'Ricompensa taglia mancante o duplicata');
    const point = g.island.safePoint(7680, 7680);
    const zone = {team: p.team, owner: p, type: KAIRON_TYPES[1], until: 30, point, goal: 1, progress: 0, rivalProgress: 0};
    operations.active.set(p.team, zone);
    operations.nextCheck = Infinity;
    operations.nextPatrol = Infinity;
    const rival = g.actors[2];
    Object.assign(p, point);
    Object.assign(rival, {...point, state: 'ground'});
    g.indexActors();
    operations.tick(1);
    check(zone.contested && zone.progress === 0, 'Zona contesa avanzata ugualmente');
    rival.x += 300;
    g.indexActors();
    operations.tick(1);
    check(g.tally.contractsCompleted === 2, 'Zona libera non conquistata');
    operations.active.set(p.team, {...zone, until: g.time});
    operations.tick(1);
    check(g.tally.contractsFailed === 1, 'Operazione scaduta non chiusa');
  });

  await test('Movimento, collisione, costruzione e passaggio nel varco', () => {
    const g = new Game('training'), p = g.player;
    Object.assign(p, position);
    g.builds = [];
    g.static.clear();
    check(g.move(p, 12, 0) > 0, 'Movimento bloccato');
    g.agents.clear();
    const cell = {x: p.x + 96, y: p.y};
    check(g.construct(p, cell, 'wall', 'wood', 0), 'Costruzione rifiutata');
    check(g.blocked(cell.x, cell.y, 8, 0)?.built, 'Muro senza collisione');
    g.builds[0].edit = 1;
    check(!g.blocked(cell.x, cell.y, 8, 0), 'Porta senza varco');
  });

  await test('Inventario, raccolta, sparo, danno e tempesta', () => {
    const g = new Game('training'), p = g.player, enemy = g.actors[1];
    g.static.clear();
    Object.assign(p, {x: 5000, y: 5000, angle: 0, protect: 0});
    Object.assign(enemy, {x: 5042, y: 5000, protect: 0, hp: 100, shield: 0});
    p.inv.slots[3] = null;
    const loot = g.drop(5000, 5000, p.inv.make('bandage', 0, 3));
    check(g.pickup(p, loot) && loot.used, 'Raccolta fallita');
    check(p.inv.move(3, 0, 1) === false && p.inv.move(3, 4) === true, 'Spostamento inventario non coerente');
    p.select(1);
    g.agents.clear();
    g.agents.put(enemy);
    const rounds = p.inv.held.rounds;
    g.attack(p, true);
    check(p.inv.held.rounds === rounds - 1 && g.shots.items.length === 1, 'Nessun proiettile');
    for (let i = 0; i < 4; i++) g.shots.tick(1 / 60, (shot, dt) => g.advanceShot(shot, dt));
    check(enemy.hp < 100, 'Il proiettile non infligge danno');
    const storm = new Storm(g.s);
    check(storm.outside(at(storm.x + storm.r + 1, storm.y)), 'Limiti della tempesta errati');
    const clock = storm.clock;
    storm.tick(1);
    check(storm.clock < clock, 'La tempesta non avanza');
    const old = p.hp;
    g.damage(p, 8, null, true);
    check(p.hp + p.shield < old + 50, 'Danno tempesta assente');
  });

  await test('Veicoli e assegnazione unica delle ricompense', () => {
    const g = new Game('death'), p = g.player, v = g.vehicles.find(v => v.kind === 'car');
    g.testing = true;
    Object.assign(p, {x: v.x, y: v.y});
    g.enterVehicle(p, v);
    check(p.vehicle === v && v.driver === p, 'Ingresso veicolo fallito');
    g.drive(p, 1, 0, .1, false);
    check(v.fuel < 100, 'Carburante invariato');
    g.exitVehicle(p);
    check(!p.vehicle && !v.driver, 'Uscita veicolo fallita');
    const {xp, coins} = profile.s;
    g.finish(true, 'Fine test');
    const points = profile.s.xp, money = profile.s.coins;
    g.bank(true);
    check(points > xp && money > coins && profile.s.xp === points && profile.s.coins === money, 'Ricompensa duplicata');
  });

  await test('Editor, mappa personalizzata, undo/redo e isolamento progressi', () => {
    const map = decodeCustomMap({format: 'frontiera-zero-map', version: 1, name: 'Test isola', objects: [
      {type: 'land', x: 520, y: 500, width: 900, height: 900},
      {type: 'water', x: 650, y: 400, endX: 650, endY: 800, width: 180},
      {type: 'road', x: 500, y: 600, endX: 770, endY: 600, width: 180},
      {type: 'house', x: 500, y: 800}, {type: 'hill', x: 805, y: 800},
      {type: 'spawn', x: 440, y: 450}, {type: 'boss', x: 790, y: 630}, {type: 'npc', x: 440, y: 530},
      {type: 'loot', x: 440, y: 480, item: 'bandage', quantity: 3}, {type: 'vehicle', x: 540, y: 585, kind: 'bike', fuel: 80},
      {type: 'poi', x: 330, y: 600, name: '<Nord>'}, {type: 'tree', x: 520, y: 690}, {type: 'decoration', x: 570, y: 720}
    ]});
    const read = decodeCustomMap(JSON.parse(JSON.stringify(map)));
    check(persistMaps([read]) && customMapArchive()[0].objects.length === map.objects.length, 'Archivio mappe non persistito');
    const g = new Game('training', map);
    check(g.island.water(650, 435) && !g.island.water(650, 600) && !g.island.water(450, 450), 'Terreno e strade non applicati');
    check(g.player.x === 440 && g.player.state === 'ground' && g.actors.some(a => a.boss && a.state === 'ground'), 'Spawn o boss non applicati');
    check(g.island.props.some(o => o.kind === 'npc' && o.x === 440) && g.island.pois.some(o => o.name === '<Nord>'),
      'NPC o località non applicati');
    check(g.island.buildings.length === official.buildings.length + 1 &&
      g.vehicles.some(v => v.x === 540 && v.fuel === 80) && g.loot.some(l => l.id === 'bandage' && l.n === 3),
      'Edifici, veicoli o bottino non applicati');
    check(official.water(450, 450), 'Terreno originale alterato');
    const coins = profile.s.coins;
    g.player.gold = 80;
    g.bank(false);
    check(coins === profile.s.coins, 'Il test ha assegnato progressi');
    loadEditorMap(map);
    $('editor-selection').value = '0';
    $('editor-selection').dispatchEvent(new Event('change'));
    action('map-duplicate');
    check(editorMap.objects.length === map.objects.length + 1, 'Duplica non applicata');
    action('map-undo');
    check(editorMap.objects.length === map.objects.length, 'Annulla non applicata');
    action('map-redo');
    check(editorMap.objects.length === map.objects.length + 1, 'Ripeti non applicata');
    action('map-delete-object');
    check(editorMap.objects.length === map.objects.length, 'Cancellazione non applicata');
    closeDialog();
  });

  await test('Grafica, rimappatura e conflitti, controller simulato', async () => {
    openSettings();
    const preset = $('dbody').querySelector('[data-setting=quality]');
    preset.value = 'Bassa';
    preset.dispatchEvent(new Event('change', {bubbles: true}));
    check(!profile.status.shadows && profile.status.resolution === .8, 'Preset senza effetto');
    const particles = $('dbody').querySelector('[data-setting=particles]');
    particles.value = '20';
    particles.dispatchEvent(new Event('change', {bubbles: true}));
    check(profile.status.quality === 'Personalizzata' && profile.status.particles === 20, 'Preset personalizzato non aggiornato');
    openControls();
    $('dbody').querySelector('[data-bind=KeyW]').click();
    dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyA', cancelable: true}));
    check(profile.status.bindings.KeyW === 'KeyW', 'Conflitto accettato');
    dispatchEvent(new KeyboardEvent('keydown', {code: 'ArrowUp', cancelable: true}));
    check(profile.status.bindings.KeyW === 'ArrowUp', 'Tasto non modificato');
    closeDialog();
    profile.status.mode = 'training';
    startGame();
    dispatchEvent(new KeyboardEvent('keydown', {code: 'ArrowUp', cancelable: true}));
    check(input.keys.has('KeyW'), 'Input rimappato ignorato');
    dispatchEvent(new KeyboardEvent('keyup', {code: 'ArrowUp'}));
    check(!input.keys.has('KeyW'), 'Tasto rimappato bloccato');
    const getGamepads = navigator.getGamepads;
    const pad = {connected: true, mapping: 'standard', axes: [.6, 0, .05, 0],
      buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))};
    try {
      navigator.getGamepads = () => [pad];
      pollGamepad();
      check(activeInput === 'controller' && controllerState.x > 0 && controllerState.aim === null, 'Stic o zona morta errati');
      pad.buttons[9] = {pressed: true, value: 1};
      pollGamepad();
      check(dialogView === 'pause' && game.paused, 'Start non apre la pausa');
      pad.buttons[9] = {pressed: false, value: 0};
      pollGamepad();
      pad.buttons[9] = {pressed: true, value: 1};
      pollGamepad();
      check(!dialogView && !game.paused, 'Start non riprende la partita');
    } finally { navigator.getGamepads = getGamepads; leaveGame(); }
    openControls();
    action('bindings-reset');
    check(profile.status.bindings.KeyW === 'KeyW', 'Ripristino comandi fallito');
    closeDialog();
    activeInput = 'keyboard';
  });

  await test('Replay con eliminazione, limiti, timeline, velocità e visuali', async () => {
    const g = new Game('training');
    const recorder = g.recorder = new MatchRecorder(g, 90000);
    g.time = 1;
    recorder.sample(g);
    const bot = g.actors[1];
    g.eliminate(bot, g.player);
    for (let i = 1; i <= 45; i++) {
      g.time += .25;
      g.player.x += 1;
      recorder.sample(g);
    }
    recorder.finish(g, false);
    const replay = replayArchive()[0];
    check(replay.frames.length > 2 && replay.events.some(e => e[1] === 'elimination' && e[4] === 0),
      'Registrazione o evento di eliminazione mancante');
    check(replayByteSize(replay) < 92000, 'Limite registrazione superato');
    const rolling = new MatchRecorder(g, 2000);
    for (let i = 0; i < 30; i++) { g.time += .25; rolling.sample(g); }
    check(rolling.head > 0 && rolling.size <= 2000, 'Memoria replay non limitata');
    check(replayFrameIndex(replay.frames, replay.frames.at(-1)[0]) === replay.frames.length - 1, 'Ricerca timeline errata');
    openReplays();
    action('replay-watch-0');
    check(dialogView === 'replay-player' && replayPlayer.follow === 0, 'Visuale giocatore assente');
    const cam = $('replay-camera');
    cam.value = '1';
    cam.dispatchEvent(new Event('change'));
    check(replayPlayer.follow === 1, 'Visuale bot assente');
    cam.value = '-1';
    cam.dispatchEvent(new Event('change'));
    check(replayPlayer.follow === -1, 'Visuale libera assente');
    $('replay-speed').value = '2';
    $('replay-speed').dispatchEvent(new Event('change'));
    action('replay-toggle');
    await new Promise(resolve => setTimeout(resolve, 120));
    check(replayPlayer.playing && replayPlayer.position > replayPlayer.start && replayPlayer.speed === 2, 'Riproduzione ferma');
    action('replay-toggle');
    check(!replayPlayer.playing, 'Pausa non applicata');
    $('replay-time').value = replayPlayer.end;
    $('replay-time').dispatchEvent(new Event('input'));
    check(replayPlayer.position === replayPlayer.end, 'Timeline non applicata');
    closeDialog();
    check(!replayPlayer, 'Replay rimasto attivo dopo chiusura');
  });

  await test('Diagnostica e pausa: simulazione congelata e ripresa', async () => {
    profile.status.mode = 'training';
    profile.status.debug = true;
    startGame();
    try {
      for (let retry = 0; retry < 80 && !game.time; retry++) await new Promise(resolve => setTimeout(resolve, 25));
      check(!$('diagnostics').hidden && $('diagnostics').textContent.includes('Proiettili'), 'Diagnostica non renderizzata');
      check(game.time > 0, 'RAF assente · visibilità ' + document.visibilityState + ' · pannello ' + dialogView);
      action('debug-checks');
      check($('dtitle').textContent === 'Verifiche diagnostiche' && game.paused, 'Verifiche diagnostiche non disponibili');
      openPause();
      const time = game.time;
      await new Promise(resolve => setTimeout(resolve, 80));
      check(game.time === time, 'Il tempo avanza in pausa');
      closeDialog();
      for (let retry = 0; retry < 80 && game.time === time; retry++) await new Promise(resolve => setTimeout(resolve, 25));
      check(game.time > time && game.time - time < .3, 'Ciclo temporale non ripreso correttamente: ' + game.time + '/' + time + ' · ' + dialogView);
    } finally { leaveGame(); profile.status.debug = false; }
  });
  await test('Oltre la Frontiera: superficie, località, vie e bottino', () => {
    const historical = new Island(731, null, true);
    let previous = 0, current = 0;
    for (let y = 64; y < official.size; y += 128) for (let x = 64; x < official.size; x += 128) {
      if (!historical.water(x, y)) previous++;
      if (!official.water(x, y)) current++;
    }
    const change = Math.round((current / previous - 1) * 100);
    check(change >= 30 && change <= 50, 'Superficie emersa: +' + change + '%');
    const g = new Game('solo');
    check(g.island.pois.filter(p => p.major).length === 4 && g.island.layers.size >= 12, 'Mancano POI o piani');
    check(official.sites.every(([, x, y]) => dist(official.safePoint(x, y), {x, y}) < 200), 'Località isolata dal suolo');
    check(official.bridges.length > historical.bridges.length, 'Ponti mancanti');
    check(!official.water(7760, 6840) && official.water(7560, 7110), 'Passerella o recupero subacqueo fuori maschera');
    check(official.hazardAt(10350, 14960, 'lava') && !official.hazardAt(10350, 15180, 'lava'), 'Corsia sicura nel cratere');
    check(official.links.every(o => o.layer || official.free(o.x, o.y)), 'Accesso ostruito sulla superficie');
    check(g.loot.some(l => l.layer === 'cripta') && g.loot.some(l => !l.layer), 'Bottino per piano');
    console.log('Superficie emersa campionata: +' + change + '%');
  });

  await test('Oltre la Frontiera: porte, caveau, combattimento e minimappa del piano', () => {
    const g = new Game('training'), p = g.player, opponent = g.actors[1];
    g.time = 10;
    const entry = g.island.links.find(o => !o.layer && o.pair.layer === 'cripta');
    Object.assign(p, {x: entry.x, y: entry.y, protect: 0});
    const use = o => g.interact(p, {kind: o.kind, o});
    const at = o => Object.assign(p, {x:o.x, y:o.y});
    use(entry);
    check(p.layer === 'cripta' && g.nearby(p)?.o !== entry, 'Accesso o filtro del piano');
    const door = g.island.devices.find(o => o.layer === p.layer && o.kind === 'door');
    const generator = g.island.devices.find(o => o.layer === p.layer && o.kind === 'generator');
    const vault = generator.target;
    check(g.blocked(door.x, door.y, 3, 0, true, p.layer) === door.wall, 'Proiettili passano a porta chiusa');
    at({x: door.x - 34, y: door.y});
    use(door);
    check(!g.blocked(door.x, door.y, 3, 0, true, p.layer), 'Porta aperta ancora solida');
    Object.assign(opponent, {x:door.x, y:door.y, alive:true, state:'ground', protect:0, layer:p.layer});
    g.indexActors();
    use(door);
    check(door.wall.open, 'Porta può intrappolare un attore');
    at(vault);
    use(vault);
    check(!vault.open, 'Caveau accessibile senza energia');
    at(generator);
    use(generator);
    at(vault);
    const before = g.loot.length;
    use(vault);
    check(vault.open && g.loot.length === before + 5 && g.loot.slice(-5).every(l => l.layer === p.layer), 'Accesso e bottino del caveau');
    Object.assign(opponent, {x:p.x - 22, y:p.y, layer:'', hp:100, shield:0});
    g.indexActors();
    g.blast(p, 40, 25, p);
    check(opponent.hp === 100 && !g.clearSight(p, opponent), 'Danno o visione fra piani');
    opponent.layer = p.layer;
    g.blast(p, 40, 25, p);
    check(opponent.hp < 100 && g.clearSight(p, opponent), 'Combattimento sul piano attivo');
    const shot = {x:p.x, y:p.y, vx:-500, vy:0, h:0, remaining:70, damage:6, who:p, layer:p.layer};
    opponent.hp = 100;
    opponent.layer = '';
    g.advanceShot({...shot}, .07);
    check(opponent.hp === 100, 'Proiettile attraversa i piani');
    opponent.layer = p.layer;
    g.advanceShot({...shot}, .07);
    check(opponent.hp === 94, 'Proiettile non colpisce lo stesso piano');
    const canvas = official.surface(220);
    drawMap(canvas.getContext('2d'), g.island, g, false);
    check(canvas.getContext('2d').getImageData(110, 110, 1, 1).data[3] === 255, 'Minimappa del piano vuota');
    drawGame(g);
    const exits = g.island.links.filter(o => o.layer === p.layer);
    check(exits.length === 2, 'Manca un’uscita alternativa');
    g.time += 2;
    at(exits[1]);
    use(exits[1]);
    check(!p.layer && dist(p, exits[1].pair) < 40, 'Ritorno in superficie fallito');
  });

  await test('Oltre la Frontiera: percorso dei bot, portale, teleferica e danni ambientali', () => {
    const g = new Game('solo'), p = g.player, a = g.actors[1];
    g.testing = true;
    g.watching = true;
    g.time = 55;
    const entry = g.island.links.find(o => !o.layer && o.pair.layer === 'cripta');
    const room = g.island.layers.get('cripta');
    Object.assign(a, {x:entry.x, y:entry.y, alive:true, protect:0, state:'ground'});
    g.interact(a, {kind:entry.kind, o:entry});
    check(a.layer === room.id, 'Ingresso del bot');
    a.goal = room.east;
    a.botWait = 100;
    for (let i = 0; i < 350; i++) g.bot(a, 1/60);
    check(dist(a, room.east) < 27, 'Il bot non attraversa la porta');
    a.enteredLayerAt = g.time - 40;
    a.botWait = 0;
    g.botThink(a);
    check(a.goal?.pair || !a.layer, 'Il bot non cerca l’uscita');
    const portal = g.island.links.find(o => o.kind === 'portal');
    Object.assign(p, {x:portal.x, y:portal.y, state:'ground', protect:0});
    g.interact(p, {kind:portal.kind, o:portal});
    check(dist(p, portal.pair) < 45, 'Destinazione portale');
    g.time += 5;
    const zip = g.island.links.find(o => o.kind === 'zip');
    Object.assign(p, {x:zip.x, y:zip.y});
    g.interact(p, {kind:zip.kind, o:zip});
    check(p.task?.kind === 'zip', 'Teleferica non attiva');
    g.tasks(p, 1.81);
    check(!p.task && dist(p, zip.pair) < 1 && g.island.free(p.x, p.y), 'Arrivo della teleferica');
    g.nextEvent = Infinity;
    Object.assign(p, {x:10350, y:14960, hp:100, shield:0});
    g.step(.51);
    check(p.hp < 100, 'Lava senza danni');
    Object.assign(p, {x:room.west.x, y:room.west.y, layer:room.id, hp:100, hazardT:0, stormT:.99});
    Object.assign(g.storm, {x:1400,y:1400,r:10,closed:true});
    g.step(.02);
    check(p.hp < 100, 'Il piano sotterraneo esenta dalla tempesta');
  });

  await test('Oltre la Frontiera: riparazione e registrazione del piano', () => {
    const g = new Game('training'), p = g.player;
    const repair = g.island.devices.find(o => o.kind === 'repair'), v = g.vehicles.find(v => v.kind === 'car');
    Object.assign(v, {x: repair.x + 20, y: repair.y, hp: 100});
    Object.assign(p, {x: v.x, y: v.y});
    g.enterVehicle(p, v);
    check(p.vehicle === v && g.nearby(p)?.kind === 'repair', 'Officina senza azione a bordo');
    const metal = p.mats.metal = 22;
    g.interact(p);
    check(v.hp === 250 && p.mats.metal === metal - 15, 'Riparazione o costo errato');
    g.interact(p);
    check(v.hp === 250, 'Riparazione senza risorse');
    g.exitVehicle(p);
    const entry = g.island.links.find(o => !o.layer && o.pair.layer === 'aurora-1');
    Object.assign(p, {x: entry.x, y: entry.y});
    const rec = new MatchRecorder(g, 150000);
    g.time += .4;
    g.interact(p, {kind: 'stairs', o: entry});
    rec.sample(g, true);
    check(rec.replay.mapRevision === 2 && rec.replay.frames.at(-1)[1][0][6] === 'aurora-1', 'Il replay perde il piano');
  });

  return cases;
})()

