let game = null,
  mapPreview = null,
  dialogView = '',
  lastFocus = null,
  toastTimer = 0,
  frameId = 0,
  portraitFrame = 0,
  lastHud = '';
// Lobby e pannelli
const glyphs = {
  user: '<circle cx="12" cy="8" r="3.3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2z"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 6 0 0 1 14 0v2zm13-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 5 5"/>',
  coin: '<path d="m12 2 8.5 5v10L12 22l-8.5-5V7z"/><path d="m12 6 4.5 3v6L12 18l-4.5-3V9z"/>',
  gear: '<path d="m9 3 1-1h4l1 3 2 1 3-.1 2 4-2 2v2l1.5 2-2 4-3-1-2 1-1 2h-4l-1-2-2-1-3 1-2-4 2-2v-3L2 9l2-4 3 1 2-1z"/><circle cx="12" cy="12" r="3"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  map: '<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zm6-2v15m8-12v15"/>',
  signal: '<path d="M3 19v-3m5 3v-6m5 6V9m5 10V5"/>',
  bars: '<path d="M4 19v-3m5 3v-7m5 7V8m5 11V4"/>',
  play: '<path d="m6 3 15 9-15 9z" fill="currentColor" stroke="none"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  badge: '<path d="M4 3h16v10l-8 8-8-8z"/><path d="m8 10 3 3 5-6"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10m-5-17 10 6"/>',
  keys: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1m-11 4h10"/>',
  audio: '<path d="m3 9 4 0 5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="m3 9 4 0 5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
  pause: '<path d="M7 5v14m10-14v14" stroke-width="4"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  shield: '<path d="m12 2 9 4-1 8c-1 4-6 7-8 8-2-1-7-4-8-8L3 6z"/>'
};
function iconHTML(key) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + glyphs[key] + '</svg>';
}
function icons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach(i => i.innerHTML = iconHTML(i.dataset.icon));
}
function toast(s) {
  const el = $('toast');
  el.textContent = s;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}
