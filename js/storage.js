// Persistent storage using localStorage
// NOTE: This is client-side only. For multi-device production use, connect to Supabase or similar free BaaS.
// Data stays on the user's device / browser. For shared admin view across devices, migrate to a real database.

const STORAGE_KEY = 'tt_participants_v1';
const ADMIN_KEY = 'tt_admin_session';
const REAL_TIFO_KEY = 'tt_real_tifo_link';
const ZONES_KEY = 'tt_zones_config';

// Default zones from the project map
const DEFAULT_ZONES = {
  CIRCLE: { color: '#7c3aed', label: 'CIRCLE', desc: 'Violet' },
  KISS: { color: '#6b7280', label: 'KISS', desc: 'Gris / Neutre' },
  DISCO: { color: '#2dd4bf', label: 'DISCO', desc: 'Turquoise' },
  SQUARE: { color: '#ef4444', label: 'SQUARE', desc: 'Rouge' }
};

function getParticipants() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveParticipants(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function addParticipant(data) {
  const list = getParticipants();
  const emailLower = data.email.trim().toLowerCase();
  
  // Prevent duplicates
  if (list.some(p => p.email.toLowerCase() === emailLower)) {
    return { success: false, error: 'duplicate' };
  }
  
  const participant = {
    id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2),
    pseudonyme: data.pseudonyme.trim(),
    email: data.email.trim().toLowerCase(),
    categorie: (data.categorie || '').trim(),
    rangee: (data.rangee || '').trim(),
    siege: (data.siege || '').trim(),
    zone: (data.zone || '').trim(),
    consent_news: !!data.consent_news,
    created_at: new Date().toISOString()
  };
  
  list.push(participant);
  saveParticipants(list);
  return { success: true, participant };
}

function getParticipantCount() {
  return getParticipants().length;
}

function exportCSV() {
  const list = getParticipants();
  if (list.length === 0) return null;
  
  const headers = ['id', 'pseudonyme', 'email', 'categorie', 'rangee', 'siege', 'zone', 'consent_news', 'created_at'];
  const rows = list.map(p => 
    headers.map(h => {
      const val = p[h] ?? '';
      // Escape CSV
      if (typeof val === 'string' && (val.includes(',') || val.includes('"') || val.includes('\n'))) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    }).join(',')
  );
  
  return [headers.join(','), ...rows].join('\n');
}

function downloadCSV() {
  const csv = exportCSV();
  if (!csv) return false;
  
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `together-together-participants-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

// Admin session (simple, client-side only — for production use real auth)
function isAdminLoggedIn() {
  return sessionStorage.getItem(ADMIN_KEY) === 'true';
}

function adminLogin(password) {
  // Default password for first version. CHANGE THIS and use real auth in production!
  // For a free secure version later: use Supabase Auth or similar.
  const ADMIN_PASSWORD = 'together2027'; // ← Change this before sharing publicly
  if (password === ADMIN_PASSWORD) {
    sessionStorage.setItem(ADMIN_KEY, 'true');
    return true;
  }
  return false;
}

function adminLogout() {
  sessionStorage.removeItem(ADMIN_KEY);
}

// Real tifo link
function getRealTifoLink() {
  return localStorage.getItem(REAL_TIFO_KEY) || '';
}

function setRealTifoLink(link) {
  localStorage.setItem(REAL_TIFO_KEY, link.trim());
}

// Zones config
function getZones() {
  try {
    const raw = localStorage.getItem(ZONES_KEY);
    return raw ? JSON.parse(raw) : { ...DEFAULT_ZONES };
  } catch {
    return { ...DEFAULT_ZONES };
  }
}

function setZones(zones) {
  localStorage.setItem(ZONES_KEY, JSON.stringify(zones));
}

// Consenting emails (for announcement)
function getConsentingEmails() {
  return getParticipants()
    .filter(p => p.consent_news)
    .map(p => p.email);
}
