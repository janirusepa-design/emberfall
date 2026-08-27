// load order is core -> entities -> render-ui. plain globals, not modules.

"use strict";

const CFG = {
  TILE: 34,
  MAP_W: 108,
  MAP_H: 84,
  MAX_FLOORS: 11,
  BOSS_EVERY: 3,
  FIXED_STEP: 1 / 60,
  MAX_STEPS: 5,
  CAM_LERP: 0.115,
  CAM_LEAD: 0.16,
  LIGHT_RES: 4,
  PIXEL: 2,
  FOV_MIN: 3.4,
  FOV_MAX: 11.5,
  TORCH_DRAIN: 1.15,
  EMBER_MAX: 120,
  BRAZIER_FEED: 26,
  BRAZIER_REACH: 78,
  DARK_THRESHOLD: 0.22,
  CHARGE_TIME: 0.5,
  HEAVY_COST: 8,
  FLARE_DRAIN: 7.5,
  FLARE_RADIUS: 2.35,
  FLARE_RAMP: 5.5,
  MAX_PARTICLES: 1400,
  MAX_FLOATS: 90,
  HITSTOP_MAX: 0.14,
  PICKUP_RADIUS: 26,
  BASE_XP: 26,
  XP_CURVE: 1.34,
};

const T = {
  VOID:    0,
  FLOOR:   1,
  WALL:    2,
  DOOR:    3,
  STAIRS:  4,
  ALTAR:   5,
  CHEST:   6,
  SPIKE:   7,
  BRAZIER: 8,
  RUBBLE:  9,
  WATER:  10,
  CRACK:  11,
};

const SOLID = new Set([T.VOID, T.WALL, T.BRAZIER, T.RUBBLE]);
const OPAQUE = new Set([T.VOID, T.WALL, T.RUBBLE]);

function isSolid(t)  { return SOLID.has(t); }
function isOpaque(t) { return OPAQUE.has(t); }

const TAU = Math.PI * 2;
const PI  = Math.PI;

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function clamp01(v)       { return clamp(v, 0, 1); }
function lerp(a, b, t)    { return a + (b - a) * t; }
function invLerp(a, b, v) { return b === a ? 0 : (v - a) / (b - a); }
function remap(v, a, b, c, d) { return lerp(c, d, clamp01(invLerp(a, b, v))); }
function sign(v)          { return v < 0 ? -1 : (v > 0 ? 1 : 0); }
function sq(v)            { return v * v; }

function dist(ax, ay, bx, by)  { return Math.hypot(bx - ax, by - ay); }
function dist2(ax, ay, bx, by) { return sq(bx - ax) + sq(by - ay); }
function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return d;
}

function angleApproach(a, b, maxStep) {
  const d = angleDelta(a, b);
  if (Math.abs(d) <= maxStep) return b;
  return a + sign(d) * maxStep;
}

function damp(a, b, lambda, dt) {
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
}

function normalise(x, y) {
  const m = Math.hypot(x, y);
  if (m < 1e-6) return { x: 0, y: 0, m: 0 };
  return { x: x / m, y: y / m, m };
}

function inCone(ax, ay, facing, half, reach, px, py) {
  const d = dist(ax, ay, px, py);
  if (d > reach) return false;
  return Math.abs(angleDelta(facing, angleTo(ax, ay, px, py))) <= half;
}

const Ease = {
  outQuad:   t => t * (2 - t),
  inOutCubic:t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  outBack:   t => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  outElastic: t => {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;
  },
};

