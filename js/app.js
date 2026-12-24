// Together Together : pages publiques et navigation

const STORES = {
  ios: 'https://apps.apple.com/app/id6477328805',
  android: 'https://play.google.com/store/apps/details?id=com.ledsUp'
};
const CONCERT_DAY = new Date('2027-07-17');
let currentPage = 'home';
let countTimer = null;
let registered = null;   // the participant, just after a sign-up
let roseChoice = 'pink';

const $ = id => document.getElementById(id);
function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- Pieces shared by several pages ----------
const joinBtn = (key = 'cta_join') => `<a class="btn" href="#register">${t(key)}</a>`;
const stores = () => `<div class="stores">
  <a href="${STORES.ios}" target="_blank" rel="noopener">${t('store_ios')}</a>
  <a href="${STORES.android}" target="_blank" rel="noopener">${t('store_android')}</a></div>`;
const video = (file, poster, title) => `<video src="assets/${file}.mp4" poster="assets/${poster}.webp" controls playsinline preload="none" width="640" height="480" aria-label="${title}"></video>`;
const seeDo = k => `<dl><div><dt>${t('m_see')}</dt><dd>${t(k + '_see')}</dd></div><div><dt>${t('m_do')}</dt><dd>${t(k + '_do')}</dd></div></dl>`;
const guy = (pose, cls = '') => `<img class="guy ${cls}" src="assets/perso/${pose}.webp" alt="" loading="lazy">`;

// Words running around a picture: in a square for the light shows, in a circle for the ball and the roses
function squareText(text) {
  const side = (x, y, turn, len) => `<text transform="translate(${x} ${y}) rotate(${turn})" textLength="${len}" lengthAdjust="spacing">${text}</text>`;
  return `<svg class="around" viewBox="0 0 400 312" aria-hidden="true">${side(24, 16, 0, 352)}${side(383, 25, 90, 262)}${side(24, 307, 0, 352)}${side(17, 287, -90, 262)}</svg>`;
}
function circleText(text, times, id) {
  return `<svg class="ring" viewBox="0 0 400 400" aria-hidden="true"><path id="${id}" fill="none" d="M200 200m-182 0a182 182 0 1 1 364 0a182 182 0 1 1 -364 0"/><text><textPath href="#${id}" textLength="1140" lengthAdjust="spacing">${Array(times).fill(text).join('   ') + '   '}</textPath></text></svg>`;
}

// The two light shows, on the home page and on the demo page
const shows = () => `
  <section class="band show s-tt" id="demos"><div class="wrap">
    <div class="screen">${squareText('Together, Together   Aperture   Paris')}${video('demo-together-v2', 'affiche-together', 'Together Together')}${guy('costume_course', 'peek')}</div>
    <div class="copy"><h2>Together, Together</h2><p class="when">${t('tt_when')}</p>${seeDo('tt')}</div>
  </div></section>
  <section class="band show s-tb"><div class="wrap flip">
    <div class="screen">${squareText('Taste Back   Taste Back   Taste Back')}${video('demo-taste-back', 'affiche-taste-back', 'Taste Back')}${guy('mariniere_disco', 'peek left')}</div>
    <div class="copy"><h2>Taste Back</h2><p class="when">${t('tb_when')}</p>${seeDo('tb')}<p class="note">${t('video_note')}</p></div>
  </div></section>`;

