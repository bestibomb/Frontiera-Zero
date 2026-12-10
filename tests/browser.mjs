import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const options = Object.fromEntries(process.argv.slice(2).map(argument => argument.slice(2).split(/=(.*)/s, 2)));
const browser = options.browser || process.env.CHROME_BIN || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'chromium');
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'frontiera-zero-test-'));
let chrome;
let socket;
let requestId = 0;
const pending = new Map(), errors = [];

async function send(method, params = {}) {
  const id = ++requestId;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Timeout ' + method));
    }, 35000);
    pending.set(id, {resolve, reject, timeout});
    socket.send(JSON.stringify({id, method, params}));
  });
}

async function evaluate(expression) {
  const response = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
  return response.result.value;
}

async function openGame(directory, url) {
  const target = url || pathToFileURL(path.resolve(directory, 'index.html')).href;
  const navigation = await send('Page.navigate', {url: target});
  if (navigation.errorText) throw new Error(navigation.errorText);
  for (let i = 0; i < 80; i++) {
    await delay(50);
    if (await evaluate("document.readyState === 'complete' && typeof Game === 'function' && location.href === " + JSON.stringify(target))) return;
  }
  throw new Error('Il gioco non si è avviato');
}

async function saveScreenshot(name) {
  const result = await send('Page.captureScreenshot', {format: 'png'});
  await fs.writeFile(path.join(options.screenshots, name + '.png'), Buffer.from(result.data, 'base64'));
}

async function benchmark(directory, url) {
  await openGame(directory, url);
  return evaluate(String.raw`(() => {
    profile.s.settings = defaultSettings();
    profile.status.recordReplay = false;
    let seed = 41;
    Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const samples = [];
    let terrainHash;
    for (let round = 0; round < 6; round++) {
      seed = 41;
      const created = performance.now();
      const g = new Game('solo');
      const initMs = performance.now() - created;
      if (!round) {
        let hash = 2166136261;
        for (const mask of [g.island.wet, g.island.hills, g.island.roadCell]) {
          for (const value of mask) hash = Math.imul(hash ^ value, 16777619);
        }
        terrainHash = hash >>> 0;
      }
      g.testing = true;
      g.watching = true;
      g.actors.forEach(a => Object.assign(a, a.dest, {state: 'ground'}));
      g.cam.x = g.player.x;
      g.cam.y = g.player.y;
      g.indexActors();
      drawGame(g);
      screenCanvas.getContext('2d').getImageData(0, 0, 1, 1);
      const start = performance.now();
      for (let i = 0; i < 180; i++) g.step(1 / 60);
      const stepped = performance.now();
      if (g.time < 2.99) throw new Error('Benchmark interrotto a ' + g.time + ' s');
      for (let i = 0; i < 90; i++) drawGame(g);
      screenCanvas.getContext('2d').getImageData(0, 0, 1, 1);
      const rendered = performance.now();
      if (round) samples.push([(stepped - start) / 180, (rendered - stepped) / 90, initMs]);
    }
    const median = i => samples.map(sample => sample[i]).sort((a,b) => a-b)[2].toFixed(3);
    return {simulationMs: median(0), renderingMs: median(1), initMs: median(2), terrainHash, samples};
  })()`);
}

async function liveBenchmark() {
  await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1.5, mobile: false});
  await openGame(root, options.url);
  for (const preset of ['Alta', 'Prestazioni']) {
    await evaluate(`(() => {
      let seed = 42;
      Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
      profile.s.settings = {...defaultSettings(), ...GRAPHICS_PRESETS[${JSON.stringify(preset)}], quality: ${JSON.stringify(preset)},
        recordReplay: false, fpsLimit: 60};
      startGame(null, 'training');
      game.time = 30;
      game.player.protect = 100;
      const pos = game.island.safePoint(15163, 8890);
      for (const a of game.actors) {
        const angle = a.id * 2.399963, r = a.player ? 0 : 78 + a.id * 9;
        Object.assign(a, {x: pos.x + Math.cos(angle) * r, y: pos.y + Math.sin(angle) * r, state: 'ground'});
      }
      Object.assign(game.cam, pos);
      game.indexActors();
    })()`);
    await delay(8000);
    const snapshot = await evaluate(`(() => {
      const report = diagnosticSnapshot(game);
      return {preset: report.graphics.preset, fps: report.fps, elapsed: game.time - 30,
        resolution: [screenCanvas.width, screenCanvas.height], render: report.render, memory: report.memory,
        actors: report.entities.actors, startActors: game.actors.length};
    })()`);
    console.log('IN PARTITA ' + JSON.stringify(snapshot));
    await evaluate('leaveGame(); void 0');
  }
}

