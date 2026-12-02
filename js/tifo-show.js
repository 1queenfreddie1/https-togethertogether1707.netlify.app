// Together, Together — Tifo Show (Arena Light Show + Fan Phone Experience)
// LOCAL PRESENTATION SIMULATION ONLY: no real spectator phone is synchronized here.
//
// Both modes read the SAME timeline (TT_TIMELINE) through the SAME function (lightAt),
// driven by ONE clock. When an audio track is active, the clock is the real playback
// position of the <audio> element (audio.currentTime), not an independent timer.

// ---------- AUTHORIZED TRACK SLOT ----------
// No copyrighted music is shipped with the site. Once you have permission to use a file
// (e.g. the chorus of "Aperture"), drop it in /audio and set `url` below, or load it
// locally from the demo page ("Load authorized file"). `offset` = second in the file
// where the show (time 0) should start.
const TT_AUTHORIZED_TRACK = {
  url: '',                // e.g. 'audio/aperture-refrain.mp3'
  title: 'Aperture — Harry Styles (refrain)',
  offset: 0
};

// ---------- SHARED TIMELINE ----------
const TT_BPM = 120;            // demo soundtrack tempo: 1 beat = 0.5 s, 1 bar = 2 s
const TT_DURATION = 66;        // seconds
const PINK = [255, 45, 149];
const SOFT_PINK = [255, 107, 203];
const WHITE = [255, 246, 250];
const BLACK = [0, 0, 0];

// Zone groups: 0..3 = the four central squares, 4 = floor around them, 5 = stands
const TT_SQUARES = ['CIRCLE', 'KISS', 'DISCO', 'SQUARE'];

function ttClamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function ttSmooth(x) { x = ttClamp(x, 0, 1); return x * x * (3 - 2 * x); }
function ttMix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function ttScale(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
function ttBeat(t) { return t * TT_BPM / 60; }
function ttPulse(t) { const p = ttBeat(t) % 1; return (1 - p) * (1 - p); }
// Checkerboard: CIRCLE & SQUARE pink, KISS & DISCO white (inverted when flip)
function ttChecker(g, flip) { return ((g === 0 || g === 3) !== !!flip) ? PINK : WHITE; }

// Faint scattered phone screens in the dark (people filming, etc.)
function ttAmbient(t, d) {
  if (d.g < 4) return ttScale(WHITE, 0.03);
  if (d.s < 0.05) return ttScale(WHITE, 0.18 + 0.12 * Math.sin(t * 1.3 + d.s * 400));
  return ttScale(WHITE, 0.025);
}

// Each cue: start time (s), fade-in duration (s), bilingual label, look(t, dot) -> [r,g,b]
const TT_TIMELINE = [
  {
    t: 0, fade: 0.1,
    label: { fr: 'Salle dans le noir', en: 'Lights down' },
    look: (t, d) => ttAmbient(t, d)
  },
  {
    t: 4, fade: 1.6,
    label: { fr: 'CIRCLE s’allume en rose', en: 'CIRCLE lights up pink' },
    look: (t, d) => d.g === 0 ? PINK : ttAmbient(t, d)
  },
  {
    t: 8, fade: 1.6,
    label: { fr: 'KISS s’allume en blanc', en: 'KISS lights up white' },
    look: (t, d) => d.g === 0 ? PINK : d.g === 1 ? WHITE : ttAmbient(t, d)
  },
  {
    t: 12, fade: 1.6,
    label: { fr: 'DISCO rejoint en blanc', en: 'DISCO joins in white' },
    look: (t, d) => d.g === 0 ? PINK : (d.g === 1 || d.g === 2) ? WHITE : ttAmbient(t, d)
  },
  {
    t: 16, fade: 1.6,
    label: { fr: 'SQUARE — damier rose & blanc', en: 'SQUARE — pink & white checkerboard' },
    look: (t, d) => d.g < 4 ? ttChecker(d.g) : ttAmbient(t, d)
  },
  {
    t: 20, fade: 2,
    label: { fr: '« TOGETHER » dans les gradins', en: '“TOGETHER” in the stands' },
    look: (t, d) => {
      if (d.g < 4) return ttChecker(d.g);
      if (d.g === 4) return ttScale(PINK, 0.4);
      return d.text ? WHITE : ttScale(PINK, 0.38);
    }
  },
  {
    t: 28, fade: 0.6,
    label: { fr: 'Refrain — toute la salle', en: 'Chorus — the whole arena' },
    look: (t, d) => {
      const p = ttPulse(t);
      if (d.g < 4) return ttScale(ttChecker(d.g), 0.7 + 0.3 * p);
      if (d.g === 4) return ttScale(WHITE, 0.35 + 0.15 * p);
      return ttScale(PINK, 0.75 + 0.15 * p);
    }
  },
  {
    t: 36, fade: 0.5,
    label: { fr: 'Échange rose ↔ blanc', en: 'Pink ↔ white swap' },
    look: (t, d) => {
      // swap every 2 beats with a short crossfade so it stays progressive
      const b = ttBeat(t - 36) / 2;
      const k = ttSmooth((b % 1) / 0.3);
      const flip = Math.floor(b) % 2 === 1;
      if (d.g < 4) return ttMix(ttChecker(d.g, !flip), ttChecker(d.g, flip), k);
      if (d.g === 4) return ttScale(WHITE, 0.4);
      const bar = Math.floor(ttBeat(t - 36) / 4) % 2 === 1;
      return ((d.tier === 0) !== bar) ? ttScale(WHITE, 0.85) : ttScale(PINK, 0.8);
    }
  },
  {
    t: 44, fade: 1.2,
    label: { fr: 'Vague autour de la salle', en: 'Stadium wave' },
    look: (t, d) => {
      if (d.g < 4) return ttScale(WHITE, 0.75 + 0.2 * Math.sin(t * 2.2 + d.g));
      if (d.g === 4) return ttScale(SOFT_PINK, 0.3);
      const head = ((t - 44) * 0.22) % 1;
      const dist = Math.min(Math.abs(d.a - head), 1 - Math.abs(d.a - head));
      const band = Math.exp(-dist * dist * 300);
      return ttMix(ttScale(PINK, 0.3), WHITE, band);
    }
  },
  {
    t: 52, fade: 2,
    label: { fr: '« TOGETHER » — reprise', en: '“TOGETHER” — reprise' },
    look: (t, d) => {
      if (d.g < 4) return PINK;
      if (d.g === 4) return ttScale(PINK, 0.45);
      return d.text ? WHITE : ttScale(PINK, 0.38);
    }
  },
  {
    t: 60, fade: 1.5,
    label: { fr: 'Final — toute la salle en blanc', en: 'Finale — the whole arena in white' },
    look: (t, d) => {
      const out = 1 - ttSmooth((t - 63.5) / 2.5);
      const sparkle = 0.85 + 0.15 * Math.sin(t * 9 + d.s * 120);
      return ttScale(WHITE, out * sparkle);
    }
  }
];

// The ONE function both modes use to know the color of any phone at time t
function ttCueIndex(t) {
  let i = 0;
  for (let k = 0; k < TT_TIMELINE.length; k++) if (t >= TT_TIMELINE[k].t) i = k;
  return i;
}
function lightAt(t, d) {
  t = ttClamp(t, 0, TT_DURATION);
  const i = ttCueIndex(t);
  const cue = TT_TIMELINE[i];
  const cur = cue.look(t, d);
  if (i === 0) return cur;
  const k = ttSmooth((t - cue.t) / cue.fade);
  if (k >= 1) return cur;
  return ttMix(TT_TIMELINE[i - 1].look(t, d), cur, k);
}

// ---------- ARENA WORLD (shared by both modes) ----------
// World units ≈ metres. x: left/right, z: away from the stage, y: height.
const TT_W = 26, TT_D = 22;              // floor half-width / half-depth
const TT_SQ = 15, TT_GAP = 2;            // square size / gap between squares
const TT_STAGE = { x0: -14, x1: 14, z0: -TT_D - 7, z1: -TT_D, h: 2 };
const TT_SQUARE_RECTS = [               // CIRCLE far-left, KISS far-right, DISCO near-left, SQUARE near-right
  { x0: -TT_SQ - TT_GAP / 2, x1: -TT_GAP / 2, z0: TT_GAP / 2, z1: TT_SQ + TT_GAP / 2 },
  { x0: TT_GAP / 2, x1: TT_SQ + TT_GAP / 2, z0: TT_GAP / 2, z1: TT_SQ + TT_GAP / 2 },
  { x0: -TT_SQ - TT_GAP / 2, x1: -TT_GAP / 2, z0: -TT_SQ - TT_GAP / 2, z1: -TT_GAP / 2 },
  { x0: TT_GAP / 2, x1: TT_SQ + TT_GAP / 2, z0: -TT_SQ - TT_GAP / 2, z1: -TT_GAP / 2 }
];
const TT_TIERS = [ // lower bowl / upper bowl
  { rows: 14, o0: 3, y0: 0.8, dy: 0.55 },
  { rows: 13, o0: 19, y0: 10.5, dy: 0.75 }
];
const TT_ROW_STEP = 0.95;
const TT_EXTENT = TT_W + 19 + 13 * TT_ROW_STEP; // outer half-width of the bowl

function ttRand(seed) { // deterministic PRNG so the arena looks identical on every load
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}

// Points along a rounded rectangle, by arc length
function ttRoundRect(hx, hz, rc, step) {
  const pts = [];
  const sx = hx - rc, sz = hz - rc;
  const segs = [
    { len: 2 * sx, at: u => [-sx + u, hz] },                                  // back (far) straight
    { len: Math.PI * rc / 2, at: u => { const a = Math.PI / 2 - u / rc; return [sx + rc * Math.cos(a), sz + rc * Math.sin(a)]; } },
    { len: 2 * sz, at: u => [hx, sz - u] },
    { len: Math.PI * rc / 2, at: u => { const a = -u / rc; return [sx + rc * Math.cos(a), -sz + rc * Math.sin(a)]; } },
    { len: 2 * sx, at: u => [sx - u, -hz] },
    { len: Math.PI * rc / 2, at: u => { const a = -Math.PI / 2 - u / rc; return [-sx + rc * Math.cos(a), -sz + rc * Math.sin(a)]; } },
    { len: 2 * sz, at: u => [-hx, -sz + u] },
    { len: Math.PI * rc / 2, at: u => { const a = Math.PI - u / rc; return [-sx + rc * Math.cos(a), sz + rc * Math.sin(a)]; } }
  ];
  const total = segs.reduce((s, g) => s + g.len, 0);
  const n = Math.round(total / step);
  let segI = 0, segStart = 0;
  for (let i = 0; i < n; i++) {
    const s = (i / n) * total;
    while (s > segStart + segs[segI].len) { segStart += segs[segI].len; segI++; }
    const [x, z] = segs[segI].at(s - segStart);
    pts.push({ x, z });
  }
  return pts;
}

// "TOGETHER" bitmap used by the stands (one word per tier, on the stand facing the stage)
function ttTextMask() {
  const c = document.createElement('canvas');
  c.width = 120; c.height = 20;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.font = '900 19px "Inter", system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('TOGETHER', 60, 11, 116);
  const data = x.getImageData(0, 0, c.width, c.height).data;
  return (u, v) => {
    const px = Math.floor(ttClamp(u, 0, 0.999) * c.width);
    const py = Math.floor((1 - ttClamp(v, 0, 0.999)) * c.height);
    return data[(py * c.width + px) * 4 + 3] > 110;
  };
}

function ttBuildWorld(density) {
  const rnd = ttRand(1707);
  const dots = [];
  const sqStep = 0.55 / density, floorStep = 1.05 / density, rowStep = TT_ROW_STEP / Math.sqrt(density);
  const nx = x => (x + TT_EXTENT) / (2 * TT_EXTENT);
  const push = (d) => { if (rnd() > 0.035) dots.push(d); }; // a few phones always missing: it looks real

  // Four central squares
  TT_SQUARE_RECTS.forEach((r, g) => {
    for (let z = r.z0 + sqStep / 2; z < r.z1; z += sqStep) {
      for (let x = r.x0 + sqStep / 2; x < r.x1; x += sqStep) {
        const jx = x + (rnd() - 0.5) * sqStep * 0.5, jz = z + (rnd() - 0.5) * sqStep * 0.5;
        push({ x: jx, y: 1.5, z: jz, g, s: rnd(), u: (x - r.x0) / TT_SQ, v: (z - r.z0) / TT_SQ, tier: -1, a: 0, text: false });
      }
    }
  });
  // Floor around the squares
  const inSquare = (x, z) => Math.abs(x) < TT_SQ + TT_GAP / 2 + 0.6 && Math.abs(z) < TT_SQ + TT_GAP / 2 + 0.6;
  for (let z = -TT_D + 1; z < TT_D; z += floorStep) {
    for (let x = -TT_W + 0.5; x < TT_W; x += floorStep) {
      const jx = x + (rnd() - 0.5) * floorStep * 0.6, jz = z + (rnd() - 0.5) * floorStep * 0.6;
      if (inSquare(jx, jz)) continue;
      push({ x: jx, y: 1.5, z: jz, g: 4, s: rnd(), u: 0, v: 0, tier: -1, a: 0, text: false });
    }
  }
  // Stands (two tiers, rounded bowl, open behind the stage)
  const mask = ttTextMask();
  const textHalf = TT_W + 6;
  TT_TIERS.forEach((tier, ti) => {
    const rows = Math.round(tier.rows * TT_ROW_STEP / rowStep);
    for (let r = 0; r < rows; r++) {
      const o = tier.o0 + r * rowStep;
      const y = tier.y0 + r * rowStep * (tier.dy / TT_ROW_STEP);
      const pts = ttRoundRect(TT_W + o, TT_D + o, 8 + o * 0.9, 0.95 / density);
      pts.forEach((p, i) => {
        if (p.z < -TT_D - 2) return; // no seats behind the stage
        const v = (r + 0.5) / rows;
        const onBack = p.z > TT_D + 1 && Math.abs(p.x) < textHalf;
        const text = onBack && mask((p.x + textHalf) / (2 * textHalf), v * 1.0);
        push({ x: p.x + (rnd() - 0.5) * 0.3, y, z: p.z + (rnd() - 0.5) * 0.3, g: 5, s: rnd(), u: 0, v, tier: ti, a: i / pts.length, text });
      });
    }
  });
  dots.forEach(d => { d.x01 = nx(d.x); });
  // lightAt() expects a normalized x in d.x for waves: keep world x separately
  dots.forEach(d => { d.wx = d.x; d.x = d.x01; });
  return dots;
}

// Representative phones for the Fan Phone Experience (picked from the real world dots)
function ttSamplePhones(dots) {
  const pick = (fn, prefer) => {
    const list = dots.filter(fn);
    if (!list.length) return { g: 5, x: 0.5, s: 0.5, v: 0.5, tier: 0, a: 0.1, text: false };
    if (prefer) list.sort(prefer);
    return list[Math.floor(prefer ? 0 : list.length / 2)];
  };
  const center = (d) => Math.abs(d.u - 0.5) + Math.abs(d.v - 0.5);
  const phones = {};
  TT_SQUARES.forEach((k, g) => { phones[k] = pick(d => d.g === g && d.s > 0.1, (a, b) => center(a) - center(b)); });
  phones.STANDS_TEXT = pick(d => d.g === 5 && d.text && d.tier === 0, (a, b) => Math.abs(a.wx) - Math.abs(b.wx));
  phones.STANDS_BACK = pick(d => d.g === 5 && !d.text && d.tier === 1 && d.z > TT_D + 1 && d.s > 0.1);
  phones.STANDS_SIDE = pick(d => d.g === 5 && d.tier === 0 && d.wx < -TT_W - 2 && Math.abs(d.z) < 3 && d.s > 0.1);
  phones.FLOOR = pick(d => d.g === 4 && d.s > 0.1 && d.z > TT_SQ + 2);
  return phones;
}

// ---------- CLOCK (audio-driven when a track is active) ----------
const TTClock = {
  source: 'synth',       // 'synth' | 'file' | 'timer'
  audio: null,
  muted: false,
  playing: false,
  offset: 0,             // seconds in the audio file where the show starts
  base: 0,               // timer fallback position
  startPerf: 0,
  lastAudioT: -1, lastAudioPerf: 0,
  onEnd: null,

  usesAudio() { return this.source !== 'timer' && !!this.audio && !!this.audio.src; },
  now() {
    if (this.usesAudio() && !this.timerTakeover) {
      const at = this.audio.currentTime - this.offset;
      const perf = performance.now();
      // audio.currentTime is updated coarsely by some browsers: smooth between updates,
      // but never drift more than 80 ms from the real playback position.
      if (at !== this.lastAudioT) { this.lastAudioT = at; this.lastAudioPerf = perf; return at; }
      if (!this.playing || this.audio.paused) return at;
      return at + Math.min((perf - this.lastAudioPerf) / 1000 * this.audio.playbackRate, 0.08);
    }
    return this.playing ? this.base + (performance.now() - this.startPerf) / 1000 : this.base;
  },
  async play() {
    if (this.now() >= TT_DURATION - 0.05) this.seek(0);
    this.playing = true;
    if (this.usesAudio() && !this.timerTakeover) {
      this.audio.muted = this.muted;
      try { await this.audio.play(); }
      catch (e) { // audio blocked/unavailable: keep the show running on the timer
        this.base = this.audio.currentTime - this.offset; this.timerTakeover = true;
        this.startPerf = performance.now();
      }
    } else {
      this.startPerf = performance.now();
    }
  },
  pause() {
    if (!this.playing) return;
    this.base = ttClamp(this.now(), 0, TT_DURATION);
    this.playing = false;
    if (this.audio) this.audio.pause();
  },
  seek(t) {
    t = ttClamp(t, 0, TT_DURATION);
    this.timerTakeover = false;
    this.base = t; this.startPerf = performance.now();
    if (this.usesAudio()) {
      const target = t + this.offset;
      if (this.audio.duration && target >= this.audio.duration - 0.05) {
        // past the end of the file: continue silently on the timer
        this.timerTakeover = true;
      } else {
        try { this.audio.currentTime = target; } catch (e) {}
      }
      this.lastAudioT = -1;
    }
  },
  tick() {
    if (!this.playing) return;
    if (this.usesAudio() && !this.timerTakeover && this.audio.ended) {
      // the authorized file is shorter than the show: hand over to the timer
      this.base = this.audio.duration - this.offset; this.startPerf = performance.now(); this.timerTakeover = true;
    }
    if (this.now() >= TT_DURATION) {
      this.base = TT_DURATION; this.playing = false;
      if (this.audio) this.audio.pause();
      if (this.onEnd) this.onEnd();
    }
  }
};

// ---------- ORIGINAL DEMO SOUNDTRACK (generated in the browser, royalty-free) ----------
// An original 120 BPM pad/beat loop aligned to the timeline bars. It is NOT "Aperture".
function ttRenderDemoTrack() {
  const sr = 22050, len = Math.floor((TT_DURATION + 1.5) * sr);
  const out = new Float32Array(len);
  const beat = 60 / TT_BPM, bar = beat * 4;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const chords = [[53, 57, 60, 64], [57, 60, 64, 67], [50, 53, 57, 60], [46, 50, 53, 57]]; // Fmaj7 Am7 Dm7 Bbmaj7
  const rnd = ttRand(42);
  const add = (t0, dur, fn) => { const s0 = Math.floor(t0 * sr), n = Math.floor(dur * sr); for (let i = 0; i < n && s0 + i < len; i++) out[s0 + i] += fn(i / sr); };

  // Pads (whole track), one chord per bar
  for (let b = 0; b * bar < TT_DURATION; b++) {
    const t0 = b * bar, ch = chords[b % 4];
    const lvl = t0 < 4 ? 0.05 : t0 < 28 ? 0.075 : t0 < 60 ? 0.09 : 0.1;
    ch.forEach(n => {
      const f = hz(n);
      add(t0, bar + 0.6, t => {
        const env = Math.min(1, t / 0.5) * Math.min(1, (bar + 0.6 - t) / 0.6);
        return lvl * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t + 0.5) + 0.12 * Math.sin(6 * Math.PI * f * 1.003 * t));
      });
    });
    // Bass from the first light
    if (t0 >= 4 && t0 < 64) {
      const f = hz(ch[0] - 12);
      for (let k = 0; k < 4; k++) add(t0 + k * beat, beat * 0.9, t => 0.16 * Math.exp(-t * 3) * Math.sin(2 * Math.PI * f * t));
    }
  }
  for (let k = 0; k * beat < TT_DURATION; k++) {
    const t0 = k * beat;
    // Kick: soft heartbeat in the build-up, four-on-the-floor in the chorus
    if ((t0 >= 16 && t0 < 28 && k % 2 === 0) || (t0 >= 28 && t0 < 60) || (t0 >= 60 && t0 < 62 && k % 2 === 0)) {
      add(t0, 0.35, t => 0.5 * Math.exp(-t * 12) * Math.sin(2 * Math.PI * (48 + 90 * Math.exp(-t * 30)) * t));
    }
    // Claps on 2 & 4 and offbeat hats in the chorus
    if (t0 >= 28 && t0 < 60) {
      if (k % 2 === 1) add(t0, 0.18, t => 0.16 * Math.exp(-t * 22) * (rnd() * 2 - 1));
      add(t0 + beat / 2, 0.05, t => 0.05 * Math.exp(-t * 80) * (rnd() * 2 - 1));
      // Arpeggio pluck
      const ch = chords[Math.floor(t0 / bar) % 4];
      [0, 0.5].forEach((off, j) => {
        const f = hz(ch[(k * 2 + j) % 4] + 12);
        add(t0 + off * beat, 0.3, t => 0.05 * Math.exp(-t * 9) * Math.sin(2 * Math.PI * f * t));
      });
    }
  }
  // Riser before the chorus
  add(24, 4, t => 0.06 * (t / 4) * (t / 4) * (rnd() * 2 - 1));
  // Chime on every cue so the light changes can be heard
  TT_TIMELINE.forEach(c => { if (c.t > 0) add(c.t, 1.2, t => 0.07 * Math.exp(-t * 4) * Math.sin(2 * Math.PI * 1318.5 * t)); });

  // Master fade + soft clip -> 16-bit WAV
  const buf = new ArrayBuffer(44 + len * 2), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const fade = Math.min(1, t / 0.3) * (t > TT_DURATION - 3 ? Math.max(0, (TT_DURATION + 1 - t) / 4) : 1);
    v.setInt16(44 + i * 2, Math.tanh(out[i] * fade * 1.2) * 30000, true);
  }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