// ---------- Taste Back parade ----------
function ttRose(c1, c2, c3, line) {
  return `<svg class="tt-rose" viewBox="0 0 40 56" aria-hidden="true"><path d="M20 54C19 44 21 36 20 26" stroke="#3f9a5a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M20 43C12 41 9 35 10 31C16 32 20 37 20 43Z" fill="#4fbf73"/><path d="M20 37C27 36 31 31 31 27C25 27 21 31 20 37Z" fill="#4fbf73"/><path d="M14 23l6 4 6-4-6 1z" fill="#3f9a5a"/><ellipse cx="13" cy="16" rx="7" ry="9" fill="${c1}" transform="rotate(-25 13 16)"/><ellipse cx="27" cy="16" rx="7" ry="9" fill="${c1}" transform="rotate(25 27 16)"/><ellipse cx="20" cy="20" rx="9.5" ry="6" fill="${c2}"/><circle cx="20" cy="13.5" r="8.5" fill="${c3}"/><path d="M20 8.5c4 0 6 3 5 6s-5 4-7 2-1-5 1-5 3 2 2 3" stroke="${line}" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
}
const ROSES = {
  red: ['#a3122e', '#c41d3f', '#e8304f', '#8a0f26'],
  pink: ['#d9467a', '#f07ba6', '#ff9cc0', '#b72f63'],
  white: ['#e3d3dc', '#f3e9ee', '#ffffff', '#c3a6b4']
};
const WALKERS = [
  { look: 'paillettes', dir: 'a', delay: 0, rose: 'pink' },
  { look: 'mariniere', dir: 'b', delay: -4, rose: 'red' },
  { look: 'costume', dir: 'a', delay: -10, rose: 'white' },
  { look: 'patchwork', dir: 'b', delay: -14, rose: 'pink' }
];
function parade() {
  const frames = (look, step, end) => `<img class="tt-fr tt-f1" src="assets/tb/${look}_${step}.png" alt=""><img class="tt-fr tt-f2" src="assets/tb/${look}_${end}.png" alt="">`;
  return `<div class="tt-parade" aria-hidden="true">${WALKERS.map(w => `
    <div class="tt-walker tt-${w.dir}" style="animation-delay:${w.delay}s"><div class="tt-body">
      <div class="tt-ph tt-walk" style="animation-delay:${w.delay}s">${frames(w.look, 'marche1', 'marche2')}${ttRose(...ROSES[w.rose])}</div>
      <div class="tt-ph tt-dance" style="animation-delay:${w.delay}s">${frames(w.look, 'disco', 'disco2')}</div>
    </div></div>`).join('')}</div>`;
}

// ---------- Home ----------
function renderHome() {
  const today = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }));
  const days = Math.max(0, Math.round((CONCERT_DAY - today) / 86400000));
  return `
  <section class="hero">
    <canvas id="disco" aria-hidden="true"></canvas>
    <div class="ball"><i id="ball-spot"></i><div class="orbit">${circleText('Together, Together   Paris   17.07.27', 2, 'ring-hero')}</div><canvas id="dancers" aria-hidden="true"></canvas></div>
    <div class="says">
      <h1>${t('hero_h1')}</h1>
      <p class="lead">${t('hero_lead')}</p>
      <div class="row">${joinBtn()}<a class="btn ghost" href="#demos" data-scroll="demos">${t('cta_demo')}</a></div>
      <p class="date">${t('hero_date')}${days ? ` <b>${t('hero_days', { n: days })}</b>` : ''}</p>
    </div>
    <div class="hill">${parade()}</div>
  </section>

  <section class="tally">
    <div class="stands" role="img" aria-label="${t('light_alt')}">
      <canvas id="lights"></canvas>
      <a id="light-spot" class="spot" href="#register" hidden><span>${t('light_you')}</span></a>
    </div>
    <p class="count" id="count" aria-live="polite">${t('count_wait')}</p>
  </section>

  ${shows()}

  <section class="band show s-cr"><div class="wrap">
    <div class="round">${circleText('Coming Up Roses   Coming Up Roses', 2, 'ring-roses')}<img src="assets/roses-rond.webp" alt="" width="720" height="720" loading="lazy"></div>
    <div class="copy"><h2>Coming Up Roses</h2><p class="when">${t('cr_when')}</p>${seeDo('cr')}
      <a class="btn" href="#roses">${t('cr_cta')}</a></div>
  </div></section>

  <section class="band how" id="comment"><div class="wrap">
    <h2>${t('how_title')}</h2>
    <ol>
      <li><h3>${t('how1_t')}</h3><p>${t('how1_d')}</p></li>
      <li><h3>${t('how2_t')}</h3><p>${t('how2_d')}</p>${stores()}</li>
      <li><h3>${t('how3_t')}</h3><p>${t('how3_d')}</p></li>
    </ol>
  </div></section>

  <section class="band fans" id="home-wall" hidden><div class="wrap">
    <h2>${t('wall_home')}</h2>
    <div class="notes" id="home-notes"></div>
    <a class="btn dark" href="#wall">${t('wall_all')}</a>
  </div></section>

  <section class="band faq"><div class="wrap">
    <h2>${t('faq_title')}</h2>
    <div>${[1, 2, 3, 4].map(n => `<details><summary>${t('q' + n)}</summary><p>${t('a' + n)}</p></details>`).join('')}</div>
  </div></section>

  ${ending('end_title', 'end_cta')}`;
}
const ending = (title, cta) => `<section class="band end"><div class="wrap">
  <div class="couple" aria-hidden="true">${guy('costume_coeur_grand')}${guy('mariniere_coeur_grand')}</div>
  <h2>${t(title)}</h2>${joinBtn(cta)}</div></section>`;

// Real total of registrations. No figure is shown until the server answers.
function refreshCount() {
  fetch('/api/participants', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(data => {
    const el = $('count');
    if (!el || typeof data?.count !== 'number') return;
    const n = data.count, left = Lights.total - n;
    const goal = left > 1 ? t('count_goal', { m: left }) : left === 1 ? t('count_goal_one') : t('count_full');
    el.innerHTML = `<b>${t('count_1', { n: n.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-GB') })}</b> ${goal}`;
    Lights.setCount(n);
  }).catch(() => {});
}

// ---------- Sign-up ----------
// Same fields, same checks and same calls to the server as the previous site: only the look has changed.
function roseFor(p) {
  const place = `${p?.zone || ''} ${p?.categorie || ''}`;
  return /circle|kiss|disco|square/i.test(place) ? 'white' : /fosse|floor/i.test(place) ? 'red' : /cat|gradin|stand/i.test(place) ? 'pink' : null;
}
function renderRegister() {
  const field = (name, max) => `<div><label for="reg-${name}">${t('reg_' + name)}</label><input id="reg-${name}" type="text" name="${name}" maxlength="${max}" placeholder="${t(`reg_${name}_ph`)}"></div>`;
  return `<section class="page form-page"><div class="wrap">
    <div class="intro"><h1>${t('reg_title')}</h1><p class="lead">${t('reg_sub')}</p>${guy('mariniere_coeur_poitrine')}</div>
    <form id="reg-form" class="card">
      <label for="reg-name">${t('reg_pseudo')} *</label>
      <input id="reg-name" type="text" name="pseudonyme" required maxlength="40" placeholder="${t('reg_pseudo_ph')}">
      <label for="reg-mail">${t('reg_email')} *</label>
      <input id="reg-mail" type="email" name="email" required maxlength="120" placeholder="${t('reg_email_ph')}">
      <fieldset><legend>${t('reg_placement')}</legend><p class="hint">${t('reg_placement_hint')}</p>
        <div class="grid4">${field('categorie', 20)}${field('zone', 20)}${field('rangee', 10)}${field('siege', 10)}</div></fieldset>
      <label class="check"><input type="checkbox" id="reg-news" name="consent_news"><span>${t('reg_consent')}</span></label>
      <p id="reg-error" class="error" role="alert" hidden></p>
      <button class="btn" type="submit">${t('reg_submit')}</button>
    </form>
  </div></section>`;
}

function handleRegister(form) {
  const err = $('reg-error');
  const fail = key => { err.textContent = t(key); err.hidden = false; };
  const data = {
    pseudonyme: form.pseudonyme.value, email: form.email.value,
    categorie: form.categorie.value, rangee: form.rangee.value, siege: form.siege.value, zone: form.zone.value,
    consent_news: form.consent_news.checked
  };
  if (!data.pseudonyme.trim() || !data.email.trim()) return fail('reg_required');
  const result = addParticipant(data);
  if (!result.success) return fail(result.error === 'duplicate' ? 'reg_duplicate' : 'reg_error');

  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
  // Shared registry so the public counter shows everyone's registrations
  post('/api/participants', { email: result.participant.email, pseudonyme: result.participant.pseudonyme, zone: result.participant.zone });
  // Welcome email (never blocks the registration)
  post('/api/welcome-email', { email: result.participant.email });
  registered = result.participant;
  go('success');
}

function renderSuccess() {
  const rose = roseFor(registered);
  return `<section class="page ok"><div class="wrap">
    <div class="bulb" aria-hidden="true"></div>
    <h1>${t('ok_title', { name: escapeHtml(registered?.pseudonyme) })}</h1>
    <p class="lead">${t('ok_lead')}</p>
    <div class="todo">
      <div class="card"><h2>${t('ok_app')}</h2>${stores()}</div>
      <div class="card rosy">${ttRose(...ROSES[rose || 'pink'])}<div><h2>${t('ok_rose')}</h2>
        <p>${rose ? t('ok_rose_d', { c: t('ro_' + rose) }) : t('ok_rose_any')}</p><a href="#roses">${t('ok_see')}</a></div></div>
    </div></div></section>`;
}

// ---------- Demos ----------
function renderDemo() {
  return `
  <section class="page head"><div class="wrap"><h1>${t('demo_title')}</h1><p class="lead">${t('demo_lead')}</p></div></section>
  ${shows()}
  <section class="band sim"><div class="wrap">
    <h2>${t('sim_title')}</h2><p class="lead">${t('sim_lead')}</p>
    <div id="sim"><button class="btn ghost" type="button" id="sim-open">${t('sim_open')}</button></div>
  </div></section>
  ${ending('demo_end', 'end_cta')}`;
}

// ---------- Coming Up Roses ----------
function rosePick() {
  return `${ttRose(...ROSES[roseChoice])}<div><p class="big">${t('ro_yours', { c: t('ro_' + roseChoice) })}</p><p>${t(`ro_${roseChoice}_d`)}</p></div>`;
}
function renderRoses() {
  const places = [['pink', 'ro_stands'], ['red', 'ro_floor'], ['white', 'ro_close']];
  return `<div class="roses">
  <section class="rose-hero"><div class="round">${circleText('Coming Up Roses   Coming Up Roses', 2, 'ring-page')}<img src="assets/roses-rond.webp" alt="" width="720" height="720"></div></section>
  <section class="wrap rose-intro"><h1>${t('ro_title')}</h1><p class="script">${t('ro_lead')}</p><p class="lead">${t('ro_intro')}</p></section>
  <section class="wrap picker">
    <h2>${t('ro_pick')}</h2>
    <div class="places">${places.map(([c, k]) => `<button type="button" data-rose="${c}" aria-pressed="${c === roseChoice}">${t(k)}</button>`).join('')}</div>
    <div class="answer" id="rose-answer" aria-live="polite">${rosePick()}</div>
  </section>
  <section class="wrap night">
    <div><h2>${t('ro_how')}</h2><ol>${[1, 2, 3].map(n => `<li>${t('ro' + n)}</li>`).join('')}</ol></div>
    <figure><h2>${t('ro_plan')}</h2>
      <a href="assets/coming-up-roses-plan.jpg" target="_blank" rel="noopener"><img src="assets/coming-up-roses-plan.jpg" alt="${t('ro_plan_alt')}" width="1178" height="1122" loading="lazy"><span>${t('ro_zoom')}</span></a></figure>
  </section></div>`;
}

// ---------- Fan wall ----------
function renderWall() {
  return `<section class="page wall"><div class="wrap">
    <div class="intro"><h1>${t('wall_title')}</h1><p class="lead">${t('wall_desc')}</p>
      <form id="wall-form" class="card">
        <label for="wall-name">${t('wall_name')}</label><input id="wall-name" name="pseudonyme" maxlength="40" required>
        <label for="wall-text">${t('wall_message')}</label><textarea id="wall-text" name="message" maxlength="280" rows="4" required></textarea>
        <input id="wall-site" name="website" tabindex="-1" autocomplete="off" class="trap" aria-hidden="true">
        <p class="hint"><span id="wall-left">280</span> / 280</p>
        <button class="btn" type="submit">${t('wall_send')}</button>
        <p id="wall-status" role="status"></p>
      </form></div>
    <div class="notes" id="wall-list"></div>
  </div></section>`;
}
function noteCard(m) {
  const d = new Date(m.created_at);
  const day = isNaN(d) ? '' : d.toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' });
  return `<article class="note-card"><p>${escapeHtml(m.message)}</p><footer><b>${escapeHtml(m.pseudonyme)}</b> ${day}</footer></article>`;
}
const fetchWall = () => fetch('/api/fan-wall').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => d.messages || []);

