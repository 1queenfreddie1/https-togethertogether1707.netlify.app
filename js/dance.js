// Deux bonshommes articulés dansent sur la boule disco de l'accueil.
// La chorégraphie est la liste MOVES : une pose par temps, 32 temps, puis on recommence.
const Dance = (() => {
  const BPM = 118;

  // One pose. hip: [x, y] shift, lean and head in degrees.
  // L / R: [upper arm, forearm] in degrees, 0 = down, 90 = straight out, 180 = up, negative = across the body.
  // fl / fr: [x, y] shift of each foot. heart: a heart above the hands.
  const P = (hip, lean, head, L, R, fl = [0, 0], fr = [0, 0], more = {}) => ({ hip, lean, head, L, R, fl, fr, ...more });
  const flip = p => ({ ...p, hip: [-p.hip[0], p.hip[1]], lean: -p.lean, head: -p.head, L: p.R, R: p.L, fl: [-p.fr[0], p.fr[1]], fr: [-p.fl[0], p.fl[1]] });

  const swayA = P([-5, 3], 7, -8, [38, 105], [22, -38], [-2, 0], [-3, 5]);
  const swayB = flip(swayA);
  const sink = P([0, 7], 0, 6, [48, -28], [48, -28]);
  const pointUp = P([-5, 2], -9, -12, [48, -62], [142, 150], [-2, 0], [4, 0]);
  const pointDown = P([3, 6], 9, 10, [48, -62], [-12, -34], [-2, 0], [4, 0]);
  const kick = P([-4, 2], -7, 6, [96, 128], [70, 40], [0, 0], [13, 11]);
  const open = P([0, 5], 0, -4, [92, 92], [92, 92], [-3, 0], [3, 0]);
  const cross = P([0, 1], 0, 8, [42, -58], [42, -58]);
  const whirl1 = P([-4, 3], -6, -8, [48, -62], [160, 118], [-2, 0], [3, 0]);
  const whirl2 = P([4, 3], 6, 8, [48, -62], [150, 212], [-2, 0], [3, 0]);
  const up = P([0, -1], 0, 0, [150, 172], [150, 172], [-3, 0], [3, 0]);
  const heart = P([0, 1], 0, 0, [128, 212], [128, 212], [-2, 0], [2, 0], { heart: 1 });

  const MOVES = [
    swayA, swayB, swayA, swayB, swayA, swayB, sink, cross,                                   // side to side
    pointUp, pointDown, pointUp, pointDown, flip(pointUp), flip(pointDown), flip(pointUp), sink, // disco points
    kick, cross, flip(kick), cross, open, cross, { ...open, spin: 1 }, sink,                 // kicks, then a spin
    whirl1, whirl2, whirl1, whirl2, up, heart, { ...heart, hip: [0, 5] }, heart              // the jacket whirl, then the heart
  ];

  const LOOKS = {
    costume: { arm: '#2f5bd8', leg: '#2f5bd8', body: '#2f5bd8' },
    mariniere: { arm: '#ffffff', leg: '#27304f', body: '#ffffff', stripes: '#1f2f7a' }
  };
  const INK = '#101014', rad = Math.PI / 180;

  let canvas, ctx, ball, W, H, raf = 0, last = 0, seen = true, io, ro, t0;
  const head = new Image(); head.src = 'assets/perso/tete.png';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mix = (a, b, k) => a + (b - a) * k;
  const mix2 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

  function poseAt(beat) {
    const n = MOVES.length, i = Math.floor(beat) % n, f = beat % 1, a = MOVES[i], b = MOVES[(i + 1) % n];
    // Hold the pose, then travel to the next one so that it lands on the beat
    const x = Math.min(1, Math.max(0, (f - .28) / .72)), k = x * x * (3 - 2 * x);
    const p = { lean: mix(a.lean, b.lean, k), head: mix(a.head, b.head, k), hip: mix2(a.hip, b.hip, k), L: mix2(a.L, b.L, k), R: mix2(a.R, b.R, k), fl: mix2(a.fl, b.fl, k), fr: mix2(a.fr, b.fr, k) };
    p.hip[1] += 1.6 * Math.sin(f * Math.PI);                      // the bounce
    p.heart = mix(a.heart || 0, b.heart || 0, k);
    p.turn = b.spin ? Math.cos(k * 2 * Math.PI) : 1;
    return p;
  }

  // Knee position for a leg between hip and foot
  function knee(h, f, side) {
    const T = 17.5, S = 17.5, dx = f[0] - h[0], dy = f[1] - h[1], d = Math.min(Math.hypot(dx, dy), T + S - .05);
    const a = Math.acos((T * T + d * d - S * S) / (2 * T * d)), base = Math.atan2(dy, dx);
    return [h[0] + T * Math.cos(base - side * a), h[1] + T * Math.sin(base - side * a)];
  }

  // Figure in its own space: 100 units tall, feet at y = 0, y goes down
  function figure(p, look, groundL, groundR) {
    const c = LOOKS[look], hip = [p.hip[0], -37.6 + p.hip[1]], a = p.lean * rad;
    const at = (x, y) => [hip[0] + x * Math.cos(a) - y * Math.sin(a), hip[1] + x * Math.sin(a) + y * Math.cos(a)];
    const arm = (side, [u, f]) => {
      const s = at(side * 9.5, -35), e = [s[0] + side * 13 * Math.sin(u * rad), s[1] + 13 * Math.cos(u * rad)];
      return [s, e, [e[0] + side * 13 * Math.sin(f * rad), e[1] + 13 * Math.cos(f * rad)]];
    };
    const leg = (side, shift, ground) => {
      const h = at(side * 5, 0); let f = [side * 6.5 + shift[0] * (side), ground - 3.5 - shift[1]];
      const d = Math.hypot(f[0] - h[0], f[1] - h[1]); if (d > 34.8) f = [h[0] + (f[0] - h[0]) * 34.8 / d, h[1] + (f[1] - h[1]) * 34.8 / d];
      return [h, knee(h, f, side), f];
    };
    const arms = [arm(-1, p.L), arm(1, p.R)], legs = [leg(-1, [-p.fl[0], p.fl[1]], groundL), leg(1, p.fr, groundR)];
    const neck = at(0, -39), hd = [neck[0] + 11 * Math.sin((p.lean + p.head) * rad), neck[1] - 11 * Math.cos((p.lean + p.head) * rad)];
    const line = (pts, w, col, dash) => {
      ctx.beginPath(); ctx.moveTo(...pts[0]);
      pts.slice(1).forEach(q => ctx.lineTo(...q));
      ctx.lineWidth = w; ctx.strokeStyle = col; ctx.setLineDash(dash || []); ctx.lineCap = dash ? 'butt' : 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.setLineDash([]);
    };
    const disc = (q, r, col) => { ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 7); ctx.fillStyle = col; ctx.fill(); };
    const poly = pts => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(...q) : ctx.moveTo(...q)); ctx.closePath(); };
    const torso = [at(-9, -39), at(9, -39), at(10.5, 1), at(-10.5, 1)];
    const beret = grow => {
      ctx.save(); ctx.translate(...hd); ctx.rotate((p.lean + p.head) * rad);
      ctx.beginPath(); ctx.moveTo(-13.5, -5); ctx.bezierCurveTo(-13, -15, 12, -17, 14, -6.5); ctx.bezierCurveTo(8, -3.5, -8, -3.5, -13.5, -5); ctx.closePath();
      if (grow) { ctx.lineWidth = 6.5; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.stroke(); }
      else { ctx.fillStyle = '#d9263c'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.arc(0, -15, 1.9, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    };

    // White sticker edge under everything
    [...arms, ...legs].forEach(l => line(l, 16.5, '#fff'));
    poly(torso); ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.stroke();
    disc(hd, 14.6, '#fff'); legs.forEach(l => disc(l[2], 7.4, '#fff')); arms.forEach(l => disc(l[2], 7.2, '#fff'));
    if (look === 'mariniere') beret(true);

    legs.forEach((l, i) => { ctx.beginPath(); ctx.ellipse(l[2][0] + (i ? 1.6 : -1.6), l[2][1] + 1.2, 5, 3.2, 0, 0, 7); ctx.fillStyle = INK; ctx.fill(); });
    legs.forEach(l => line(l, 11.6, INK)); legs.forEach(l => line(l, 9.2, c.leg));

    ctx.save();
    poly(torso); ctx.fillStyle = c.body; ctx.fill(); ctx.save(); ctx.clip();
    if (c.stripes) for (let y = -36; y < 2; y += 4.6) line([at(-14, y), at(14, y)], 2.2, c.stripes, [60, 0]);
    else {
      poly([at(-5, -39), at(5, -39), at(0, -24)]); ctx.fillStyle = '#fff'; ctx.fill();
      poly([at(-1.8, -36), at(1.8, -36), at(2.4, -27), at(0, -21), at(-2.4, -27)]); ctx.fillStyle = '#e23b3b'; ctx.fill(); ctx.lineWidth = .8; ctx.strokeStyle = INK; ctx.stroke();
      disc(at(0, -15), 1.1, '#1d3c9c'); disc(at(0, -9), 1.1, '#1d3c9c');
    }
    ctx.restore(); poly(torso); ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
    if (c.stripes) { poly([at(-5, -40), at(5, -40), at(0, -31)]); ctx.fillStyle = '#d9263c'; ctx.fill(); ctx.lineWidth = 1; ctx.stroke(); }

    ctx.save(); ctx.translate(...hd); ctx.rotate((p.lean + p.head) * rad);
    if (head.complete && head.naturalWidth) ctx.drawImage(head, -12.2, -12.2, 24.4, 24.4); else disc([0, 0], 12, '#a9abb8');
    ctx.restore();
    if (look === 'mariniere') beret(false);

    arms.forEach(l => { disc(l[2], 4.6, INK); });
    arms.forEach(l => { line(l, 10.6, INK); line(l, 8.3, c.arm); if (c.stripes) line(l, 8.3, c.stripes, [2.1, 2.6]); });
    arms.forEach(l => disc([l[2][0] + (l[2][0] - l[1][0]) * .24, l[2][1] + (l[2][1] - l[1][1]) * .24], 4.2, INK));

    if (p.heart > .02) {
      const x = (arms[0][2][0] + arms[1][2][0]) / 2, y = Math.min(arms[0][2][1], arms[1][2][1]) - 16, s = p.heart * 1.15;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-15, -2, -8, -11, 0, -4); ctx.bezierCurveTo(8, -11, 15, -2, 0, 8); ctx.closePath();
      ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#ff5aa8'; ctx.fill(); ctx.restore();
    }
  }

  function draw(beat) {
    ctx.clearRect(0, 0, W, H);
    const p = poseAt(beat), R = ball.r, S = R * 1.04 / 100;
    [['costume', -.43, 1], ['mariniere', .43, -1]].forEach(([look, cx, side]) => {
      const x = ball.x + cx * R, top = q => -Math.sqrt(Math.max(0, 1 - q * q)) * R, y = ball.y + top(cx) + R * .02;
      // height of the ball under each foot, in figure units
      const g = s => (top(cx + s * side * 7 * S / R) - top(cx)) / S;
      ctx.save(); ctx.translate(x, y); ctx.scale(S * side, S);
      ctx.fillStyle = 'rgba(5,7,25,.5)'; ctx.beginPath(); ctx.ellipse(0, 1, 16, 3.4, Math.atan(cx * side) * .9, 0, 7); ctx.fill();
      ctx.scale(p.turn < 0 ? Math.min(p.turn, -.12) : Math.max(p.turn, .12), 1);
      figure(p, look, g(-1), g(1));
      ctx.restore();
    });
  }

  function size() {
    const k = Math.min(devicePixelRatio || 1, 2), b = document.getElementById('ball-spot').getBoundingClientRect(), c = canvas.getBoundingClientRect();
    W = c.width; H = c.height; canvas.width = W * k; canvas.height = H * k; ctx.setTransform(k, 0, 0, k, 0, 0);
    ball = { x: b.left + b.width / 2 - c.left, y: b.top + b.height / 2 - c.top, r: b.width / 2 };
    draw(still() ? 8 : Math.max(0, last - t0) / 60000 * BPM);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!seen || document.hidden || now - last < 22) return;
    last = now; draw((now - t0) / 60000 * BPM);
  }
  function mount() {
    unmount();
    canvas = document.getElementById('dancers');
    if (!canvas) return;
    ctx = canvas.getContext('2d'); t0 = last = performance.now();
    size(); head.onload = () => canvas && size();
    ro = new ResizeObserver(size); ro.observe(canvas);
    io = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); io.observe(canvas);
    if (!still()) raf = requestAnimationFrame(loop);
  }
  function unmount() { cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect(); canvas = null; }
  return { mount, unmount, draw, beats: MOVES.length };
})();