function syncHome() {
  profile.refresh();
  const s = profile.s,
    m = MOD[s.settings.mode] || MOD.solo;
  $('balance').textContent = s.coins;
  $('headLevel').textContent = 'LIV. ' + profile.level;
  $('cardpass').textContent = 'Livello ' + profile.level + ' / 100';
  $('xpbar').style.width = (profile.level === 100 ? 100 : s.xp % 300 / 3) + '%';
  $('cardmission').textContent = quests.filter(([k, n], i) => questPeriod(i) === 0 && (s.quests[0].values[k] || 0) >= n).length + ' / ' + quests.filter((_, i) => questPeriod(i) === 0).length + ' giornaliere';
  $('cardskin').textContent = COS.skin[s.equip.skin][0];
  $('modeval').textContent = m[1];
  $('modehint').textContent = m[2];
  $('modeicon').innerHTML = iconHTML(m[4]);
  $('population').textContent = (m[0] === 'custom' ? s.custom.count : m[5]) + ' partecipant' + (m[5] === 1 ? 'e' : 'i');
  $('difficulty').value = m[0] === 'arena' ? 'Esperto' : s.settings.diff;
  $('difficulty').disabled = ['arena', 'creative'].includes(m[0]);
  $('soundbtn').innerHTML = '<i data-icon="' + (s.settings.sfx || s.settings.music ? 'audio' : 'mute') + '"></i> ' + (s.settings.sfx || s.settings.music ? 'Audio attivo' : 'Audio spento');
  icons($('soundbtn'));
  audio.settings(s.settings);
}
function button(name, label, cls = 'act', extra = '') {
  return '<button class="' + cls + '" data-action="' + name + '" ' + extra + '>' + label + '</button>';
}
function dialog(view, title, body, kicker = 'CENTRO OPERATIVO', wide = false) {
  const prev = dialogView;
  cancelAnimationFrame(portraitFrame);
  if (!prev) lastFocus = document.activeElement;
  if (prev === 'replay-player' && view !== prev) stopReplay();
  dialogView = view;
  $('dkicker').textContent = kicker;
  $('dtitle').textContent = title;
  $('dbody').innerHTML = body;
  $('dialog').classList.toggle('wide', wide);
  $('overlay').hidden = false;
  document.body.style.overflow = 'hidden';
  icons($('dbody'));
  if (game) {
    game.paused = view !== 'inventory';
    resetInput();
  }
  if (prev !== view) {
    $('dbody').scrollTop = 0;
    $('dialog').querySelector('.dialoghead button').focus({
      preventScroll: true
    });
  }
}
function closeDialog(resume = true) {
  stopReplay();
  cancelAnimationFrame(portraitFrame);
  dialogView = '';
  $('overlay').hidden = true;
  document.body.style.overflow = '';
  if (game && resume) {
    game.paused = false;
    resetFrameClock();
    screenCanvas.focus({
      preventScroll: true
    });
  } else if (lastFocus?.isConnected) lastFocus.focus({
    preventScroll: true
  });
  syncHome();
}
function closeForView() {
  if (dialogView === 'result') {
    leaveGame();
    return;
  }
  if (game && ['controls', 'settings', 'debug-checks'].includes(dialogView)) {
    openPause();
    return;
  }
  closeDialog();
}
function openModes() {
  const m = profile.status.mode;
  let html = '<div class="grid3">' + MODES.map(a => '<button class="tile ' + (a[0] === m ? 'on' : '') + '" data-mode="' + a[0] + '"><i data-icon="' + a[4] + '"></i><b>' + a[1] + '</b><small>' + a[3] + '</small></button>').join('') + '</div>';
  if (m === 'custom') html += '<h3 class="titleline">Regole personalizzate</h3>' + settingNumber('Partecipanti', 'count', profile.s.custom.count, 2, 100) + settingSelect('Dimensione squadra', 'team', [1, 2, 4], profile.s.custom.team) + settingSelect('Velocità tempesta', 'storm', [.5, 1, 1.5, 2], profile.s.custom.storm);
  html += '<div class="opts">' + button('close', 'Conferma modalità', 'act hot') + '</div>';
  dialog('modes', 'Modalità di gioco', html, 'SCHIERAMENTO', true);
}
function settingSelect(label, id, values, val) {
  return '<label class="setting">' + label + '<select data-setting="' + id + '">' + values.map(x => '<option ' + (x === val ? 'selected' : '') + '>' + x + '</option>').join('') + '</select></label>';
}
function settingNumber(label, id, val, lo, hi) {
  return '<label class="setting">' + label + '<input type="number" data-setting="' + id + '" value="' + val + '" min="' + lo + '" max="' + hi + '"></label>';
}
function checkbox(label, id, val) {
  return '<label class="setting">' + label + '<input type="checkbox" data-setting="' + id + '" ' + (val ? 'checked' : '') + '></label>';
}
let category = 'skin',
  careerTab = 'stats',
  invSlot = 0,
  atlasPing = null;