function loadHomeWall() {
  fetchWall().then(list => {
    // Short messages from fans, not the organisers' own
    const picks = list.filter(m => m.message.length < 260 && !/queen freddie/i.test(m.pseudonyme)).slice(0, 3);
    if (!picks.length || !$('home-notes')) return;
    $('home-notes').innerHTML = picks.map(noteCard).join('');
    $('home-wall').hidden = false;
  }).catch(() => {});
}
function loadWall() {
  const list = $('wall-list'), form = $('wall-form'), status = $('wall-status');
  let empty = true;
  fetchWall().then(msgs => {
    empty = !msgs.length;
    list.innerHTML = empty ? `<p>${t('wall_empty')}</p>` : msgs.map(noteCard).join('');
  }).catch(() => { list.innerHTML = `<p>${t('wall_fail')}</p>`; });
  form.message.addEventListener('input', () => { $('wall-left').textContent = 280 - form.message.value.length; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      const r = await fetch('/api/fan-wall', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pseudonyme: form.pseudonyme.value, message: form.message.value, website: form.website.value }) });
      const data = await r.json();
      if (!r.ok || !data.ok) throw 0;
      form.message.value = ''; $('wall-left').textContent = 280;
      status.textContent = t('wall_sent');
      if (data.message) {
        if (empty) list.innerHTML = '';
        empty = false;
        list.insertAdjacentHTML('afterbegin', noteCard(data.message));
      }
    } catch { status.textContent = t('wall_error'); }
    btn.disabled = false;
  });
}

