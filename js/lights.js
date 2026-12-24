// Les gradins de l'accueil : chaque fan inscrit allume un point du mot TOGETHER.
const Lights = (() => {
  const FONT = {
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001']
  };
  const WORD = 'TOGETHER';
  const WORD_COLS = WORD.length * 6 - 1;
  const ROWS = 15, TOP = 4;

  // Points of the word, letter by letter and from left to right
  const word = [];
  [...WORD].forEach((ch, i) => {
    for (let x = 0; x < 5; x++) for (let y = 0; y < 7; y++) {
      if (FONT[ch][y][x] === '1') word.push([i * 6 + x, y + TOP]);
    }
  });

  let canvas, ctx, spot, seats, cell, cols, count = null, raf = 0, start = 0, last = 0, visible = true, io, ro;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function layout() {
    const w = canvas.clientWidth;
    if (!w) return;
    cols = w < 640 ? WORD_COLS + 4 : w < 1100 ? WORD_COLS + 16 : WORD_COLS + 32;
    cell = w / cols;
    const bend = cell * (w < 640 ? 2 : 3.5);
    const h = Math.ceil(cell * ROWS + bend + cell);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const left = Math.floor((cols - WORD_COLS) / 2);
    const rank = new Map(word.map(([x, y], i) => [(x + left) + ',' + y, i]));
    seats = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
      const k = (c - (cols - 1) / 2) / (cols / 2);
      seats.push({
        x: (c + .5) * cell, y: (r + .8) * cell + bend * (1 - k * k),
        i: rank.has(c + ',' + r) ? rank.get(c + ',' + r) : -1,
        c: c / cols, seed: Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1
      });
    }
    placeSpot();
    draw(performance.now());
  }

  function placeSpot() {
    const next = count !== null && count < word.length ? seats.find(s => s.i === count) : null;
    spot.hidden = !next;
    if (!next) return;
    spot.style.left = next.x + 'px';
    spot.style.top = next.y + 'px';
    spot.style.setProperty('--up', Math.max(16, next.y - cell * (TOP + .8)) + 'px');   // label stays above the word
  }

  function draw(now) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    const wave = still() ? 9 : (now - start) / 1500;    // opening wave, left to right
    const extra = count === null ? 0 : Math.max(0, count - word.length);
    const R = cell * .36;
    seats.forEach((s, n) => {
      const reached = wave > s.c;
      const crest = Math.max(0, 1 - Math.abs(wave - s.c) * 9);
      const tw = still() ? .5 : .5 + .5 * Math.sin(now / 900 + s.seed * 40);
      if (s.i >= 0 && count !== null && s.i < count && reached) {
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, cell * 1.5);
        g.addColorStop(0, `rgba(255,90,170,${.5 + .2 * tw})`); g.addColorStop(1, 'rgba(255,90,170,0)');
        ctx.fillStyle = g; dot(s, cell * 1.5);
        ctx.fillStyle = '#ff9ccb'; dot(s, R * 1.25);
        ctx.fillStyle = '#fff6fb'; dot(s, R * .85);
      } else if (s.i >= 0) {
        ctx.fillStyle = `rgba(120,150,255,${.42 + .4 * crest})`;
        dot(s, R * .9);
      } else {
        const on = extra && (n * 7919) % seats.length < extra;
        ctx.fillStyle = on ? '#ff8fd2' : `rgba(110,140,255,${.12 + .2 * s.seed * tw + .6 * crest})`;
        dot(s, R * .72);
      }
    });
  }
  function dot(s, r) { ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 6.2832); ctx.fill(); }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    if (now - last < (now - start < 2200 ? 16 : 90)) return;   // calm once the wave has passed
    last = now;
    draw(now);
  }

  function mount() {
    unmount();
    canvas = document.getElementById('lights');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    spot = document.getElementById('light-spot');
    start = performance.now();
    layout();
    ro = new ResizeObserver(() => { if (canvas.clientWidth && Math.abs(canvas.clientWidth - cell * cols) > 1) layout(); });
    ro.observe(canvas);
    let first = true;
    io = new IntersectionObserver(e => {
      visible = e[0].isIntersecting;
      if (visible && first) { first = false; start = performance.now(); }   // the wave starts when it can be seen
    }, { threshold: .3 });
    io.observe(canvas);
    if (!still()) raf = requestAnimationFrame(loop);
  }
  function unmount() {
    cancelAnimationFrame(raf);
    ro?.disconnect(); io?.disconnect();
    canvas = null;
  }
  function setCount(n) {
    count = n;
    if (!canvas || !seats) return;
    placeSpot();
    draw(performance.now());
  }
  return { mount, unmount, setCount, total: word.length };
})();