function tabs(data, current, key) {
  return '<div class="tabs">' + Object.entries(data).map(([v, n]) => '<button class="pill ' + (v === current ? 'on' : '') + '" data-' + key + '="' + v + '">' + n + '</button>').join('') + '</div>';
}
function portrait() {
  const el = $('portrait');
  if (!el) return;
  const c = el.getContext('2d');
  const draw = ts => {
    if (!el.isConnected) return;
    c.clearRect(0, 0, el.width, el.height);
    Art.avatar(c, el.width / 2, el.height * .49, el.height * .79, profile.color('skin'), ts / 1000, profile.color('bag'), profile.color('pick'), profile.color('glider'));
    portraitFrame = requestAnimationFrame(draw);
  };
  portraitFrame = requestAnimationFrame(draw);
}
function openCos(shop = false) {
  const s = profile.s,
    items = COS[category];
  let body = tabs(CAT, category, 'cat') + '<div class="lockergrid"><canvas id="portrait" class="portrait" width="300" height="320"></canvas><div>' + items.map(([name, color, price], i) => {
    const owned = s.owned[category].includes(i),
      equipped = s.equip[category] === i;
    return '<button class="gearitem ' + (equipped ? 'on' : '') + '" data-gear="' + i + '"><span class="swatch" style="background:' + color + '"></span><b>' + name + '</b><small>' + (equipped ? 'Equipaggiato' : owned ? 'Equipaggia' : shop ? price + ' monete' : 'Sblocca nel negozio · ' + price + ' monete') + '</small></button>';
  }).join('') + '<p class="soft">Saldo · ' + s.coins + ' monete</p></div></div>';
  dialog(shop ? 'shop' : 'locker', shop ? 'Negozio oggetti' : 'Armadietto', body, shop ? 'EMPORIO DI KAIRON' : 'EQUIPAGGIAMENTO', true);
  portrait();
}
function gear(i) {
  const s = profile.s,
    owned = s.owned[category],
    price = COS[category][i][2];
  if (owned.includes(i)) {
    s.equip[category] = i;
    audio.play('edit');
  } else if (dialogView !== 'shop') {
    openCos(true);
    return;
  } else if (s.coins < price) {
    toast('Servono altre ' + (price - s.coins) + ' monete');
    return;
  } else {
    s.coins -= price;
    owned.push(i);
    s.equip[category] = i;
    audio.play('reward');
  }
  profile.save();
  syncHome();
  openCos(dialogView === 'shop');
}
function openMissions() {
  profile.refresh();
  let html = '';
  for (let j = 0; j < 2; j++) {
    const q = profile.s.quests[j];
    html += '<h3 class="titleline">' + (j ? 'Settimanali' : 'Giornaliere') + '</h3>';
    for (const [i, quest] of quests.entries()) {
      if (questPeriod(i) !== j) continue;
      const [key, max, name, reward] = quest,
        v = Math.min(max, Math.floor(q.values[key] || 0)),
        done = q.claimed[i];
      html += '<div class="missionrow"><div><b>' + name + '</b><div class="bar"><i style="width:' + v / max * 100 + '%"></i></div><small>' + v + ' / ' + max + ' · ' + reward + ' monete</small></div><button class="act ' + (v >= max && !done ? 'hot' : '') + '" data-claim="' + i + '" ' + (v < max || done ? 'disabled' : '') + '>' + (done ? 'Riscossa' : v >= max ? 'Riscuoti' : 'In corso') + '</button></div>';
    }
  }
  dialog('missions', 'Missioni', html, 'CONTRATTI DI FRONTIERA');
}
function passGift(i) {
  return i % 10 === 0 ? 100 : 20;
}
let passStart = 1;
function openPass() {
  const s = profile.s,
    l = profile.level,
    per = clamp(s.xp % 300 / 3, 0, 100);
  let html = '<div class="box"><div class="spread"><strong>Livello ' + l + ' / 100</strong><small>' + s.xp + ' PE totali</small></div><div class="bar"><i style="width:' + (l === 100 ? 100 : per) + '%"></i></div><small>' + (l === 100 ? 'Pass completato' : 300 - s.xp % 300 + ' PE al prossimo livello') + '</small></div><h3 class="titleline">Ricompense · livelli ' + passStart + '–' + (passStart + 9) + '</h3><div class="grid2">';
  for (let i = passStart; i < passStart + 10; i++) {
    html += '<button class="tile ' + (i <= l && !s.claims[i] ? 'on' : '') + '" data-pass="' + i + '" ' + (i > l || s.claims[i] ? 'disabled' : '') + '><b>Livello ' + i + '</b><small>' + passGift(i) + ' monete · ' + (s.claims[i] ? 'Riscosso' : i <= l ? 'Riscuoti' : 'Bloccato') + '</small></button>';
  }
  html += '</div><div class="row opts">' + button('passprev', 'Precedenti', 'act', passStart === 1 ? 'disabled' : '') + button('passnext', 'Successivi', 'act', passStart === 91 ? 'disabled' : '') + '</div>';
  dialog('pass', 'Pass battaglia', html, 'STAGIONE 01 · FRONTIERA ZERO');
}
function openCareer() {
  const s = profile.s,
    st = s.stats;
  let html = tabs({
    stats: 'Statistiche',
    rank: 'Classifica locale'
  }, careerTab, 'career');
  if (careerTab === 'stats') {
    html += '<div class="grid3">' + [['Vittorie', st.wins], ['Eliminazioni', st.kills], ['Partite concluse', st.games], ['Miglior piazzamento', s.best ? '#' + s.best : '—'], ['Livello pass', profile.level], ['Punti arena', s.arena]].map(([k, v]) => '<div class="box"><div class="bigvalue">' + v + '</div><small>' + k + '</small></div>').join('') + '</div>';
    html += '<h3 class="titleline">Operazioni di Kairon</h3><div class="grid3">' +
      [['Accettate', st.contractsStarted], ['Completate', st.contractsCompleted], ['Fallite', st.contractsFailed],
        ...KAIRON_TYPES.map(type => [type.name, st['operation_' + type.id]])].map(([label, total]) =>
        '<div class="box"><div class="bigvalue">' + (total || 0) + '</div><small>' + label + '</small></div>').join('') + '</div>';
  } else {
    const hist = s.history.slice().sort((a, b) => a.rank - b.rank || b.kills - a.kills || b.xp - a.xp);
    html += '<p class="soft">I tuoi risultati su questo dispositivo, ordinati per piazzamento ed eliminazioni.</p><div class="tableline"><b>Partita</b><b>Posizione</b><b>Eliminazioni</b></div>' + hist.map(a => '<div class="tableline"><span>' + escapeHtml(a.mode) + ' · ' + escapeHtml(a.date) + '</span><span>#' + a.rank + '</span><span>' + a.kills + '</span></div>').join('');
    if (!hist.length) html += '<p class="soft">Completa la prima partita per entrare in classifica.</p>';
  }
  dialog('career', 'Carriera', html, 'PROFILO RECLUTA');
}
let atlasView = {x: .5, y: .5, zoom: 1, dragged: false};
function openAtlas() {
  let island = game?.island;
  if (!island) {
    if (!mapPreview) mapPreview = new Island(731);
    island = mapPreview;
  }
  dialog(game ? 'map' : 'atlas', 'Isola di Kairon', '<canvas id="atlas" class="atlas" width="600" height="600" aria-label="Mappa di Kairon"></canvas><p class="soft">Trascina per spostare la mappa, usa la rotellina per ingrandire e tocca un punto per segnalarlo.' + (game?.operations.enabled ? ' I simboli ! indicano i terminali disponibili. I simboli dorati evidenziano l’operazione attiva.' : '') + '</p><div class="row opts">' + button('unping', 'Rimuovi indicatore') + button('close', game ? 'Torna in partita' : 'Torna alla lobby', 'act hot') + '</div>', 'MAPPA TATTICA');
  atlasView = {x: .5, y: .5, zoom: 1, dragged: false};
  const canvas = $('atlas');
  canvas.style.touchAction = 'none';
  const redraw = () => drawMap(canvas.getContext('2d'), island, game, true, atlasPing, atlasView);
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    drag = {x:e.clientX, y:e.clientY, startX:e.clientX, startY:e.clientY};
    atlasView.dragged = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = canvas.getBoundingClientRect();
    atlasView.x = clamp(atlasView.x - (e.clientX-drag.x) / r.width / atlasView.zoom, 0, 1);
    atlasView.y = clamp(atlasView.y - (e.clientY-drag.y) / r.height / atlasView.zoom, 0, 1);
    if (Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4) atlasView.dragged = true;
    drag.x=e.clientX; drag.y=e.clientY;
    redraw();
  });
  canvas.addEventListener('pointerup', () => {drag=null;});
  canvas.addEventListener('pointercancel', () => {drag=null;});
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    atlasView.zoom = clamp(atlasView.zoom * Math.exp(-e.deltaY * .001), 1, 8);
    redraw();
  }, {passive:false});
  redraw();
}
function openPause() {
  if (!game) return;
  let html = '<div class="grid2">' + button('resume', 'Riprendi la partita', 'act hot') + button('map', 'Mappa tattica') + button('inventory', 'Inventario') + button('settings', 'Impostazioni') + button('controls', 'Comandi') + button('leave', game.sandbox ? 'Concludi sessione' : 'Abbandona partita') + '</div>';
  if (profile.status.debug) html += '<div class="row opts">' + button('debug-checks', 'Verifiche diagnostiche') + '</div>';
  if (!game.player.alive) html += '<div class="opts">' + button('nextspec', 'Cambia spettatore') + '</div>';
  dialog('pause', 'In pausa', html, MOD[game.mode][1].toUpperCase());
}
function openResult() {
  const g = game;
  if (!g) return;
  const r = g.result;
  dialog('result', r.win ? 'Vittoria reale' : 'Partita conclusa', '<div class="box"><div class="bigvalue">#' + g.place + '</div><strong>' + r.reason + '</strong></div><div class="grid3 opts">' + [['Eliminazioni', g.player.kills], ['Esperienza', '+' + g.reward.xp], ['Monete', '+' + g.reward.coins]].map(([n, v]) => '<div class="box"><div class="bigvalue">' + v + '</div><small>' + n + '</small></div>').join('') + '</div><div class="row opts">' + button('leave', 'Torna alla lobby', 'act hot') + button('again', 'Gioca ancora') + (!r.win && !g.sandbox && new Set(g.actors.filter(a => a.alive).map(a => a.team)).size > 1 ? button('spectate', 'Osserva partita') : '') + '</div>', 'RISULTATO · ' + MOD[g.mode][1].toUpperCase());
}
function openVending(workbench = false) {
  const a = game.player;
  dialog('vending', workbench ? 'Banco armi Orione' : 'Distributore', '<p class="soft">Credito partita · ' + a.gold + ' monete</p><div class="grid2 opts">' + (workbench ? '' : button('buyheal', 'Medikit · 5 monete')) + button(workbench ? 'upgrade-bench' : 'upgrade', 'Potenzia arma attiva · 15 monete') + '</div>', 'OFFICINE DI KAIRON');
}
function resetInput() {
  input.keys.clear();
  input.heldCodes.clear();
  Object.assign(controllerState, {x: 0, y: 0, aim: null, fire: false, precise: false, sprint: false, crouch: false});
  input.fire = false;
  input.tapFire = false;
  input.climb = false;
  input.precise = false;
  input.stick = {
    x: 0,
    y: 0
  };
  input.crouch = false;
  input.sprint = false;
  input.aimWorld = null;
  document.querySelector('.stick b')?.style.removeProperty('transform');
}
function startGame(customMap = null, overrideMode = null) {
  if (game) leaveGame();
  closeDialog(false);
  resetInput();
  audio.unlock();
  audio.lobby(false);
  audio.play('start');
  lastHud = '';
  initFrameClock();
  input.touchAim = null;
  input.hasMouse = false;
  input.zoom = 1;
  const mode = overrideMode || profile.status.mode;
  game = new Game(mode, customMap);
  game.ping = atlasPing ? {
    ...atlasPing
  } : null;
  if (profile.status.recordReplay) game.recorder = new MatchRecorder(game, Math.floor(replayLimit() * .8));
  mapPreview = null;
  $('lobby').hidden = true;
  $('arena').hidden = false;
  setupTouch();
  screenCanvas.focus();
  drawGame(game);
  updateHud(game);
  updateDiagnostics(game);
  frameId = requestAnimationFrame(frame);
}
function leaveGame() {
  if (!game) {
    closeDialog();
    return;
  }
  const g = game;
  g.bank(false);
  cancelAnimationFrame(frameId);
  game = null;
  renderObjects.clear();
  renderLoot.clear();
  resetInput();
  closeDialog(false);
  $('arena').hidden = true;
  $('lobby').hidden = false;
  audio.lobby(true);
  syncHome();
  if (g.customMap) return openMapEditor();
  $('play').focus({
    preventScroll: true
  });
}