// ---------- Navigation ----------
const PAGES = {
  home: renderHome, register: renderRegister, success: renderSuccess, demo: renderDemo,
  roses: renderRoses, wall: renderWall, 'admin-login': renderAdminLogin, admin: renderAdmin
};
// Older links keep working
const ALIASES = { info: ['home', 'comment'], projets: ['home', 'demos'], demos: ['home', 'demos'], comment: ['home', 'comment'] };

function go(page) {
  if (location.hash.slice(1) === page) show(page); else location.hash = page;
}
const navigate = go;   // name used by the organiser pages

function show(hash) {
  const [page, anchor] = ALIASES[hash] || [hash];
  let next = PAGES[page] ? page : 'home';
  if (next === 'admin' && !isAdminLoggedIn()) next = 'admin-login';
  if (next === 'success' && !registered) next = 'register';
  const same = next === currentPage && $('app').childElementCount;
  if (!same || !anchor) { currentPage = next; render(); scrollTo({ top: 0, behavior: 'instant' }); }
  if (anchor) $(anchor)?.scrollIntoView();
}

function render() {
  TifoShow.unmount(); TifoShow.pause(); Lights.unmount(); Disco.unmount(); Dance.unmount(); clearInterval(countTimer);
  const app = $('app'), org = currentPage.startsWith('admin');
  app.innerHTML = org ? `<div class="org">${PAGES[currentPage]()}</div>` : PAGES[currentPage]();
  document.body.dataset.page = currentPage;
  document.querySelectorAll('[data-tab]').forEach(a => a.dataset.tab === currentPage ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));

  if (currentPage === 'home') {
    Disco.mount(); Dance.mount(); Lights.mount(); refreshCount(); loadHomeWall();
    countTimer = setInterval(() => { if (!document.hidden) refreshCount(); }, 30000);
  }
  if (currentPage === 'wall') loadWall();
  $('reg-form')?.addEventListener('submit', e => { e.preventDefault(); handleRegister(e.target); });
  $('sim-open')?.addEventListener('click', () => { $('sim').innerHTML = TifoShow.render(); TifoShow.mount(); });
  document.querySelectorAll('[data-rose]').forEach(b => b.addEventListener('click', () => {
    roseChoice = b.dataset.rose;
    document.querySelectorAll('[data-rose]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('rose-answer').innerHTML = rosePick();
  }));
  // Only one demo plays at a time
  const vids = [...document.querySelectorAll('video')];
  vids.forEach(v => v.addEventListener('play', () => vids.forEach(o => o !== v && o.pause())));
  if (org) attachAdmin();
}

