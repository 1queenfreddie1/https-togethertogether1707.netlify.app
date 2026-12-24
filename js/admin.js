// Espace organisation : tableau de bord et campagne e-mail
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