class Rand {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.state = this.seed;
  }
  next() {
    this.state = (this.state + 0x6D2B79F5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  float(a = 1, b) { return b === undefined ? this.next() * a : a + this.next() * (b - a); }
  int(a, b)       { return b === undefined ? Math.floor(this.next() * a) : a + Math.floor(this.next() * (b - a + 1)); }
  bool(p = 0.5)   { return this.next() < p; }
  sign()          { return this.next() < 0.5 ? -1 : 1; }
  angle()         { return this.next() * TAU; }
  pick(arr)       { return arr[Math.floor(this.next() * arr.length)]; }
  gauss(mean = 0, sd = 1) {
    const s = (this.next() + this.next() + this.next()) / 3;
    return mean + (s - 0.5) * 3.4641 * sd;
  }
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  weighted(items, key = 'weight') {
    let total = 0;
    for (const it of items) total += (it[key] || 0);
    if (total <= 0) return this.pick(items);
    let roll = this.next() * total;
    for (const it of items) {
      roll -= (it[key] || 0);
      if (roll <= 0) return it;
    }
    return items[items.length - 1];
  }
  sample(arr, n) {
    const copy = arr.slice();
    this.shuffle(copy);
    return copy.slice(0, Math.min(n, copy.length));
  }
}

const fxRand = new Rand((Math.random() * 0xFFFFFFFF) >>> 0);

const NOISE_SIZE = 256;
const noiseTable = (() => {
  const r = new Rand(1337);
  const t = new Float32Array(NOISE_SIZE);
  for (let i = 0; i < NOISE_SIZE; i++) t[i] = r.next();
  return t;
})();

function noise1(x) {
  const i = Math.floor(x);
  const f = x - i;
  const a = noiseTable[((i % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE];
  const b = noiseTable[(((i + 1) % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE];
  const u = f * f * (3 - 2 * f);
  return lerp(a, b, u);
}

function noise2(x, y) {
  return (noise1(x * 1.0 + y * 57.0) + noise1(y * 1.0 + x * 31.0)) * 0.5;
}

function fbm(x, y, octaves = 3) {
  let sum = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += noise2(x * freq, y * freq) * amp;
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

function rgba(r, g, b, a = 1) { return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgba(lerp(A.r, B.r, t), lerp(A.g, B.g, t), lerp(A.b, B.b, t), 1);
}

function shade(hex, amt, alpha = 1) {
  const c = hexToRgb(hex);
  return rgba(clamp(c.r * amt, 0, 255), clamp(c.g * amt, 0, 255), clamp(c.b * amt, 0, 255), alpha);
}

function withAlpha(hex, a) {
  const c = hexToRgb(hex);
  return rgba(c.r, c.g, c.b, a);
}

const PAL = {
  frost:    '#8fb8c4',
  ember:    '#e2662a',
  emberDim: '#8f3f16',
  blood:    '#c0392b',
  bloodDim: '#6b1c16',
  bone:     '#d8caae',
  boneDim:  '#93876f',
  gold:     '#d9a03c',
  venom:    '#8aa35e',
  chill:    '#a8c8d6',
};

const N = o => ({ n: o });

const SFX = {
  swing:   { gap: 60, layers: [N({ decay: 0.13, gain: 0.11, type: 'bandpass', freq: 1700, freqTo: 500, q: 1.1 })] },
  hit:     { gap: 40, layers: [N({ decay: 0.1, gain: 0.2, freq: 1500, freqTo: 260 }),
                               { freq: 180, freqTo: 70, type: 'triangle', decay: 0.11, gain: 0.16 }] },
  crit:    { layers: [N({ decay: 0.16, gain: 0.24, type: 'bandpass', freq: 2600, freqTo: 600, q: 2 }),
                      { freq: 880, freqTo: 240, type: 'square', decay: 0.15, gain: 0.1 },
                      { freq: 140, freqTo: 55, decay: 0.2, gain: 0.2 }] },
  hurt:    { layers: [{ freq: 240, freqTo: 90, type: 'sawtooth', decay: 0.26, gain: 0.2, filter: { freq: 900 } },
                      N({ decay: 0.2, gain: 0.14, freq: 800, freqTo: 200 })] },
  block:   { layers: [{ freq: 620, freqTo: 400, type: 'square', decay: 0.09, gain: 0.11 },
                      N({ decay: 0.07, gain: 0.12, type: 'highpass', freq: 2400 })] },
  shoot:   { gap: 45, layers: [{ freq: 700, freqTo: 260, type: 'sawtooth', decay: 0.12, gain: 0.09, filter: { freq: 2200 } },
                               N({ decay: 0.08, gain: 0.07, type: 'highpass', freq: 1600 })] },
  arcane:  { layers: [{ freq: 420, freqTo: 1180, decay: 0.3, gain: 0.13 },
                      { freq: 630, freqTo: 1760, type: 'triangle', decay: 0.26, gain: 0.07, delay: 0.02 }] },
  fire:    { layers: [N({ decay: 0.34, gain: 0.19, freq: 1900, freqTo: 300 }),
                      { freq: 90, freqTo: 38, decay: 0.36, gain: 0.2 }] },
  ice:     { layers: [{ freq: 1500, freqTo: 2900, decay: 0.22, gain: 0.09 },
                      N({ decay: 0.24, gain: 0.1, type: 'highpass', freq: 3000 })] },
  boom:    { layers: [N({ decay: 0.62, gain: 0.34, freq: 2400, freqTo: 90 }),
                      { freq: 120, freqTo: 26, decay: 0.72, gain: 0.34 },
                      { freq: 62, freqTo: 20, type: 'triangle', decay: 0.85, gain: 0.24, delay: 0.03 }] },
  dash:    { layers: [N({ decay: 0.18, gain: 0.13, type: 'bandpass', freq: 900, freqTo: 2400, q: 0.8 })] },
  pickup:  { layers: [{ freq: 720, decay: 0.09, gain: 0.11 },
                      { freq: 1080, decay: 0.12, gain: 0.08, delay: 0.055 }] },
  coin:    { gap: 55, layers: [{ freq: 1180, type: 'triangle', decay: 0.07, gain: 0.06 },
                               { freq: 1560, type: 'triangle', decay: 0.1, gain: 0.05, delay: 0.04 }] },
  potion:  { layers: [{ freq: 300, freqTo: 900, decay: 0.32, gain: 0.14 },
                      N({ decay: 0.3, gain: 0.05, type: 'bandpass', freq: 1400, q: 3 })] },
  unlock:  { layers: [{ freq: 300, freqTo: 620, type: 'square', decay: 0.16, gain: 0.09 },
                      { freq: 900, decay: 0.3, gain: 0.08, delay: 0.13 }] },
  death:   { layers: [{ freq: 300, freqTo: 40, type: 'sawtooth', decay: 1.5, gain: 0.26, filter: { freq: 700 } },
                      N({ decay: 1.3, gain: 0.14, freq: 900, freqTo: 90 })] },
  enemydie:{ gap: 50, layers: [{ freq: 340, freqTo: 70, type: 'sawtooth', decay: 0.3, gain: 0.13, filter: { freq: 1100 } },
                               N({ decay: 0.26, gain: 0.13, freq: 1200, freqTo: 180 })] },
  bosswake:{ layers: [{ freq: 70, freqTo: 44, type: 'sawtooth', decay: 2.2, gain: 0.3, filter: { freq: 420 } },
                      { freq: 105, freqTo: 66, type: 'square', decay: 1.9, gain: 0.13, filter: { freq: 500 }, delay: 0.12 },
                      N({ decay: 1.7, gain: 0.16, freq: 620, freqTo: 110 })] },
  roar:    { layers: [{ freq: 130, freqTo: 58, type: 'sawtooth', decay: 0.9, gain: 0.26, filter: { freq: 640 } },
                      N({ decay: 0.85, gain: 0.2, type: 'bandpass', freq: 420, q: 0.7 })] },
  drip:    { gap: 140, layers: [{ freq: 1500, freqTo: 620, decay: 0.16, gain: 0.05 },
                                N({ decay: 0.1, gain: 0.03, type: 'bandpass', freq: 2400, q: 4 })] },
  rumble:  { layers: [N({ decay: 2.4, gain: 0.09, freq: 220, freqTo: 40 }),
                      { freq: 46, freqTo: 30, decay: 2.6, gain: 0.1 }] },
  ui:      { layers: [{ freq: 640, decay: 0.05, gain: 0.05 }] },
  error:   { layers: [{ freq: 200, freqTo: 140, type: 'square', decay: 0.16, gain: 0.08 }] },

  levelup: { layers: [], chord: { f: [523.25, 659.25, 783.99, 1046.5], step: 0.085,
                                  opts: { type: 'triangle', decay: 0.42, gain: 0.13 } } },
  stairs:  { layers: [], chord: { f: [392, 330, 262], step: 0.13, opts: { decay: 0.6, gain: 0.14 } } },
  shrine:  { layers: [], chord: { f: [261.6, 392, 523.25], step: 0.06, opts: { decay: 0.9, gain: 0.1 } } },
};

const Sound = {
  ctx: null,
  master: null,
  musicBus: null,
  sfxBus: null,
  noiseBuf: null,
  ready: false,
  muted: false,
  lastPlay: {},

  init() {
    if (this.ready) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (e) {
      return;
    }

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;

    const tame = this.ctx.createBiquadFilter();
    tame.type = 'highshelf';
    tame.frequency.value = 5200;
    tame.gain.value = -5;

    this.master.connect(tame);
    tame.connect(this.ctx.destination);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.9;
    this.sfxBus.connect(this.master);

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.24;
    this.musicBus.connect(this.master);

    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.ready = true;
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  now() { return this.ctx ? this.ctx.currentTime : 0; },

  throttle(key, ms) {
    const t = performance.now();
    if (this.lastPlay[key] && t - this.lastPlay[key] < ms) return false;
    this.lastPlay[key] = t;
    return true;
  },

  tone(opts) {
    if (!this.ready || this.muted) return;
    const {
      freq = 440, freqTo = null, type = 'sine',
      attack = 0.005, decay = 0.16, gain = 0.2,
      detune = 0, delay = 0, filter = null, q = 1, pan = 0,
    } = opts;

    const t0 = this.now() + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + decay);
    osc.detune.value = detune;

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);

    let node = osc;
    if (filter) {
      const f = this.ctx.createBiquadFilter();
      f.type = filter.type || 'lowpass';
      f.frequency.value = filter.freq || 900;
      f.Q.value = q;
      node.connect(f);
      node = f;
    }

    if (pan !== 0 && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      node.connect(p);
      node = p;
    }

    node.connect(g);
    g.connect(this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + attack + decay + 0.03);
  },

  noise(opts) {
    if (!this.ready || this.muted) return;
    const {
      decay = 0.2, gain = 0.2, type = 'lowpass',
      freq = 1200, freqTo = null, q = 1, delay = 0, pan = 0,
    } = opts;

    const t0 = this.now() + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;

    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (freqTo !== null) f.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + decay);
    f.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

    let node = f;
    if (pan !== 0 && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      f.connect(p);
      node = p;
    }

    src.connect(f);
    node.connect(g);
    g.connect(this.sfxBus);
    src.start(t0);
    src.stop(t0 + decay + 0.05);
  },

  play(name, pan = 0) {
    if (!this.ready || this.muted) return;
    const spec = SFX[name];
    if (!spec) return;
    if (spec.gap && !this.throttle(name, spec.gap)) return;

    for (const layer of spec.layers) {
      if (layer.n === undefined) {
        this.tone(Object.assign({ pan }, layer));
      } else {
        this.noise(Object.assign({ pan }, layer.n));
      }
    }
    if (spec.chord) {
      spec.chord.f.forEach((freq, i) =>
        this.tone(Object.assign({ freq, delay: i * spec.chord.step, pan }, spec.chord.opts)));
    }
  },

  panFor(worldX) {
    if (!G.player) return 0;
    return clamp((worldX - G.player.x) / 420, -0.75, 0.75);
  },

  at(name, worldX) { this.play(name, this.panFor(worldX)); },

  droneNodes: [],
  startDrone(rootHz) {
    if (!this.ready) return;
    this.stopDrone();
    const t0 = this.now();
    [1, 1.5, 2.005].forEach((mult, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const f = this.ctx.createBiquadFilter();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.value = rootHz * mult;
      osc.detune.value = (i - 1) * 6;
      f.type = 'lowpass';
      f.frequency.value = 380;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.05 / (i + 1), t0 + 3.5);
      osc.connect(f); f.connect(g); g.connect(this.musicBus);
      osc.start(t0);
      this.droneNodes.push({ osc, g });
    });
  },
  stopDrone() {
    const t0 = this.now();
    for (const n of this.droneNodes) {
      try {
        n.g.gain.cancelScheduledValues(t0);
        n.g.gain.setValueAtTime(n.g.gain.value, t0);
        n.g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
        n.osc.stop(t0 + 1.3);
      } catch (e) {  }
    }
    this.droneNodes = [];
  },
};

const $ = id => document.getElementById(id);

const ICONS = {
  blade:  'M12 2 L15 9 L13 21 L11 21 L9 9 Z',
  axe:    'M5 3 L13 3 L17 8 L11 11 L11 21 L9 21 L9 11 Z',
  hammer: 'M4 5 H14 V10 H11 V21 H8 V10 H4 Z M14 5 H20 V10 H14 Z',
  bow:    'M6 2 C15 6 15 18 6 22 M6 2 L6 22 M6 12 H19',
  staff:  'M12 2 L15 6 L12 10 L9 6 Z M12 10 V22',
  spark:  'M12 2 L14 9 L21 12 L14 15 L12 22 L10 15 L3 12 L10 9 Z',
  chain:  'M4 8 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M14 16 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M9 10 L15 14',
  plate:  'M12 2 L20 5 V12 C20 17 16 21 12 22 C8 21 4 17 4 12 V5 Z',
  cloak:  'M8 2 L12 5 L16 2 L20 8 L17 9 V21 H7 V9 L4 8 Z',
  ring:   'M12 7 a6 6 0 1 0 0.1 0 M9 5 L12 1 L15 5 Z',
  bead:   'M12 3 a4 4 0 1 0 0.1 0 M12 11 V21 M9 21 H15',
  stone:  'M5 9 L10 4 L18 6 L20 14 L14 20 L6 17 Z',
  lens:   'M12 4 a8 8 0 1 0 0.1 0 M12 8 a4 4 0 1 0 0.1 0',
  vial:   'M9 2 H15 V8 L18 19 a2 2 0 0 1 -2 3 H8 a2 2 0 0 1 -2 -3 L9 8 Z',
  flask:  'M10 2 H14 V9 L19 18 a2 2 0 0 1 -2 4 H7 a2 2 0 0 1 -2 -4 L10 9 Z',
  bomb:   'M11 6 a7 7 0 1 0 0.1 0 M14 5 L17 2 M17 2 L20 3',
  scroll: 'M5 4 H19 V20 H5 Z M8 8 H16 M8 12 H16 M8 16 H13',
  flame:  'M12 2 C8 8 15 9 12 14 C10 11 7 14 8 18 a5 5 0 0 0 9 -2 C17 10 13 8 12 2 Z',
  shield: 'M12 2 L20 6 V12 C20 17 16 21 12 22 C8 21 4 17 4 12 V6 Z M12 7 V16',
  swirl:  'M12 3 a9 9 0 1 1 -8 9 a6 6 0 1 0 6 -6',
  bolt:   'M13 2 L5 13 H11 L9 22 L19 10 H13 Z',
  drop:   'M12 2 C7 9 5 12 5 15 a7 7 0 0 0 14 0 C19 12 17 9 12 2 Z',
  boot:   'M8 2 H12 V13 H18 a3 3 0 0 1 3 3 V21 H8 Z',
  candle: 'M10 8 H14 V21 H10 Z M12 2 C10 5 14 5 12 8',
  eye:    'M2 12 C6 6 18 6 22 12 C18 18 6 18 2 12 M12 9 a3 3 0 1 0 0.1 0',
  thorn:  'M12 2 V22 M12 8 L18 5 M12 13 L6 10 M12 17 L18 15',
  clock:  'M12 3 a9 9 0 1 0 0.1 0 M12 7 V12 L16 14',
  fist:   'M6 9 a3 3 0 0 1 3 -3 H16 a3 3 0 0 1 3 3 V16 a4 4 0 0 1 -4 4 H10 a4 4 0 0 1 -4 -4 Z M9 6 V3',
  lung:   'M12 3 V13 M12 13 C8 13 5 15 5 19 H10 V13 M12 13 C16 13 19 15 19 19 H14 V13',
  bone:   'M5 6 a2 2 0 1 1 3 3 L16 17 a2 2 0 1 1 3 3 a2 2 0 1 1 -3 -3 L8 9 a2 2 0 1 1 -3 -3 Z',
  door:   'M6 3 H18 V21 H6 Z M15 12 h1.5',
  book:   'M5 4 a2 2 0 0 1 2 -2 H19 V20 H7 a2 2 0 0 0 -2 2 Z M9 7 H16',
  mark:   'M12 3 L21 20 H3 Z',
};

function iconSvg(key, size = 20, colour = 'currentColor') {
  const path = ICONS[key] || ICONS.mark;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none"
    stroke="${colour}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"
    aria-hidden="true">${path.split(' M').map((seg, i) =>
      `<path d="${i ? 'M' + seg : seg}"/>`).join('')}</svg>`;
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function pad(n, w) { return String(n).padStart(w, '0'); }

function compact(arr) {
  let w = 0;
  for (let r = 0; r < arr.length; r++) {
    if (!arr[r].dead) arr[w++] = arr[r];
  }
  arr.length = w;
  return arr;
}

function round(v, dp = 1) {
  const m = Math.pow(10, dp);
  return Math.round(v * m) / m;
}

const DIFFICULTY = {
  kindling: {
    id: 'kindling', name: 'Kindling',
    blurb: 'For a first run. The torch lasts longer, enemies hit softer, more draughts in the pack.',
    drain: 0.55, incoming: 0.6, spawns: 0.75, potions: 4, emberBonus: 1.4,
  },
  warden: {
    id: 'warden', name: 'Warden',
    blurb: 'The intended fight, exactly as described on the way in.',
    drain: 1.0, incoming: 1.0, spawns: 1.0, potions: 2, emberBonus: 1.0,
  },
  ashen: {
    id: 'ashen', name: 'Ashen',
    blurb: 'The torch drains fast and the dark is generous to everything except you.',
    drain: 1.35, incoming: 1.35, spawns: 1.2, potions: 1, emberBonus: 0.85,
  },
};

const FLOORS = [

  {
    id: 'cistern', name: 'The Cistern', depth: 1,
    wall: '#1b2732', floor: '#121a22', accent: '#2d6b7a', mood: '#0d1620',
    drone: 55,
    spawns: { rat: 40, husk: 30, slinger: 18, sapper: 8, wisp: 4 },
    density: 0.85, water: 0.14, braziers: 0.9,
    rule: { name: 'Standing water', text: 'Wading drags the cold up your legs. The torch pays for it.', waterDrain: 2.6 },
    blurb: 'Ankle deep and freezing. Something down here still drinks.',
  },
  {
    id: 'ossuary', name: 'The Ossuary', depth: 2,
    wall: '#2a2620', floor: '#191612', accent: '#8a7b5e', mood: '#161310',
    drone: 58,
    spawns: { husk: 32, rat: 20, slinger: 22, brute: 12, sapper: 8, wisp: 6 },
    density: 1.0, water: 0.0, braziers: 1.1,
    blurb: 'They stacked the dead by height. Someone was weirdly tidy.',
  },
  {
    id: 'foundry', name: 'The Drowned Foundry', depth: 3,
    wall: '#31221a', floor: '#1c1410', accent: '#c26a2c', mood: '#1a0f0a',
    drone: 62,
    spawns: { husk: 24, slinger: 20, brute: 18, cinder: 18, sapper: 10, wisp: 10 },
    density: 1.1, water: 0.08, braziers: 1.6,
    blurb: 'The forges never went out and nobody knows who\'s feeding them.',
  },
  {
    id: 'hollow', name: 'The Hollow Choir', depth: 4,
    wall: '#1d2a2a', floor: '#101a1a', accent: '#4fb3a3', mood: '#0b1414',
    drone: 49,
    spawns: { wisp: 22, husk: 16, slinger: 14, warden: 12, brute: 10, cinder: 8, gloom: 18 },
    density: 1.15, water: 0.05, braziers: 0.7,
    blurb: 'Singing, from inside the walls. Don\'t learn the words.',
  },
  {
    id: 'gallery', name: 'The Sunken Gallery', depth: 5,
    wall: '#232a35', floor: '#141922', accent: '#5f7fa8', mood: '#0d1119',
    drone: 52,
    spawns: { slinger: 20, wisp: 16, brute: 14, warden: 12, cinder: 12, stalker: 10, gloom: 14, snuffer: 10 },
    density: 1.2, water: 0.2, braziers: 0.9,
    rule: { name: 'Flooded gallery', text: 'Half of it is underwater, and the water is not friendly to fire.', waterDrain: 2.2 },
    blurb: 'Portraits of people who are technically still here.',
  },
  {
    id: 'kiln', name: 'The Kiln', depth: 6,
    wall: '#38231b', floor: '#20120d', accent: '#e0762f', mood: '#1c0d07',
    drone: 66,
    spawns: { cinder: 28, brute: 20, husk: 14, slinger: 14, warden: 12, stalker: 12 },
    density: 1.28, water: 0.0, braziers: 2.0,
    rule: { name: 'Kiln heat', text: 'The air itself is burning. Your torch barely has to try.', drain: 0.45 },
    blurb: 'Hot enough that you stop sweating.',
  },
  {
    id: 'archive', name: 'The Ash Archive', depth: 7,
    wall: '#2b2822', floor: '#191713', accent: '#b09a6a', mood: '#151310',
    drone: 57,
    spawns: { warden: 18, wisp: 16, stalker: 16, slinger: 12, cinder: 12, brute: 8, gloom: 16, snuffer: 12 },
    density: 1.3, water: 0.0, braziers: 1.0,
    rule: { name: 'Dry as paper', text: 'Everything here has been waiting to catch. Fire holds twice as long.', burnMul: 2.2 },
    blurb: 'Ten thousand books, all burnt to the same grey page.',
  },
  {
    id: 'roots', name: 'The Iron Roots', depth: 8,
    wall: '#1f2a22', floor: '#111a14', accent: '#5f9e63', mood: '#0b120d',
    drone: 47,
    spawns: { stalker: 20, brute: 16, warden: 14, wisp: 12, cinder: 10, sapper: 10, gloom: 18, snuffer: 12 },
    density: 1.35, water: 0.1, braziers: 0.8,
    blurb: 'Something grew straight through the stone and kept going.',
  },
  {
    id: 'vault', name: 'The Cold Vault', depth: 9,
    wall: '#1f2732', floor: '#121821', accent: '#6fa8c9', mood: '#0a0f16',
    drone: 44,
    spawns: { stalker: 18, warden: 16, wisp: 14, brute: 12, slinger: 10, cinder: 10, gloom: 22, snuffer: 14 },
    density: 1.4, water: 0.05, braziers: 0.6,
    rule: { name: 'The cold vault', text: 'Cold this deep eats light. The torch goes fast down here.', drain: 1.65 },
    blurb: 'The cold in here feels deliberate.',
  },
  {
    id: 'threshold', name: 'The Threshold', depth: 10,
    wall: '#332a20', floor: '#1d180f', accent: '#d9a441', mood: '#191207',
    drone: 60,
    spawns: { cinder: 20, stalker: 16, warden: 14, brute: 12, wisp: 10, slinger: 8, gloom: 18, snuffer: 14 },
    density: 1.45, water: 0.0, braziers: 1.8,
    blurb: 'Past this door the floor stops behaving like floor.',
  },
  {
    id: 'ashheart', name: 'The Ashheart', depth: 11,
    wall: '#3a1f18', floor: '#1f0e0a', accent: '#ff6a2c', mood: '#1a0805',
    drone: 41,
    spawns: { cinder: 34, stalker: 22, warden: 22, brute: 22 },
    density: 1.1, water: 0.0, braziers: 2.6,
    blurb: 'The fire that keeps the world warm, and whatever\'s curled around it.',
  },
];

function floorTheme(n) {
  return FLOORS[clamp(n - 1, 0, FLOORS.length - 1)];
}

// spawn weights are per floor and do not add to anything, the roller just takes the biggest
const ENEMIES = {
  rat: {
    id: 'rat', name: 'Cistern Rat', brain: 'swarm',
    hp: 18, dmg: 5, speed: 108, radius: 8, xp: 5, embers: [1, 3],
    colour: '#7d6b58', accent: '#a89478', glow: 0.0,
    attackRange: 18, attackCd: 0.75, windup: 0.16, knockback: 90,
    sight: 300, tier: 1, shape: 'quad',
    lootChance: 0.05,
    desc: 'Fast, stupid, never alone.',
  },
  husk: {
    id: 'husk', name: 'Ash Husk', brain: 'chaser',
    hp: 38, dmg: 9, speed: 66, radius: 14, xp: 10, embers: [2, 5],
    colour: '#4a4238', accent: '#8b7d63', glow: 0.08,
    attackRange: 26, attackCd: 1.1, windup: 0.3, knockback: 150,
    sight: 340, tier: 1, shape: 'hex',
    lootChance: 0.1,
    desc: 'Walks like it forgot why.',
  },
  slinger: {
    id: 'slinger', name: 'Bone Slinger', brain: 'kiter',
    hp: 30, dmg: 8, speed: 74, radius: 12, xp: 12, embers: [3, 6],
    colour: '#6d6656', accent: '#cfc3a4', glow: 0.05,
    attackRange: 300, attackCd: 1.9, windup: 0.42, knockback: 60,
    preferredRange: 210, projectile: 'bone',
    sight: 400, tier: 1, shape: 'tri',
    lootChance: 0.12,
    desc: 'Hangs back and throws bits of itself at you.',
  },
  sapper: {
    id: 'sapper', name: 'Gutter Sapper', brain: 'kamikaze',
    hp: 24, dmg: 26, speed: 96, radius: 13, xp: 14, embers: [3, 7],
    colour: '#5c6b3f', accent: '#a8c46a', glow: 0.35,
    attackRange: 34, attackCd: 99, windup: 0.85, knockback: 320,
    blastRadius: 92,
    sight: 330, tier: 2, shape: 'round',
    lootChance: 0.08,
    desc: 'Turns up in one piece. Doesn\'t leave that way.',
  },
  brute: {
    id: 'brute', name: 'Slagbound Brute', brain: 'charger',
    hp: 96, dmg: 18, speed: 52, radius: 27, xp: 26, embers: [6, 12],
    colour: '#4a3a2e', accent: '#c07a3a', glow: 0.16,
    attackRange: 40, attackCd: 2.3, windup: 0.62, knockback: 340,
    chargeSpeed: 300, chargeWindup: 0.75, chargeCd: 4.2, chargeRange: 340,
    sight: 380, tier: 2, shape: 'block', armour: 3, guard: 46,
    lootChance: 0.22,
    desc: 'Picks a direction and commits.',
  },
  wisp: {
    id: 'wisp', name: 'Choir Wisp', brain: 'orbiter',
    hp: 34, dmg: 11, speed: 92, radius: 9, xp: 20, embers: [4, 9],
    colour: '#2f6f70', accent: '#7ee0d4', glow: 0.9,
    attackRange: 260, attackCd: 2.6, windup: 0.5, knockback: 40,
    orbitRadius: 165, projectile: 'arcane', burst: 3, burstGap: 0.14,
    sight: 460, tier: 2, shape: 'star', flying: true,
    lootChance: 0.15,
    desc: 'Circles you and won\'t close in.',
  },
  cinder: {
    id: 'cinder', name: 'Cinder Priest', brain: 'caster',
    hp: 62, dmg: 14, speed: 60, radius: 17, xp: 32, embers: [7, 14],
    colour: '#7a3a20', accent: '#ff9a4a', glow: 0.7,
    attackRange: 330, attackCd: 3.0, windup: 0.72, knockback: 80,
    preferredRange: 250, projectile: 'flame', burst: 1,
    groundFire: true,
    sight: 440, tier: 3, shape: 'hex', guard: 30,
    lootChance: 0.26,
    desc: 'Leaves the floor burning wherever it walks.',
  },
  stalker: {
    id: 'stalker', name: 'Vault Stalker', brain: 'ambusher',
    hp: 70, dmg: 21, speed: 128, radius: 15, xp: 38, embers: [8, 16],
    colour: '#26313d', accent: '#7fb6d9', glow: 0.2,
    attackRange: 30, attackCd: 1.3, windup: 0.22, knockback: 200,
    blinkCd: 3.4, blinkRange: 300,
    sight: 520, tier: 3, shape: 'blade',
    lootChance: 0.3,
    desc: 'It isn\'t fast. It\'s just already there.',
  },
  gloom: {
    id: 'gloom', name: 'Gloom', brain: 'gloom',
    hp: 54, dmg: 16, speed: 118, radius: 18, xp: 24, embers: [5, 11],
    colour: '#0d1219', accent: '#49606f', glow: 0.0,
    attackRange: 30, attackCd: 1.0, windup: 0.26, knockback: 160,
    sight: 620, tier: 2, shape: 'round', flying: true,
    lootChance: 0.18,
    desc: 'Only lives where your light doesn\'t. Burn it out of hiding.',
  },
  snuffer: {
    id: 'snuffer', name: 'Snuffer', brain: 'snuffer',
    hp: 46, dmg: 8, speed: 142, radius: 16, xp: 30, embers: [12, 22],
    colour: '#3a3020', accent: '#9a8452', glow: 0.25,
    attackRange: 26, attackCd: 1.4, windup: 0.2, knockback: 90,
    sight: 560, tier: 3, shape: 'blade', drain: 14, relentless: true,
    lootChance: 0.24,
    desc: 'Kills braziers and drinks your torch. Deal with it first.',
  },
  warden: {
    id: 'warden', name: 'Ash Warden', brain: 'summoner',
    hp: 110, dmg: 13, speed: 48, radius: 24, xp: 44, embers: [10, 20],
    colour: '#3d3527', accent: '#d4b86a', glow: 0.4,
    attackRange: 280, attackCd: 3.4, windup: 0.6, knockback: 90,
    preferredRange: 260, projectile: 'arcane',
    summonCd: 7.5, summons: ['rat', 'husk'], summonCount: 2, maxSummons: 5,
    shieldCd: 9.0, shieldAmount: 40,
    sight: 480, tier: 3, shape: 'block', armour: 5, guard: 62,
    lootChance: 0.38,
    desc: 'Won\'t fight you itself if it can avoid it.',
  },
};

// bosses ignore enemyScale, scaling them made floor 9 unwinnable
const BOSSES = {
  gravebell: {
    id: 'gravebell', name: 'The Gravebell', title: 'Warden of the Second Floor',
    hp: 460, dmg: 20, speed: 54, radius: 30, xp: 220, embers: [60, 90],
    colour: '#3b3428', accent: '#d9c27a', glow: 0.5,
    sight: 900, armour: 6, shape: 'bell', guard: 180,
    phases: [
      { at: 1.00, moves: ['toll', 'summon'], speedMul: 1.0 },
      { at: 0.55, moves: ['toll', 'summon', 'sweep'], speedMul: 1.18 },
      { at: 0.25, moves: ['toll', 'sweep', 'panic'], speedMul: 1.42 },
    ],
    desc: 'Rings once for everyone who got this far.',
  },
  slagfather: {
    id: 'slagfather', name: 'The Slagfather', title: 'Keeper of the Kiln',
    hp: 900, dmg: 28, speed: 46, radius: 36, xp: 420, embers: [110, 160],
    colour: '#5a2c18', accent: '#ff8a3d', glow: 0.95,
    sight: 900, armour: 10, shape: 'block', guard: 300,
    phases: [
      { at: 1.00, moves: ['slam', 'spray'], speedMul: 1.0 },
      { at: 0.60, moves: ['slam', 'spray', 'charge'], speedMul: 1.2 },
      { at: 0.28, moves: ['spray', 'charge', 'eruption'], speedMul: 1.45 },
    ],
    desc: 'Molten all the way through. That\'s its only setting.',
  },
  choirmother: {
    id: 'choirmother', name: 'The Choirmother', title: 'Voice of the Cold Vault',
    hp: 1500, dmg: 32, speed: 70, radius: 30, xp: 700, embers: [180, 250],
    colour: '#1f4448', accent: '#8fe8dc', glow: 1.0,
    sight: 999, armour: 8, shape: 'star', flying: true, guard: 380,
    phases: [
      { at: 1.00, moves: ['fan', 'blink', 'wispcall'], speedMul: 1.0 },
      { at: 0.62, moves: ['fan', 'blink', 'ring', 'wispcall'], speedMul: 1.2 },
      { at: 0.30, moves: ['ring', 'blink', 'nova', 'wispcall'], speedMul: 1.5 },
    ],
    desc: 'Sings at a pitch that makes your teeth ache.',
  },
  ashheart: {
    id: 'ashheart', name: 'The Ashheart', title: 'The Last Fire',
    hp: 2600, dmg: 38, speed: 40, radius: 46, xp: 2000, embers: [400, 500],
    colour: '#6b2410', accent: '#ff6a2c', glow: 1.2,
    sight: 999, armour: 14, shape: 'heart', guard: 520,
    phases: [
      { at: 1.00, moves: ['pulse', 'spray'], speedMul: 1.0 },
      { at: 0.72, moves: ['pulse', 'spray', 'ring'], speedMul: 1.12 },
      { at: 0.46, moves: ['ring', 'eruption', 'wispcall'], speedMul: 1.3 },
      { at: 0.20, moves: ['nova', 'eruption', 'ring', 'wispcall'], speedMul: 1.6 },
    ],
    desc: 'It isn\'t guarding the fire. It is the fire, and it\'s scared.',
  },
};

const BESTIARY = {
  rat:     { tier: 'vermin',   note: 'Too small to be worth a swing, which is how they get you. They travel in numbers and they are not frightened of fire, only annoyed by it.' },
  husk:    { tier: 'walking',  note: 'Was a person, took the walk down here, ran out of torch. Still going. Whatever is left is not steering.' },
  slinger: { tier: 'walking',  note: 'Keeps its distance and throws whatever it finds. Mostly its own ribs, once it runs out of rocks.' },
  sapper:  { tier: 'vermin',   note: 'Full of gas and grievance. It has one plan and it only gets to use it once, so it commits.' },
  brute:   { tier: 'armoured', note: 'Slag hardened into a shell over something that used to swing a hammer. Hits like a falling door. Guard has to come off before it feels anything.' },
  wisp:    { tier: 'burning',  note: 'A flame that got ideas. It circles you the way a moth circles a lamp, except here you are the lamp.' },
  cinder:  { tier: 'burning',  note: 'Kept the fire going long after there was anything to keep it going for. Prays in a language of pops and hisses.' },
  stalker: { tier: 'hunting',  note: 'Waits in the part of the room your torch does not reach. It has been following you longer than you think.' },
  gloom:   { tier: 'dark',     note: 'Not a creature so much as an argument against light. Bring a torch near it and it comes apart, screaming quietly.' },
  snuffer: { tier: 'dark',     note: 'Does not want you. Wants the fire out. It will walk past you to reach a brazier, and it will get there.' },
  warden:  { tier: 'armoured', note: 'Still doing the job. Calls the rest up out of the floor and stands behind them with a shield of cold air.' },
};

const BESTIARY_TIERS = ['vermin', 'walking', 'burning', 'hunting', 'dark', 'armoured'];

const BOSS_ORDER = ['gravebell', 'slagfather', 'choirmother', 'ashheart'];

const RARITY = {
  common:    { id: 'common',    name: 'Common',    colour: '#8b8578', mult: 1.00, affixes: 0, weight: 100 },
  uncommon:  { id: 'uncommon',  name: 'Uncommon',  colour: '#7bc96f', mult: 1.14, affixes: 1, weight: 52 },
  rare:      { id: 'rare',      name: 'Rare',      colour: '#5eead4', mult: 1.32, affixes: 2, weight: 24 },
  epic:      { id: 'epic',      name: 'Radiant',   colour: '#f2c14e', mult: 1.55, affixes: 3, weight: 9 },
  legendary: { id: 'legendary', name: 'Emberforged', colour: '#ff8a3d', mult: 1.85, affixes: 4, weight: 2.5 },
};

const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

const WEAPONS = [
  {
    id: 'shortsword', name: 'Chipped Shortsword', glyph: 'blade',
    style: 'arc', dmg: [8, 12], cd: 0.40, reach: 62, arc: 1.15,
    knockback: 190, tier: 0, weight: 100,
    desc: 'Everyone starts with one. Not many finish with it.',
  },
  {
    id: 'cleaver', name: 'Foundry Cleaver', glyph: 'axe',
    style: 'arc', dmg: [16, 24], cd: 0.72, reach: 70, arc: 1.5,
    knockback: 300, tier: 1, weight: 70,
    desc: 'Made for cutting sheet iron. Repurposed.',
  },
  {
    id: 'rapier', name: 'Warden\'s Rapier', glyph: 'blade',
    style: 'thrust', dmg: [11, 15], cd: 0.28, reach: 92, arc: 0.36,
    knockback: 130, tier: 1, weight: 70, critBonus: 0.08,
    desc: 'Rewards patience. Ends things quickly.',
  },
  {
    id: 'maul', name: 'Slagbound Maul', glyph: 'hammer',
    style: 'arc', dmg: [28, 42], cd: 1.05, reach: 74, arc: 1.9,
    knockback: 520, tier: 2, weight: 44, stunChance: 0.28,
    desc: 'Slow, but it ends the argument.',
  },
  {
    id: 'twinblades', name: 'Stalker Twinblades', glyph: 'blade',
    style: 'arc', dmg: [7, 10], cd: 0.19, reach: 56, arc: 1.05,
    knockback: 90, tier: 2, weight: 40, critBonus: 0.06, lifesteal: 0.05,
    desc: 'Two of them, and they\'re never both wrong.',
  },
  {
    id: 'shortbow', name: 'Sinew Shortbow', glyph: 'bow',
    style: 'ranged', dmg: [10, 15], cd: 0.55, reach: 460, arc: 0,
    projectile: 'arrow', speed: 620, knockback: 110, tier: 1, weight: 62,
    desc: 'Buys you distance, which is basically a stat.',
  },
  {
    id: 'crossbow', name: 'Iron Crossbow', glyph: 'bow',
    style: 'ranged', dmg: [24, 32], cd: 1.15, reach: 560, arc: 0,
    projectile: 'bolt', speed: 900, pierce: 2, knockback: 180, tier: 2, weight: 38,
    desc: 'Goes through the first two and keeps going.',
  },
  {
    id: 'emberstaff', name: 'Emberwood Staff', glyph: 'flame',
    style: 'ranged', dmg: [14, 20], cd: 0.72, reach: 420, arc: 0,
    projectile: 'fireball', speed: 430, splash: 62, burn: 4, cost: 4,
    knockback: 140, tier: 2, weight: 40,
    desc: 'Warm to hold. Worse to be hit by.',
  },
  {
    id: 'frostwand', name: 'Vaultglass Wand', glyph: 'drop',
    style: 'ranged', dmg: [9, 13], cd: 0.34, reach: 400, arc: 0,
    projectile: 'shard', speed: 700, chill: 1.6, cost: 2,
    knockback: 70, tier: 2, weight: 38,
    desc: 'Slows them down enough that you get to pick.',
  },
  {
    id: 'chainwhip', name: 'Choir Chainwhip', glyph: 'chain',
    style: 'arc', dmg: [12, 17], cd: 0.5, reach: 118, arc: 1.35,
    knockback: 250, tier: 3, weight: 24, pull: true,
    desc: 'Long enough to hit things in the next room.',
  },
  {
    id: 'sunlance', name: 'Threshold Sunlance', glyph: 'bolt',
    style: 'beam', dmg: [30, 40], cd: 1.5, reach: 520, arc: 0,
    cost: 12, pierce: 99, knockback: 200, tier: 4, weight: 8,
    desc: 'A straight line through everything, for about a second.',
  },
  {
    id: 'ashheartblade', name: 'Ashheart Blade', glyph: 'flame',
    style: 'arc', dmg: [34, 46], cd: 0.46, reach: 78, arc: 1.4,
    knockback: 340, tier: 5, weight: 4, burn: 6, lifesteal: 0.08, critBonus: 0.1,
    desc: 'Forged from the last coal. Still burning.',
  },
];

const ARMOUR = [
  { id: 'rags',      name: 'Warden Rags',       glyph: 'cloak', def: 2,  hp: 0,  speed: 0,     tier: 0, weight: 100, desc: 'Barely counts, but it counts.' },
  { id: 'leather',   name: 'Boiled Leather',    glyph: 'cloak', def: 5,  hp: 8,  speed: 0,     tier: 1, weight: 80,  desc: 'Stiff, quiet, reliable.' },
  { id: 'boneplate', name: 'Ossuary Plate',     glyph: 'shield', def: 11, hp: 18, speed: -0.08, tier: 2, weight: 52,  desc: 'Someone else\'s ribs, put to work.' },
  { id: 'slagmail',  name: 'Slagmail',          glyph: 'shield', def: 16, hp: 26, speed: -0.14, tier: 3, weight: 32,  desc: 'Heavy, and it never really cools down.' },
  { id: 'stalkerhide', name: 'Stalker Hide',    glyph: 'cloak', def: 8,  hp: 10, speed: 0.14,  tier: 3, weight: 30,  desc: 'Light enough to leave with.' },
  { id: 'choirweave', name: 'Choirweave Robe',  glyph: 'cloak', def: 7,  hp: 6,  speed: 0.06,  tier: 3, weight: 26, maxEmber: 22, regen: 1.4, desc: 'Hums when you stand still.' },
  { id: 'vaultsteel', name: 'Cold Vault Steel', glyph: 'shield', def: 24, hp: 40, speed: -0.16, tier: 4, weight: 12,  desc: 'Rated for pressures nobody\'s explained to you.' },
  { id: 'emberskin',  name: 'Emberskin',        glyph: 'shield', def: 19, hp: 30, speed: 0.05,  tier: 5, weight: 5, thorns: 8, desc: 'Burns whatever touches it. You included.' },
];

const TRINKETS = [
  { id: 'ratcharm',   name: 'Rat-tooth Charm',   glyph: 'bone', tier: 0, weight: 90,  mods: { critChance: 0.03 },                      desc: 'Lucky, sort of.' },
  { id: 'emberlocket',name: 'Ember Locket',      glyph: 'bead', tier: 1, weight: 76,  mods: { regen: 0.7 },                            desc: 'Warm against the sternum.' },
  { id: 'swiftband',  name: 'Band of Swiftness', glyph: 'ring', tier: 1, weight: 70,  mods: { speed: 0.12 },                           desc: 'The floor feels shorter.' },
  { id: 'ironsigil',  name: 'Iron Sigil',        glyph: 'plate', tier: 2, weight: 54,  mods: { defence: 7 },                            desc: 'Dents instead of you.' },
  { id: 'bloodpact',  name: 'Blood Pact Ring',   glyph: 'ring', tier: 2, weight: 44,  mods: { lifesteal: 0.06, maxHp: -12 },           desc: 'You\'re borrowing against yourself.' },
  { id: 'wispglass',  name: 'Wispglass Lens',    glyph: 'lens', tier: 2, weight: 42,  mods: { critChance: 0.09, critMult: 0.25 },      desc: 'Shows you the seam in everything.' },
  { id: 'stillheart', name: 'Stillheart Stone',  glyph: 'stone', tier: 3, weight: 30,  mods: { maxHp: 34, speed: -0.05 },               desc: 'Weighs exactly as much as it looks like it does.' },
  { id: 'quickash',   name: 'Quickash Vial',     glyph: 'clock', tier: 3, weight: 28,  mods: { cooldown: 0.18, maxEmber: 16 },              desc: 'Everything comes off cooldown faster.' },
  { id: 'thornsigil', name: 'Thorn Sigil',       glyph: 'thorn', tier: 3, weight: 26,  mods: { thorns: 12 },                            desc: 'Discourages enthusiasm.' },
  { id: 'twinrule',   name: 'Twin Rule',         glyph: 'plate', tier: 4, weight: 16,  mods: { defence: 9, armourPen: 0.1 },            desc: 'Hard closes. Soft opens. Know which one the moment is asking for.' },
  { id: 'theowed',    name: 'Owed Iron',         glyph: 'ring', tier: 4, weight: 14,  mods: { maxEmber: 22, regen: 0.9 },              desc: 'A debt doesn\'t end just because the one who owed it did.' },
  { id: 'lastcoal',   name: 'The Last Coal',     glyph: 'flame', tier: 5, weight: 5,   mods: { damage: 0.22, regen: 1.6, critMult: 0.3 }, desc: 'Still hot. That\'s the problem.' },
];

const CONSUMABLES = [
  { id: 'minorpotion', name: 'Minor Draught',   glyph: 'vial', effect: 'heal',    value: 34,  weight: 100, desc: 'Restores 34 health.' },
  { id: 'potion',      name: 'Warden\'s Draught', glyph: 'vial', effect: 'heal',  value: 68,  weight: 62,  desc: 'Restores 68 health.' },
  { id: 'greatpotion', name: 'Deep Draught',    glyph: 'vial', effect: 'heal',    value: 130, weight: 24,  desc: 'Restores 130 health.' },
  { id: 'manaflask',   name: 'Wisp Flask',      glyph: 'flask', effect: 'mana',     value: 55,  weight: 62,  desc: 'Pours 55 embers back into the torch.' },
  { id: 'bomb',        name: 'Sapper Charge',   glyph: 'bomb', effect: 'bomb',    value: 60,  weight: 56,  desc: 'Throws a charge. Loud, and it doesn\'t pick sides.' },
  { id: 'firebomb',    name: 'Kiln Charge',     glyph: 'flame', effect: 'firebomb',value: 46,  weight: 34,  desc: 'Sets the ground on fire for a while.' },
  { id: 'frostbomb',   name: 'Vault Charge',    glyph: 'drop', effect: 'frostbomb',value: 30,  weight: 34,  desc: 'Freezes everything nearby.' },
  { id: 'wardscroll',  name: 'Scroll of Ward',  glyph: 'scroll', effect: 'shield',  value: 70,  weight: 40,  desc: 'A shield that soaks 70 damage.' },
  { id: 'hastescroll', name: 'Scroll of Haste', glyph: 'scroll', effect: 'haste',   value: 10,  weight: 36,  desc: 'Fifty percent faster for ten seconds.' },
  { id: 'ragescroll',  name: 'Scroll of Rage',  glyph: 'scroll', effect: 'rage',    value: 12,  weight: 30,  desc: 'Double damage dealt and taken, for twelve seconds.' },
  { id: 'blinkscroll', name: 'Scroll of Recall',glyph: 'scroll', effect: 'recall',  value: 1,   weight: 18,  desc: 'Returns you to the floor entrance.' },
];

const AFFIXES = [
  { id: 'keen',      name: 'Keen',       slot: 'prefix', weight: 90, mods: { critChance: 0.05 },  text: '+5% crit chance' },
  { id: 'cruel',     name: 'Cruel',      slot: 'prefix', weight: 70, mods: { critMult: 0.25 },    text: '+25% crit damage' },
  { id: 'heavy',     name: 'Heavy',      slot: 'prefix', weight: 84, mods: { damage: 0.12 },      text: '+12% damage' },
  { id: 'brutal',    name: 'Brutal',     slot: 'prefix', weight: 46, mods: { damage: 0.22 },      text: '+22% damage' },
  { id: 'quick',     name: 'Quick',      slot: 'prefix', weight: 80, mods: { attackSpeed: 0.12 }, text: '+12% attack speed' },
  { id: 'flowing',   name: 'Flowing',    slot: 'prefix', weight: 44, mods: { attackSpeed: 0.2, damage: -0.06 }, text: '+20% attack speed, -6% damage' },
  { id: 'guarded',   name: 'Guarded',    slot: 'prefix', weight: 82, mods: { defence: 5 },        text: '+5 guard' },
  { id: 'bulwark',   name: 'Bulwark',    slot: 'prefix', weight: 40, mods: { defence: 12, speed: -0.06 }, text: '+12 guard, -6% move speed' },
  { id: 'vital',     name: 'Vital',      slot: 'prefix', weight: 86, mods: { maxHp: 20 },         text: '+20 max health' },
  { id: 'enduring',  name: 'Enduring',   slot: 'prefix', weight: 44, mods: { maxHp: 42 },         text: '+42 max health' },
  { id: 'swift',     name: 'Swift',      slot: 'prefix', weight: 74, mods: { speed: 0.09 },       text: '+9% move speed' },
  { id: 'fleet',     name: 'Fleet',      slot: 'prefix', weight: 36, mods: { speed: 0.16 },       text: '+16% move speed' },
  { id: 'attuned',   name: 'Attuned',    slot: 'prefix', weight: 66, mods: { maxEmber: 18 },      text: '+18 ember capacity' },
  { id: 'restless',  name: 'Restless',   slot: 'prefix', weight: 58, mods: { cooldown: 0.12 },    text: '-12% ability cooldowns' },

  { id: 'of_leeching', name: 'of Leeching', slot: 'suffix', weight: 44, mods: { lifesteal: 0.05 }, text: '5% of damage returns as health' },
  { id: 'of_thorns',   name: 'of Thorns',   slot: 'suffix', weight: 52, mods: { thorns: 7 },       text: 'Attackers take 7 damage' },
  { id: 'of_embers',   name: 'of Embers',   slot: 'suffix', weight: 56, mods: { burn: 4 },         text: 'Hits set the target burning' },
  { id: 'of_frost',    name: 'of Frost',    slot: 'suffix', weight: 54, mods: { chill: 1.4 },      text: 'Hits chill the target' },
  { id: 'of_venom',    name: 'of Venom',    slot: 'suffix', weight: 50, mods: { poison: 5 },       text: 'Hits poison the target' },
  { id: 'of_ruin',     name: 'of Ruin',     slot: 'suffix', weight: 30, mods: { armourPen: 8 },    text: 'Ignores 8 enemy armour' },
  { id: 'of_the_gale', name: 'of the Gale', slot: 'suffix', weight: 40, mods: { knockback: 0.4 },  text: '+40% knockback' },
  { id: 'of_mending',  name: 'of Mending',  slot: 'suffix', weight: 48, mods: { regen: 0.9 },      text: 'Regenerate 0.9 health each second' },
  { id: 'of_the_wisp', name: 'of the Wisp', slot: 'suffix', weight: 32, mods: { torchDrain: -0.22 }, text: 'The torch burns slower' },
  { id: 'of_the_pyre', name: 'of the Pyre', slot: 'suffix', weight: 18, mods: { damage: 0.15, burn: 6, maxHp: -15 }, text: '+15% damage and burn, -15 max health' },
  { id: 'of_stillness',name: 'of Stillness',slot: 'suffix', weight: 22, mods: { defence: 9, regen: 1.1, speed: -0.1 }, text: '+9 guard and regen, -10% move speed' },
];

AFFIXES.push(
  { id: 'wickbound', name: 'Wickbound', slot: 'prefix', weight: 30, mods: {}, quirk: 'wick',
    text: 'Kills give embers back' },
  { id: 'of_the_pyre', name: 'of the Pyre', slot: 'suffix', weight: 28, mods: {}, quirk: 'pyre',
    text: 'The dead keep burning where they fall' },
  { id: 'of_the_gloom', name: 'of the Gloom', slot: 'suffix', weight: 24, mods: {}, quirk: 'gloom',
    text: 'You hit harder standing in the dark' },
  { id: 'ravenous', name: 'Ravenous', slot: 'prefix', weight: 22, mods: {}, quirk: 'ravenous',
    text: 'Heavy swings cost nothing' },
);

const PREFIXES = AFFIXES.filter(a => a.slot === 'prefix');
const SUFFIXES = AFFIXES.filter(a => a.slot === 'suffix');

const ABILITIES = {
  emberburst: {
    id: 'emberburst', name: 'Emberburst', glyph: 'spark',
    cd: 6.0, cost: 18, radius: 130, dmg: 42, burn: 6, knockback: 380,
    desc: 'Fire bursts out around you and sets everything alight.',
  },
  frostnova: {
    id: 'frostnova', name: 'Frost Nova', glyph: 'drop',
    cd: 9.0, cost: 22, radius: 165, dmg: 20, freeze: 2.4, knockback: 90,
    desc: 'Freezes nearby enemies solid for a couple of seconds.',
  },
  bladestorm: {
    id: 'bladestorm', name: 'Bladestorm', glyph: 'swirl',
    cd: 11.0, cost: 26, duration: 2.4, tickRate: 0.16, radius: 92, dmgMul: 0.55,
    desc: 'Spin on the spot and hit everything in range.',
  },
  shieldwall: {
    id: 'shieldwall', name: 'Shieldwall', glyph: 'shield',
    cd: 14.0, cost: 20, shield: 90, duration: 6,
    desc: 'Soaks the next 90 damage.',
  },
  chainbolt: {
    id: 'chainbolt', name: 'Chainbolt', glyph: 'bolt',
    cd: 7.0, cost: 20, dmg: 38, jumps: 4, jumpRange: 200,
    desc: 'Lightning jumps between up to five enemies.',
  },
  bloodrite: {
    id: 'bloodrite', name: 'Blood Rite', glyph: 'drop',
    cd: 16.0, cost: 0, hpCost: 0.15, healPerKill: 22, duration: 9, damageMul: 0.5,
    desc: 'Trade health for nine seconds of extra damage.',
  },
  ashstep: {
    id: 'ashstep', name: 'Ashstep', glyph: 'boot',
    cd: 5.0, cost: 12, range: 260, trailDmg: 26,
    desc: 'Blink forward and leave fire behind you.',
  },
  wardcall: {
    id: 'wardcall', name: 'Wardcall', glyph: 'candle',
    cd: 20.0, cost: 30, duration: 14, count: 2,
    desc: 'Two ember wisps fight alongside you for a bit.',
  },
};

const ABILITY_POOL = Object.keys(ABILITIES);

const GIFTS = [
  { id: 'g_hp',     name: 'Deep Lungs',      glyph: 'lung', desc: '+28 maximum health, and a full top-up right now.', apply: p => { p.base.maxHp += 28; p.hp = p.maxHp(); } },
  { id: 'g_pow',    name: 'Hard Hands',      glyph: 'fist', desc: '+3 power on every attack you make.',               apply: p => { p.base.power += 3; } },
  { id: 'g_def',    name: 'Set Jaw',         glyph: 'bone', desc: '+4 guard against everything that hits you.',       apply: p => { p.base.defence += 4; } },
  { id: 'g_spd',    name: 'Light Feet',      glyph: 'boot', desc: '+10% movement speed.',                             apply: p => { p.base.speed += 0.10; } },
  { id: 'g_crit',   name: 'Reader of Seams', glyph: 'eye', desc: '+6% critical chance.',                             apply: p => { p.base.critChance += 0.06; } },
  { id: 'g_critd',  name: 'Follow Through',  glyph: 'spark', desc: '+35% critical damage.',                            apply: p => { p.base.critMult += 0.35; } },
  { id: 'g_regen',  name: 'Slow Knit',       glyph: 'swirl', desc: 'Regenerate 1.2 health every second.',              apply: p => { p.base.regen += 1.2; } },
  { id: 'g_mana',   name: 'Deep Wick',       glyph: 'candle', desc: '+30 ember capacity, and the torch burns slower.',        apply: p => { p.base.maxEmber += 30; p.base.torchDrain -= 0.2; } },
  { id: 'g_cd',     name: 'Short Memory',    glyph: 'clock', desc: '-15% ability cooldowns.',                          apply: p => { p.base.cooldown += 0.15; } },
  { id: 'g_leech',  name: 'Red Thirst',      glyph: 'drop', desc: '4% of the damage you deal returns as health.',     apply: p => { p.base.lifesteal += 0.04; } },
  { id: 'g_thorn',  name: 'Cut Both Ways',   glyph: 'thorn', desc: 'Melee attackers take 10 damage back.',             apply: p => { p.base.thorns += 10; } },
  { id: 'g_dash',   name: 'Second Wind',     glyph: 'boot', desc: 'An extra dash charge, and they come back faster.',apply: p => { p.base.dashCharges += 1; p.base.dashCd -= 0.15; } },
  { id: 'g_range',  name: 'Long Arms',       glyph: 'staff', desc: '+18% weapon reach.',                               apply: p => { p.base.reach += 0.18; } },
  { id: 'g_atkspd', name: 'Loose Wrists',    glyph: 'swirl', desc: '+14% attack speed.',                               apply: p => { p.base.attackSpeed += 0.14; } },
  { id: 'g_burn',   name: 'Carry the Fire',  glyph: 'flame', desc: 'Your attacks set enemies burning.',                apply: p => { p.base.burn += 5; } },
  { id: 'g_pen',    name: 'Find the Gap',    glyph: 'mark', desc: 'Your attacks ignore 7 enemy armour.',              apply: p => { p.base.armourPen += 7; } },
  { id: 'g_luck',   name: 'Scavenger',       glyph: 'spark', desc: 'Enemies drop more loot and embers.',    apply: p => { p.base.luck += 0.25; } },
  { id: 'g_shield', name: 'Cold Resolve',    glyph: 'shield', desc: 'Start each floor with a 60 point ward.',          apply: p => { p.base.floorShield += 60; } },
];

const BOONS = [
  { id: 'b_heal',   name: 'Mend',            glyph: 'spark', cost: 25,  desc: 'Restore all health immediately.',        apply: p => { p.hp = p.maxHp(); } },
  { id: 'b_maxhp',  name: 'Stone Blood',     glyph: 'drop', cost: 45,  desc: '+35 maximum health, permanently.',       apply: p => { p.base.maxHp += 35; p.hp += 35; } },
  { id: 'b_power',  name: 'Kiln Temper',     glyph: 'hammer', cost: 50,  desc: '+4 power, permanently.',                 apply: p => { p.base.power += 4; } },
  { id: 'b_guard',  name: 'Vault Plating',   glyph: 'shield', cost: 45,  desc: '+6 guard, permanently.',                 apply: p => { p.base.defence += 6; } },
  { id: 'b_crit',   name: 'Wisp Sight',      glyph: 'eye', cost: 55,  desc: '+7% critical chance, permanently.',      apply: p => { p.base.critChance += 0.07; } },
  { id: 'b_speed',  name: 'Ash Tread',       glyph: 'boot', cost: 40,  desc: '+12% movement speed, permanently.',      apply: p => { p.base.speed += 0.12; } },
  { id: 'b_reroll', name: 'Reforge',         glyph: 'hammer', cost: 60,  desc: 'Reroll the affixes on your weapon.',     apply: p => { rerollAffixes(p.equip.weapon); } },
  { id: 'b_upgrade',name: 'Kindle',          glyph: 'flame', cost: 80,  desc: 'Raise your weapon one rarity tier.',     apply: p => { upgradeRarity(p.equip.weapon); } },
  { id: 'b_potion', name: 'Full Flask',      glyph: 'vial', cost: 30,  desc: 'Three Warden\'s Draughts, straight into your pack.', apply: p => { for (let i = 0; i < 3; i++) addToPack(makeConsumable('potion')); } },
  { id: 'b_ability',name: 'New Rite',        glyph: 'book', cost: 70,  desc: 'Learn an ability you don\'t have yet.',  apply: p => { grantRandomAbility(p); } },
];

const DEATH_LINES = [
  'The dark closes over where you were standing.',
  'Your light goes out. Nothing down here notices.',
  'You get added to the count.',
  'Somewhere below you, the fire gets a bit smaller.',
  'The stairs keep going. You don\'t.',
];

const VICTORY_LINES = [
  'The last coal\'s in your hand and it\'s still warm.',
  'You climb back up. The fire holds behind you.',
  'Eleven floors down, and you walk every one of them back.',
  'The Ashheart\'s out and the world stays lit anyway.',
];

const IDLE_WHISPERS = [
  'Something moves in the next room.',
  'There\'s writing down here in a hand you almost recognise.',
  'Someone kept this fire a long time before anyone told you about it.',
  'The marks on the doorframe are somebody else\'s height.',
  'You are not the first one carrying this, and it doesn\'t make it lighter.',
  'The braziers gutter, all at once.',
  'You hear counting, very faintly.',
  'Water moving somewhere it shouldn\'t be.',
  'The walls are warmer than they were a minute ago.',
  'You\'ve been down here long enough to call it familiar.',
];

class Room {
  constructor(x, y, w, h) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.type = 'normal';
    this.cleared = false;
    this.visited = false;
    this.sealed = false;
    this.spawnBudget = 0;
    this.id = -1;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get area() { return this.w * this.h; }
  contains(tx, ty) {
    return tx >= this.x && tx < this.x + this.w && ty >= this.y && ty < this.y + this.h;
  }
  containsLoose(tx, ty, pad = 1) {
    return tx >= this.x - pad && tx < this.x + this.w + pad &&
           ty >= this.y - pad && ty < this.y + this.h + pad;
  }
  centreWorld() {
    return { x: this.cx * CFG.TILE, y: this.cy * CFG.TILE };
  }
  randomTile(rng, inset = 1) {
    return {
      tx: rng.int(this.x + inset, this.x + this.w - 1 - inset),
      ty: rng.int(this.y + inset, this.y + this.h - 1 - inset),
    };
  }
}

class BSPNode {
  constructor(x, y, w, h, depth = 0) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.depth = depth;
    this.left = null;
    this.right = null;
    this.room = null;
  }
  get isLeaf() { return !this.left && !this.right; }

  split(rng, minSize) {
    if (!this.isLeaf) return false;

    let horizontal;
    const ratio = this.w / this.h;
    if (ratio > 1.28) horizontal = false;
    else if (ratio < 0.78) horizontal = true;
    else horizontal = rng.bool();

    const max = (horizontal ? this.h : this.w) - minSize;
    if (max <= minSize) return false;

    const cut = rng.int(minSize, max);
    if (horizontal) {
      this.left  = new BSPNode(this.x, this.y, this.w, cut, this.depth + 1);
      this.right = new BSPNode(this.x, this.y + cut, this.w, this.h - cut, this.depth + 1);
    } else {
      this.left  = new BSPNode(this.x, this.y, cut, this.h, this.depth + 1);
      this.right = new BSPNode(this.x + cut, this.y, this.w - cut, this.h, this.depth + 1);
    }
    return true;
  }

  collectLeaves(out = []) {
    if (this.isLeaf) { out.push(this); return out; }
    if (this.left) this.left.collectLeaves(out);
    if (this.right) this.right.collectLeaves(out);
    return out;
  }

  anyRoom(rng) {
    if (this.room) return this.room;
    const candidates = [];
    if (this.left) candidates.push(this.left);
    if (this.right) candidates.push(this.right);
    if (!candidates.length) return null;
    for (const c of rng.shuffle(candidates)) {
      const r = c.anyRoom(rng);
      if (r) return r;
    }
    return null;
  }
}

class Dungeon {
  constructor(width, height, rng, floorNum) {
    this.w = width;
    this.h = height;
    this.rng = rng;
    this.floorNum = floorNum;
    this.theme = floorTheme(floorNum);

    this.tiles = new Uint8Array(width * height);
    this.visible = new Uint8Array(width * height);
    this.explored = new Uint8Array(width * height);
    this.variant = new Uint8Array(width * height);

    this.rooms = [];
    this.corridors = [];
    this.doors = [];
    this.entry = null;
    this.stairs = null;
    this.stairsTile = null;
    this.props = [];

    this.generate();
  }

  idx(tx, ty)      { return ty * this.w + tx; }
  inBounds(tx, ty) { return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h; }
  get(tx, ty)      { return this.inBounds(tx, ty) ? this.tiles[this.idx(tx, ty)] : T.VOID; }
  set(tx, ty, v) {
    if (!this.inBounds(tx, ty)) return;
    const i = this.idx(tx, ty);
    if (this.tiles[i] === v) return;
    this.tiles[i] = v;
    if (this.built && Renderer.dropChunk) Renderer.dropChunk(tx, ty);
  }

  solidAt(tx, ty)  { return isSolid(this.get(tx, ty)); }
  opaqueAt(tx, ty) { return isOpaque(this.get(tx, ty)); }

  solidAtWorld(x, y) {
    return this.solidAt(Math.floor(x / CFG.TILE), Math.floor(y / CFG.TILE));
  }

  tileAtWorld(x, y) {
    return this.get(Math.floor(x / CFG.TILE), Math.floor(y / CFG.TILE));
  }

  generate() {
    this.tiles.fill(T.VOID);

    const isBossFloor = (this.floorNum % CFG.BOSS_EVERY === 0) || this.floorNum === CFG.MAX_FLOORS;

    if (this.floorNum === CFG.MAX_FLOORS) {
      this.generateArena();
    } else {
      this.buildBSP();
      this.carveRooms();
      this.carveCorridors(this.root);
      this.placeDoors();
      this.typeRooms(isBossFloor);
    }

    this.wrapWalls();
    this.decorate();
    this.ensureConnected();
    this.rollVariants();
    this.indexBraziers();
    this.indexFixtures();
    this.built = true;
  }

  generateArena() {
    const w = 34, h = 26;
    const x = Math.floor((this.w - w) / 2);
    const y = Math.floor((this.h - h) / 2);
    const arena = new Room(x, y, w, h);
    arena.type = 'boss';
    arena.id = 0;
    this.rooms = [arena];
    this.root = null;

    for (let ty = y; ty < y + h; ty++) {
      for (let tx = x; tx < x + w; tx++) {
        const nx = (tx - arena.cx) / (w / 2);
        const ny = (ty - arena.cy) / (h / 2);
        if (nx * nx + ny * ny <= 1.02) this.set(tx, ty, T.FLOOR);
      }
    }

    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * TAU;
      const bx = Math.round(arena.cx + Math.cos(ang) * (w / 2 - 3.5));
      const by = Math.round(arena.cy + Math.sin(ang) * (h / 2 - 3.0));
      if (this.get(bx, by) === T.FLOOR) this.set(bx, by, T.BRAZIER);
    }

    this.entry = arena;
    this.stairs = null;
  }

  buildBSP() {
    const margin = 2;
    this.root = new BSPNode(margin, margin, this.w - margin * 2, this.h - margin * 2);
    const minLeaf = 19;
    const targetDepth = 4 + Math.min(1, Math.floor(this.floorNum / 6));

    let frontier = [this.root];
    for (let d = 0; d < targetDepth; d++) {
      const next = [];
      for (const node of frontier) {
        if (node.split(this.rng, minLeaf)) {
          next.push(node.left, node.right);
        }
      }
      if (!next.length) break;
      frontier = next;
    }
  }

  carveRooms() {
    const leaves = this.root.collectLeaves();
    let id = 0;

    for (const leaf of leaves) {
      const maxW = leaf.w - 3;
      const maxH = leaf.h - 3;
      if (maxW < 5 || maxH < 5) continue;

      const rw = this.rng.int(8, Math.min(maxW, 24));
      const rh = this.rng.int(7, Math.min(maxH, 19));
      const rx = leaf.x + this.rng.int(1, leaf.w - rw - 1);
      const ry = leaf.y + this.rng.int(1, leaf.h - rh - 1);

      const room = new Room(rx, ry, rw, rh);
      room.id = id++;
      leaf.room = room;
      this.rooms.push(room);

      for (let ty = ry; ty < ry + rh; ty++) {
        for (let tx = rx; tx < rx + rw; tx++) {
          this.set(tx, ty, T.FLOOR);
        }
      }

      room.shape = this.pickShape(room);
      this.applyShape(room);
    }
  }

  pickShape(room) {
    const big = room.w >= 13 && room.h >= 11;
    return this.rng.weighted([
      { s: 'rect',     weight: 8 },
      { s: 'round',    weight: 18 },
      { s: 'cross',    weight: big ? 9 : 0 },
      { s: 'pillared', weight: big ? 16 : 5 },
      { s: 'cavern',   weight: 44 },
      { s: 'ring',     weight: big ? 9 : 0 },
    ]).s;
  }

  applyShape(room) {
    const { x, y, w, h } = room;
    const cx = room.cx - 0.5, cy = room.cy - 0.5;

    const clear = (tx, ty) => {
      if (this.get(tx, ty) === T.FLOOR) this.set(tx, ty, T.VOID);
    };

    switch (room.shape) {
      case 'round':
        for (let ty = y; ty < y + h; ty++)
          for (let tx = x; tx < x + w; tx++) {
            const nx = (tx - cx) / (w / 2), ny = (ty - cy) / (h / 2);
            if (nx * nx + ny * ny > 1.04) clear(tx, ty);
          }
        break;

      case 'cross': {
        const armW = Math.max(3, Math.floor(w * 0.36));
        const armH = Math.max(3, Math.floor(h * 0.36));
        for (let ty = y; ty < y + h; ty++)
          for (let tx = x; tx < x + w; tx++) {
            const inV = Math.abs(tx - cx) <= armW / 2;
            const inH = Math.abs(ty - cy) <= armH / 2;
            if (!inV && !inH) clear(tx, ty);
          }
        break;
      }

      case 'pillared': {
        const step = this.rng.int(3, 4);
        for (let ty = y + 2; ty < y + h - 2; ty += step)
          for (let tx = x + 2; tx < x + w - 2; tx += step)
            if (this.get(tx, ty) === T.FLOOR) this.set(tx, ty, T.RUBBLE);
        break;
      }

      case 'ring': {
        const rw2 = Math.max(2, Math.floor(w * 0.24));
        const rh2 = Math.max(2, Math.floor(h * 0.24));
        for (let ty = cy - rh2; ty <= cy + rh2; ty++)
          for (let tx = cx - rw2; tx <= cx + rw2; tx++)
            if (this.get(Math.round(tx), Math.round(ty)) === T.FLOOR)
              this.set(Math.round(tx), Math.round(ty), T.RUBBLE);
        break;
      }

      case 'cavern': {
        const seedA = this.rng.float(0, 100);
        for (let ty = y; ty < y + h; ty++)
          for (let tx = x; tx < x + w; tx++) {
            const edge = Math.min(tx - x, y + h - 1 - ty, x + w - 1 - tx, ty - y);
            if (edge > 4) continue;
            const n = fbm((tx + seedA) * 0.29, (ty + seedA) * 0.29, 3);
            if (n > 0.30 + edge * 0.15) clear(tx, ty);
          }
        break;
      }
    }
  }

  carveCorridors(node) {
    if (!node || node.isLeaf) return;
    this.carveCorridors(node.left);
    this.carveCorridors(node.right);

    const a = node.left ? node.left.anyRoom(this.rng) : null;
    const b = node.right ? node.right.anyRoom(this.rng) : null;
    if (!a || !b) return;

    const ax = Math.floor(a.cx), ay = Math.floor(a.cy);
    const bx = Math.floor(b.cx), by = Math.floor(b.cy);

    if (this.rng.bool()) {
      this.carveH(ax, bx, ay);
      this.carveV(ay, by, bx);
    } else {
      this.carveV(ay, by, ax);
      this.carveH(ax, bx, by);
    }
    this.corridors.push({ ax, ay, bx, by });

    if (this.rng.bool(0.22) && this.rooms.length > 3) {
      const [c, d] = this.rng.sample(this.rooms, 2);
      if (c && d && c !== d) {
        const cx = Math.floor(c.cx), cy = Math.floor(c.cy);
        const dx = Math.floor(d.cx), dy = Math.floor(d.cy);
        this.carveH(cx, dx, cy);
        this.carveV(cy, dy, dx);
      }
    }
  }

  carveH(x1, x2, y) {
    const [lo, hi] = x1 < x2 ? [x1, x2] : [x2, x1];
    for (let x = lo; x <= hi; x++) {
      if (this.get(x, y) === T.VOID) this.set(x, y, T.FLOOR);
      if (this.get(x, y + 1) === T.VOID) this.set(x, y + 1, T.FLOOR);
      if (this.get(x, y - 1) === T.VOID && this.rng.bool(0.4)) this.set(x, y - 1, T.FLOOR);
    }
  }

  carveV(y1, y2, x) {
    const [lo, hi] = y1 < y2 ? [y1, y2] : [y2, y1];
    for (let y = lo; y <= hi; y++) {
      if (this.get(x, y) === T.VOID) this.set(x, y, T.FLOOR);
      if (this.get(x + 1, y) === T.VOID) this.set(x + 1, y, T.FLOOR);
      if (this.get(x - 1, y) === T.VOID && this.rng.bool(0.4)) this.set(x - 1, y, T.FLOOR);
    }
  }

  placeDoors() {
    for (const room of this.rooms) {
      const edges = [];
      for (let tx = room.x - 1; tx <= room.x + room.w; tx++) {
        edges.push([tx, room.y - 1], [tx, room.y + room.h]);
      }
      for (let ty = room.y - 1; ty <= room.y + room.h; ty++) {
        edges.push([room.x - 1, ty], [room.x + room.w, ty]);
      }
      for (const [tx, ty] of edges) {
        if (this.get(tx, ty) !== T.FLOOR) continue;
        const h = this.get(tx - 1, ty) === T.FLOOR && this.get(tx + 1, ty) === T.FLOOR;
        const v = this.get(tx, ty - 1) === T.FLOOR && this.get(tx, ty + 1) === T.FLOOR;
        if (h !== v) {
          this.set(tx, ty, T.DOOR);
          this.doors.push({ tx, ty, room: room.id, open: true });
        }
      }
    }
  }

  typeRooms(isBossFloor) {
    if (!this.rooms.length) return;

    const sorted = this.rooms.slice().sort((a, b) => b.area - a.area);

    const big = sorted[0];
    let furthest = this.rooms[0], best = -1;
    for (const r of this.rooms) {
      const d = dist(r.cx, r.cy, big.cx, big.cy);
      if (d > best) { best = d; furthest = r; }
    }
    furthest.type = 'entry';
    this.entry = furthest;

    if (isBossFloor) {
      big.type = 'boss';
      big.sealed = true;
      this.stairs = big;
    } else {
      let far = null, farD = -1;
      for (const r of this.rooms) {
        if (r.type !== 'normal') continue;
        const d = dist(r.cx, r.cy, this.entry.cx, this.entry.cy);
        if (d > farD) { farD = d; far = r; }
      }
      if (!far) far = this.rooms.find(r => r !== this.entry) || this.entry;
      if (far) { far.type = 'stairs'; this.stairs = far; }
    }

    const spare = this.rooms.filter(r => r.type === 'normal');
    this.rng.shuffle(spare);

    if (spare.length) { spare[0].type = 'shrine'; }
    if (spare.length > 1 && this.rng.bool(0.7)) { spare[1].type = 'vault'; spare[1].sealed = true; }
    if (spare.length > 2) { spare[2].type = 'rest'; }
    if (spare.length > 3 && this.floorNum >= 2) { spare[3].type = 'ambush'; spare[3].spawnBudget = 0; }
    if (spare.length > 6 && this.floorNum >= 5 && this.rng.bool(0.6)) {
      spare[4].type = 'ambush';
    }

    const depthMul = 0.62 + this.floorNum * 0.09;
    for (const r of this.rooms) {
      if (r.type === 'entry' || r.type === 'rest') { r.spawnBudget = 0; continue; }
      const base = Math.sqrt(r.area) * 0.34;
      r.spawnBudget = Math.max(1, Math.round(base * depthMul * this.theme.density));
      if (r.type === 'vault') r.spawnBudget = Math.round(r.spawnBudget * 1.7);
      if (r.type === 'boss' || r.type === 'ambush') r.spawnBudget = 0;
    }

    // without this floor 10 was spawning 200+ and the framerate died
    const cap = Math.round((17 + this.floorNum * 3.2) * (G.rules ? G.rules.spawns : 1));
    let total = this.rooms.reduce((n, r) => n + r.spawnBudget, 0);
    if (total > cap) {
      const factor = cap / total;
      for (const r of this.rooms) {
        if (!r.spawnBudget) continue;
        r.spawnBudget = Math.max(1, Math.round(r.spawnBudget * factor));
      }
    }

    if (this.stairs && this.stairs.type === 'stairs') {
      const tx = Math.floor(this.stairs.cx);
      const ty = Math.floor(this.stairs.cy);
      this.set(tx, ty, T.STAIRS);
      this.stairsTile = { tx, ty };
    }
  }

  wrapWalls() {
    const copy = this.tiles.slice();
    for (let ty = 0; ty < this.h; ty++) {
      for (let tx = 0; tx < this.w; tx++) {
        if (copy[this.idx(tx, ty)] !== T.VOID) continue;
        let touching = false;
        for (let oy = -1; oy <= 1 && !touching; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (!ox && !oy) continue;
            const n = this.inBounds(tx + ox, ty + oy) ? copy[this.idx(tx + ox, ty + oy)] : T.VOID;
            if (n !== T.VOID && n !== T.WALL) { touching = true; break; }
          }
        }
        if (touching) this.set(tx, ty, T.WALL);
      }
    }
  }

  decorate() {
    const th = this.theme;

    for (const room of this.rooms) {
      if (room.type === 'boss' && this.floorNum === CFG.MAX_FLOORS) continue;

      const brazierCount = Math.round(clamp(room.area / 55, 0, 4) * th.braziers);
      for (let i = 0; i < brazierCount; i++) {
        const t = room.randomTile(this.rng, 1);
        if (this.get(t.tx, t.ty) === T.FLOOR) this.set(t.tx, t.ty, T.BRAZIER);
      }

      if (th.water > 0 && this.rng.bool(th.water * 2.4)) {
        const cx = this.rng.int(room.x + 1, room.x + room.w - 2);
        const cy = this.rng.int(room.y + 1, room.y + room.h - 2);
        const rad = this.rng.int(1, 3);
        for (let ty = cy - rad; ty <= cy + rad; ty++) {
          for (let tx = cx - rad; tx <= cx + rad; tx++) {
            if (dist(tx, ty, cx, cy) > rad + this.rng.float(-0.4, 0.4)) continue;
            if (this.get(tx, ty) === T.FLOOR) this.set(tx, ty, T.WATER);
          }
        }
      }

      if (room.area > 70 && this.rng.bool(0.55)) {
        const pillars = this.rng.int(1, 3);
        for (let i = 0; i < pillars; i++) {
          const t = room.randomTile(this.rng, 2);
          if (this.get(t.tx, t.ty) === T.FLOOR) this.set(t.tx, t.ty, T.RUBBLE);
        }
      }

      if (this.floorNum >= 3 && room.type === 'normal' && this.rng.bool(0.4)) {
        const traps = this.rng.int(1, 3 + Math.floor(this.floorNum / 4));
        for (let i = 0; i < traps; i++) {
          const t = room.randomTile(this.rng, 1);
          if (this.get(t.tx, t.ty) === T.FLOOR) this.set(t.tx, t.ty, T.SPIKE);
        }
      }

      const cracks = this.rng.int(0, 3);
      for (let i = 0; i < cracks; i++) {
        const t = room.randomTile(this.rng, 0);
        if (this.get(t.tx, t.ty) === T.FLOOR) this.set(t.tx, t.ty, T.CRACK);
      }

      if (this.stairsTile && room.containsLoose(this.stairsTile.tx, this.stairsTile.ty, 1)) {
        this.set(this.stairsTile.tx, this.stairsTile.ty, T.STAIRS);
      }
      if (room.type === 'shrine') {
        this.set(Math.floor(room.cx), Math.floor(room.cy), T.ALTAR);
      }
      if (room.type === 'vault') {
        this.set(Math.floor(room.cx), Math.floor(room.cy), T.CHEST);
      }
      if (room.type === 'rest') {
        this.set(Math.floor(room.cx), Math.floor(room.cy), T.BRAZIER);
      }
      if (room.type === 'normal' && this.rng.bool(0.3)) {
        const t = room.randomTile(this.rng, 1);
        if (this.get(t.tx, t.ty) === T.FLOOR) this.set(t.tx, t.ty, T.CHEST);
      }
    }
  }

  ensureConnected() {
    if (!this.rooms.length) return;
    const anchor = this.entry || this.rooms[0];
    const seen = new Uint8Array(this.w * this.h);
    const queue = [this.idx(Math.floor(anchor.cx), Math.floor(anchor.cy))];
    seen[queue[0]] = 1;

    for (let head = 0; head < queue.length; head++) {
      const cur = queue[head];
      const cy = (cur / this.w) | 0, cx = cur - cy * this.w;
      for (let k = 0; k < 4; k++) {
        const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0);
        const ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 1 || ny < 1 || nx >= this.w - 1 || ny >= this.h - 1) continue;
        const ni = ny * this.w + nx;
        if (seen[ni]) continue;
        if (isSolid(this.tiles[ni])) continue;
        seen[ni] = 1;
        queue.push(ni);
      }
    }

    for (const r of this.rooms) {
      let reached = false;
      for (let ty = r.y; ty < r.y + r.h && !reached; ty++)
        for (let tx = r.x; tx < r.x + r.w && !reached; tx++)
          if (seen[this.idx(tx, ty)]) reached = true;
      if (reached) continue;

      const rx = Math.floor(r.cx), ry = Math.floor(r.cy);
      const ax = Math.floor(anchor.cx), ay = Math.floor(anchor.cy);
      this.forceCarveH(rx, ax, ry);
      this.forceCarveV(ry, ay, ax);
      this.repairs = (this.repairs || 0) + 1;
    }

    const anchorX = Math.floor(anchor.cx), anchorY = Math.floor(anchor.cy);
    const mustReach = [];
    if (this.stairsTile) mustReach.push(this.stairsTile);
    for (let ty = 0; ty < this.h; ty++)
      for (let tx = 0; tx < this.w; tx++) {
        const t = this.tiles[this.idx(tx, ty)];
        if (t === T.ALTAR || t === T.CHEST) mustReach.push({ tx, ty });
      }

    for (const spot of mustReach) {
      if (this.floodReaches(anchorX, anchorY, spot.tx, spot.ty)) continue;
      for (let oy = -1; oy <= 1; oy++)
        for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          if (isSolid(this.get(spot.tx + ox, spot.ty + oy))) this.set(spot.tx + ox, spot.ty + oy, T.FLOOR);
        }
      if (this.floodReaches(anchorX, anchorY, spot.tx, spot.ty)) { this.repairs = (this.repairs || 0) + 1; continue; }
      this.forceCarveH(spot.tx, anchorX, spot.ty);
      this.forceCarveV(spot.ty, anchorY, anchorX);
      this.repairs = (this.repairs || 0) + 1;
    }
  }

  floodReaches(sx, sy, tx, ty) {
    if (isSolid(this.get(tx, ty)) && this.get(tx, ty) !== T.STAIRS) return false;
    const seen = new Uint8Array(this.w * this.h);
    const q = [this.idx(sx, sy)];
    seen[q[0]] = 1;
    const goal = this.idx(tx, ty);
    for (let h = 0; h < q.length; h++) {
      if (q[h] === goal) return true;
      const cy = (q[h] / this.w) | 0, cx = q[h] - cy * this.w;
      for (let k = 0; k < 4; k++) {
        const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0);
        const ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) continue;
        const ni = ny * this.w + nx;
        if (seen[ni] || isSolid(this.tiles[ni])) continue;
        seen[ni] = 1;
        q.push(ni);
      }
    }
    return false;
  }

  forceCarveH(x1, x2, y) {
    const [lo, hi] = x1 < x2 ? [x1, x2] : [x2, x1];
    for (let x = lo; x <= hi; x++) {
      if (isSolid(this.get(x, y))) this.set(x, y, T.FLOOR);
      if (isSolid(this.get(x, y + 1)) && this.get(x, y + 1) !== T.VOID) this.set(x, y + 1, T.FLOOR);
    }
  }

  forceCarveV(y1, y2, x) {
    const [lo, hi] = y1 < y2 ? [y1, y2] : [y2, y1];
    for (let y = lo; y <= hi; y++) {
      if (isSolid(this.get(x, y))) this.set(x, y, T.FLOOR);
      if (isSolid(this.get(x + 1, y)) && this.get(x + 1, y) !== T.VOID) this.set(x + 1, y, T.FLOOR);
    }
  }

  indexBraziers() {
    this.braziers = [];
    for (let ty = 0; ty < this.h; ty++) {
      for (let tx = 0; tx < this.w; tx++) {
        if (this.tiles[this.idx(tx, ty)] !== T.BRAZIER) continue;
        this.braziers.push({
          tx, ty,
          x: tx * CFG.TILE + CFG.TILE / 2,
          y: ty * CFG.TILE + CFG.TILE / 2,
          r: 155, lit: true,
        });
      }
    }
  }

  indexFixtures() {
    this.fixtures = [];
    for (let ty = 0; ty < this.h; ty++) {
      for (let tx = 0; tx < this.w; tx++) {
        const t = this.tiles[this.idx(tx, ty)];
        if (t === T.STAIRS || t === T.ALTAR || t === T.CHEST || t === T.WATER) {
          this.fixtures.push({ tx, ty, t });
        }
      }
    }
  }

  brazierNear(x, y, reach) {
    for (const b of this.braziers) {
      if (b.lit && dist(x, y, b.x, b.y) < reach) return b;
    }
    return null;
  }

  rollVariants() {
    for (let i = 0; i < this.variant.length; i++) {
      this.variant[i] = this.rng.int(0, 255);
    }
  }

  doorsOf(room) {
    return this.doors.filter(d => room.containsLoose(d.tx, d.ty, 1));
  }

  roomAt(tx, ty) {
    for (const r of this.rooms) if (r.containsLoose(tx, ty, 0)) return r;
    return null;
  }

  roomAtWorld(x, y) {
    return this.roomAt(Math.floor(x / CFG.TILE), Math.floor(y / CFG.TILE));
  }

  freeTileIn(room, rng, tries = 30) {
    for (let i = 0; i < tries; i++) {
      const t = room.randomTile(rng, 1);
      if (this.get(t.tx, t.ty) === T.FLOOR) return t;
    }
    return { tx: Math.floor(room.cx), ty: Math.floor(room.cy) };
  }

  computeFOV(originX, originY, radius) {
    this.visible.fill(0);

    const ox = Math.floor(originX / CFG.TILE);
    const oy = Math.floor(originY / CFG.TILE);
    if (!this.inBounds(ox, oy)) return;

    this.markVisible(ox, oy, 255);

    const octants = [
      [1, 0, 0, 1], [0, 1, 1, 0], [0, -1, 1, 0], [-1, 0, 0, 1],
      [-1, 0, 0, -1], [0, -1, -1, 0], [0, 1, -1, 0], [1, 0, 0, -1],
    ];
    for (const [xx, xy, yx, yy] of octants) {
      this.castLight(ox, oy, 1, 1.0, 0.0, radius, xx, xy, yx, yy);
    }
  }

  castLight(cx, cy, row, startSlope, endSlope, radius, xx, xy, yx, yy) {
    if (startSlope < endSlope) return;
    const r2 = radius * radius;
    let blocked = false;
    let newStart = startSlope;

    for (let d = row; d <= radius && !blocked; d++) {
      let dy = -d;
      for (let dx = -d; dx <= 0; dx++) {
        dy = -d;
        const lSlope = (dx - 0.5) / (dy + 0.5);
        const rSlope = (dx + 0.5) / (dy - 0.5);
        if (rSlope > newStart) continue;
        if (lSlope < endSlope) break;

        const sax = dx * xx + dy * xy;
        const say = dx * yx + dy * yy;
        const ax = cx + sax;
        const ay = cy + say;
        if (!this.inBounds(ax, ay)) continue;

        const d2 = dx * dx + dy * dy;
        if (d2 <= r2) {
          const falloff = 1 - Math.sqrt(d2) / radius;
          this.markVisible(ax, ay, Math.round(60 + 195 * Math.pow(clamp01(falloff), 0.62)));
        }

        if (blocked) {
          if (this.opaqueAt(ax, ay)) {
            newStart = rSlope;
          } else {
            blocked = false;
            startSlope = newStart;
          }
        } else if (this.opaqueAt(ax, ay) && d < radius) {
          blocked = true;
          this.castLight(cx, cy, d + 1, startSlope, lSlope, radius, xx, xy, yx, yy);
          newStart = rSlope;
        }
      }
    }
  }

  markVisible(tx, ty, value) {
    const i = this.idx(tx, ty);
    if (value > this.visible[i]) this.visible[i] = value;
    if (value > this.explored[i]) this.explored[i] = Math.max(this.explored[i], Math.min(value, 190));
  }

  visibilityAt(tx, ty)  { return this.inBounds(tx, ty) ? this.visible[this.idx(tx, ty)] : 0; }
  exploredAt(tx, ty)    { return this.inBounds(tx, ty) ? this.explored[this.idx(tx, ty)] : 0; }

  hasLineOfSight(x1, y1, x2, y2) {
    let tx = Math.floor(x1 / CFG.TILE), ty = Math.floor(y1 / CFG.TILE);
    const ex = Math.floor(x2 / CFG.TILE), ey = Math.floor(y2 / CFG.TILE);
    let dx = Math.abs(ex - tx), dy = Math.abs(ey - ty);
    const sx = tx < ex ? 1 : -1;
    const sy = ty < ey ? 1 : -1;
    let err = dx - dy;
    let guard = 0;

    while (guard++ < 400) {
      if (tx === ex && ty === ey) return true;
      if (this.opaqueAt(tx, ty) && guard > 1) return false;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; tx += sx; }
      if (e2 < dx)  { err += dx; ty += sy; }
    }
    return false;
  }
}

class FlowField {
  constructor(dungeon) {
    this.d = dungeon;
    this.dist = new Int32Array(dungeon.w * dungeon.h);
    this.queue = new Int32Array(dungeon.w * dungeon.h);
    this.timer = 0;
    this.originTx = -1;
    this.originTy = -1;
  }

  rebuild(worldX, worldY) {
    const d = this.d;
    const tx = clamp(Math.floor(worldX / CFG.TILE), 0, d.w - 1);
    const ty = clamp(Math.floor(worldY / CFG.TILE), 0, d.h - 1);
    this.originTx = tx;
    this.originTy = ty;

    this.dist.fill(-1);
    let head = 0, tail = 0;
    const start = d.idx(tx, ty);
    this.dist[start] = 0;
    this.queue[tail++] = start;

    while (head < tail) {
      const cur = this.queue[head++];
      const cy = (cur / d.w) | 0;
      const cx = cur - cy * d.w;
      const nd = this.dist[cur] + 1;
      if (nd > 190) continue;

      for (let k = 0; k < 4; k++) {
        const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0);
        const ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= d.w || ny >= d.h) continue;
        const ni = ny * d.w + nx;
        if (this.dist[ni] !== -1) continue;
        if (isSolid(d.tiles[ni])) continue;
        this.dist[ni] = nd;
        this.queue[tail++] = ni;
      }
    }
  }

  distanceAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.d.w || ty >= this.d.h) return -1;
    return this.dist[this.d.idx(tx, ty)];
  }

  directionAt(worldX, worldY) {
    const d = this.d;
    const tx = Math.floor(worldX / CFG.TILE);
    const ty = Math.floor(worldY / CFG.TILE);
    const here = this.distanceAt(tx, ty);
    if (here < 0) return null;

    let bestD = here, bx = 0, by = 0, found = false;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        if (ox && oy && (d.solidAt(tx + ox, ty) || d.solidAt(tx, ty + oy))) continue;
        const nd = this.distanceAt(tx + ox, ty + oy);
        if (nd >= 0 && nd < bestD) { bestD = nd; bx = ox; by = oy; found = true; }
      }
    }
    if (!found) return null;
    return normalise(bx, by);
  }
}

class Particle {
  constructor() { this.dead = true; }

  spawn(o) {
    this.x = o.x; this.y = o.y;
    this.vx = o.vx || 0;
    this.vy = o.vy || 0;
    this.life = o.life || 0.5;
    this.maxLife = this.life;
    this.size = o.size || 3;
    this.endSize = o.endSize !== undefined ? o.endSize : 0;
    this.colour = o.colour || PAL.ember;
    this.endColour = o.endColour || null;
    this.drag = o.drag !== undefined ? o.drag : 0.9;
    this.gravity = o.gravity || 0;
    this.glow = o.glow !== undefined ? o.glow : 0.6;
    this.shape = o.shape || 'dot';
    this.spin = o.spin || 0;
    this.rot = o.rot || 0;
    this.fade = o.fade || 'linear';
    this.collide = !!o.collide;
    this.bounce = o.bounce !== undefined ? o.bounce : 0.42;
    this.additive = o.additive !== undefined ? o.additive : true;
    this.dead = false;
    return this;
  }

  update(dt, dungeon) {
    this.life -= dt;
    if (this.life <= 0) { this.dead = true; return; }

    this.vy += this.gravity * dt;
    const d = Math.pow(this.drag, dt * 60);
    this.vx *= d;
    this.vy *= d;

    const nx = this.x + this.vx * dt;
    const ny = this.y + this.vy * dt;

    if (this.collide && dungeon) {
      if (dungeon.solidAtWorld(nx, this.y)) { this.vx *= -this.bounce; }
      else this.x = nx;
      if (dungeon.solidAtWorld(this.x, ny)) { this.vy *= -this.bounce; }
      else this.y = ny;
    } else {
      this.x = nx;
      this.y = ny;
    }

    this.rot += this.spin * dt;
  }

  get t() { return 1 - clamp01(this.life / this.maxLife); }

  get alpha() {
    const t = this.t;
    switch (this.fade) {
      case 'in':     return Ease.outQuad(1 - t);
      case 'inout':  return Math.sin((1 - t) * PI);
      case 'sharp':  return Math.pow(1 - t, 2.4);
      case 'hold':   return t < 0.72 ? 1 : (1 - t) / 0.28;
      default:       return 1 - t;
    }
  }

  get currentSize() { return lerp(this.size, this.endSize, this.t); }

  get currentColour() {
    if (!this.endColour) return this.colour;
    return mixHex(this.colour, this.endColour, this.t);
  }
}

const ParticlePool = {
  pool: [],
  active: [],

  get() {
    let p = this.pool.pop();
    if (!p) p = new Particle();
    this.active.push(p);
    return p;
  },

  release(p) {
    if (this.pool.length < CFG.MAX_PARTICLES) this.pool.push(p);
  },

  update(dt, dungeon) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.update(dt, dungeon);
      if (p.dead) {
        this.active.splice(i, 1);
        this.release(p);
      }
    }
  },

  clear() {
    for (const p of this.active) this.release(p);
    this.active.length = 0;
  },

  get count() { return this.active.length; },
};

function emit(o) {
  if (ParticlePool.active.length >= CFG.MAX_PARTICLES) return null;
  return ParticlePool.get().spawn(o);
}

function fxBurst(x, y, opts = {}) {
  const {
    count = 12, speed = 160, spread = TAU, angle = 0,
    colour = PAL.ember, endColour = null, life = 0.5, size = 4,
    gravity = 0, drag = 0.88, shape = 'spark', collide = false, glow = 0.7,
  } = opts;

  for (let i = 0; i < count; i++) {
    const a = angle + fxRand.float(-spread / 2, spread / 2);
    const s = speed * fxRand.float(0.35, 1.25);
    emit({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: life * fxRand.float(0.6, 1.35),
      size: size * fxRand.float(0.6, 1.4),
      endSize: 0,
      colour, endColour, gravity, drag, shape, collide, glow,
      rot: a, spin: fxRand.float(-8, 8),
    });
  }
}

function fxHit(x, y, angle, colour = PAL.bone) {
  fxBurst(x, y, {
    count: 9, speed: 230, spread: 1.5, angle,
    colour, endColour: PAL.emberDim, life: 0.32, size: 3.4, shape: 'spark', drag: 0.82,
  });
  emit({
    x, y, life: 0.2, size: 6, endSize: 34, colour, shape: 'ring', fade: 'sharp', glow: 1,
  });
}

function fxCrit(x, y, angle) {
  fxBurst(x, y, {
    count: 20, speed: 340, spread: 2.2, angle,
    colour: PAL.gold, endColour: PAL.ember, life: 0.44, size: 4.4, shape: 'shard', drag: 0.86,
  });
  emit({ x, y, life: 0.3, size: 10, endSize: 66, colour: PAL.gold, shape: 'ring', fade: 'sharp', glow: 1.2 });
  emit({ x, y, life: 0.42, size: 4, endSize: 92, colour: PAL.ember, shape: 'ring', fade: 'sharp', glow: 0.8 });
}

function fxBlood(x, y, angle, colour = PAL.blood) {
  fxBurst(x, y, {
    count: 14, speed: 190, spread: 2.0, angle,
    colour, endColour: '#3a1210', life: 0.7, size: 3.6,
    gravity: 240, drag: 0.9, shape: 'dot', collide: true, glow: 0.15,
  });
}

function fxDeath(x, y, colour) {
  fxBurst(x, y, { count: 26, speed: 210, colour, endColour: PAL.emberDim, life: 0.75, size: 4.5, shape: 'shard', drag: 0.9, gravity: 90 });
  fxBurst(x, y, { count: 12, speed: 60, colour: '#3a3630', life: 1.4, size: 12, endSize: 26, shape: 'smoke', drag: 0.94, glow: 0.05 });
  emit({ x, y, life: 0.36, size: 8, endSize: 80, colour, shape: 'ring', fade: 'sharp', glow: 1 });
}

function fxExplosion(x, y, radius, colour = PAL.ember) {
  emit({ x, y, life: 0.34, size: 12, endSize: radius * 2.1, colour, shape: 'ring', fade: 'sharp', glow: 1.6 });
  emit({ x, y, life: 0.5, size: radius * 0.5, endSize: radius * 1.7, colour: '#4a3020', shape: 'smoke', fade: 'hold', glow: 0.1, drag: 0.9 });
  fxBurst(x, y, {
    count: 34, speed: radius * 5.4, colour, endColour: PAL.blood,
    life: 0.6, size: 6, shape: 'spark', drag: 0.85, glow: 1,
  });
  fxBurst(x, y, {
    count: 16, speed: radius * 2.2, colour: '#2e2620', life: 1.2,
    size: 14, endSize: 34, shape: 'smoke', drag: 0.93, glow: 0.05,
  });
}

function fxTrail(x, y, colour, size = 3, life = 0.3) {
  emit({
    x: x + fxRand.gauss(0, 3), y: y + fxRand.gauss(0, 3),
    vx: fxRand.gauss(0, 18), vy: fxRand.gauss(0, 18),
    life, size, endSize: 0, colour, shape: 'dot', drag: 0.9, glow: 0.9,
  });
}

function fxHeal(x, y) {
  for (let i = 0; i < 16; i++) {
    const a = fxRand.angle();
    const r = fxRand.float(6, 26);
    emit({
      x: x + Math.cos(a) * r, y: y + Math.sin(a) * r + 14,
      vx: fxRand.gauss(0, 16), vy: -fxRand.float(50, 110),
      life: fxRand.float(0.6, 1.1), size: fxRand.float(2, 4.5), endSize: 0,
      colour: PAL.venom, endColour: PAL.frost, shape: 'dot', drag: 0.96, glow: 1,
    });
  }
}

function fxLevelUp(x, y) {
  emit({ x, y, life: 0.9, size: 10, endSize: 210, colour: PAL.gold, shape: 'ring', fade: 'sharp', glow: 1.4 });
  emit({ x, y, life: 1.2, size: 6, endSize: 150, colour: PAL.frost, shape: 'ring', fade: 'sharp', glow: 1 });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU;
    emit({
      x, y,
      vx: Math.cos(a) * fxRand.float(90, 260),
      vy: Math.sin(a) * fxRand.float(90, 260) - 60,
      life: fxRand.float(0.8, 1.5), size: fxRand.float(3, 6), endSize: 0,
      colour: PAL.gold, endColour: PAL.ember, shape: 'shard',
      gravity: 130, drag: 0.93, glow: 1.1, spin: fxRand.float(-10, 10),
    });
  }
}

function fxBlink(x1, y1, x2, y2, colour = PAL.frost) {
  const steps = Math.max(6, Math.floor(dist(x1, y1, x2, y2) / 14));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    emit({
      x: lerp(x1, x2, t) + fxRand.gauss(0, 4),
      y: lerp(y1, y2, t) + fxRand.gauss(0, 4),
      life: 0.3 + t * 0.2, size: 5 * (1 - t * 0.5), endSize: 0,
      colour, shape: 'dot', drag: 0.9, glow: 1,
    });
  }
}

class FloatText {
  constructor(x, y, text, opts = {}) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.life = opts.life || 0.95;
    this.maxLife = this.life;
    this.colour = opts.colour || PAL.bone;
    this.size = opts.size || 15;
    this.vx = opts.vx !== undefined ? opts.vx : fxRand.gauss(0, 26);
    this.vy = opts.vy !== undefined ? opts.vy : -78;
    this.weight = opts.weight || 700;
    this.outline = opts.outline !== undefined ? opts.outline : true;
    this.pop = opts.pop || 0;
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.dead = true; return; }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 130 * dt;
    this.vx *= Math.pow(0.9, dt * 60);
  }

  get t() { return 1 - clamp01(this.life / this.maxLife); }
  get alpha() { return this.t < 0.6 ? 1 : 1 - (this.t - 0.6) / 0.4; }
  get scale() {
    if (this.t > 0.22) return 1;
    return lerp(1 + this.pop, 1, Ease.outBack(this.t / 0.22));
  }
}

const Floats = {
  list: [],
  add(x, y, text, opts) {
    if (this.list.length >= CFG.MAX_FLOATS) this.list.shift();
    this.list.push(new FloatText(x, y, text, opts));
  },
  damage(x, y, amount, crit = false) {
    this.add(x + fxRand.gauss(0, 6), y - 8, String(Math.max(1, Math.round(amount))), {
      colour: crit ? PAL.gold : PAL.bone,
      size: crit ? 24 : 15,
      weight: crit ? 800 : 700,
      pop: crit ? 0.8 : 0.25,
      life: crit ? 1.15 : 0.85,
      vy: crit ? -105 : -78,
    });
  },
  playerDamage(x, y, amount) {
    this.add(x, y - 14, `-${Math.round(amount)}`, {
      colour: PAL.blood, size: 20, weight: 800, pop: 0.5, life: 1.0,
    });
  },
  heal(x, y, amount) {
    this.add(x, y - 14, `+${Math.round(amount)}`, {
      colour: PAL.venom, size: 18, weight: 800, pop: 0.4,
    });
  },
  note(x, y, text, colour = PAL.frost) {
    this.add(x, y - 22, text, { colour, size: 13, weight: 700, life: 1.4, vy: -46, pop: 0.3 });
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      this.list[i].update(dt);
      if (this.list[i].dead) this.list.splice(i, 1);
    }
  },
  clear() { this.list.length = 0; },
};

const Decals = {
  list: [],
  MAX: 130,

  add(x, y, r, colour, life = 22) {
    if (this.list.length >= this.MAX) this.list.shift();
    this.list.push({
      x, y, r: r * fxRand.float(0.8, 1.25),
      colour, life, maxLife: life,
      rot: fxRand.angle(),
      squish: fxRand.float(0.7, 1.15),
    });
  },

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      this.list[i].life -= dt;
      if (this.list[i].life <= 0) this.list.splice(i, 1);
    }
  },

  clear() { this.list.length = 0; },
};

class Hazard {
  constructor(x, y, opts) {
    this.x = x;
    this.y = y;
    this.r = opts.r || 44;
    this.life = opts.life || 4;
    this.maxLife = this.life;
    this.dps = opts.dps || 10;
    this.kind = opts.kind || 'fire';
    this.hostile = opts.hostile !== false;
    this.tick = 0;
    this.tickRate = opts.tickRate || 0.4;
    this.dead = false;
    this.colour = opts.colour || (
      this.kind === 'fire'   ? PAL.ember :
      this.kind === 'poison' ? PAL.venom :
      this.kind === 'ice'    ? PAL.chill : PAL.frost
    );
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.dead = true; return; }

    if (fxRand.bool(dt * 26)) {
      const a = fxRand.angle();
      const rr = Math.sqrt(fxRand.next()) * this.r;
      emit({
        x: this.x + Math.cos(a) * rr,
        y: this.y + Math.sin(a) * rr,
        vx: fxRand.gauss(0, 12), vy: -fxRand.float(20, 62),
        life: fxRand.float(0.4, 0.9), size: fxRand.float(2.5, 6), endSize: 0,
        colour: this.colour, endColour: this.kind === 'fire' ? PAL.bloodDim : this.colour,
        shape: 'dot', drag: 0.94, glow: 1,
      });
    }

    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = this.tickRate;
      this.applyTick();
    }
  }

  applyTick() {
    const dmg = this.dps * this.tickRate;
    if (this.hostile) {
      const p = G.player;
      if (p && !p.dead && dist(p.x, p.y, this.x, this.y) < this.r + p.radius * 0.6) {
        p.takeDamage(dmg, { source: this.kind, silent: true });
        if (this.kind === 'fire')   p.applyStatus('burn', 2.0, this.dps * 0.4);
        if (this.kind === 'poison') p.applyStatus('poison', 2.4, this.dps * 0.3);
        if (this.kind === 'ice')    p.applyStatus('chill', 1.2, 0.4);
      }
    } else {
      for (const e of G.enemies) {
        if (e.dead) continue;
        if (dist(e.x, e.y, this.x, this.y) < this.r + e.radius * 0.6) {
          e.takeDamage(dmg, { source: this.kind, silent: true });
          if (this.kind === 'fire')   e.applyStatus('burn', 2.0, this.dps * 0.4);
          if (this.kind === 'poison') e.applyStatus('poison', 2.4, this.dps * 0.3);
          if (this.kind === 'ice')    e.applyStatus('chill', 1.4, 0.5);
        }
      }
    }
  }

  get alpha() {
    const t = 1 - this.life / this.maxLife;
    if (t < 0.1) return t / 0.1;
    if (t > 0.78) return (1 - t) / 0.22;
    return 1;
  }
}

const Camera = {
  x: 0, y: 0,
  targetX: 0, targetY: 0,
  shake: 0,
  shakeDecay: 3.6,
  kickX: 0, kickY: 0,
  zoom: 1,
  targetZoom: 1,
  offsetX: 0, offsetY: 0,

  snapTo(x, y) {
    this.x = this.targetX = x;
    this.y = this.targetY = y;
  },

  addShake(amount) {
    this.shake = Math.min(this.shake + amount, 34);
  },

  kick(angle, force) {
    this.kickX -= Math.cos(angle) * force;
    this.kickY -= Math.sin(angle) * force;
  },

  update(dt, focusX, focusY, leadX, leadY) {
    this.targetX = focusX + leadX * CFG.CAM_LEAD * 150;
    this.targetY = focusY + leadY * CFG.CAM_LEAD * 150;

    this.x = damp(this.x, this.targetX, 9.5, dt);
    this.y = damp(this.y, this.targetY, 9.5, dt);

    this.shake = Math.max(0, this.shake - this.shakeDecay * dt * (1 + this.shake * 0.12));
    this.kickX = damp(this.kickX, 0, 11, dt);
    this.kickY = damp(this.kickY, 0, 11, dt);
    this.zoom = damp(this.zoom, this.targetZoom, 5, dt);

    const s = this.shake;
    this.offsetX = this.kickX + (s > 0.05 ? fxRand.gauss(0, s * 0.55) : 0);
    this.offsetY = this.kickY + (s > 0.05 ? fxRand.gauss(0, s * 0.55) : 0);
  },

  get renderX() { return this.x + this.offsetX; },
  get renderY() { return this.y + this.offsetY; },

  worldToScreen(wx, wy, viewW, viewH) {
    return {
      x: (wx - this.renderX) * this.zoom + viewW / 2,
      y: (wy - this.renderY) * this.zoom + viewH / 2,
    };
  },

  screenToWorld(sx, sy, viewW, viewH) {
    return {
      x: (sx - viewW / 2) / this.zoom + this.renderX,
      y: (sy - viewH / 2) / this.zoom + this.renderY,
    };
  },
};

const HitStop = {
  timer: 0,
  add(seconds) {
    this.timer = Math.min(CFG.HITSTOP_MAX, this.timer + seconds);
  },
  consume(dt) {
    if (this.timer <= 0) return dt;
    this.timer -= dt;
    return dt * 0.08;
  },
  clear() { this.timer = 0; },
};

const Flash = {
  el: null,
  timer: 0,

  fire(colour, strength = 0.3, ms = 260) {
    if (!this.el) this.el = $('flash');
    if (!this.el) return;
    this.el.style.background = colour;
    this.el.style.opacity = String(strength);
    this.timer = ms / 1000;
  },

  update(dt) {
    if (this.timer <= 0) return;
    this.timer -= dt;
    if (this.timer <= 0 && this.el) this.el.style.opacity = '0';
  },
};

let itemSerial = 1;

const MOD_KEYS = [
  'damage', 'attackSpeed', 'critChance', 'critMult', 'armourPen', 'knockback',
  'lifesteal', 'thorns', 'burn', 'chill', 'poison',
  'maxHp', 'defence', 'regen', 'speed',
  'maxEmber', 'torchDrain', 'cooldown', 'luck',
];

function emptyMods() {
  const m = {};
  for (const k of MOD_KEYS) m[k] = 0;
  return m;
}

function addMods(target, source, scale = 1) {
  if (!source) return target;
  for (const k in source) {
    if (target[k] === undefined) target[k] = 0;
    target[k] += source[k] * scale;
  }
  return target;
}

function rollRarity(rng, floorNum, luck = 0) {
  const depthBias = 1 + floorNum * 0.16 + luck * 1.4;
  const table = RARITY_ORDER.map(id => {
    const r = RARITY[id];
    const tierUp = RARITY_ORDER.indexOf(id);
    return { id, weight: r.weight * Math.pow(depthBias, tierUp * 0.52) };
  });
  return rng.weighted(table).id;
}

function rollAffixes(rng, count, floorNum) {
  const chosen = [];
  const used = new Set();
  const potency = 1 + floorNum * 0.045;

  for (let i = 0; i < count; i++) {
    const pool = (i % 2 === 0 ? PREFIXES : SUFFIXES).filter(a => !used.has(a.id));
    if (!pool.length) break;
    const pick = rng.weighted(pool);
    used.add(pick.id);

    const scaled = {};
    for (const k in pick.mods) {
      const raw = pick.mods[k] * potency * rng.float(0.85, 1.2);
      scaled[k] = (k === 'maxHp' || k === 'defence' || k === 'thorns' ||
                   k === 'maxEmber' || k === 'burn' || k === 'poison' || k === 'armourPen')
        ? Math.round(raw)
        : round(raw, 3);
    }

    chosen.push({ id: pick.id, name: pick.name, slot: pick.slot, text: pick.text, mods: scaled, quirk: pick.quirk });
  }
  return chosen;
}

function rerollAffixes(item) {
  if (!item) return;
  const n = RARITY[item.rarity].affixes;
  item.affixes = rollAffixes(G.rng, n, G.floor);
  item.name = composeName(item);
  Sound.play('unlock');
}

function upgradeRarity(item) {
  if (!item) return;
  const i = RARITY_ORDER.indexOf(item.rarity);
  if (i >= RARITY_ORDER.length - 1) { Sound.play('error'); return; }
  item.rarity = RARITY_ORDER[i + 1];
  const target = RARITY[item.rarity];
  item.affixes = rollAffixes(G.rng, target.affixes, G.floor);
  scaleBaseStats(item);
  item.name = composeName(item);
  Sound.play('levelup');
}

function composeName(item) {
  const prefix = item.affixes.find(a => a.slot === 'prefix');
  const suffix = item.affixes.find(a => a.slot === 'suffix');
  let n = item.baseName;
  if (prefix) n = `${prefix.name} ${n}`;
  if (suffix) n = `${n} ${suffix.name}`;
  return n;
}

function scaleBaseStats(item) {
  const mult = RARITY[item.rarity].mult;
  if (item.kind === 'weapon') {
    item.dmg = [
      Math.round(item.baseDmg[0] * mult * item.depthScale),
      Math.round(item.baseDmg[1] * mult * item.depthScale),
    ];
  } else if (item.kind === 'armour') {
    item.def = Math.round(item.baseDef * mult * item.depthScale);
    item.hpBonus = Math.round(item.baseHp * mult * item.depthScale);
  }
}

function baseItem(kind, base, rarityId, floorNum, tierScale) {
  const rarity = RARITY[rarityId] || RARITY.common;
  return {
    uid: itemSerial++,
    kind,
    baseId: base.id,
    baseName: base.name,
    glyph: base.glyph,
    rarity: rarity.id,
    desc: base.desc,
    tier: base.tier,
    depthScale: 1 + Math.max(0, floorNum - base.tier * 2 - 1) * tierScale,
    mods: emptyMods(),
    affixes: [],
  };
}

function finishItem(item, base, floorNum, rng, affixCount) {
  item.affixes = rollAffixes(rng, affixCount, floorNum);
  scaleBaseStats(item);
  item.name = composeName(item);
  return item;
}

function makeWeapon(baseId, rarityId, floorNum, rng = G.rng) {
  const base = WEAPONS.find(w => w.id === baseId) || WEAPONS[0];
  const item = baseItem('weapon', base, rarityId, floorNum, 0.055);

  Object.assign(item, {
    style: base.style,
    baseDmg: base.dmg,
    cd: base.cd,
    reach: base.reach,
    arc: base.arc,
    knockback: base.knockback,
    projectile: base.projectile || null,
    projSpeed: base.speed || 0,
    pierce: base.pierce || 0,
    splash: base.splash || 0,
    cost: base.cost || 0,
    pull: !!base.pull,
  });

  if (base.critBonus)  item.mods.critChance += base.critBonus;
  if (base.lifesteal)  item.mods.lifesteal += base.lifesteal;
  if (base.burn)       item.mods.burn += base.burn;
  if (base.chill)      item.mods.chill += base.chill;
  if (base.stunChance) item.stunChance = base.stunChance;

  return finishItem(item, base, floorNum, rng, RARITY[item.rarity].affixes);
}

function makeArmour(baseId, rarityId, floorNum, rng = G.rng) {
  const base = ARMOUR.find(a => a.id === baseId) || ARMOUR[0];
  const item = baseItem('armour', base, rarityId, floorNum, 0.05);

  item.baseDef = base.def;
  item.baseHp = base.hp;
  item.speedMod = base.speed || 0;
  item.mods.speed += base.speed || 0;
  if (base.maxEmber) item.mods.maxEmber += base.maxEmber;
  if (base.regen)    item.mods.regen += base.regen;
  if (base.thorns)   item.mods.thorns += base.thorns;

  return finishItem(item, base, floorNum, rng, RARITY[item.rarity].affixes);
}

function makeTrinket(baseId, rarityId, floorNum, rng = G.rng) {
  const base = TRINKETS.find(t => t.id === baseId) || TRINKETS[0];
  const item = baseItem('trinket', base, rarityId, floorNum, 0);

  const potency = RARITY[item.rarity].mult;
  const whole = new Set(['maxHp', 'defence', 'thorns', 'maxEmber']);
  for (const k in base.mods) {
    const raw = base.mods[k] * potency;
    item.mods[k] = whole.has(k) ? Math.round(raw) : round(raw, 3);
  }

  return finishItem(item, base, floorNum, rng, Math.max(0, RARITY[item.rarity].affixes - 1));
}

function makeConsumable(baseId) {
  const base = CONSUMABLES.find(c => c.id === baseId) || CONSUMABLES[0];
  return {
    uid: itemSerial++,
    kind: 'consumable',
    baseId: base.id,
    baseName: base.name,
    name: base.name,
    glyph: base.glyph,
    rarity: 'common',
    effect: base.effect,
    value: base.value,
    desc: base.desc,
    mods: emptyMods(),
    affixes: [],
  };
}

function randomEquipment(rng, floorNum, luck = 0, forceKind = null) {
  const kind = forceKind || rng.weighted([
    { k: 'weapon', weight: 34 },
    { k: 'armour', weight: 28 },
    { k: 'trinket', weight: 22 },
    { k: 'consumable', weight: 46 },
  ]).k;

  if (kind === 'consumable') {
    return makeConsumable(rng.weighted(CONSUMABLES).id);
  }

  const rarityId = rollRarity(rng, floorNum, luck);
  const maxTier = clamp(Math.floor(floorNum / 2), 0, 5);

  if (kind === 'weapon') {
    const pool = WEAPONS.filter(w => w.tier <= maxTier);
    return makeWeapon(rng.weighted(pool.length ? pool : WEAPONS).id, rarityId, floorNum, rng);
  }
  if (kind === 'armour') {
    const pool = ARMOUR.filter(a => a.tier <= maxTier);
    return makeArmour(rng.weighted(pool.length ? pool : ARMOUR).id, rarityId, floorNum, rng);
  }
  const pool = TRINKETS.filter(t => t.tier <= maxTier);
  return makeTrinket(rng.weighted(pool.length ? pool : TRINKETS).id, rarityId, floorNum, rng);
}

function vaultLoot(rng, floorNum, luck = 0) {
  const rarityId = rollRarity(rng, floorNum + 4, luck + 0.6);
  const kind = rng.weighted([
    { k: 'weapon', weight: 40 },
    { k: 'armour', weight: 34 },
    { k: 'trinket', weight: 26 },
  ]).k;
  const maxTier = clamp(Math.floor(floorNum / 2) + 1, 0, 5);

  if (kind === 'weapon') {
    const pool = WEAPONS.filter(w => w.tier <= maxTier);
    return makeWeapon(rng.weighted(pool.length ? pool : WEAPONS).id, rarityId, floorNum, rng);
  }
  if (kind === 'armour') {
    const pool = ARMOUR.filter(a => a.tier <= maxTier);
    return makeArmour(rng.weighted(pool.length ? pool : ARMOUR).id, rarityId, floorNum, rng);
  }
  const pool = TRINKETS.filter(t => t.tier <= maxTier);
  return makeTrinket(rng.weighted(pool.length ? pool : TRINKETS).id, rarityId, floorNum, rng);
}

function itemSubtitle(item) {
  const r = RARITY[item.rarity].name;
  switch (item.kind) {
    case 'weapon': {
      const style = item.style === 'ranged' ? 'Ranged' : item.style === 'beam' ? 'Beam' : 'Melee';
      return `${r} / ${style} / ${item.dmg[0]}-${item.dmg[1]}`;
    }
    case 'armour':  return `${r} / Guard ${item.def}${item.hpBonus ? ` / +${item.hpBonus} HP` : ''}`;
    case 'trinket': return `${r} trinket`;
    default:        return 'Consumable';
  }
}

function itemAffixText(item) {
  if (!item.affixes || !item.affixes.length) {
    return item.kind === 'consumable' ? item.desc : '';
  }
  return item.affixes.map(a => a.text).join(', ');
}

function itemScore(item) {
  if (!item) return 0;
  let s = 0;
  if (item.kind === 'weapon') {
    const avg = (item.dmg[0] + item.dmg[1]) / 2;
    s += avg / Math.max(0.12, item.cd) * 1.6;
  }
  if (item.kind === 'armour') s += item.def * 3.2 + item.hpBonus * 0.8;
  const m = item.mods || {};
  s += (m.damage || 0) * 120 + (m.attackSpeed || 0) * 90 + (m.critChance || 0) * 180;
  s += (m.critMult || 0) * 60 + (m.maxHp || 0) * 0.9 + (m.defence || 0) * 3.0;
  s += (m.speed || 0) * 110 + (m.lifesteal || 0) * 200 + (m.regen || 0) * 22;
  s += (m.thorns || 0) * 2.2 + (m.burn || 0) * 5 + (m.armourPen || 0) * 4;
  s += (m.maxEmber || 0) * 0.5 + (m.cooldown || 0) * 80 + (m.luck || 0) * 40;
  return Math.round(s);
}

const PACK_LIMIT = 20;

function addToPack(item) {
  if (!item) return false;
  const p = G.player;
  if (!p) return false;
  if (p.pack.length >= PACK_LIMIT) {
    logLine('Pack\'s full.', 'warn');
    Sound.play('error');
    return false;
  }
  p.pack.push(item);
  return true;
}

function removeFromPack(uid) {
  const p = G.player;
  const i = p.pack.findIndex(it => it.uid === uid);
  if (i >= 0) return p.pack.splice(i, 1)[0];
  return null;
}

function firstPotion() {
  const p = G.player;
  return p.pack.find(it => it.kind === 'consumable' && it.effect === 'heal') || null;
}

function equipItem(item) {
  const p = G.player;
  if (!p || !item) return;

  let slot = null;
  if (item.kind === 'weapon')  slot = 'weapon';
  if (item.kind === 'armour')  slot = 'armour';
  if (item.kind === 'trinket') slot = p.equip.trinket1 ? 'trinket2' : 'trinket1';
  if (!slot) return;

  const old = p.equip[slot];
  p.equip[slot] = item;
  removeFromPack(item.uid);
  if (old) p.pack.push(old);

  p.recalcStats();
  p.hp = Math.min(p.hp, p.maxHp());
  Sound.play('unlock');
  logLine(`Equipped <b>${item.name}</b>.`);
  refreshHud();
}

function useConsumable(item) {
  const p = G.player;
  if (!p || !item) return false;

  switch (item.effect) {
    case 'heal': {
      if (p.hp >= p.maxHp()) { logLine('You\'re already on full health.', 'warn'); Sound.play('error'); return false; }
      const amount = Math.min(item.value, p.maxHp() - p.hp);
      p.hp += amount;
      Floats.heal(p.x, p.y, amount);
      fxHeal(p.x, p.y);
      Sound.play('potion');
      break;
    }
    case 'mana': {
      p.gainEmber(item.value);
      Floats.note(p.x, p.y, 'embers', PAL.ember);
      fxBurst(p.x, p.y, { count: 16, speed: 110, colour: PAL.frost, life: 0.6, size: 3 });
      Sound.play('arcane');
      break;
    }
    case 'bomb': {
      throwCharge(p.x, p.y, p.aimAngle, 'bomb', item.value);
      break;
    }
    case 'firebomb': {
      throwCharge(p.x, p.y, p.aimAngle, 'firebomb', item.value);
      break;
    }
    case 'frostbomb': {
      throwCharge(p.x, p.y, p.aimAngle, 'frostbomb', item.value);
      break;
    }
    case 'shield': {
      p.shield += item.value;
      p.shieldMax = Math.max(p.shieldMax, p.shield);
      Floats.note(p.x, p.y, 'Warded', PAL.frost);
      emit({ x: p.x, y: p.y, life: 0.6, size: 10, endSize: 110, colour: PAL.frost, shape: 'ring', fade: 'sharp', glow: 1.2 });
      Sound.play('shrine');
      break;
    }
    case 'haste': {
      p.applyStatus('haste', item.value, 0.5);
      Floats.note(p.x, p.y, 'Hasted', PAL.frost);
      Sound.play('arcane');
      break;
    }
    case 'rage': {
      p.applyStatus('rage', item.value, 1.0);
      Floats.note(p.x, p.y, 'Raging', PAL.blood);
      Flash.fire(PAL.blood, 0.16, 300);
      Sound.play('roar');
      break;
    }
    case 'recall': {
      const entry = G.dungeon.entry;
      if (entry) {
        const c = entry.centreWorld();
        fxBlink(p.x, p.y, c.x, c.y);
        p.x = c.x; p.y = c.y;
        Camera.snapTo(p.x, p.y);
        Sound.play('arcane');
      }
      break;
    }
  }

  removeFromPack(item.uid);
  refreshHud();
  return true;
}

class Pickup {
  constructor(x, y, kind, payload) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.payload = payload;
    this.vx = fxRand.gauss(0, 90);
    this.vy = fxRand.gauss(0, 90);
    this.bob = fxRand.angle();
    this.age = 0;
    this.dead = false;
    this.magnetised = false;
    this.radius = 11;
    this.colour = kind === 'embers' ? PAL.ember
                : kind === 'health' ? PAL.blood
                : RARITY[payload.rarity || 'common'].colour;
  }

  update(dt) {
    this.age += dt;
    this.bob += dt * 3.2;

    const p = G.player;
    if (p && !p.dead) {
      const d = dist(this.x, this.y, p.x, p.y);
      const magnetRange = this.kind === 'embers' ? 120 : 74;
      if (d < magnetRange && this.age > 0.35) this.magnetised = true;

      if (this.magnetised) {
        const a = angleTo(this.x, this.y, p.x, p.y);
        const pull = remap(d, 0, magnetRange, 900, 260);
        this.vx += Math.cos(a) * pull * dt;
        this.vy += Math.sin(a) * pull * dt;
      }

      if (d < CFG.PICKUP_RADIUS && this.age > 0.2) {
        this.collect(p);
        return;
      }
    }

    const drag = Math.pow(this.magnetised ? 0.93 : 0.86, dt * 60);
    this.vx *= drag;
    this.vy *= drag;

    const nx = this.x + this.vx * dt;
    const ny = this.y + this.vy * dt;
    if (!G.dungeon.solidAtWorld(nx, this.y)) this.x = nx; else this.vx *= -0.4;
    if (!G.dungeon.solidAtWorld(this.x, ny)) this.y = ny; else this.vy *= -0.4;

    if (this.kind === 'embers' && fxRand.bool(dt * 6)) {
      fxTrail(this.x, this.y, PAL.ember, 2, 0.35);
    }
  }

  collect(p) {
    this.dead = true;
    switch (this.kind) {
      case 'embers':
        p.gainEmber(this.payload);
        G.embers += this.payload;
        G.stats.embers += this.payload;
        Sound.at('coin', this.x);
        Floats.add(this.x, this.y - 10, `+${this.payload}`, { colour: PAL.ember, size: 13, life: 0.7 });
        break;
      case 'health': {
        const amount = Math.min(this.payload, p.maxHp() - p.hp);
        if (amount > 0) {
          p.hp += amount;
          Floats.heal(this.x, this.y, amount);
          fxHeal(this.x, this.y);
        }
        Sound.at('pickup', this.x);
        break;
      }
      default:
        if (addToPack(this.payload)) {
          Sound.at('pickup', this.x);
          const col = RARITY[this.payload.rarity].colour;
          Floats.note(this.x, this.y, this.payload.name, col);
          fxBurst(this.x, this.y, { count: 14, speed: 130, colour: col, life: 0.55, size: 3.4 });
          toast(this.payload.name, col);
        } else {
          this.dead = false;
          this.age = 0;
          this.magnetised = false;
          this.vx = fxRand.gauss(0, 140);
          this.vy = fxRand.gauss(0, 140);
        }
        break;
    }
    refreshHud();
  }
}

function dropLoot(x, y, enemy) {
  const p = G.player;
  const luck = p ? p.stats.luck : 0;
  const rng = G.rng;

  const [lo, hi] = enemy.def.embers || [1, 3];
  const boldBonus = enemy.bold ? 2.4 : 1;
  const amount = Math.round(rng.int(lo, hi) * (1 + luck) * (1 + G.floor * 0.06)
                            * boldBonus * G.rules.emberBonus);
  const coins = clamp(Math.ceil(amount / 6), 1, 7);
  for (let i = 0; i < coins; i++) {
    G.pickups.push(new Pickup(x + fxRand.gauss(0, 10), y + fxRand.gauss(0, 10), 'embers', Math.ceil(amount / coins)));
  }

  if (rng.bool(0.14 + luck * 0.1)) {
    G.pickups.push(new Pickup(x + fxRand.gauss(0, 8), y + fxRand.gauss(0, 8), 'health', 14 + G.floor * 2));
  }

  const chance = (enemy.def.lootChance || 0.1) * (1 + luck);
  if (rng.bool(chance)) {
    const item = randomEquipment(rng, G.floor, luck);
    G.pickups.push(new Pickup(x, y, 'item', item));
  }
}

function dropBossLoot(x, y, boss) {
  const rng = G.rng;
  const luck = G.player ? G.player.stats.luck : 0;

  for (let i = 0; i < 14; i++) {
    G.pickups.push(new Pickup(x + fxRand.gauss(0, 26), y + fxRand.gauss(0, 26), 'embers', rng.int(8, 18)));
  }
  for (let i = 0; i < 3; i++) {
    G.pickups.push(new Pickup(x + fxRand.gauss(0, 34), y + fxRand.gauss(0, 34), 'item', vaultLoot(rng, G.floor + 2, luck + 0.5)));
  }
  G.pickups.push(new Pickup(x, y + 30, 'health', 90));
  G.pickups.push(new Pickup(x + 24, y + 30, 'item', makeConsumable('greatpotion')));
}