function attachAdmin() {
  $('admin-login-form')?.addEventListener('submit', e => {
    e.preventDefault();
    if (adminLogin(e.target.password.value)) return go('admin');
    $('admin-error').textContent = t('admin_wrong');
    $('admin-error').classList.remove('hidden');
  });
  const token = $('camp-token');
  if (token) token.value = sessionStorage.getItem('tt_camp_token') || '';
  document.querySelectorAll('[data-action]').forEach(el => el.addEventListener('click', () => {
    const a = el.dataset.action;
    if (a === 'admin-logout') { adminLogout(); go('home'); }
    else if (a === 'export-csv') { if (!downloadCSV()) alert(t('admin_no_data')); }
    else if (a === 'save-real-link') { setRealTifoLink($('real-tifo-input').value); alert('Lien enregistré'); }
    else if (a === 'send-announce') handleSendAnnounce();
    else handleCampaign(a);
  }));
}

$('lang-toggle').addEventListener('click', () => { setLang(currentLang === 'fr' ? 'en' : 'fr'); render(); });
document.addEventListener('click', e => {
  const s = e.target.closest('[data-scroll]');
  if (s) { e.preventDefault(); $(s.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' }); }
});
addEventListener('hashchange', () => { show(location.hash.slice(1) || 'home'); $('app').focus({ preventScroll: true }); });
setLang(currentLang);
show(location.hash.slice(1) || 'home');