try {
  chrome = spawn(browser, [
    '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions',
    '--disable-background-networking', ...(options['no-sandbox'] !== undefined ? ['--no-sandbox', '--disable-gpu'] : []), '--user-data-dir=' + temp, 'about:blank'
  ], {windowsHide: true, stdio: 'ignore'});
  let spawnError;
  chrome.on('error', error => { spawnError = error; });
  let port;
  for (let attempt = 0; attempt < 120 && !port; attempt++) {
    if (spawnError) throw spawnError;
    if (chrome.exitCode !== null) throw new Error('Chromium è terminato prima di aprire DevTools (' + chrome.exitCode + ')');
    try { [port] = (await fs.readFile(path.join(temp, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/); } catch { await delay(100); }
  }
  assert(port, 'Porta DevTools indisponibile');
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, {once: true});
    socket.addEventListener('error', reject, {once: true});
  });
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data), call = pending.get(message.id);
    if (call) {
      clearTimeout(call.timeout);
      pending.delete(message.id);
      if (message.error) call.reject(new Error(message.error.message));
      else call.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description);
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', {enabled: true});
  const runtime = await evaluate('navigator.userAgent');
  console.log(runtime);
  await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await openGame(root, options.url);
  if (options.atlas) {
    const png = await evaluate(`(() => {
      const island = new Island(731), poster = island.surface(1420, 1490), c = poster.getContext('2d');
      const map = island.surface(1280);
      drawMap(map.getContext('2d'), island, null, true);
      c.fillStyle = '#172831';
      c.fillRect(0, 0, poster.width, poster.height);
      c.textBaseline = 'alphabetic';
      c.fillStyle = '#a1e9d8';
      c.font = 'bold 19px sans-serif';
      c.fillText('FRONTIERA ZERO  /  CARTA OPERATIVA DI KAIRON', 70, 38);
      c.fillStyle = '#f4ebd0';
      c.font = 'bold 46px sans-serif';
      c.fillText('Neo Frontiera · 2.0 Test', 70, 91);
      c.drawImage(map, 70, 113);
      c.strokeStyle = '#afdfd3';
      c.strokeRect(70, 113, 1280, 1280);
      c.textAlign = 'left';
      c.font = 'bold 20px sans-serif';
      const legend = [['#a1e9d8', 'Espansione 1.2'], ['#fff0c8', 'Località storica'],
        ['#455b66', 'Strada'], ['#b8a17d', 'Ponte'], ['#f67a38', 'Lava'], ['#c489ff', 'Anomalia']];
      legend.forEach(([color, label], i) => {
        c.fillStyle = color;
        c.fillRect(70 + i * 220, 1430, 16, 16);
        c.fillStyle = '#f4ebd0';
        c.fillText(label, 94 + i * 220, 1445);
      });
      return poster.toDataURL('image/png').split(',')[1];
    })()`);
    await fs.writeFile(options.atlas, Buffer.from(png, 'base64'));
  }
  const tests = await fs.readFile(new URL('./regression.js', import.meta.url), 'utf8');
  const reports = await evaluate(tests);
  const ascentTests = await fs.readFile(new URL('./ascent.js', import.meta.url), 'utf8');
  reports.push(...await evaluate(ascentTests));
  const neoTests = await fs.readFile(new URL('./neo.js', import.meta.url), 'utf8');
  reports.push(...await evaluate(neoTests));
  console.log('SUPERFICIE ' + await evaluate(`(() => {const a = new Island(731), b = new Island(731,null,true); let prima=0,dopo=0; for(let y=64;y<a.size;y+=128) for(let x=64;x<a.size;x+=128) {prima+=!b.water(x,y); dopo+=!a.water(x,y);} return ((dopo/prima-1)*100).toFixed(1)+'%';})()`));
  for (const result of reports) console.log((result.error ? 'FAIL' : 'PASS') + ' ' + result.name + (result.error ? '\n  ' + result.error : ''));

  if (options.screenshots) {
    await fs.mkdir(options.screenshots, {recursive: true});
    await evaluate('openMapEditor(); void 0');
    await saveScreenshot('editor-desktop');
    await evaluate("action('pass'); void 0");
    await saveScreenshot('pass-desktop');
    await evaluate("action('locker'); void 0");
    await saveScreenshot('armadietto-desktop');
    await evaluate('closeDialog(); void 0');
  }
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  await send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5});
  if (options.screenshots) {
    await evaluate('openSettings(); void 0');
    await saveScreenshot('settings-mobile');
    await evaluate('closeDialog(); void 0');
  }
  {
    const career = await evaluate("(() => {const e = document.querySelector('#primary [data-action=career]'); const r = e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
    await send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{...career, id: 3}]});
    await send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await delay(120);
    assert.equal(await evaluate("dialogView === 'career' && document.documentElement.scrollWidth <= innerWidth"), true, 'Navigazione Carriera su mobile');
    await evaluate("action('pass'); void 0");
    assert.equal(await evaluate("$('dbody').scrollWidth <= $('dbody').clientWidth + 1"), true, 'Pass mobile senza overflow');
    if (options.screenshots) await saveScreenshot('pass-mobile');
    await evaluate("action('locker'); void 0");
    assert.equal(await evaluate("$('dbody').scrollWidth <= $('dbody').clientWidth + 1"), true, 'Armadietto mobile senza overflow');
    if (options.screenshots) await saveScreenshot('armadietto-mobile');
    await evaluate('closeDialog(); void 0');
    console.log('PASS Touch Chrome DevTools · navigazione carriera, pass e armadietto');
  }
  await evaluate("profile.status.mode = 'training'; profile.status.touch = 'Attivi'; startGame(); void 0");
  const stick = await evaluate("(() => {const r = document.querySelector('.stick').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
  await send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{...stick, id: 1}]});
  await send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: stick.x + 31, y: stick.y, id: 1}]});
  assert.equal(await evaluate("activeInput === 'touch' && input.stick.x > .7"), true, 'Joystick touch');
  await send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  assert.equal(await evaluate('input.stick.x'), 0, 'Rilascio del joystick');
  console.log('PASS Touch Chrome DevTools · joystick, cattura e rilascio');
  await evaluate(`(() => {
    const entry = game.island.links.find(o => !o.layer && o.pair.layer === 'cripta');
    Object.assign(game.player, {x:entry.x, y:entry.y, task:null});
    game.cam.x = entry.x;
    game.cam.y = entry.y;
  })()`);
  assert.equal(await evaluate('game.nearby(game.player)?.o?.pair?.layer'), 'cripta', 'Prompt per l’ingresso');
  const use = await evaluate("(() => {const e = document.querySelector('[data-action=use]'); if (!e) return null; const r = e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
  assert(use, 'Pulsante Usa non disponibile');
  assert.equal(await evaluate(`document.elementFromPoint(${use.x}, ${use.y})?.closest('button')?.dataset.action`),
    'use', 'Bersaglio del tocco');
  {
    await send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{...use, id: 2}]});
    await send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await delay(350);
    assert.equal(await evaluate('game.player.layer'), 'cripta', 'Ingresso al sotterraneo touch');
    console.log('PASS Touch Chrome DevTools · apertura ingresso Cripta Nord');
    if (options.screenshots) await saveScreenshot('cripta-mobile');
  }
  await evaluate('leaveGame(); void 0');
  await send('Emulation.setTouchEmulationEnabled', {enabled: false});
  await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});

  await send('Network.enable');
  await send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await evaluate("action('training'); void 0");
  assert.equal(await evaluate("!navigator.onLine && game.mode === 'training' && !$('arena').hidden"), true,
    'Avvio partita con rete disattivata');
  await delay(350);
  assert(await evaluate('game.time > 0'), 'Simulazione con rete disattivata');
  await evaluate('leaveGame(); void 0');
  await send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
  console.log('PASS Partita e simulazione con rete disattivata dopo il caricamento');

  assert.deepEqual(errors, [], 'Eccezioni JavaScript nella pagina');
  assert.equal(reports.filter(report => report.error).length, 0, 'Regressioni browser');
  if (options.baseline || options['baseline-url']) {
    const baseline = await benchmark(options.baseline, options['baseline-url']);
    const current = await benchmark(root, options.url);
    console.log('BASELINE ' + JSON.stringify(baseline));
    console.log('ATTUALE  ' + JSON.stringify(current));
    if (options['same-terrain'] !== undefined) assert.equal(current.terrainHash, baseline.terrainHash, 'Maschere del terreno modificate');
  }
  if (options.live !== undefined) await liveBenchmark();
  assert.deepEqual(errors, [], 'Eccezioni JavaScript durante il benchmark');
} finally {
  socket?.close();
  if (chrome && chrome.exitCode === null && chrome.pid) {
    const exited = new Promise(resolve => chrome.once('exit', resolve));
    chrome.kill();
    await Promise.race([exited, delay(2500)]);
  }
  try { await fs.rm(temp, {recursive: true, force: true, maxRetries: 2, retryDelay: 100}); } catch { /* Chrome may still be closing handles. */ }
}
