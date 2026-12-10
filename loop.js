const SIMULATION_STEP = 1 / 60;
let accumulator = 0, lastTime = 0, hudTimer = 0, autoRes = 1, avgFrame = .016, slowTimer = 0;
let lastDraw = 0;
let drawInterval = 0;
let nextDraw = 0;
let lastMeasurement = 0;
const frameMetrics = {fps: 0, update: 0, render: 0, simulation: 0};

function resetFrameClock() {
  lastTime = 0;
  accumulator = 0;
  lastDraw = 0;
  nextDraw = 0;
}

function initFrameClock() {
  resetFrameClock();
  autoRes = 1;
  avgFrame = .016;
  slowTimer = 0;
  hudTimer = 0;
  lastMeasurement = 0;
  resetDiagnosticSamples();
  Object.assign(frameMetrics, {fps: 0, update: 0, render: 0, simulation: 0});
}

function frame(stamp) {
  if (!game) return;
  frameId = requestAnimationFrame(frame);
  if (document.hidden) return;
  pollGamepad();
  const raw = lastTime ? Math.max(0, (stamp - lastTime) / 1000) : SIMULATION_STEP;
  lastTime = stamp;
  if (game.paused) {
    accumulator = 0;
    return;
  }

  const settings = profile.status;
  const start = performance.now();
  accumulator += Math.min(raw, .09);
  while (accumulator >= SIMULATION_STEP && !game.paused) {
    game.step(SIMULATION_STEP);
    game.recorder?.sample(game);
    accumulator -= SIMULATION_STEP;
  }
  frameMetrics.update += performance.now() - start;
  hudTimer -= raw;

  const limit = settings.power ? Math.min(30, settings.fpsLimit || 30) : settings.fpsLimit;
  const interval = limit ? 1000 / limit : 0;
  if (interval !== drawInterval) {
    nextDraw = stamp;
    drawInterval = interval;
  }
  if (stamp + .25 < nextDraw) return;
  if (lastDraw) {
    const elapsed = stamp - lastDraw;
    frameMetrics.fps += (1000 / elapsed - frameMetrics.fps) * .12;
  }
  if (interval) nextDraw += Math.max(1, Math.floor((stamp - nextDraw) / interval) + 1) * interval;
  else nextDraw = stamp;
  lastDraw = stamp;

  const renderStart = performance.now();
  drawGame(game, accumulator);
  frameMetrics.render = performance.now() - renderStart;
  frameMetrics.simulation = frameMetrics.update;
  trackDiagnosticFrame(frameMetrics.render);
  if (hudTimer <= 0) {
    hudTimer = .13;
    updateHud(game);
  }
  if (stamp - lastMeasurement >= 250) {
    updateDiagnostics(game);
    lastMeasurement = stamp;
  }
  frameMetrics.update = 0;
  avgFrame += (Math.min(.1, raw) - avgFrame) * .035;
  slowTimer += Math.min(.05, raw);
  if (slowTimer > 2) {
    slowTimer = 0;
    if (avgFrame > .024) autoRes = Math.max(.56, autoRes - .1);
    else if (avgFrame < .018) autoRes = Math.min(1, autoRes + .04);
  }
}
