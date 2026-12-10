const GRAPHICS_PRESETS = {
  Prestazioni: {shadows: false, particles: 0, atmosphere: false, lighting: false, animations: 10, decoration: 20, resolution: .65},
  Bassa: {shadows: false, particles: 35, atmosphere: false, lighting: false, animations: 15, decoration: 50, resolution: .8},
  Media: {shadows: true, particles: 70, atmosphere: true, lighting: true, animations: 30, decoration: 75, resolution: 1},
  Alta: {shadows: true, particles: 100, atmosphere: true, lighting: true, animations: 60, decoration: 100, resolution: 1.55},
  Ultra: {shadows: true, particles: 100, atmosphere: true, lighting: true, animations: 120, decoration: 100, resolution: 2}
};

const DEFAULT_BINDINGS = {
  KeyW: 'KeyW', KeyA: 'KeyA', KeyS: 'KeyS', KeyD: 'KeyD',
  ShiftLeft: 'ShiftLeft', ControlLeft: 'ControlLeft', Space: 'Space', KeyE: 'KeyE',
  KeyR: 'KeyR', KeyQ: 'KeyQ', KeyZ: 'KeyZ', KeyX: 'KeyX', KeyC: 'KeyC', KeyV: 'KeyV',
  KeyG: 'KeyG', KeyF: 'KeyF', Digit1: 'Digit1', Digit2: 'Digit2', Digit3: 'Digit3',
  Digit4: 'Digit4', Digit5: 'Digit5', Digit6: 'Digit6', Tab: 'Tab', KeyM: 'KeyM', KeyB: 'KeyB', KeyT: 'KeyT'
};
const VALID_KEY = /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|ShiftLeft|ControlLeft|Space|Tab|Enter|Backspace|Home|End|PageUp|PageDown|Insert|Delete|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backquote|Minus|Equal|Backslash)$/;
const normalizeKey = code => code === 'ShiftRight' ? 'ShiftLeft' : code === 'ControlRight' ? 'ControlLeft' : code;
const keyLabel = code => ({Space: 'Spazio', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→'}[code] || code.replace(/^(Key|Digit)/, ''));
const keyHint = action => keyLabel(profile.status.bindings[action] || action);

function defaultSettings() {
  return {
    mode: 'solo', diff: 'Normale', quality: 'Alta', ...GRAPHICS_PRESETS.Alta,
    fpsLimit: 0, power: false, showFps: false, debug: false, reduceMotion: false,
    volume: .62, music: true, sfx: true, touch: 'Auto', left: false,
    buttons: 1, touchRange: 28, marker: '#ff934e',
    sensitivity: 1, deadzone: .18, controller: true, bindings: {...DEFAULT_BINDINGS},
    recordReplay: true, replayBudget: 2
  };
}

function sanitizeSettings(raw) {
  const s = defaultSettings();
  if (!raw || typeof raw !== 'object') return s;
  if (Object.hasOwn(MOD, raw.mode)) s.mode = raw.mode;
  if (['Facile', 'Normale', 'Difficile', 'Esperto'].includes(raw.diff)) s.diff = raw.diff;
  if (Object.hasOwn(GRAPHICS_PRESETS, raw.quality)) {
    s.quality = raw.quality;
    Object.assign(s, GRAPHICS_PRESETS[s.quality]);
  } else if (raw.quality === 'Personalizzata') {
    s.quality = raw.quality;
  }
  for (const k of ['shadows', 'atmosphere', 'lighting', 'power', 'showFps', 'debug', 'reduceMotion', 'music', 'sfx', 'left', 'controller', 'recordReplay']) {
    if (typeof raw[k] === 'boolean') s[k] = raw[k];
  }
  for (const [k, lo, hi] of [
    ['particles', 0, 100], ['animations', 5, 120], ['decoration', 0, 100], ['resolution', .5, 2],
    ['volume', 0, 1], ['buttons', .8, 1.35], ['touchRange', 18, 54], ['sensitivity', .25, 2],
    ['deadzone', .05, .6], ['replayBudget', .5, 3]
  ]) {
    if (typeof raw[k] === 'number' && Number.isFinite(raw[k])) s[k] = clamp(raw[k], lo, hi);
  }
  if ([0, 30, 45, 60, 90, 120].includes(raw.fpsLimit)) s.fpsLimit = raw.fpsLimit;
  if (['Auto', 'Attivi', 'Disattivi'].includes(raw.touch)) s.touch = raw.touch;
  if (typeof raw.marker === 'string' && /^#[\da-f]{6}$/i.test(raw.marker)) s.marker = raw.marker;
  const bindings = {...DEFAULT_BINDINGS};
  for (const k of Object.keys(bindings)) {
    const code = raw.bindings?.[k];
    if (typeof code === 'string' && VALID_KEY.test(code)) bindings[k] = code;
  }
  if (!raw.bindings?.KeyT) {
    const occupied = new Set(Object.entries(bindings).filter(([id]) => id !== 'KeyT').map(([, code]) => code));
    bindings.KeyT = ['KeyT', 'KeyH', 'KeyJ', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(k => 'Key' + k),
      'Digit7', 'Digit8', 'Digit9', 'Digit0'].find(code => !occupied.has(code));
  }
  if (new Set(Object.values(bindings)).size === Object.keys(bindings).length) s.bindings = bindings;
  return s;
}

const reducedMotionMedia = matchMedia('(prefers-reduced-motion: reduce)');
const motionReduced = (settings = profile.status) => settings.reduceMotion || reducedMotionMedia.matches;
const visualTime = (time, settings = profile.status) => motionReduced(settings) ? 0 :
  Math.floor(time * settings.animations) / settings.animations;
