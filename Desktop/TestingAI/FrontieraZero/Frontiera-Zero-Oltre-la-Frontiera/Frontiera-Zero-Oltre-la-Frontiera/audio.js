// Audio direzionale e musica
class GameAudio {
  constructor() {
    this.ctx = null;
    this.level = 0.68;
    this.musicOn = true;
    this.sfxOn = true;
    this.inLobby = false;
    this.active = new Set();
    this.timer = null;
    this.lastPlayed = new Map();
    this.step = 0;
    this.ahead = 0;
    this.tempo = 0.26;
    this.chords = [[50, 57, 60, 65], [46, 53, 57, 62], [48, 55, 60, 64], [43, 50, 55, 62]];
    this.melody = [null, 69, null, null, 65, null, null, 72, null, null, 69, null, 67, null, null, null];
    this.guns = {
      pistol: [450, 94, 2100, 0.105, 0.29],
      rifle: [280, 67, 2700, 0.125, 0.37],
      shotgun: [170, 45, 1700, 0.25, 0.48],
      smg: [390, 105, 3300, 0.08, 0.24],
      sniper: [630, 48, 1450, 0.36, 0.45],
      rocket: [135, 37, 1150, 0.46, 0.4],
      grenade: [220, 68, 840, 0.18, 0.26],
      nova: [870, 90, 1800, 0.28, 0.34],
      arc: [1270, 180, 2400, 0.19, 0.26]
    };
  }
  unlock() {
    const root = typeof window !== 'undefined' ? window : globalThis;
    const Audio = root.AudioContext || root.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!this.ctx) {
        this.ctx = new Audio();
        const c = this.ctx;
        this.main = c.createGain();
        this.fx = c.createGain();
        this.score = c.createGain();
        this.main.gain.value = this.level;
        this.fx.gain.value = this.sfxOn ? 0.62 : 0;
        this.score.gain.value = 0;
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -13;
        limiter.knee.value = 16;
        limiter.ratio.value = 6;
        this.fx.connect(this.main);
        this.score.connect(this.main);
        this.main.connect(limiter);
        limiter.connect(c.destination);
        const length = Math.ceil(c.sampleRate * 0.76);
        this.noise = c.createBuffer(1, length, c.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        const pending = this.ctx.resume();
        if (pending && pending.catch) pending.catch(() => {});
      }
      this.syncMusic();
    } catch {
      this.ctx = null;
    }
  }
  settings({
    volume,
    music,
    sfx
  } = {}) {
    if (Number.isFinite(volume)) this.level = Math.max(0, Math.min(1, volume));
    if (typeof music === 'boolean') this.musicOn = music;
    if (typeof sfx === 'boolean') this.sfxOn = sfx;
    if (!this.ctx) return;
    this.main.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.025);
    this.fx.gain.setTargetAtTime(this.sfxOn ? 0.62 : 0, this.ctx.currentTime, 0.02);
    this.syncMusic();
  }
  lobby(value) {
    this.inLobby = Boolean(value);
    if (this.ctx) this.syncMusic();
  }
  syncMusic() {
    const on = this.musicOn && this.inLobby && this.level > 0;
    this.score.gain.setTargetAtTime(on ? 0.43 : 0, this.ctx.currentTime, 0.045);
    if (on && this.timer === null) {
      this.ahead = this.ctx.currentTime + 0.05;
      this.step = 0;
      this.tick();
      this.timer = setInterval(() => this.tick(), 140);
    } else if (!on && this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
      for (const voice of this.active) {
        if (voice.music) this.fadeVoice(voice);
      }
    }
  }
  tick() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || typeof document !== 'undefined' && document.hidden) return;
    if (this.ahead < c.currentTime) this.ahead = c.currentTime + 0.025;
    while (this.ahead < c.currentTime + 0.28) {
      const step = this.step % 16;
      const bar = Math.floor(this.step / 16);
      const chord = this.chords[bar % this.chords.length];
      const at = this.ahead;
      if (step === 0) {
        chord.forEach((note, i) => this.note(note, 3.75, i ? 0.055 : 0.085, at + i * 0.035, (i - 1.5) * 0.24, 0.48));
      }
      if (step % 4 === 0 || step === 10) this.note(chord[0] - 12, 0.34, 0.11, at, 0, 0.025);
      const melodic = this.melody[(step + bar % 2 * 3) % 16];
      if (melodic !== null) {
        const pitch = melodic + (bar % 4 === 3 ? -5 : 0);
        this.note(pitch, 0.68, 0.068, at, -0.3, 0.025);
        this.note(pitch, 0.48, 0.025, at + 0.39, 0.48, 0.04);
      }
      this.ahead += this.tempo;
      this.step = (this.step + 1) % 64;
    }
  }
  note(midi, duration, level, when, pan, attack) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    this.voice('sine', hz, hz, duration, level, when, pan, true, attack);
  }
  fadeVoice(voice) {
    if (voice.stopping) return;
    voice.stopping = true;
    const now = this.ctx.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0.0001, now, 0.01);
    try {
      voice.source.stop(now + 0.045);
    } catch {/* Already ended. */}
  }
  voice(type, from, to, duration, level, when, pan, music = false, attack = 0.005) {
    if (this.active.size >= 76 || level < 0.001) return;
    const c = this.ctx;
    const noisy = type === 'noise';
    const source = noisy ? c.createBufferSource() : c.createOscillator();
    const gain = c.createGain();
    const filter = noisy ? c.createBiquadFilter() : null;
    const stereo = typeof c.createStereoPanner === 'function' && pan !== 0 ? c.createStereoPanner() : null;
    let pitch;
    if (noisy) {
      source.buffer = this.noise;
      source.loop = duration > this.noise.duration;
      filter.type = 'lowpass';
      filter.Q.value = 0.66;
      source.connect(filter);
      filter.connect(gain);
      pitch = filter.frequency;
    } else {
      source.type = type;
      source.connect(gain);
      pitch = source.frequency;
    }
    pitch.setValueAtTime(from, when);
    if (from !== to) pitch.exponentialRampToValueAtTime(to, when + duration);
    const envelope = gain.gain;
    envelope.setValueAtTime(0.0001, when);
    envelope.exponentialRampToValueAtTime(level, when + Math.min(duration * 0.45, attack));
    envelope.exponentialRampToValueAtTime(0.0001, when + duration);
    const bus = music ? this.score : this.fx;
    if (stereo) {
      stereo.pan.value = pan;
      gain.connect(stereo);
      stereo.connect(bus);
    } else gain.connect(bus);
    const voice = {
      source,
      gain,
      music,
      stopping: false
    };
    this.active.add(voice);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (filter) filter.disconnect();
      if (stereo) stereo.disconnect();
      this.active.delete(voice);
    };
    source.start(when);
    source.stop(when + duration + 0.009);
  }
  play(name, pan = 0, power = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.sfxOn || !this.level || !Number.isFinite(power) || power <= 0) return;
    const now = this.ctx.currentTime;
    const last = this.lastPlayed.get(name);
    const spacing = this.guns[name] || name === 'hit' ? 0.028 : 0.055;
    if (last !== undefined && now - last < spacing) return;
    this.lastPlayed.set(name, now);
    const pos = Number.isFinite(pan) ? Math.max(-1, Math.min(1, pan)) : 0;
    const strength = Math.min(1.4, power);
    const layer = (type, f, end, len, amp, delay = 0, attack = 0.005) => {
      this.voice(type, f, end, len, amp * strength, now + 0.004 + delay, pos, false, attack);
    };
    const ring = (freqs, beat, amp, len = 0.24) => freqs.forEach((f, i) => layer('sine', f, f, len, amp, i * beat, 0.012));
    const gun = this.guns[name];
    if (gun) {
      const [from, to, cutoff, dur, amp] = gun;
      layer(name === 'arc' || name === 'nova' ? 'triangle' : 'sine', from, to, dur, amp);
      layer('noise', cutoff * (0.9 + Math.random() * 0.2), 260, dur * 0.92, amp * 0.65);
      return;
    }
    switch (name) {
      case 'click':
        layer('triangle', 720, 550, 0.065, 0.11);
        break;
      case 'start':
        ring([196, 293.66, 392, 587.33], 0.074, 0.21, 0.38);
        break;
      case 'jump':
        layer('sine', 135, 315, 0.15, 0.18);
        break;
      case 'land':
        layer('noise', 750, 120, 0.18, 0.24);
        layer('sine', 100, 46, 0.12, 0.16);
        break;
      case 'pickaxe':
        layer('noise', 2300, 680, 0.14, 0.22);
        layer('triangle', 620, 280, 0.17, 0.15);
        break;
      case 'hit':
        layer('triangle', 920, 420, 0.055, 0.18);
        break;
      case 'shield':
        layer('triangle', 1110, 270, 0.22, 0.21);
        layer('sine', 1660, 525, 0.16, 0.11, 0.03);
        break;
      case 'explode':
        layer('noise', 3050, 74, 0.69, 0.57);
        layer('sine', 145, 29, 0.52, 0.52);
        break;
      case 'pickup':
        ring([659.25, 880], 0.055, 0.15, 0.16);
        break;
      case 'chest':
        ring([329.63, 440, 554.37, 880], 0.078, 0.22, 0.45);
        break;
      case 'build':
        layer('noise', 1050, 190, 0.13, 0.28);
        layer('triangle', 170, 74, 0.11, 0.2);
        break;
      case 'edit':
        ring([587.33, 783.99], 0.046, 0.11, 0.13);
        break;
      case 'reload':
        layer('noise', 1600, 490, 0.1, 0.26);
        layer('triangle', 410, 165, 0.095, 0.17, 0.16);
        break;
      case 'heal':
        ring([392, 493.88, 587.33], 0.09, 0.13, 0.32);
        break;
      case 'elim':
        ring([659.25, 880, 987.77], 0.073, 0.17, 0.28);
        break;
      case 'hurt':
        layer('triangle', 181, 56, 0.22, 0.29);
        break;
      case 'victory':
        ring([392, 493.88, 587.33, 783.99, 987.77], 0.13, 0.27, 0.64);
        break;
      case 'defeat':
        ring([392, 349.23, 293.66, 196], 0.17, 0.22, 0.52);
        break;
      case 'storm':
        layer('triangle', 160, 255, 0.64, 0.24, 0, 0.18);
        layer('triangle', 160, 255, 0.64, 0.17, 0.72, 0.18);
        break;
      case 'vehicle':
        layer('triangle', 55, 134, 0.4, 0.24);
        layer('noise', 460, 860, 0.28, 0.12);
        break;
      case 'portal':
        layer('sine', 180, 1120, 0.49, 0.22, 0, 0.09);
        layer('triangle', 285, 1420, 0.45, 0.12, 0.08, 0.09);
        break;
      case 'emote':
        ring([440, 554.37, 659.25, 554.37, 880], 0.103, 0.14);
        break;
      case 'contract-start':
        ring([440, 659.25, 880], 0.075, 0.12);
        break;
      case 'contract-fail':
        ring([440, 349.23, 261.63], 0.12, 0.14);
        break;
      case 'reward':
        ring([523.25, 659.25, 783.99, 1046.5], 0.085, 0.16, 0.46);
        break;
      case 'dive':
        layer('noise', 290, 2400, 0.68, 0.35, 0, 0.15);
        layer('sine', 380, 95, 0.51, 0.15);
        break;
    }
  }
}