// Input da tastiera, mouse e touch
function toggleBuild() {
  if (!game || !game.canBuild) {
    toast('Costruzioni disattivate in questa modalità');
    return;
  }
  if (!game.player.alive || game.player.down) return;
  game.building = !game.building;
  game.creativeTool = 'build';
  game.player.task = null;
  toast(game.building ? 'Costruzioni attive' : 'Arma equipaggiata');
}
function choosePart(i) {
  if (!game?.canBuild) return;
  game.shape = PARTS[i];
  game.creativeTool = 'build';
  game.building = true;
  game.player.task = null;
}
function cycleMat() {
  game.mat = MATERIAL[(MATERIAL.indexOf(game.mat) + 1) % 3];
  toast(MATNAME[game.mat]);
}
function emote() {
  const a = game?.player;
  if (!a?.alive || a.down || a.state !== 'ground') return;
  a.emote = 2.2;
  audio.play('emote');
  toast(COS.emote[profile.s.equip.emote][0]);
}
function rotateOrReload() {
  if (game.building) {
    game.rot = (game.rot + 1) % 4;
    audio.play('edit');
  } else game.reload(game.player);
}
function spectateNext() {
  const living = game.actors.filter(a => a.alive);
  if (!living.length) return;
  game.spec = living[(living.indexOf(game.spec) + 1) % living.length];
  toast('Spettatore · ' + game.spec.name);
}
function touchMenu() {
  dialog('touchmenu', 'Azioni rapide', '<div class="grid3">' + [['pickaxe', 'Piccone'], ['reload', 'Ricarica / ruota'], ['editwall', 'Porta / finestra'], ['material', 'Materiale'], ['crouch', 'Accovacciati'], ['sprint', 'Sprint'], ['slide', 'Scivolata'], ['climb', 'Arrampicata'], ['emote', 'Emote'], ['inventory', 'Zaino'], ['build', 'Costruzioni'], ['part0', 'Muro'], ['part1', 'Pavimento'], ['part2', 'Rampa'], ['part3', 'Tetto'], ['precise', 'Mira precisa']].map(([k, n]) => button(k, n)).join('') + '</div>', 'COMANDI TOUCH');
}
function action(k) {
  if (settingsAction(k) || mapEditorAction(k) || replayAction(k) || diagnosticsAction(k)) return;
  if (k === 'home') {
    if (game) return;
    closeDialog();
    return;
  }
  if (k === 'controls') return openControls();
  if (k === 'settings') return openSettings();
  if (k === 'close') return closeForView();
  if (k === 'resume') return closeDialog();
  if (k === 'modes') return openModes();
  if (k === 'play') return startGame();
  if (k === 'again') return startGame(game?.customMap || null, game?.mode);
  if (k === 'locker' || k === 'shop') return openCos(k === 'shop');
  if (k === 'missions') return openMissions();
  if (k === 'career') return openCareer();
  if (k === 'pass') {
    passStart = Math.min(91, Math.floor((profile.level - 1) / 10) * 10 + 1);
    return openPass();
  }
  if (k === 'passprev' || k === 'passnext') {
    passStart = clamp(passStart + (k === 'passnext' ? 10 : -10), 1, 91);
    return openPass();
  }
  if (k === 'atlas' || k === 'map') return openAtlas();
  if (k === 'unping') {
    if (game) game.ping = null;
    atlasPing = null;
    return openAtlas();
  }
  if (k === 'sound') {
    const on = !(profile.status.sfx || profile.status.music);
    profile.status.music = on;
    profile.status.sfx = on;
    profile.save();
    syncHome();
    return;
  }
  if (!game) return;
  const a = game.player;
  if (k === 'pause') return openPause();
  if (k === 'leave') return leaveGame();
  if (k === 'inventory') {
    invSlot = Math.max(0, a.inv.slot);
    return openInventory();
  }
  if (k === 'nextspec') {
    spectateNext();
    return closeDialog();
  }
  if (k === 'spectate') {
    game.watching = true;
    game.ended = false;
    spectateNext();
    return closeDialog();
  }
  if (k === 'touchmenu') return touchMenu();
  if (k === 'buyheal' || k === 'upgrade' || k === 'upgrade-bench') {
    const cost = k === 'buyheal' ? 5 : 15;
    if (a.gold < cost) return toast('Credito partita insufficiente');
    if (k === 'buyheal') {
      if (!a.inv.take(a.inv.make('medkit')).ok) return toast('Libera uno slot nello zaino');
    } else {
      const it = a.inv.held;
      if (!WEAPONS[it?.id]?.ammo || it.rarity >= 6) return toast('Seleziona un’arma potenziabile');
      it.rarity++;
    }
    a.gold -= cost;
    audio.play('reward');
    return openVending(k === 'upgrade-bench');
  }
  if (k === 'equip') {
    a.select(invSlot);
    game.building = false;
    return closeDialog();
  }
  if (k === 'drop') {
    game.discard(a, invSlot);
    return openInventory();
  }
  if (k === 'swap') {
    const from = a.inv.slot;
    if (from < 0) return toast('Equipaggia prima uno slot');
    [a.inv.slots[from], a.inv.slots[invSlot]] = [a.inv.slots[invSlot], a.inv.slots[from]];
    a.task = null;
    return openInventory();
  }
  if (dialogView === 'touchmenu' || dialogView === 'inventory') closeDialog();
  if (k === 'pickaxe') {
    a.select(-1);
    game.building = false;
  } else if (k === 'reload') rotateOrReload();else if (k === 'build') toggleBuild();else if (k === 'editwall') game.edit();else if (k === 'material') cycleMat();else if (k === 'crouch') input.crouch = !input.crouch;else if (k === 'sprint') input.sprint = !input.sprint;else if (k === 'slide' && a.alive && !a.down && a.stamina > 12 && !a.vehicle) {
    a.slide = .57;
    a.slideAngle = a.angle;
    a.boost = false;
    a.stamina -= 10;
  } else if (k === 'climb') input.climb = !input.climb;else if (k === 'precise') input.precise = !input.precise;else if (k === 'emote') emote();else if (k.startsWith('part')) choosePart(Number(k.slice(-1)));else if (k === 'jump') game.jump();else if (k === 'use') {
    if (!a.alive) spectateNext();else game.interact();
  }
}
document.addEventListener('pointerdown', () => audio.unlock(), {
  once: true
});
document.addEventListener('keydown', () => audio.unlock(), {
  once: true
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (!game || dialogView) audio.play('click', 0, .35);
  if (d.action) return action(d.action);
  if (d.bind) return beginBinding(b);
  if (d.mode) {
    profile.status.mode = d.mode;
    profile.save();
    syncHome();
    return openModes();
  }
  if (d.cat) {
    category = d.cat;
    return openCos(dialogView === 'shop');
  }
  if (d.gear !== undefined) return gear(+d.gear);
  if (d.career) {
    careerTab = d.career;
    return openCareer();
  }
  if (d.pass !== undefined) {
    const i = +d.pass;
    if (i <= profile.level && !profile.s.claims[i]) {
      profile.s.claims[i] = true;
      profile.s.coins += passGift(i);
      profile.save();
      audio.play('reward');
      syncHome();
      openPass();
    }
    return;
  }
  if (d.claim !== undefined) {
    profile.refresh();
    const i = +d.claim;
    if (!Number.isInteger(i) || !quests[i]) return;
    const [k, n,, reward] = quests[i],
      q = profile.s.quests[questPeriod(i)];
    if (!q.claimed[i] && (q.values[k] || 0) >= n) {
      q.claimed[i] = true;
      profile.s.coins += reward;
      profile.s.xp += reward;
      profile.save();
      audio.play('reward');
      syncHome();
      openMissions();
    }
    return;
  }
  if (!game) return;
  if (d.slot !== undefined) {
    game.player.select(+d.slot);
    game.building = false;
    lastHud = '';
    updateHud(game);
  }
  if (d.inventory !== undefined) {
    invSlot = Number(d.inventory);
    openInventory();
  }
  if (d.editor) {
    game.creativeTool = d.editor;
    game.building = d.editor === 'build';
    closeDialog();
  }
});
document.addEventListener('change', e => {
  const el = e.target,
    k = el.dataset.setting;
  if (el.id === 'difficulty') {
    profile.status.diff = el.value;
    profile.save();
    return;
  }
  if (!k) return;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (['count', 'team', 'storm'].includes(k)) {
    v = Number(v);
    if (k === 'count') v = clamp(Math.round(v) || 2, 2, 100);
    profile.s.custom[k] = v;
    el.value = v;
  } else {
    if (typeof profile.status[k] === 'number') v = Number(v) || 0;
    const preset = GRAPHICS_PRESETS[v];
    const graphics = Object.hasOwn(GRAPHICS_PRESETS.Alta, k);
    profile.s.settings = sanitizeSettings({...profile.status, [k]: v,
      ...(k === 'quality' && preset ? preset : {}), ...(graphics ? {quality: 'Personalizzata'} : {})});
    if (k === 'replayBudget') persistReplays(replayArchive());
    if (k === 'quality' || k === 'debug') openSettings();
    else if (graphics) $('dbody').querySelector('[data-setting=quality]').value = 'Personalizzata';
  }
  profile.save();
  syncHome();
  if (game && ['touch', 'left', 'buttons', 'touchRange'].includes(k)) setupTouch();
});
document.addEventListener('click', e => {
  if (e.target === $('overlay')) closeForView();
  if (e.target.id !== 'atlas') return;
  if (atlasView.dragged) { atlasView.dragged = false; return; }
  const el = e.target,
    r = el.getBoundingClientRect(),
    island = game?.island || mapPreview,
    p = {
      x: clamp(atlasView.x + ((e.clientX - r.left) / r.width - .5) / atlasView.zoom, 0, 1) * island.size,
      y: clamp(atlasView.y + ((e.clientY - r.top) / r.height - .5) / atlasView.zoom, 0, 1) * island.size
    };
  if (game) game.ping = p;else atlasPing = p;
  drawMap(el.getContext('2d'), island, game, true, atlasPing, atlasView);
  audio.play('pickup', 0, .5);
});
icons();
syncHome();
audio.lobby(true);
if (profile.recovered) toast('Backup del profilo recuperato');