// ---------- SHOW CONTROLLER ----------
const TifoShow = (() => {
  const state = {
    tab: 'arena',
    view: 'stage',         // 'stage' | 'stands' | 'top'
    zone: 'CIRCLE',
    labels: true,
    world: null, density: 0, phones: null,
    synthUrl: null, fileUrl: null, fileName: '',
    mounted: false, raf: 0
  };
  const VIEWS = {
    stage: { eye: [0, 17, -TT_D - 14], target: [0, 5, TT_D * 0.9], up: [0, 1, 0], fov: 1.15 },
    stands: { eye: [-TT_W - 24, 26, -TT_D - 4], target: [6, 3, TT_D * 0.45], up: [0, 1, 0], fov: 1.05 },
    top: { eye: [0, 150, 7], target: [0, 0, 7.01], up: [0, 0, 1], fov: 1.0 }
  };
  let cam = null, camFrom = null, camTo = null, camT0 = 0;
  let canvas, ctx, dotsCanvas, dctx, img, buf32, bloomA, bloomB, proj = null, bg = null;
  let lastDrawn = -1, dirty = true, lastCue = -1;
  const el = {};
  const L = (o) => (o[currentLang] || o.fr);

  function fmt(t) { t = Math.max(0, t); const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; }
  function rgb(c) { return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; }
  function colorName(c) {
    const lum = (c[0] + c[1] + c[2]) / 3;
    if (lum < 30) return t('tt_color_off');
    return c[1] > 200 ? t('tt_color_white') : t('tt_color_pink');
  }

  // ---------- markup ----------
  function render() {
    const cues = TT_TIMELINE.map((c, i) => `
      <button class="tt-cue" data-tt-seek="${c.t}" data-tt-cue="${i}" style="left:${(c.t / TT_DURATION) * 100}%" title="${fmt(c.t)} — ${L(c.label)}" aria-label="${fmt(c.t)} — ${L(c.label)}"></button>`).join('');
    const chips = TT_TIMELINE.map((c, i) => `
      <button class="tt-chip" data-tt-seek="${c.t}" data-tt-chip="${i}"><span class="tt-chip-time">${fmt(c.t)}</span>${L(c.label)}</button>`).join('');
    const zoneBtns = [...TT_SQUARES, 'STANDS_TEXT'].map(k => `
      <button class="tt-zone" data-tt-zone="${k}">${k === 'STANDS_TEXT' ? t('tt_zone_stands') : k}</button>`).join('');
    const minis = ['CIRCLE', 'KISS', 'DISCO', 'SQUARE', 'STANDS_TEXT', 'STANDS_BACK', 'STANDS_SIDE', 'FLOOR'].map(k => `
      <div class="tt-mini"><div class="tt-mini-phone"><div class="tt-mini-screen" data-tt-mini="${k}"></div></div><span>${miniLabel(k)}</span></div>`).join('');
    return `
      <div id="tt-show" class="tt-show">
        <div class="tt-tabs" role="tablist">
          <button class="tt-tab" role="tab" data-tt-tab="arena">✦ Arena Light Show</button>
          <button class="tt-tab" role="tab" data-tt-tab="phone">✦ Fan Phone Experience</button>
        </div>

        <div class="tt-panel" data-tt-panel="arena">
          <div id="tt-stage-wrap" class="tt-stage-wrap">
            <canvas id="tt-canvas" class="tt-canvas" aria-label="Simulation de l’arena"></canvas>
            <div class="tt-overlay-top">
              <div class="tt-views">
                <button data-tt-view="stage">${t('tt_view_stage')}</button>
                <button data-tt-view="stands">${t('tt_view_stands')}</button>
                <button data-tt-view="top">${t('tt_view_top')}</button>
              </div>
              <div class="flex gap-1.5">
                <button class="tt-icon-btn" data-tt="labels" title="${t('tt_labels')}">Aa</button>
                <button class="tt-icon-btn" data-tt="fullscreen" title="${t('tt_fullscreen')}" aria-label="${t('tt_fullscreen')}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
              </div>
            </div>
            <div class="tt-overlay-bottom">
              <p class="tt-now-label" data-tt-now></p>
            </div>
          </div>
        </div>

        <div class="tt-panel" data-tt-panel="phone" hidden>
          <div class="tt-phone-layout">
            <div class="tt-phone-col">
              <p class="tt-small-title">${t('tt_pick_zone')}</p>
              <div class="tt-zones">${zoneBtns}</div>
              <div class="tt-phone" id="tt-phone">
                <div class="tt-phone-notch"></div>
                <div class="tt-phone-screen" id="tt-phone-screen">
                  <div class="tt-phone-ui">
                    <p class="tt-phone-brand">Together, Together</p>
                    <p class="tt-phone-zone" data-tt-phone-zone></p>
                    <p class="tt-phone-color" data-tt-phone-color></p>
                    <p class="tt-phone-cue" data-tt-phone-cue></p>
                    <p class="tt-phone-next" data-tt-phone-next></p>
                  </div>
                  <p class="tt-phone-hint">${t('tt_phone_hint')}</p>
                </div>
              </div>
            </div>
            <div class="tt-minis-col">
              <p class="tt-small-title">${t('tt_minis_title')}</p>
              <div class="tt-minis">${minis}</div>
              <p class="text-xs text-white/40 mt-3 leading-relaxed">${t('tt_minis_note')}</p>
            </div>
          </div>
        </div>

        <!-- Shared player: one clock, one timeline for both modes -->
        <div class="tt-player glass">
          <div class="tt-controls">
            <button class="tt-play" data-tt="play" aria-label="${t('tt_play')}"><span data-tt-play-icon class="inline-flex"></span><span data-tt-play-label>${t('tt_play')}</span></button>
            <button class="tt-ctrl" data-tt="restart" title="${t('tt_restart')}" aria-label="${t('tt_restart')}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg><span class="hidden sm:inline">${t('tt_restart')}</span></button>
            <button class="tt-ctrl" data-tt="rewind" title="${t('tt_rewind')}" aria-label="${t('tt_rewind')}"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M5 5h2v14H5zM19 5v14L8 12z"/></svg><span class="hidden sm:inline">${t('tt_rewind')}</span></button>
            <span class="tt-time"><span data-tt-time>0:00</span> / ${fmt(TT_DURATION)}</span>
          </div>
          <div class="tt-timeline" id="tt-timeline">
            <div class="tt-track"><div class="tt-fill" data-tt-fill></div></div>
            ${cues}
            <div class="tt-head" data-tt-head></div>
          </div>
          <div class="tt-chips">${chips}</div>

          <div class="tt-audio">
            <div class="tt-audio-row">
              <span class="tt-small-title !mb-0">${t('tt_soundtrack')}</span>
              <div class="tt-seg">
                <button data-tt-src="synth">${t('tt_src_synth')}</button>
                <button data-tt-src="file">${t('tt_src_file')}</button>
                <button data-tt-src="timer">${t('tt_src_timer')}</button>
              </div>
              <label class="tt-mute"><input type="checkbox" data-tt="mute" class="accent-disco-neon" /> ${t('tt_mute')}</label>
            </div>
            <div class="tt-file-row" data-tt-file-row hidden>
              <p class="text-xs text-white/60"><span class="text-disco-pink">♪ ${TT_AUTHORIZED_TRACK.title}</span> — ${t('tt_file_note')}</p>
              <div class="flex flex-wrap items-center gap-2 mt-2">
                <label class="tt-ctrl cursor-pointer">${t('tt_file_load')}<input type="file" accept="audio/*" data-tt="file" hidden /></label>
                <span class="text-xs text-white/50" data-tt-file-name></span>
                <label class="text-xs text-white/50 flex items-center gap-1.5">${t('tt_file_offset')}
                  <input type="number" min="0" step="0.1" value="${TT_AUTHORIZED_TRACK.offset}" data-tt="offset" class="form-input w-20 px-2 py-1 rounded-md text-white text-xs" /> s</label>
              </div>
            </div>
            <p class="text-xs text-white/40 mt-2" data-tt-audio-status></p>
          </div>
        </div>
      </div>`;
  }
  function miniLabel(k) {
    return ({ STANDS_TEXT: t('tt_mini_text'), STANDS_BACK: t('tt_mini_back'), STANDS_SIDE: t('tt_mini_side'), FLOOR: t('tt_mini_floor') })[k] || k;
  }

  // ---------- mount / unmount ----------
  function mount() {
    const root = document.getElementById('tt-show');
    if (!root) return;
    state.mounted = true;
    const q = s => root.querySelector(s);
    el.root = root;
    el.now = q('[data-tt-now]'); el.time = q('[data-tt-time]'); el.fill = q('[data-tt-fill]'); el.head = q('[data-tt-head]');
    el.playIcon = q('[data-tt-play-icon]'); el.playLabel = q('[data-tt-play-label]');
    el.timeline = q('#tt-timeline'); el.status = q('[data-tt-audio-status]'); el.fileRow = q('[data-tt-file-row]');
    el.fileName = q('[data-tt-file-name]'); el.phoneScreen = q('#tt-phone-screen'); el.phone = q('#tt-phone');
    el.phoneZone = q('[data-tt-phone-zone]'); el.phoneColor = q('[data-tt-phone-color]'); el.phoneCue = q('[data-tt-phone-cue]'); el.phoneNext = q('[data-tt-phone-next]');
    el.minis = [...root.querySelectorAll('[data-tt-mini]')];
    el.chips = [...root.querySelectorAll('[data-tt-chip]')]; el.cues = [...root.querySelectorAll('[data-tt-cue]')];
    canvas = q('#tt-canvas'); ctx = canvas.getContext('2d');

    const density = window.innerWidth < 640 ? 0.72 : 1;
    if (!state.world || state.density !== density) {
      state.world = ttBuildWorld(density); state.density = density;
      state.phones = ttSamplePhones(state.world);
    }
    if (!cam) cam = JSON.parse(JSON.stringify(VIEWS[state.view]));

    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    el.timeline.addEventListener('pointerdown', onScrub);
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onResize);

    q('[data-tt="mute"]').checked = TTClock.muted;
    if (state.fileName) el.fileName.textContent = state.fileName;
    TTClock.onEnd = () => { dirty = true; };
    setupAudio();
    applyTab(); applyView(false); applyZone(); applySource();
    onResize();
    lastCue = -1; dirty = true;
    state.raf = requestAnimationFrame(loop);
  }
  function unmount() {
    if (!state.mounted) return;
    state.mounted = false;
    cancelAnimationFrame(state.raf);
    if (el.root) { el.root.removeEventListener('click', onClick); el.root.removeEventListener('change', onChange); }
    window.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('fullscreenchange', onResize);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  function pause() { TTClock.pause(); }

  // ---------- audio ----------
  function setupAudio() {
    if (!TTClock.audio) {
      TTClock.audio = new Audio();
      TTClock.audio.preload = 'auto';
      TTClock.audio.addEventListener('error', () => { if (TTClock.source !== 'timer' && TTClock.audio.src) status(t('tt_audio_error')); });
    }
    if (!state.synthUrl) {
      status(t('tt_audio_preparing'));
      setTimeout(() => {
        state.synthUrl = ttRenderDemoTrack();
        if (TTClock.source === 'synth') setSource('synth', true);
      }, 30);
    }
  }
  function status(msg) { if (el.status) el.status.textContent = msg || ''; }
  function setSource(src, keepTime) {
    const t0 = keepTime ? TTClock.now() : 0;
    const wasPlaying = TTClock.playing;
    TTClock.pause();
    TTClock.source = src;
    TTClock.timerTakeover = false;
    const a = TTClock.audio;
    let url = '';
    if (src === 'synth') { url = state.synthUrl || ''; TTClock.offset = 0; }
    if (src === 'file') { url = state.fileUrl || TT_AUTHORIZED_TRACK.url || ''; TTClock.offset = Number(el.root?.querySelector('[data-tt="offset"]')?.value) || TT_AUTHORIZED_TRACK.offset || 0; }
    if (src === 'timer' || !url) { a.removeAttribute('src'); a.load(); }
    else if (a.getAttribute('src') !== url) { a.src = url; a.load(); }
    const go = () => { TTClock.seek(Math.max(0, t0)); if (wasPlaying) TTClock.play(); dirty = true; };
    if (TTClock.usesAudio() && a.readyState < 1) a.addEventListener('loadedmetadata', go, { once: true }); else go();
    applySource();
  }
  function applySource() {
    if (!el.root) return;
    el.root.querySelectorAll('[data-tt-src]').forEach(b => b.classList.toggle('on', b.dataset.ttSrc === TTClock.source));
    el.fileRow.hidden = TTClock.source !== 'file';
    if (TTClock.source === 'timer') status(t('tt_audio_timer'));
    else if (TTClock.source === 'synth') status(state.synthUrl ? t('tt_audio_synth') : t('tt_audio_preparing'));
    else status(TTClock.usesAudio() ? t('tt_audio_file_ok') : t('tt_audio_file_none'));
  }

  // ---------- UI events ----------
  function onClick(e) {
    const b = e.target.closest('button, [data-tt]');
    if (!b || !el.root.contains(b)) return;
    if (b.dataset.ttTab) { state.tab = b.dataset.ttTab; applyTab(); return; }
    if (b.dataset.ttView) { state.view = b.dataset.ttView; applyView(true); return; }
    if (b.dataset.ttZone) { state.zone = b.dataset.ttZone; applyZone(); dirty = true; return; }
    if (b.dataset.ttSrc) { setSource(b.dataset.ttSrc, true); return; }
    if (b.dataset.ttSeek !== undefined && !b.classList.contains('tt-cue')) { TTClock.seek(Number(b.dataset.ttSeek)); dirty = true; return; }
    switch (b.dataset.tt) {
      case 'play': TTClock.playing ? TTClock.pause() : TTClock.play(); dirty = true; break;
      case 'restart': TTClock.seek(0); TTClock.play(); dirty = true; break;
      case 'rewind': TTClock.pause(); TTClock.seek(0); dirty = true; break;
      case 'labels': state.labels = !state.labels; bg = null; dirty = true; break;
      case 'fullscreen': toggleFullscreen(); break;
    }
  }
  function onChange(e) {
    const k = e.target.dataset.tt;
    if (k === 'mute') { TTClock.muted = e.target.checked; if (TTClock.audio) TTClock.audio.muted = TTClock.muted; }
    if (k === 'offset') { TTClock.offset = Math.max(0, Number(e.target.value) || 0); TTClock.seek(TTClock.now()); dirty = true; }
    if (k === 'file' && e.target.files && e.target.files[0]) {
      // Local file only: it is read by this browser and never uploaded anywhere.
      if (state.fileUrl) URL.revokeObjectURL(state.fileUrl);
      state.fileUrl = URL.createObjectURL(e.target.files[0]);
      state.fileName = e.target.files[0].name;
      el.fileName.textContent = state.fileName;
      setSource('file', false);
    }
  }
  function onScrub(e) {
    const rect = el.timeline.getBoundingClientRect();
    const seekTo = (x) => { TTClock.seek(ttClamp((x - rect.left) / rect.width, 0, 1) * TT_DURATION); dirty = true; };
    seekTo(e.clientX);
    const move = (ev) => seekTo(ev.clientX);
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }
  function onKey(e) {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); TTClock.playing ? TTClock.pause() : TTClock.play(); dirty = true; }
    if (e.code === 'Home') { TTClock.pause(); TTClock.seek(0); dirty = true; }
  }
  function toggleFullscreen() {
    const wrap = document.getElementById('tt-stage-wrap');
    if (!wrap) return;
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => wrap.classList.toggle('tt-pseudo-fs'));
    else { wrap.classList.toggle('tt-pseudo-fs'); onResize(); } // iPhone Safari: CSS fallback
  }
  function applyTab() {
    el.root.querySelectorAll('[data-tt-tab]').forEach(b => { const on = b.dataset.ttTab === state.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    el.root.querySelectorAll('[data-tt-panel]').forEach(p => { p.hidden = p.dataset.ttPanel !== state.tab; });
    if (state.tab === 'arena') onResize();
    dirty = true;
  }
  function applyView(animate) {
    el.root.querySelectorAll('[data-tt-view]').forEach(b => b.classList.toggle('on', b.dataset.ttView === state.view));
    camFrom = JSON.parse(JSON.stringify(cam)); camTo = VIEWS[state.view]; camT0 = animate ? performance.now() : -1e9;
    dirty = true;
  }
  function applyZone() {
    el.root.querySelectorAll('[data-tt-zone]').forEach(b => b.classList.toggle('on', b.dataset.ttZone === state.zone));
    el.phoneZone.textContent = state.zone === 'STANDS_TEXT' ? t('tt_zone_stands') : `${t('tt_zone')} ${state.zone}`;
  }

  // ---------- arena renderer ----------
  function onResize() {
    if (!canvas || !canvas.isConnected) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, r.width < 640 ? 2 : 1.5);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (canvas.width === w && canvas.height === h && dotsCanvas) { proj = null; bg = null; dirty = true; return; }
    canvas.width = w; canvas.height = h;
    dotsCanvas = document.createElement('canvas'); dotsCanvas.width = w; dotsCanvas.height = h;
    dctx = dotsCanvas.getContext('2d');
    img = dctx.createImageData(w, h); buf32 = new Uint32Array(img.data.buffer);
    bloomA = document.createElement('canvas'); bloomA.width = Math.max(1, w >> 2); bloomA.height = Math.max(1, h >> 2);
    bloomB = document.createElement('canvas'); bloomB.width = Math.max(1, w >> 4); bloomB.height = Math.max(1, h >> 4);
    proj = null; bg = null; dirty = true;
  }

  function camera() {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const f = norm(sub(cam.target, cam.eye));
    const rgt = norm(cross(norm(cam.up), f));
    const up = cross(f, rgt);
    const focal = Math.min(canvas.width, canvas.height * 1.6) / (2 * Math.tan(cam.fov / 2));
    return { eye: cam.eye, f, rgt, up, focal, cx: canvas.width / 2, cy: canvas.height / 2 };
  }
  function project(c, x, y, z) {
    const dx = x - c.eye[0], dy = y - c.eye[1], dz = z - c.eye[2];
    const zc = dx * c.f[0] + dy * c.f[1] + dz * c.f[2];
    if (zc < 1) return null;
    const xc = dx * c.rgt[0] + dy * c.rgt[1] + dz * c.rgt[2];
    const yc = dx * c.up[0] + dy * c.up[1] + dz * c.up[2];
    return [c.cx + xc / zc * c.focal, c.cy - yc / zc * c.focal, zc];
  }
  function computeProjection() {
    const c = camera();
    const n = state.world.length;
    proj = { c, x: new Int32Array(n), y: new Int32Array(n), s: new Uint8Array(n) };
    const W = canvas.width, H = canvas.height;
    const dpr = W / (canvas.clientWidth || W);
    const maxS = Math.round(2.5 * dpr) + 1;
    for (let i = 0; i < n; i++) {
      const d = state.world[i];
      const p = project(c, d.wx, d.y, d.z);
      if (!p || p[0] < 0 || p[1] < 0 || p[0] >= W - 4 || p[1] >= H - 4) { proj.s[i] = 0; continue; }
      proj.x[i] = p[0] | 0; proj.y[i] = p[1] | 0;
      // dot ≈ half the projected spacing between seats, so density reads the same in every view
      proj.s[i] = ttClamp(Math.round(0.5 * c.focal / p[2]), 1, maxS);
    }
    bg = null;
  }
  function poly(c, pts) {
    const out = [];
    for (const p of pts) { const q = project(c, p[0], p[1], p[2]); if (!q) return null; out.push(q); }
    ctx.beginPath(); out.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
    return out;
  }
  function drawBackground() {
    // Static arena structure, cached in a canvas until the camera or size changes
    bg = document.createElement('canvas'); bg.width = canvas.width; bg.height = canvas.height;
    const real = ctx; ctx = bg.getContext('2d');
    const c = proj.c, W = canvas.width, H = canvas.height;
    const g = ctx.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, Math.max(W, H) * 0.8);
    g.addColorStop(0, '#1d0c33'); g.addColorStop(1, '#07030d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Bowl silhouette (tiers)
    TT_TIERS.forEach((tier) => {
      const oIn = tier.o0 - 0.6, oOut = tier.o0 + tier.rows * TT_ROW_STEP;
      const yIn = tier.y0 - 0.4, yOut = tier.y0 + tier.rows * tier.dy;
      const inner = ttRoundRect(TT_W + oIn, TT_D + oIn, 8 + oIn * 0.9, 2).filter(p => p.z > -TT_D - 2);
      const outer = ttRoundRect(TT_W + oOut, TT_D + oOut, 8 + oOut * 0.9, 2).filter(p => p.z > -TT_D - 2);
      const pIn = inner.map(p => project(c, p.x, yIn, p.z)), pOut = outer.map(p => project(c, p.x, yOut, p.z));
      if (pIn.some(p => !p) || pOut.some(p => !p)) return;
      // inner list order is around the bowl; rotate so the open (stage) end is at the ends of the path
      const cut = arr => { let k = 0; for (let i = 1; i < arr.length; i++) if (Math.abs(arr[i].x - arr[i - 1].x) > 6 || Math.abs(arr[i].z - arr[i - 1].z) > 6) k = i; return k; };
      const rot = (arr, k) => arr.slice(k).concat(arr.slice(0, k));
      const kIn = cut(inner), kOut = cut(outer);
      const a = rot(pIn, kIn), b = rot(pOut, kOut).reverse();
      ctx.beginPath(); a.concat(b).forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
      ctx.fillStyle = 'rgba(45, 27, 78, 0.35)'; ctx.fill();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.10)'; ctx.lineWidth = Math.max(1, W / 1200); ctx.stroke();
    });
    // Floor
    if (poly(c, [[-TT_W, 0, -TT_D], [TT_W, 0, -TT_D], [TT_W, 0, TT_D], [-TT_W, 0, TT_D]])) {
      ctx.fillStyle = 'rgba(26, 10, 46, 0.85)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.stroke();
    }
    // Squares outlines
    TT_SQUARE_RECTS.forEach(r => {
      if (poly(c, [[r.x0, 0.05, r.z0], [r.x1, 0.05, r.z0], [r.x1, 0.05, r.z1], [r.x0, 0.05, r.z1]])) {
        ctx.strokeStyle = 'rgba(255, 107, 203, 0.18)'; ctx.lineWidth = Math.max(1, W / 900); ctx.stroke();
      }
    });
    // Stage
    const s = TT_STAGE;
    if (poly(c, [[s.x0, s.h, s.z0], [s.x1, s.h, s.z0], [s.x1, s.h, s.z1], [s.x0, s.h, s.z1]])) {
      ctx.fillStyle = 'rgba(255, 45, 149, 0.10)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255, 107, 203, 0.55)'; ctx.lineWidth = Math.max(1, W / 700); ctx.stroke();
    }
    if (poly(c, [[s.x0, 0, s.z1], [s.x1, 0, s.z1], [s.x1, s.h, s.z1], [s.x0, s.h, s.z1]])) {
      ctx.fillStyle = 'rgba(13, 6, 24, 0.9)'; ctx.fill();
    }
    const sc = project(c, 0, s.h + 1.5, (s.z0 + s.z1) / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.textAlign = 'center';
    ctx.font = `600 ${Math.max(9, W / 85)}px Inter, system-ui, sans-serif`;
    if (sc) ctx.fillText(t('tt_stage'), sc[0], sc[1]);
    ctx = real;
  }
  function drawLabels(c) {
    if (!state.labels) return;
    const zones = typeof getZones === 'function' ? getZones() : {};
    ctx.textAlign = 'center';
    ctx.font = `600 ${Math.max(9, canvas.width / 95)}px Inter, system-ui, sans-serif`;
    TT_SQUARE_RECTS.forEach((r, i) => {
      const p = project(c, (r.x0 + r.x1) / 2, 2.5, (r.z0 + r.z1) / 2);
      if (!p) return;
      ctx.fillStyle = 'rgba(13, 6, 24, 0.55)';
      const label = (zones[TT_SQUARES[i]] && zones[TT_SQUARES[i]].label) || TT_SQUARES[i];
      const w = ctx.measureText(label).width + 14, h = Math.max(14, canvas.width / 70);
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p[0] - w / 2, p[1] - h / 2, w, h, h / 2) : ctx.rect(p[0] - w / 2, p[1] - h / 2, w, h); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.textBaseline = 'middle'; ctx.fillText(label, p[0], p[1] + 1);
    });
    ctx.textBaseline = 'alphabetic';
  }
  function drawArena(time) {
    if (!proj) computeProjection();
    if (!bg) drawBackground();
    const c = proj.c, W = canvas.width;
    buf32.fill(0);
    const world = state.world, n = world.length;
    for (let i = 0; i < n; i++) {
      const s = proj.s[i];
      if (!s) continue;
      const d = world[i];
      const col = lightAt(time, d);
      const k = 0.82 + 0.18 * d.s; // phones are never perfectly identical
      const r = Math.min(255, col[0] * k) | 0, g = Math.min(255, col[1] * k) | 0, b = Math.min(255, col[2] * k) | 0;
      if ((r | g | b) < 3) continue;
      const px = 0xFF000000 | (b << 16) | (g << 8) | r;
      let idx = proj.y[i] * W + proj.x[i];
      for (let yy = 0; yy < s; yy++, idx += W) for (let xx = 0; xx < s; xx++) buf32[idx + xx] = px;
    }
    dctx.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(bg, 0, 0);
    // Soft floor glow under each square, using the same timeline color
    ctx.globalCompositeOperation = 'lighter';
    TT_SQUARE_RECTS.forEach((r, gi) => {
      const col = lightAt(time, state.phones[TT_SQUARES[gi]]);
      if (poly(c, [[r.x0, 0.1, r.z0], [r.x1, 0.1, r.z0], [r.x1, 0.1, r.z1], [r.x0, 0.1, r.z1]])) {
        ctx.fillStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},0.13)`; ctx.fill();
      }
    });
    ctx.drawImage(dotsCanvas, 0, 0);
    // Cheap bloom: downscale twice, upscale additively
    const a = bloomA.getContext('2d'), b2 = bloomB.getContext('2d');
    a.clearRect(0, 0, bloomA.width, bloomA.height); a.drawImage(dotsCanvas, 0, 0, bloomA.width, bloomA.height);
    b2.clearRect(0, 0, bloomB.width, bloomB.height); b2.drawImage(bloomA, 0, 0, bloomB.width, bloomB.height);
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.9; ctx.drawImage(bloomA, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1.0; ctx.drawImage(bloomB, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    drawLabels(c);
  }

  // ---------- phone renderer ----------
  function drawPhones(time) {
    const ph = state.phones;
    const col = lightAt(time, ph[state.zone]);
    const lum = (0.299 * col[0] + 0.587 * col[1] + 0.114 * col[2]) / 255;
    el.phoneScreen.style.background = lum < 0.04 ? '#050208' : rgb(col);
    el.phoneScreen.style.color = lum > 0.55 ? 'rgba(26,10,46,0.85)' : 'rgba(255,255,255,0.85)';
    el.phone.style.boxShadow = `0 0 ${20 + lum * 70}px ${rgb(ttScale(col, 0.9))}, 0 20px 60px rgba(0,0,0,0.5)`;
    el.phoneColor.textContent = colorName(col);
    el.minis.forEach(m => {
      const c = lightAt(time, ph[m.dataset.ttMini]);
      const l = (c[0] + c[1] + c[2]) / 765;
      m.style.background = l < 0.03 ? '#050208' : rgb(c);
      m.style.boxShadow = `0 0 ${6 + l * 22}px ${rgb(ttScale(c, 0.8))}`;
    });
  }

  // ---------- shared timeline UI ----------
  function drawTimeline(time) {
    const p = (ttClamp(time, 0, TT_DURATION) / TT_DURATION) * 100;
    el.fill.style.width = p + '%'; el.head.style.left = p + '%';
    el.time.textContent = fmt(time);
    const i = ttCueIndex(time);
    const playing = TTClock.playing;
    if (el.playIcon.dataset.state !== String(playing)) {
      el.playIcon.dataset.state = String(playing);
      el.playIcon.innerHTML = playing
        ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'
        : '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>';
      el.playLabel.textContent = playing ? t('tt_pause') : t('tt_play');
      el.playIcon.parentElement.setAttribute('aria-label', el.playLabel.textContent);
    }
    const next = TT_TIMELINE[i + 1];
    el.phoneNext.textContent = next ? `${t('tt_next_change')} ${Math.ceil(next.t - time)} s` : '';
    if (i !== lastCue) {
      lastCue = i;
      const label = L(TT_TIMELINE[i].label);
      el.now.innerHTML = `<span class="tt-now-step">${i + 1}/${TT_TIMELINE.length}</span> ${label}`;
      el.phoneCue.textContent = label;
      el.chips.forEach((c, k) => { c.classList.toggle('on', k === i); c.classList.toggle('past', k < i); });
      el.cues.forEach((c, k) => c.classList.toggle('on', k <= i));
      const chip = el.chips[i];
      if (chip && chip.parentElement) {
        const box = chip.parentElement;
        box.scrollTo({ left: chip.offsetLeft - box.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
      }
    }
  }

  function loop(now) {
    if (!state.mounted) return;
    state.raf = requestAnimationFrame(loop);
    TTClock.tick();
    // camera transition between views
    if (camTo) {
      const k = ttSmooth((now - camT0) / 900);
      const lerp = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
      cam = { eye: lerp(camFrom.eye, camTo.eye), target: lerp(camFrom.target, camTo.target), up: lerp(camFrom.up, camTo.up), fov: camFrom.fov + (camTo.fov - camFrom.fov) * k };
      proj = null; dirty = true;
      if (k >= 1) camTo = null;
    }
    const time = ttClamp(TTClock.now(), 0, TT_DURATION);
    if (!dirty && !TTClock.playing && time === lastDrawn) return; // idle: save battery
    dirty = false; lastDrawn = time;
    drawTimeline(time);
    if (state.tab === 'arena' && canvas.width) drawArena(time);
    if (state.tab === 'phone') drawPhones(time);
  }

  return { render, mount, unmount, pause };
})();

window.TifoShow = TifoShow;
