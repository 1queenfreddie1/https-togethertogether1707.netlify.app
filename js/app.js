// Main application logic for Together, Together Fan Project

let currentPage = 'home';
let demoRunning = false;

// ========== ROUTING ==========
function navigate(page) {
  currentPage = page;
  window.location.hash = page;
  renderCurrentPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCurrentPage() {
  const app = document.getElementById('app');
  if (!app) return;
  
  // Tifo show keeps its own animation loop: detach it before the page is replaced
  if (window.TifoShow) TifoShow.unmount();
  if (demoRunning) stopDemo();

  let html = '';
  switch (currentPage) {
    case 'home': html = renderHome(); break;
    case 'register': html = renderRegister(); break;
    case 'success': html = renderSuccess(); break;
    case 'demo': html = renderDemo(); break;
    case 'wall': html = renderWall(); break;
    case 'roses': html = renderRoses(); break;
    case 'info': html = renderInfo(); break;
    case 'admin-login': html = renderAdminLogin(); break;
    case 'admin': 
      if (!isAdminLoggedIn()) {
        currentPage = 'admin-login';
        html = renderAdminLogin();
      } else {
        html = renderAdmin();
      }
      break;
    default: html = renderHome();
  }
  
  app.innerHTML = `<div class="page-enter">${html}</div>`;
  applyPageBackground(currentPage);
  document.body.dataset.page = currentPage;
  attachPageListeners();
  if (currentPage === 'home') { startHomeCounter(); startHomeFx(); }
  else { stopHomeCounter(); stopHomeFx(); }
  if (currentPage === 'wall') loadWall();

  if (window.TifoShow) {
    if (currentPage === 'demo') TifoShow.mount();
    else TifoShow.pause();
  }
}

// ========== HOME ==========
// Real total of registrations, fetched from the shared registry (/api/participants).
// The counter never shows a made-up value: it stays on "—" until the server answers.
let homeCountTimer = null;
function refreshSharedCount() {
  fetch('/api/participants', { cache: 'no-store' })
    .then(r => r.ok ? r.json() : null)
    .then(data => {
      const el = document.getElementById('counter');
      if (el && data && typeof data.count === 'number') {
        el.textContent = data.count.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-GB');
        el.closest('.home-counter')?.classList.add('ready');
      }
    })
    .catch(() => {});
}
function startHomeCounter() {
  stopHomeCounter();
  refreshSharedCount();
  homeCountTimer = setInterval(() => {
    if (currentPage === 'home' && !document.hidden) refreshSharedCount();
  }, 30000);
}
function stopHomeCounter() {
  clearInterval(homeCountTimer);
  homeCountTimer = null;
}

// Per-page background image (fixed layer behind the content)
function applyPageBackground(page) {
  const bg = document.getElementById('page-bg');
  if (!bg) return;
  bg.dataset.page = ['home', 'demo', 'roses'].includes(page) ? page : '';
}


// ========== QUEEN FREDDIE THEME: countdown, Taste Back parade, sparkles ==========
function ttDaysLeft() {
  const target = Date.parse('2027-07-17T20:00:00+02:00');
  return Math.max(0, Math.ceil((target - Date.now()) / 86400000));
}
function ttRose(c1, c2, c3, line) {
  return `<svg class="tt-rose" viewBox="0 0 40 56" aria-hidden="true"><path d="M20 54C19 44 21 36 20 26" stroke="#3f9a5a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M20 43C12 41 9 35 10 31C16 32 20 37 20 43Z" fill="#4fbf73"/><path d="M20 37C27 36 31 31 31 27C25 27 21 31 20 37Z" fill="#4fbf73"/><path d="M14 23l6 4 6-4-6 1z" fill="#3f9a5a"/><ellipse cx="13" cy="16" rx="7" ry="9" fill="${c1}" transform="rotate(-25 13 16)"/><ellipse cx="27" cy="16" rx="7" ry="9" fill="${c1}" transform="rotate(25 27 16)"/><ellipse cx="20" cy="20" rx="9.5" ry="6" fill="${c2}"/><circle cx="20" cy="13.5" r="8.5" fill="${c3}"/><path d="M20 8.5c4 0 6 3 5 6s-5 4-7 2-1-5 1-5 3 2 2 3" stroke="${line}" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
}
const TT_WALKERS = [
  { look: 'paillettes', dir: 'a', delay: 0,   rose: ['#c22f7c', '#e0559b', '#ff6fb5', '#a8236a'] },
  { look: 'mariniere',  dir: 'b', delay: -4,  rose: ['#a3122e', '#c41d3f', '#e8304f', '#8a0f26'] },
  { look: 'costume',    dir: 'a', delay: -10, rose: ['#c9c2d8', '#e6e1f0', '#ffffff', '#b9a9cf'] },
  { look: 'patchwork',  dir: 'b', delay: -14, rose: ['#c22f7c', '#e0559b', '#ff8fc6', '#a8236a'] }
];
function ttParade() {
  return `
    <div class="tt-parade" aria-hidden="true">
      ${TT_WALKERS.map(w => `
        <div class="tt-walker tt-${w.dir}" style="animation-delay:${w.delay}s">
          <div class="tt-body">
            <div class="tt-ph tt-walk" style="animation-delay:${w.delay}s">
              <img class="tt-fr tt-f1" src="/assets/tb/${w.look}_marche1.png" alt="">
              <img class="tt-fr tt-f2" src="/assets/tb/${w.look}_marche2.png" alt="">
              ${ttRose(...w.rose)}
            </div>
            <div class="tt-ph tt-dance" style="animation-delay:${w.delay}s">
              <img class="tt-fr tt-f1" src="/assets/tb/${w.look}_disco.png" alt="">
              <img class="tt-fr tt-f2" src="/assets/tb/${w.look}_disco2.png" alt="">
            </div>
          </div>
          <img class="tt-pop" style="animation-delay:${w.delay}s" src="/assets/tb/heart1.png" alt="">
          <img class="tt-pop tt-p2" style="animation-delay:${w.delay + 0.6}s" src="/assets/tb/star1.png" alt="">
        </div>`).join('')}
    </div>`;
}
let ttSparkTimer = null;
function ttSpawn(layer, x, y, n) {
  const cols = ['#ffffff', '#ff8fd2', '#d9c8ff', '#f9d65c', '#ff5fbf'];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.4, d = 40 + Math.random() * 70, c = cols[i % cols.length];
    const sp = document.createElement('span');
    sp.className = 'tt-spark';
    sp.style.cssText = `left:${Math.round(x)}px;top:${Math.round(y)}px;--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;background:${c};box-shadow:0 0 10px ${c}`;
    layer.appendChild(sp);
    setTimeout(() => sp.remove(), 1050);
  }
}
function startHomeFx() {
  stopHomeFx();
  const layer = document.getElementById('tt-spark-layer');
  const btn = document.getElementById('tt-spark-btn');
  if (!layer || !btn) return;
  btn.addEventListener('click', e => {
    const r = layer.getBoundingClientRect();
    ttSpawn(layer, e.clientX - r.left, e.clientY - r.top, 18);
  });
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ttSparkTimer = setInterval(() => {
    if (document.hidden) return;
    const w = layer.offsetWidth, h = layer.offsetHeight;
    ttSpawn(layer, w * (0.15 + Math.random() * 0.7), h * (0.15 + Math.random() * 0.7), 10);
  }, 2200);
}
function stopHomeFx() {
  clearInterval(ttSparkTimer);
  ttSparkTimer = null;
}

const HOME_STEP_ICONS = ['✍️', '🔗', '📱', '✨'];

function ttFig(src, cls, style = '') {
  return `<img class="tt-fig ${cls}" src="/assets/tb/${src}.png" alt="" aria-hidden="true" style="${style}">`;
}
function ttDancer(look, cls, style = '') {
  return `<span class="tt-dancer ${cls}" aria-hidden="true" style="${style}"><img class="tt-fr tt-f1" src="/assets/tb/${look}_disco.png" alt=""><img class="tt-fr tt-f2" src="/assets/tb/${look}_disco2.png" alt=""></span>`;
}

function renderHome() {
  return `
    <section class="home-hero">
      <div class="home-emblem-wrap">
        <div class="home-emblem-glow" aria-hidden="true"></div>
        <button type="button" class="tt-spark-btn" id="tt-spark-btn" aria-label="Faire briller"></button>
        <span class="tt-spark-layer" id="tt-spark-layer" aria-hidden="true"></span>
        <img class="home-emblem" src="/.netlify/images?url=/assets/home-together-together.png&w=820&fm=webp&q=82"
          alt="Harry Styles — Paris 17.07.2027 — Together Together — Coming Up Roses — Fan Project" width="820" height="820" fetchpriority="high" />
      </div>

      <div class="home-copy">
        <p class="home-eyebrow">${t('home_eyebrow')}</p>
        <h1 class="home-title">${t('home_h1')}</h1>
        <p class="tt-script">Make it a night to remember</p>
        <p class="home-date">${t('home_date')}</p>
        <p class="home-tagline">${t('home_tagline')}</p>

        <div class="tt-trio" aria-label="${t('home_projects_title')}">
          <button type="button" data-action="scroll-projects" class="tt-trio-pill tt-ltli">Together Together</button>
          <button type="button" data-action="scroll-projects" class="tt-trio-pill tt-tb">Taste Back</button>
          <button type="button" data-action="go-roses" class="tt-trio-pill tt-cur">Coming Up Roses</button>
        </div>

        <p class="home-desc">${t('home_desc')}</p>

        <div class="home-actions tt-actions">
          <button data-action="go-register" class="home-btn home-btn-primary">${t('home_cta')}</button>
          <button data-action="scroll-projects" class="home-btn home-btn-ghost">${t('home_demo')}</button>
          <button data-action="go-wall" class="home-btn home-btn-wall">💬 ${t('home_wall')}</button>
          ${ttFig('pose_costume_pointe', 'tt-fig-point')}
        </div>

        <div class="home-counter" aria-live="polite">
          <span class="home-counter-dot" aria-hidden="true"></span>
          <span class="home-counter-num tabular-nums" id="counter">—</span>
          <span class="home-counter-label">${t('home_count_label')}</span>
        </div>

        <div class="tt-chips">
          <span class="tt-chip"><span class="tt-chip-dot" aria-hidden="true"></span>J-${ttDaysLeft()} · 17.07.2027</span>
          <a class="tt-chip tt-chip-ledsup" href="https://apps.apple.com/app/id6477328805" target="_blank" rel="noopener">Télécharger LedsUp →</a>
        </div>
      </div>
    </section>

    ${ttParade()}

    <section class="tt-projects" id="projets">
      <h2 class="home-section-title">${t('home_projects_title')}</h2>
      <p class="tt-projects-sub">${t('home_projects_sub')}</p>
      <div class="tt-cards">

        <article class="tt-card tt-card-ltli">
          <div class="tt-media">
            <video src="/assets/demo-together-v2.mp4" poster="/assets/demo-together-v2.jpg" muted loop playsinline autoplay controls preload="metadata" aria-label="Together Together — ${t('p_demo_label')}"></video>
            <span class="tt-badge">${t('p_demo_label')}</span>
            ${ttFig('pose_paillettes_telephone', 'tt-fig-peek')}
          </div>
          <div class="tt-card-body">
            <h3>Together Together</h3>
            <p class="tt-song">${t('p_ltli_song')}</p>
            <p>${t('p_ltli_desc')}</p>
            <p class="tt-how">${t('p_ltli_how')}</p>
          </div>
        </article>

        <article class="tt-card tt-card-tb">
          <div class="tt-media">
            <video src="/assets/demo-taste-back.mp4" poster="/assets/demo-taste-back.jpg" muted loop playsinline autoplay controls preload="metadata" aria-label="Taste Back — ${t('p_demo_label')}"></video>
            <span class="tt-badge tt-badge-new">${t('p_new')}</span>
            ${ttDancer('mariniere', 'tt-fig-peek')}
          </div>
          <div class="tt-card-body">
            <h3>Taste Back</h3>
            <p class="tt-song">${t('p_tb_song')}</p>
            <p>${t('p_tb_desc')}</p>
            <p class="tt-how">${t('p_tb_how')}</p>
          </div>
        </article>

        <article class="tt-card tt-card-cur" data-action="go-roses" role="link" tabindex="0">
          <div class="tt-media">
            <img src="/.netlify/images?url=/assets/coming-up-roses-hero.png&w=700&fm=webp&q=75" alt="" loading="lazy">
            ${ttFig('pose_patchwork_coeur', 'tt-fig-peek')}
          </div>
          <div class="tt-card-body">
            <h3>Coming Up Roses</h3>
            <p class="tt-song">${t('p_cur_song')}</p>
            <p>${t('p_cur_desc')}</p>
            <p class="tt-how">${t('p_cur_how')}</p>
            <span class="tt-more">${t('p_more')} →</span>
          </div>
        </article>
      </div>
      <p class="tt-sound-note">${t('home_sound_note')}</p>
    </section>

    <section class="tt-slow" aria-label="${t('home_slow')}">
      <div class="tt-slow-stage" aria-hidden="true">
        <span class="tt-slow-light"></span>
        <div class="tt-slow-couple">
          ${ttFig('pose_costume_coeur_poitrine', 'tt-slow-a')}
          ${ttFig('pose_paillettes_coeur_poitrine', 'tt-slow-b')}
        </div>
        <img class="tt-slow-heart" src="/assets/tb/heart1.png" alt="">
        <img class="tt-slow-heart tt-h2" src="/assets/tb/heart2.png" alt="">
        <img class="tt-slow-heart tt-h3" src="/assets/tb/heart1.png" alt="">
      </div>
      <p class="tt-slow-caption">${t('home_slow')}</p>
    </section>

    <section class="home-how tt-how-section">
      ${ttFig('pose_mariniere_bras_leves', 'tt-fig-cheer')}
      <h2 class="home-section-title">${t('info_title')}</h2>
      <div class="home-steps">
        ${[1, 2, 3, 4].map(n => `
          <div class="home-step glass">
            <span class="home-step-n">${n}</span>
            <span class="home-step-icon" aria-hidden="true">${HOME_STEP_ICONS[n - 1]}</span>
            <h3>${t(`info_step${n}`).replace(/^\d+\.\s*/, '')}</h3>
            <p>${t(`info_step${n}_desc`)}</p>
          </div>
        `).join('')}
      </div>
      <div class="text-center mt-5">
        <button data-action="go-info" class="text-sm text-white/55 hover:text-disco-neon underline underline-offset-4 transition">
          ${t('home_info')}
        </button>
      </div>
    </section>

    <p class="home-quote">“${t('home_quote')}”</p>
  `;
}

// ========== REGISTER ==========
function renderRegister() {
  return `
    <section class="max-w-md mx-auto">
      <button data-action="go-home" class="text-sm text-white/50 hover:text-white mb-4 flex items-center gap-1">
        ← ${t('reg_back')}
      </button>
      
      <h2 class="font-display text-2xl sm:text-3xl font-bold mb-1">${t('reg_title')}</h2>
      <p class="text-white/60 text-sm mb-6">${t('reg_subtitle')}</p>
      
      <form id="reg-form" class="space-y-4">
        <div>
          <label class="block text-sm text-white/70 mb-1.5">${t('reg_pseudo')} *</label>
          <input type="text" name="pseudonyme" required maxlength="40" placeholder="${t('reg_pseudo_ph')}"
            class="form-input w-full px-4 py-3 rounded-xl text-white placeholder-white/30" />
        </div>
        
        <div>
          <label class="block text-sm text-white/70 mb-1.5">${t('reg_email')} *</label>
          <input type="email" name="email" required maxlength="120" placeholder="${t('reg_email_ph')}"
            class="form-input w-full px-4 py-3 rounded-xl text-white placeholder-white/30" />
        </div>
        
        <div class="pt-2">
          <p class="text-sm font-medium text-white/80 mb-1">${t('reg_placement')}</p>
          <p class="text-xs text-white/40 mb-3">${t('reg_placement_hint')}</p>
          
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs text-white/50 mb-1">${t('reg_categorie')}</label>
              <input type="text" name="categorie" maxlength="20" placeholder="${t('reg_categorie_ph')}"
                class="form-input w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder-white/30" />
            </div>
            <div>
              <label class="block text-xs text-white/50 mb-1">${t('reg_zone')}</label>
              <input type="text" name="zone" maxlength="20" placeholder="${t('reg_zone_ph')}"
                class="form-input w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder-white/30" />
            </div>
            <div>
              <label class="block text-xs text-white/50 mb-1">${t('reg_rangee')}</label>
              <input type="text" name="rangee" maxlength="10" placeholder="${t('reg_rangee_ph')}"
                class="form-input w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder-white/30" />
            </div>
            <div>
              <label class="block text-xs text-white/50 mb-1">${t('reg_siege')}</label>
              <input type="text" name="siege" maxlength="10" placeholder="${t('reg_siege_ph')}"
                class="form-input w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder-white/30" />
            </div>
          </div>
        </div>
        
        <label class="flex items-start gap-3 pt-2 cursor-pointer">
          <input type="checkbox" name="consent_news" class="mt-1 w-4 h-4 rounded accent-disco-neon" />
          <span class="text-sm text-white/70 leading-snug">${t('reg_consent')}</span>
        </label>
        
        <div id="reg-error" class="hidden text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2"></div>
        
        <button type="submit" class="btn-primary w-full text-white font-semibold py-3.5 rounded-full mt-2">
          ${t('reg_submit')}
        </button>
      </form>
    </section>
  `;
}

function renderSuccess(name = '') {
  return `
    <section class="max-w-md mx-auto text-center py-8">
      <div class="w-16 h-16 rounded-full bg-disco-neon/20 border border-disco-neon/40 flex items-center justify-center mx-auto mb-5">
        <svg class="w-8 h-8 text-disco-neon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
        </svg>
      </div>
      <h2 class="font-display text-2xl font-bold mb-2">${t('reg_success')}</h2>
      <p class="text-white/70 mb-8">${t('reg_success_msg', { name })}</p>
      
      <div class="flex flex-col sm:flex-row gap-3 justify-center">
        <button data-action="go-demo" class="btn-primary text-white font-medium px-6 py-3 rounded-full">
          ${t('reg_go_demo')}
        </button>
        <button data-action="go-home" class="px-6 py-3 rounded-full border border-white/20 hover:border-white/40 transition">
          ${t('reg_back')}
        </button>
      </div>
    </section>
  `;
}

// ========== DEMO ==========
// Pixel font (5x7) for the TOGETHER letters drawn in the stands
const PIXEL_FONT = {
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001']
};
const TIFO_WORD = 'TOGETHER';
const STAND_COLS = 51;
const STAND_ROWS = 9;
const SIDE_COLS = 4;
const SIDE_ROWS = 24;
const SWEEP_STEP_MS = 40;

// Official category colors from the Plenitude Arena plan
const SEAT_CATEGORIES = [
  { label: 'CAT OR', color: '#f4a261' },
  { label: 'CAT 1', color: '#e75480' },
  { label: 'CAT 2', color: '#22c55e' },
  { label: 'CAT 3', color: '#facc15' },
  { label: 'CAT 4', color: '#3b82f6' },
  { label: 'CIRCLE', color: '#7c3aed' },
  { label: 'DISCO', color: '#2dd4bf' },
  { label: 'FOSSE', color: '#7dd3fc' },
  { label: 'KISS', color: '#6b7280' },
  { label: 'SQUARE', color: '#f87171' }
];

const TIFO_COLORS = { pink: '#ff2d95', white: '#ffffff', neutral: '#6b7280', soft: '#7a2a5c', off: '#000000' };

// Timeline of the demo (ms from start)
// TOGETHER lights up early: the sweep starts at 1 s and the message is complete at 3.5 s
const DEMO_PHASES = [
  { key: 'avant', at: 0 },
  { key: 'signal', at: 1000 },
  { key: 'together', at: 3500 },
  { key: 'final', at: 10000 }
];
const DEMO_DURATION = 15000;

let demoTimers = [];
let demoPhase = 'idle';
let demoSignalStart = 0;
let phoneTicker = null;
let wakeLock = null;
let selectedPlace = { type: 'seat', id: 'top-4-1' };

// Returns the letter index for a stand cell, or -1 if it's background
function letterAt(col, row) {
  const r = row - 1;
  if (r < 0 || r >= 7) return -1;
  const c = col - 2;
  if (c < 0 || c >= TIFO_WORD.length * 6 - 1) return -1;
  const idx = Math.floor(c / 6);
  const x = c % 6;
  if (x === 5) return -1;
  return PIXEL_FONT[TIFO_WORD[idx]][r][x] === '1' ? idx : -1;
}

function renderStand(side) {
  let html = '';
  for (let row = 0; row < STAND_ROWS; row++) {
    for (let col = 0; col < STAND_COLS; col++) {
      const l = letterAt(col, row);
      const id = `${side}-${col}-${row}`;
      html += `<div class="seat${l >= 0 ? ' l' : ''}" data-seat="${id}" style="--d:${col * SWEEP_STEP_MS}ms;--r:${(Math.random() * 1.6).toFixed(2)}s"></div>`;
    }
  }
  return html;
}

function renderSideStand() {
  let html = '';
  for (let row = 0; row < SIDE_ROWS; row++) {
    for (let col = 0; col < SIDE_COLS; col++) {
      const delay = (STAND_COLS + col) * SWEEP_STEP_MS;
      html += `<div class="seat" data-seat="side-${col}-${row}" style="--d:${delay}ms;--r:${(Math.random() * 1.6).toFixed(2)}s"></div>`;
    }
  }
  return html;
}

// Describes the selected place: where it is, its tifo color and the sweep delay
function describePlace(place) {
  if (place.type === 'zone') {
    return { where: `${t('demo_place_zone')} ${place.id}`, tone: 'neutral', delay: 0 };
  }
  if (place.type === 'fosse') {
    return { where: t('demo_place_fosse'), tone: 'pink', delay: Math.round(STAND_COLS / 2) * SWEEP_STEP_MS };
  }
  const [side, c, r] = place.id.split('-');
  const col = Number(c);
  const row = Number(r);
  if (side === 'side') {
    return { where: t('demo_place_side'), tone: 'pink', delay: (STAND_COLS + col) * SWEEP_STEP_MS };
  }
  const l = letterAt(col, row);
  return {
    where: t(side === 'top' ? 'demo_place_top' : 'demo_place_bottom'),
    tone: l >= 0 ? 'white' : 'pink',
    letter: l >= 0 ? TIFO_WORD[l] : null,
    delay: col * SWEEP_STEP_MS
  };
}

function placeColorLabel(info) {
  if (info.tone === 'white') return t('demo_color_white', { l: info.letter });
  if (info.tone === 'neutral') return t('demo_color_neutral');
  return t('demo_color_pink');
}

// Demo page: the LEDSUP demonstration video + a simple visual explanation of the tifo.
// All explanations reuse the texts of the official Together Together visual.
// (renderDemoInteractive below is kept but not displayed)
const DEMO_JOIN_ICONS = ['✍️', '🔗', '📱', '✨'];
function renderDemo() {
  const phases = [1, 2, 3, 4];
  return `
    <section class="demo-page max-w-5xl mx-auto">
      <button data-action="go-home" class="text-sm text-white/60 hover:text-white mb-4 flex items-center gap-1">
        ← ${t('reg_back')}
      </button>

      <header class="text-center mb-7">
        <p class="text-disco-pink text-xs tracking-[0.3em] uppercase mb-2 font-medium">Plenitude Arena • Paris</p>
        <h2 class="demo-title">${t('demo_page_title')}</h2>
        <p class="demo-subtitle">TOGETHER TOGETHER — ${t('home_date')}</p>
        <p class="demo-lead">${t('demo_page_lead')}</p>
      </header>

      <div class="demo-main">
        <div class="tt-demo-videos">
          <figure class="demo-video-frame">
            <video src="/assets/demo-together-v2.mp4" poster="/assets/demo-together-v2.jpg" controls playsinline preload="metadata" class="demo-video" aria-label="Together Together — ${t('p_demo_label')}"></video>
            <figcaption><strong>Together Together</strong> · ${t('p_ltli_song')}</figcaption>
          </figure>
          <figure class="demo-video-frame">
            <video src="/assets/demo-taste-back.mp4" poster="/assets/demo-taste-back.jpg" controls playsinline preload="metadata" class="demo-video" aria-label="Taste Back — ${t('p_demo_label')}"></video>
            <figcaption><strong>Taste Back</strong> · ${t('p_tb_song')}</figcaption>
          </figure>
        </div>

        <div class="demo-timeline glass">
          <h3 class="demo-block-title">${t('demo_moments_title')}</h3>
          <ol class="demo-moments">
            ${phases.map(n => `
              <li class="demo-moment demo-moment-${n}">
                <span class="demo-moment-dot" aria-hidden="true"></span>
                <div>
                  <p class="demo-moment-t">${t(`demo_p${n}_t`)}</p>
                  <p class="demo-moment-d">${t(`demo_p${n}_d`)}</p>
                </div>
              </li>
            `).join('')}
          </ol>
        </div>
      </div>

      <!-- Interactive light show: Arena Light Show + Fan Phone Experience share one timeline -->
      ${window.TifoShow ? `
      <section id="tt-interactive" class="demo-section">
        <div class="demo-banner rounded-xl px-4 py-3 mb-5 text-center">
          <p class="text-disco-gold text-sm font-semibold tracking-wide">${t('demo_warning')}</p>
        </div>
        <h3 class="demo-block-title text-center">${t('tt_section_title')}</h3>
        <p class="text-white/70 text-sm leading-relaxed text-center max-w-2xl mx-auto mb-5">${t('tt_intro')}</p>
        ${TifoShow.render()}
        <p class="text-xs text-white/40 text-center leading-relaxed mt-4">${t('tt_honesty')}</p>
      </section>` : ''}

      <section class="demo-section">
        <h3 class="demo-block-title text-center">${t('demo_join_title')}</h3>
        <div class="demo-join">
          ${[1, 2, 3, 4].map(n => `
            <div class="demo-join-card glass">
              <span class="demo-join-n">${n}</span>
              <span class="demo-join-icon" aria-hidden="true">${DEMO_JOIN_ICONS[n - 1]}</span>
              <p class="demo-join-t">${t(`info_step${n}`).replace(/^\d+\.\s*/, '')}</p>
              <p class="demo-join-d">${t(`info_step${n}_desc`)}</p>
            </div>
          `).join('')}
        </div>
      </section>

      <div class="demo-cta glass">
        <p>${t('demo_cta_text')}</p>
        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <button data-action="go-register" class="home-btn home-btn-primary">${t('home_cta')}</button>
          <button data-action="go-wall" class="home-btn home-btn-wall">💬 ${t('home_wall')}</button>
        </div>
      </div>
    </section>
  `;
}

function renderDemoInteractive() {
  const zones = getZones();
  const steps = [1, 2, 3, 4].map(n => ({ n, key: DEMO_PHASES[n - 1].key }));
  // The intro is always shown in both French and English, current language first
  const otherLang = currentLang === 'en' ? 'fr' : 'en';
  return `
    <section class="max-w-4xl mx-auto">
      <button data-action="go-home" class="text-sm text-white/50 hover:text-white mb-4 flex items-center gap-1">
        ← ${t('reg_back')}
      </button>
      
      <div class="demo-banner rounded-xl px-4 py-3 mb-5 text-center">
        <p class="text-disco-gold text-sm font-semibold tracking-wide">${t('demo_warning')}</p>
      </div>
      
      <header class="text-center mb-6">
        <p class="text-disco-pink/80 text-xs tracking-[0.3em] uppercase mb-2 font-medium">Plenitude Arena • Paris</p>
        <h2 class="font-display text-2xl sm:text-4xl font-bold neon-text mb-3">TOGETHER TOGETHER — PARIS 17 JULY 2027</h2>
        <div class="max-w-2xl mx-auto space-y-1.5">
          <p class="text-white/70 text-sm leading-relaxed">${t('tt_intro')}</p>
          <p class="text-white/45 text-xs leading-relaxed italic">${translations[otherLang].tt_intro}</p>
        </div>
      </header>
      
      ${window.TifoShow ? TifoShow.render() : ''}
      
      <p class="text-xs text-white/40 text-center leading-relaxed mt-5 mb-8">${t('tt_honesty')}</p>
      
      <!-- Interactive Plenitude Arena seat map: tap your seat, test mode lights up this phone -->
      <div id="seat-map-demo" class="max-w-2xl mx-auto pt-8 border-t border-white/10">
        <h2 class="font-display text-2xl font-bold mb-2">${t('demo_title')}</h2>
        <p class="text-white/60 text-sm mb-5">${t('demo_desc')}</p>

        <!-- Plenitude Arena: stands are pixel grids, floor holds the fosse and the 4 central zones -->
        <div id="arena-demo" data-phase="idle" class="arena rounded-2xl border border-white/10 bg-black/70 p-2 sm:p-3 mb-3">
          <div class="arena-top seat-grid" style="grid-template-columns: repeat(${STAND_COLS}, 1fr);">${renderStand('top')}</div>
          <div class="arena-stage"><span>${t('demo_stage')}</span></div>
          <div class="arena-floor">
            <button type="button" id="fosse-area" data-place="fosse" class="arena-fosse">
              <span class="arena-fosse-label">FOSSE</span>
              <div class="grid grid-cols-2 gap-1.5 sm:gap-2">
                ${Object.entries(zones).map(([key, z]) => `
                  <span id="zone-${key}" data-place="zone" data-zone="${key}" class="arena-zone" style="--zc:${z.color}">${z.label}</span>
                `).join('')}
              </div>
            </button>
          </div>
          <div class="arena-side seat-grid" style="grid-template-columns: repeat(${SIDE_COLS}, 1fr); grid-template-rows: repeat(${SIDE_ROWS}, 1fr);">${renderSideStand()}</div>
          <div class="arena-bottom seat-grid" style="grid-template-columns: repeat(${STAND_COLS}, 1fr);">${renderStand('bottom')}</div>
        </div>

        <p class="text-xs text-white/50 text-center mb-1">${t('demo_pick')}</p>
        <p id="demo-place-info" class="text-sm text-center mb-4"></p>

        <div class="flex flex-col sm:flex-row gap-3 justify-center items-center mb-5">
          <button id="demo-start-btn" data-action="demo-toggle" class="btn-primary text-white font-semibold px-8 py-3 rounded-full">
            ${t('demo_start')}
          </button>
          <label class="flex items-center gap-2 text-sm text-white/70 cursor-pointer px-3 py-2">
            <input type="checkbox" id="demo-test-mode" class="accent-disco-neon" checked />
            ${t('demo_test')}
          </label>
        </div>

        <!-- The 4 steps of the tifo -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
          ${steps.map(s => `
            <div class="demo-step glass rounded-xl p-3" data-step="${s.key}">
              <p class="text-xs font-semibold tracking-wide text-disco-pink mb-1">${t(`demo_p${s.n}_t`)}</p>
              <p class="text-[11px] text-white/60 leading-snug">${t(`demo_p${s.n}_d`)}</p>
            </div>
          `).join('')}
        </div>

        <!-- Color legend -->
        <div class="glass rounded-2xl p-4 sm:p-5 mb-5">
          <h3 class="text-xs font-semibold tracking-[0.2em] uppercase text-disco-pink mb-4">${t('demo_legend_title')}</h3>
          <div class="space-y-3">
            ${[
              ['pink', TIFO_COLORS.pink],
              ['white', TIFO_COLORS.white],
              ['neutral', TIFO_COLORS.neutral]
            ].map(([k, c]) => `
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-full shrink-0 border border-white/20" style="background:${c}; box-shadow: 0 0 12px ${c}66;"></div>
                <div>
                  <p class="text-sm font-semibold">${t(`legend_${k}_t`)}</p>
                  <p class="text-xs text-white/60">${t(`legend_${k}_d`)}</p>
                </div>
              </div>
            `).join('')}
            <div class="flex items-center gap-3 pt-3 border-t border-white/10">
              <div class="w-9 h-9 shrink-0 flex items-center justify-center text-2xl">📱</div>
              <div>
                <p class="text-sm font-semibold">${t('legend_pixel_t')}</p>
                <p class="text-xs text-white/60">${t('legend_pixel_d')}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Seat categories from the official plan -->
        <div class="glass rounded-2xl p-4 sm:p-5 mb-5">
          <h3 class="text-xs font-semibold tracking-[0.2em] uppercase text-disco-pink mb-3">${t('demo_cats_title')}</h3>
          <div class="flex flex-wrap gap-1.5">
            ${SEAT_CATEGORIES.map(c => `
              <span class="text-[11px] font-semibold px-2.5 py-1 rounded-md text-black/80" style="background:${c.color}">${c.label}</span>
            `).join('')}
          </div>
        </div>

        <!-- Plan & poster -->
        <div class="glass rounded-2xl p-4 sm:p-5 mb-5">
          <h3 class="text-xs font-semibold tracking-[0.2em] uppercase text-disco-pink mb-3">${t('demo_maps_title')}</h3>
          <div class="grid sm:grid-cols-2 gap-3">
            <a href="assets/plan-plenitude-arena.png" target="_blank" rel="noopener" class="block rounded-xl overflow-hidden bg-white">
              <img src="/.netlify/images?url=/assets/plan-plenitude-arena.png&w=700" alt="${t('demo_map_official')}" loading="lazy" class="w-full h-auto" />
            </a>
            <a href="assets/visuel-together-together.png" target="_blank" rel="noopener" class="block rounded-xl overflow-hidden bg-white">
              <img src="/.netlify/images?url=/assets/visuel-together-together.png&w=900" alt="${t('demo_map_poster')}" loading="lazy" class="w-full h-auto" />
            </a>
          </div>
          <div class="grid sm:grid-cols-2 gap-3 mt-1 text-[11px] text-white/50 text-center">
            <p>${t('demo_map_official')}</p>
            <p class="hidden sm:block">${t('demo_map_poster')}</p>
          </div>
        </div>

        <p class="text-xs text-white/40 text-center leading-relaxed">${t('demo_note')}</p>
      </div>
    </section>
  `;
}

function attachDemoListeners() {
  const arena = document.getElementById('arena-demo');
  if (!arena) return;
  arena.addEventListener('click', (e) => {
    const seat = e.target.closest('[data-seat]');
    const zone = e.target.closest('[data-zone]');
    const fosse = e.target.closest('[data-place="fosse"]');
    if (seat) selectedPlace = { type: 'seat', id: seat.dataset.seat };
    else if (zone) selectedPlace = { type: 'zone', id: zone.dataset.zone };
    else if (fosse) selectedPlace = { type: 'fosse', id: 'fosse' };
    else return;
    updateSelectedPlace();
  });
  updateSelectedPlace();
}

function updateSelectedPlace() {
  document.querySelectorAll('#arena-demo .me').forEach(el => el.classList.remove('me'));
  let el = null;
  if (selectedPlace.type === 'seat') el = document.querySelector(`[data-seat="${selectedPlace.id}"]`);
  if (selectedPlace.type === 'zone') el = document.getElementById(`zone-${selectedPlace.id}`);
  if (selectedPlace.type === 'fosse') el = document.getElementById('fosse-area');
  if (el) el.classList.add('me');

  const info = describePlace(selectedPlace);
  const swatch = TIFO_COLORS[info.tone];
  const out = document.getElementById('demo-place-info');
  if (out) {
    out.innerHTML = `<span class="text-white/50">${t('demo_your_place')} :</span> ${info.where} —
      <span class="inline-block w-3 h-3 rounded-full align-middle border border-white/30" style="background:${swatch}"></span>
      <span class="text-white/80">${placeColorLabel(info)}</span>`;
  }
}

// Color the user's phone should show right now
function phoneColorNow() {
  const info = describePlace(selectedPlace);
  const full = TIFO_COLORS[info.tone];
  switch (demoPhase) {
    case 'avant':
      return info.tone === 'neutral' ? TIFO_COLORS.off : TIFO_COLORS.soft;
    case 'signal':
      if (info.tone === 'neutral') return TIFO_COLORS.off;
      return Date.now() - demoSignalStart >= info.delay ? full : TIFO_COLORS.soft;
    case 'together':
      return info.tone === 'neutral' ? TIFO_COLORS.off : full;
    case 'final':
      return Math.floor(Date.now() / 800) % 2 ? TIFO_COLORS.white : TIFO_COLORS.pink;
    default:
      return TIFO_COLORS.off;
  }
}

function updatePhoneScreen() {
  const screen = document.getElementById('phone-screen');
  if (!screen || screen.classList.contains('hidden')) return;
  const color = phoneColorNow();
  screen.style.background = color;
  screen.style.color = color === TIFO_COLORS.white ? '#1a0a2e' : '#ffffff';
  screen.classList.toggle('glow', demoPhase === 'together' && color !== TIFO_COLORS.off);
  const n = DEMO_PHASES.findIndex(p => p.key === demoPhase) + 1;
  const phaseEl = document.getElementById('phone-screen-phase');
  if (phaseEl) phaseEl.textContent = n > 0 ? t(`demo_p${n}_t`) : '';
  const placeEl = document.getElementById('phone-screen-place');
  if (placeEl) placeEl.textContent = describePlace(selectedPlace).where;
}

async function showPhoneScreen() {
  const screen = document.getElementById('phone-screen');
  if (!screen) return;
  const hint = document.getElementById('phone-screen-hint');
  if (hint) hint.textContent = t('demo_phone_hint');
  screen.classList.remove('hidden');
  // Fullscreen + keep the screen awake when the browser allows it
  try { await document.documentElement.requestFullscreen?.(); } catch {}
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
  updatePhoneScreen();
  phoneTicker = setInterval(updatePhoneScreen, 100);
}

function hidePhoneScreen() {
  clearInterval(phoneTicker);
  phoneTicker = null;
  document.getElementById('phone-screen')?.classList.add('hidden');
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  wakeLock?.release?.().catch(() => {});
  wakeLock = null;
}

function setDemoPhase(key) {
  demoPhase = key;
  if (key === 'signal') {
    demoSignalStart = Date.now();
    navigator.vibrate?.(200);
  }
  const arena = document.getElementById('arena-demo');
  if (arena) arena.dataset.phase = key;
  document.querySelectorAll('.demo-step').forEach(el => {
    el.classList.toggle('active', el.dataset.step === key);
  });
  updatePhoneScreen();
}

function startDemo() {
  if (demoRunning) return;
  demoRunning = true;
  const btn = document.getElementById('demo-start-btn');
  if (btn) btn.textContent = t('demo_stop');

  if (document.getElementById('demo-test-mode')?.checked) showPhoneScreen();

  DEMO_PHASES.forEach(p => {
    demoTimers.push(setTimeout(() => setDemoPhase(p.key), p.at));
  });
  demoTimers.push(setTimeout(() => stopDemo(), DEMO_DURATION));
}

function stopDemo() {
  demoRunning = false;
  demoTimers.forEach(clearTimeout);
  demoTimers = [];
  hidePhoneScreen();
  setDemoPhase('idle');
  const btn = document.getElementById('demo-start-btn');
  if (btn) btn.textContent = t('demo_start');
}

// ========== COMING UP ROSES (independent project) ==========
// Content strictly follows the official Coming Up Roses visual (assets/coming-up-roses-plan.jpg).
function roseSvg(fill, line) {
  return `<svg viewBox="0 0 64 64" class="rose-svg" aria-hidden="true">
    <path d="M32 60c0-8 0-12 0-18" stroke="#4f7a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M32 50c-6-1-10-5-11-9 5 0 9 3 11 9z" fill="#5f8f45"/>
    <circle cx="32" cy="26" r="20" fill="${fill}"/>
    <path d="M32 10c9 0 16 7 16 16s-7 16-16 16-16-7-16-16" fill="none" stroke="${line}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M32 16c6 0 10 4.5 10 10s-4.5 10-10 10-10-4.5-10-10 3-7 7-7" fill="none" stroke="${line}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M32 21c3 0 5 2.2 5 5s-2.2 5-5 5-5-2.2-5-5" fill="none" stroke="${line}" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}

const ROSE_TYPES = [
  { key: 'red', fill: '#b3123b', line: '#6e0a24' },
  { key: 'pink', fill: '#f39ab6', line: '#c75d82' },
  { key: 'white', fill: '#fbf5ef', line: '#cdbfb4' }
];
const ROSE_STEP_ICONS = ['🌹', '🎵', '🙌', '💐'];

function renderRoses() {
  const petals = Array.from({ length: 12 }, (_, i) =>
    `<span class="petal" style="--x:${(i * 83) % 100}%;--d:${(i * 1.7) % 9}s;--s:${9 + (i % 5) * 2}s;--k:${0.6 + (i % 4) * 0.18}"></span>`).join('');
  return `
    <section class="roses-page">
      <div class="roses-petals" aria-hidden="true">${petals}</div>

      <button data-action="go-home" class="roses-back">← ${t('reg_back')}</button>

      <figure class="roses-hero">
        <img src="/.netlify/images?url=/assets/coming-up-roses-hero.png&w=1400&fm=webp&q=82"
          alt="Coming Up Roses — You make the world bloom. Let's make Paris bloom for you." width="1168" height="784" />
      </figure>

      <div class="roses-paper">
        <header class="roses-header">
          <p class="roses-badge">${t('roses_badge')}</p>
          <p class="roses-kicker">Fan Project</p>
          <h1 class="roses-title">Coming Up Roses</h1>
          <p class="roses-date"><span></span>${t('roses_date')}<span></span></p>
          <p class="roses-script">A little more love in the world ♡</p>
          <p class="roses-intro">${t('roses_intro')}</p>
          <p class="roses-distinct">${t('roses_distinct')}</p>
        </header>

        <section class="roses-section">
          <h2 class="roses-h2">${t('roses_legend_title')}</h2>
          <div class="roses-legend">
            ${ROSE_TYPES.map(r => `
              <div class="roses-legend-card roses-legend-${r.key}">
                ${roseSvg(r.fill, r.line)}
                <div>
                  <p class="roses-legend-name">${t(`roses_${r.key}_name`)}</p>
                  <p class="roses-legend-where">→ ${t(`roses_${r.key}_where`)}</p>
                  <p class="roses-legend-detail">${t(`roses_${r.key}_detail`)}</p>
                </div>
              </div>
            `).join('')}
          </div>
          <p class="roses-script roses-script-sm">${t('roses_quote1')}</p>
        </section>

        <section class="roses-section">
          <h2 class="roses-h2">${t('roses_plan_title')}</h2>
          <a href="/assets/coming-up-roses-plan.jpg" target="_blank" rel="noopener" class="roses-plan">
            <img src="/.netlify/images?url=/assets/coming-up-roses-plan.jpg&w=1200&fm=webp" alt="${t('roses_plan_alt')}" loading="lazy" width="1178" height="1122" />
          </a>
          <p class="roses-zoom">${t('demo_zoom_hint')}</p>
        </section>

        <section class="roses-section">
          <h2 class="roses-h2">${t('roses_how_title')}</h2>
          <ol class="roses-steps">
            ${[1, 2, 3, 4].map(n => `
              <li class="roses-step">
                <span class="roses-step-n">${n}</span>
                <span class="roses-step-icon" aria-hidden="true">${ROSE_STEP_ICONS[n - 1]}</span>
                <p class="roses-step-t">${t(`roses_step${n}_t`)}</p>
                <p class="roses-step-d">${t(`roses_step${n}_d`)}</p>
              </li>
            `).join('')}
          </ol>
        </section>

        <footer class="roses-footer">
          <p class="roses-script">${t('roses_quote2')}</p>
          <p class="roses-thanks">Thank you ♡ <span>See you there!</span></p>
          <button data-action="go-home" class="roses-link">${t('roses_back_tt')}</button>
        </footer>
      </div>
    </section>
  `;
}

// ========== INFO ==========
function renderInfo() {
  return `
    <section class="max-w-md mx-auto">
      <button data-action="go-home" class="text-sm text-white/50 hover:text-white mb-4 flex items-center gap-1">
        ← ${t('reg_back')}
      </button>
      
      <h2 class="font-display text-2xl font-bold mb-6">${t('info_title')}</h2>
      
      <div class="space-y-5">
        <div class="glass rounded-xl p-4 flex gap-4">
          <div class="w-10 h-10 rounded-full bg-disco-neon/20 flex items-center justify-center text-disco-neon font-bold shrink-0">1</div>
          <div>
            <h3 class="font-medium mb-1">${t('info_step1')}</h3>
            <p class="text-sm text-white/60">${t('info_step1_desc')}</p>
          </div>
        </div>
        <div class="glass rounded-xl p-4 flex gap-4">
          <div class="w-10 h-10 rounded-full bg-disco-neon/20 flex items-center justify-center text-disco-neon font-bold shrink-0">2</div>
          <div>
            <h3 class="font-medium mb-1">${t('info_step2')}</h3>
            <p class="text-sm text-white/60">${t('info_step2_desc')}</p>
          </div>
        </div>
        <div class="glass rounded-xl p-4 flex gap-4">
          <div class="w-10 h-10 rounded-full bg-disco-neon/20 flex items-center justify-center text-disco-neon font-bold shrink-0">3</div>
          <div>
            <h3 class="font-medium mb-1">${t('info_step3')}</h3>
            <p class="text-sm text-white/60">${t('info_step3_desc')}</p>
          </div>
        </div>
        <div class="glass rounded-xl p-4 flex gap-4">
          <div class="w-10 h-10 rounded-full bg-disco-neon/20 flex items-center justify-center text-disco-neon font-bold shrink-0">4</div>
          <div>
            <h3 class="font-medium mb-1">${t('info_step4')}</h3>
            <p class="text-sm text-white/60">${t('info_step4_desc')}</p>
          </div>
        </div>
      </div>
      
      <div class="mt-8 text-center">
        <button data-action="go-register" class="btn-primary text-white font-semibold px-8 py-3 rounded-full">
          ${t('home_cta')}
        </button>
      </div>
    </section>
  `;
}

// ========== ADMIN ==========
function renderAdminLogin() {
  return `
    <section class="max-w-sm mx-auto py-8">
      <h2 class="font-display text-2xl font-bold mb-2 text-center">${t('admin_login_title')}</h2>
      <p class="text-white/50 text-sm text-center mb-6">${t('admin_login_hint')}</p>
      
      <form id="admin-login-form" class="space-y-4">
        <div>
          <label class="block text-sm text-white/70 mb-1.5">${t('admin_password')}</label>
          <input type="password" name="password" required autocomplete="current-password"
            class="form-input w-full px-4 py-3 rounded-xl text-white" />
        </div>
        <div id="admin-error" class="hidden text-red-400 text-sm text-center"></div>
        <button type="submit" class="btn-primary w-full text-white font-semibold py-3 rounded-full">
          ${t('admin_login_btn')}
        </button>
      </form>
      
      <p class="text-xs text-white/30 text-center mt-6">
        Mot de passe par défaut de la 1re version : <code class="text-white/50">together2027</code><br>
        Change-le dans <code>js/storage.js</code> avant de partager.
      </p>
    </section>
  `;
}

function renderAdmin() {
  const list = getParticipants();
  const zones = getZones();
  const realLink = getRealTifoLink();
  
  return `
    <section>
      <div class="flex items-center justify-between mb-6">
        <h2 class="font-display text-2xl font-bold">${t('admin_title')}</h2>
        <button data-action="admin-logout" class="text-sm text-white/50 hover:text-white">${t('admin_logout')}</button>
      </div>
      
      <!-- Stats -->
      <div class="glass rounded-xl p-5 mb-6 flex items-center justify-between">
        <div>
          <p class="text-3xl font-bold text-disco-neon">${list.length}</p>
          <p class="text-sm text-white/50">${t('admin_participants')}</p>
        </div>
        <button data-action="export-csv" class="px-4 py-2 rounded-lg border border-white/20 hover:border-disco-neon hover:bg-disco-neon/10 text-sm transition">
          ${t('admin_export')}
        </button>
      </div>
      
      <!-- Participants table -->
      <div class="glass rounded-xl overflow-hidden mb-6">
        ${list.length === 0 ? `
          <p class="p-6 text-center text-white/40 text-sm">${t('admin_no_data')}</p>
        ` : `
          <div class="overflow-x-auto max-h-80">
            <table class="w-full admin-table text-left">
              <thead class="border-b border-white/10 sticky top-0 bg-disco-violet">
                <tr>
                  <th class="px-3 py-2">Pseudo</th>
                  <th class="px-3 py-2">Email</th>
                  <th class="px-3 py-2">Zone</th>
                  <th class="px-3 py-2">News</th>
                  <th class="px-3 py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                ${list.slice().reverse().map(p => `
                  <tr class="border-b border-white/5 hover:bg-white/5">
                    <td class="px-3 py-2.5 font-medium">${escapeHtml(p.pseudonyme)}</td>
                    <td class="px-3 py-2.5 text-white/70 text-xs">${escapeHtml(p.email)}</td>
                    <td class="px-3 py-2.5 text-xs">${escapeHtml(p.zone || '—')}</td>
                    <td class="px-3 py-2.5 text-xs">${p.consent_news ? '✓' : '—'}</td>
                    <td class="px-3 py-2.5 text-xs text-white/40">${new Date(p.created_at).toLocaleDateString('fr-FR')}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
      
      <!-- Zones -->
      <div class="glass rounded-xl p-5 mb-6">
        <h3 class="font-medium mb-3">${t('admin_zones_title')}</h3>
        <div class="grid grid-cols-2 gap-3">
          ${Object.entries(zones).map(([key, z]) => `
            <div class="flex items-center gap-2 text-sm">
              <div class="w-4 h-4 rounded-full shrink-0" style="background: ${z.color}"></div>
              <span>${z.label}</span>
              <span class="text-white/40 text-xs">(${z.desc})</span>
            </div>
          `).join('')}
        </div>
        <p class="text-xs text-white/30 mt-3">Pour modifier les zones, édite <code>js/storage.js</code> (DEFAULT_ZONES).</p>
      </div>
      
      <!-- Real Tifo -->
      <div class="glass rounded-xl p-5 mb-6">
        <h3 class="font-medium mb-3">${t('admin_real_tifo')}</h3>
        <label class="block text-sm text-white/60 mb-1.5">${t('admin_real_link')}</label>
        <div class="flex gap-2">
          <input type="url" id="real-tifo-input" value="${escapeHtml(realLink)}" placeholder="https://..."
            class="form-input flex-1 px-3 py-2.5 rounded-lg text-sm text-white" />
          <button data-action="save-real-link" class="px-4 py-2 rounded-lg bg-disco-purple hover:bg-disco-neon/30 border border-white/10 text-sm transition">
            ${t('admin_save_link')}
          </button>
        </div>
        
        <div class="mt-4 pt-4 border-t border-white/10">
          <button data-action="send-announce" class="w-full px-4 py-3 rounded-xl border border-disco-gold/40 text-disco-gold hover:bg-disco-gold/10 text-sm font-medium transition">
            ${t('admin_send_announce')}
          </button>
          <p class="text-xs text-white/40 mt-2 leading-relaxed">${t('admin_send_note')}</p>
        </div>
      </div>
      <!-- One-off "project update" email campaign (independent from the welcome email) -->
      <div class="glass rounded-xl p-5 mb-6" id="campaign-panel">
        <h3 class="font-medium mb-1">${t('camp_title')}</h3>
        <p class="text-xs text-white/50 leading-relaxed mb-4">${t('camp_desc')}</p>

        <div class="flex flex-wrap gap-2 mb-4">
          <a href="/api/progress-campaign?preview=html" target="_blank" rel="noopener" class="px-3 py-2 rounded-lg border border-white/20 hover:border-disco-neon text-xs transition">${t('camp_preview_html')}</a>
          <a href="/api/progress-campaign?preview=text" target="_blank" rel="noopener" class="px-3 py-2 rounded-lg border border-white/20 hover:border-disco-neon text-xs transition">${t('camp_preview_text')}</a>
        </div>
        <iframe src="/api/progress-campaign?preview=html" title="${t('camp_preview_html')}" class="w-full rounded-lg border border-white/10 bg-[#0f0a1f] mb-5" style="height:420px" loading="lazy"></iframe>

        <label class="block text-xs text-white/60 mb-1.5">${t('camp_token')}</label>
        <input type="password" id="camp-token" autocomplete="off" class="form-input w-full px-3 py-2.5 rounded-lg text-sm text-white mb-3" />

        <div class="flex flex-wrap gap-2 mb-3">
          <button data-action="camp-status" class="px-3 py-2 rounded-lg bg-disco-purple hover:bg-disco-neon/30 border border-white/10 text-xs transition">${t('camp_status')}</button>
        </div>

        <div class="flex gap-2 mb-3">
          <input type="email" id="camp-test-to" placeholder="${t('camp_test_ph')}" class="form-input flex-1 px-3 py-2.5 rounded-lg text-sm text-white" />
          <button data-action="camp-test" class="px-3 py-2 rounded-lg bg-disco-purple hover:bg-disco-neon/30 border border-white/10 text-xs transition">${t('camp_test')}</button>
        </div>

        <div class="flex flex-wrap gap-2 pt-3 border-t border-white/10">
          <button data-action="camp-prepare" class="px-3 py-2 rounded-lg border border-white/20 hover:border-disco-neon text-xs transition">${t('camp_prepare')}</button>
          <button data-action="camp-send" class="px-3 py-2 rounded-lg border border-disco-gold/50 text-disco-gold hover:bg-disco-gold/10 text-xs font-semibold transition">${t('camp_send')}</button>
        </div>
        <p id="camp-out" class="text-xs text-white/70 mt-3 whitespace-pre-line" aria-live="polite"></p>
      </div>
    </section>
  `;
}

// ========== PROGRESS CAMPAIGN (admin) ==========
async function campaignCall(payload) {
  const token = document.getElementById('camp-token')?.value.trim() || sessionStorage.getItem('tt_camp_token') || '';
  if (token) sessionStorage.setItem('tt_camp_token', token);
  const r = await fetch('/api/progress-campaign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
    body: JSON.stringify(payload)
  });
  let data = null;
  try { data = await r.json(); } catch {}
  if (!r.ok || !data?.ok) throw new Error(data?.error || `http_${r.status}`);
  return data;
}

function campaignOut(msg) {
  const el = document.getElementById('camp-out');
  if (el) el.textContent = msg;
}

function campaignError(err) {
  const code = err?.message || 'error';
  const map = {
    unauthorized: t('camp_err_auth'),
    not_configured: t('camp_err_token_missing'),
    mail_not_configured: t('camp_err_mail'),
    not_prepared: t('camp_err_prepare'),
    invalid_email: t('camp_err_email')
  };
  campaignOut(`⚠️ ${map[code] || code}`);
}

async function handleCampaign(action) {
  try {
    if (action === 'camp-status') {
      campaignOut('…');
      const d = await campaignCall({ action: 'status' });
      campaignOut(
        `${t('camp_registered_now')} : ${d.registeredNow}\n` +
        (d.snapshot
          ? `${t('camp_snapshot')} : ${d.snapshot.total} (${new Date(d.snapshot.createdAt).toLocaleString('fr-FR')})\n${t('camp_sent')} : ${d.sent} • ${t('camp_remaining')} : ${d.remaining}`
          : t('camp_no_snapshot')) +
        (d.mailConfigured ? '' : `\n⚠️ ${t('camp_err_mail')}`)
      );
    }
    if (action === 'camp-test') {
      const to = document.getElementById('camp-test-to')?.value.trim();
      if (!to) return campaignOut(`⚠️ ${t('camp_err_email')}`);
      campaignOut('…');
      await campaignCall({ action: 'test', to });
      campaignOut(`✓ ${t('camp_test_ok')} ${to}`);
    }
    if (action === 'camp-prepare') {
      if (!confirm(t('camp_prepare_confirm'))) return;
      const d = await campaignCall({ action: 'prepare' });
      campaignOut(`✓ ${t('camp_snapshot')} : ${d.total} (${new Date(d.createdAt).toLocaleString('fr-FR')})${d.alreadyPrepared ? ` — ${t('camp_already_prepared')}` : ''}`);
    }
    if (action === 'camp-send') {
      const status = await campaignCall({ action: 'status' });
      if (!status.snapshot) return campaignOut(`⚠️ ${t('camp_err_prepare')}`);
      if (status.remaining === 0) return campaignOut(`✓ ${t('camp_done')} (${status.sent})`);
      const word = prompt(t('camp_send_confirm', { n: status.remaining }));
      if (word !== 'ENVOYER') return campaignOut(t('camp_cancelled'));
      let d;
      do {
        d = await campaignCall({ action: 'send', confirm: 'ENVOYER' });
        campaignOut(`${t('camp_sending')} ${d.sent} / ${d.total}${d.failed ? ` • ${t('camp_failed')} : ${d.failed}` : ''}`);
      } while (d.remaining > 0 && d.delivered > 0);
      campaignOut(d.remaining === 0
        ? `✓ ${t('camp_done')} (${d.sent} / ${d.total})`
        : `⚠️ ${t('camp_partial', { n: d.remaining })}`);
    }
  } catch (err) {
    campaignError(err);
  }
}

// ========== FAN WALL ==========
function renderWall() {
  return `
    <section class="max-w-xl mx-auto">
      <button data-action="go-home" class="text-sm text-white/50 hover:text-white mb-4 flex items-center gap-1">← ${t('reg_back')}</button>
      <h2 class="font-display text-2xl font-bold mb-2">${t('wall_title')}</h2>
      <p class="text-sm text-white/60 mb-6">${t('wall_desc')}</p>
      <form id="wall-form" class="glass rounded-xl p-4 space-y-3 mb-6">
        <input name="pseudonyme" maxlength="40" required placeholder="${t('wall_name')}" class="form-input w-full px-3 py-2 rounded-lg text-white text-sm" />
        <textarea name="message" maxlength="280" required rows="3" placeholder="${t('wall_message')}" class="form-input w-full px-3 py-2 rounded-lg text-white text-sm"></textarea>
        <input name="website" tabindex="-1" autocomplete="off" class="hidden" />
        <div class="flex items-center justify-between gap-3">
          <span id="wall-status" class="text-xs text-white/50"></span>
          <button type="submit" class="btn-primary text-white font-medium px-5 py-2 rounded-full text-sm">${t('wall_send')}</button>
        </div>
      </form>
      <div id="wall-list" class="grid sm:grid-cols-2 gap-3"><p class="text-sm text-white/40">…</p></div>
    </section>`;
}
function wallCard(m) {
  const d = new Date(m.created_at);
  return `<div class="glass rounded-xl p-4">
    <p class="text-sm text-white/90 whitespace-pre-line break-words">${escapeHtml(m.message)}</p>
    <p class="text-xs text-disco-pink mt-2">— ${escapeHtml(m.pseudonyme)} <span class="text-white/30">· ${isNaN(d) ? '' : d.toLocaleDateString()}</span></p>
  </div>`;
}
function loadWall() {
  const list = document.getElementById('wall-list');
  fetch('/api/fan-wall').then(r => r.ok ? r.json() : null).then(data => {
    if (!list || !data) return;
    list.innerHTML = data.messages.length ? data.messages.map(wallCard).join('') : `<p class="text-sm text-white/40">${t('wall_empty')}</p>`;
  }).catch(() => {});
  const form = document.getElementById('wall-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = document.getElementById('wall-status');
    const body = { pseudonyme: form.pseudonyme.value, message: form.message.value, website: form.website.value };
    try {
      const r = await fetch('/api/fan-wall', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await r.json();
      if (!r.ok || !data.ok) throw new Error();
      form.message.value = '';
      status.textContent = t('wall_sent');
      if (data.message) {
        if (!list.querySelector('.glass')) list.innerHTML = '';
        list.insertAdjacentHTML('afterbegin', wallCard(data.message));
      }
    } catch { status.textContent = t('wall_error'); }
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ========== EVENT LISTENERS ==========
function attachPageListeners() {
  // Navigation buttons
  document.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', (e) => {
      const action = el.getAttribute('data-action');
      handleAction(action, e);
    });
  });
  
  // Keyboard support for clickable cards (role="link")
  document.querySelectorAll('[data-action][role="link"]').forEach(el => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleAction(el.getAttribute('data-action'), e); }
    });
  });

  // Restore the campaign token for this browser session only
  const campToken = document.getElementById('camp-token');
  if (campToken) campToken.value = sessionStorage.getItem('tt_camp_token') || '';

  attachDemoListeners();
  
  // Registration form
  const regForm = document.getElementById('reg-form');
  if (regForm) {
    regForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleRegister(regForm);
    });
  }
  
  // Admin login
  const adminForm = document.getElementById('admin-login-form');
  if (adminForm) {
    adminForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const pw = adminForm.password.value;
      if (adminLogin(pw)) {
        navigate('admin');
      } else {
        const err = document.getElementById('admin-error');
        if (err) {
          err.textContent = t('admin_wrong');
          err.classList.remove('hidden');
        }
      }
    });
  }
}

function handleAction(action, e) {
  switch (action) {
    case 'go-home': navigate('home'); break;
    case 'go-register': navigate('register'); break;
    case 'go-wall': navigate('wall'); break;
    case 'go-demo': navigate('demo'); break;
    case 'scroll-projects': document.getElementById('projets')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
    case 'go-info': navigate('info'); break;
    case 'go-roses': navigate('roses'); break;
    case 'demo-toggle':
      if (demoRunning) stopDemo();
      else startDemo();
      break;
    case 'admin-logout':
      adminLogout();
      navigate('home');
      break;
    case 'export-csv':
      if (!downloadCSV()) alert(t('admin_no_data'));
      break;
    case 'save-real-link':
      const input = document.getElementById('real-tifo-input');
      if (input) {
        setRealTifoLink(input.value);
        alert('Lien enregistré ✓');
      }
      break;
    case 'send-announce':
      handleSendAnnounce();
      break;
    case 'camp-status':
    case 'camp-test':
    case 'camp-prepare':
    case 'camp-send':
      handleCampaign(action);
      break;
  }
}

function handleRegister(form) {
  const errEl = document.getElementById('reg-error');
  const data = {
    pseudonyme: form.pseudonyme.value,
    email: form.email.value,
    categorie: form.categorie.value,
    rangee: form.rangee.value,
    siege: form.siege.value,
    zone: form.zone.value,
    consent_news: form.consent_news.checked
  };
  
  if (!data.pseudonyme.trim() || !data.email.trim()) {
    if (errEl) {
      errEl.textContent = t('reg_required');
      errEl.classList.remove('hidden');
    }
    return;
  }
  
  const result = addParticipant(data);
  
  if (!result.success) {
    if (errEl) {
      errEl.textContent = result.error === 'duplicate' ? t('reg_duplicate') : t('reg_error');
      errEl.classList.remove('hidden');
    }
    return;
  }
  
  // Shared registry so the public counter shows everyone's registrations
  fetch('/api/participants', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: result.participant.email, pseudonyme: result.participant.pseudonyme, zone: result.participant.zone })
  }).catch(() => {});

  // Welcome email (fire-and-forget: never blocks the registration)
  fetch('/api/welcome-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: result.participant.email })
  }).catch(() => {});

  // Show success
  currentPage = 'success';
  const app = document.getElementById('app');
  app.innerHTML = `<div class="page-enter">${renderSuccess(result.participant.pseudonyme)}</div>`;
  attachPageListeners();
  
  // Update counter if on home later
}

function handleSendAnnounce() {
  const emails = getConsentingEmails();
  const link = getRealTifoLink();
  
  if (!confirm(t('admin_send_confirm') + `\n\n${emails.length} personne(s) avec consentement.`)) {
    return;
  }
  
  if (!link) {
    alert('Enregistre d\'abord le lien du vrai tifo.');
    return;
  }
  
  // We do NOT pretend to send emails.
  // Real sending requires a backend email service (Resend free tier, etc.)
  alert(
    `⚠️ Envoi non effectué automatiquement.\n\n` +
    `Raison : aucun service d'e-mail gratuit n'est configuré dans cette version.\n\n` +
    `Solution :\n` +
    `1. Clique sur « Exporter CSV »\n` +
    `2. Filtre les lignes où consent_news = true\n` +
    `3. Envoie manuellement (ou via un outil type Mailchimp free / Resend)\n\n` +
    `Lien à transmettre : ${link}\n\n` +
    `${emails.length} e-mails avec consentement.`
  );
}

// ========== INIT ==========
function init() {
  setLang(currentLang);
  
  // Lang toggle
  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    toggleLang();
  });
  
  // Nav links
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(el.getAttribute('data-nav'));
    });
  });
  
  // Tapping the lit phone screen closes it (the demo keeps running on the map)
  document.getElementById('phone-screen')?.addEventListener('click', hidePhoneScreen);
  
  // Hash routing
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.slice(1) || 'home';
    if (hash !== currentPage) {
      currentPage = hash;
      renderCurrentPage();
    }
  });
  
  // Initial page
  const hash = window.location.hash.slice(1) || 'home';
  currentPage = hash;
  renderCurrentPage();
  
  // Expose for i18n reload
  window.renderCurrentPage = renderCurrentPage;
}

document.addEventListener('DOMContentLoaded', init);
