/* =============================================
   VISION NOBLE — APPLICATION JS
   100 latrines · 8 mois · 8 personnes
   ============================================= */

// ─── DATA STORE (localStorage) ──────────────────────────

const STORAGE_KEY = 'vision_noble_data';

function getData() {
  try {
    const d = localStorage.getItem(STORAGE_KEY);
    return d ? JSON.parse(d) : getInitialData();
  } catch { return getInitialData(); }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

let autoSaveTimer = null;

function setSaveStatus(message, state = 'saved') {
  const el = document.getElementById('save-status');
  if (!el) return;
  el.textContent = message;
  el.className = `save-status ${state}`;
}

function saveAppState({ silent = false, reason = 'save' } = {}) {
  try {
    saveData(APP);
    if (!silent) {
      setSaveStatus(reason === 'auto' ? 'Sauvegarde auto' : 'Enregistré', 'saved');
    }
  } catch (error) {
    console.error('Erreur de sauvegarde locale', error);
    if (!silent) showToast('La sauvegarde a échoué.');
  }
}

function scheduleAutoSave() {
  clearTimeout(autoSaveTimer);
  setSaveStatus('Sauvegarde…', 'syncing');
  autoSaveTimer = setTimeout(() => {
    saveAppState({ silent: true, reason: 'auto' });
    setSaveStatus('Sauvegarde auto', 'saved');
  }, 700);
}

function validateRequired(value, message) {
  if (!String(value).trim()) {
    showToast(message);
    return false;
  }
  return true;
}

function validatePositiveNumber(value, message) {
  const num = Number.parseInt(value, 10);
  if (Number.isNaN(num) || num < 0) {
    showToast(message);
    return false;
  }
  return true;
}

function getInitialData() {
  return {
    project: {
      name: 'VISION NOBLE',
      startDate: new Date().toISOString().slice(0, 7), // e.g. "2026-06"
      totalLatrines: 100,
      months: 8,
      monthlyTarget: Math.ceil(100 / 8)
    },
    sites: [],
    members: [],
    reports: [],
    // Materials needed per 1 latrine (estimated from construction standards)
    materialsPerLatrine: [
      { name: 'Ciment', unit: 'sacs', qty: 10, category: 'Maçonnerie' },
      { name: 'Sable', unit: 'm³', qty: 0.1, category: 'Maçonnerie' },
      { name: 'Barres de fer N°8', unit: 'barres', qty: 3, category: 'Structure' },
      { name: 'Chevrons', unit: 'pièces', qty: 3, category: 'Structure' },
      { name: 'Feuilles de tôle', unit: 'feuilles', qty: 3, category: 'Toiture' },
      { name: 'Briques 12 pleines', unit: 'briques', qty: 30, category: 'Maçonnerie' },
      { name: 'Briques 12 creux', unit: 'briques', qty: 120, category: 'Maçonnerie' },
      { name: 'Tuyaux PVC 110', unit: 'mètres', qty: 1, category: 'Plomberie' },
      { name: 'Tuyaux PVC 75', unit: 'mètres', qty: 1, category: 'Plomberie' },
      { name: 'Coude PVC 110', unit: 'pièces', qty: 1, category: 'Plomberie' },
      { name: 'Coude PVC 75', unit: 'pièces', qty: 1, category: 'Plomberie' },
      { name: 'Té équerre PVC 75', unit: 'pièces', qty: 1, category: 'Plomberie' },
      { name: 'Fil d\'attache / goudron', unit: 'kg', qty: 1, category: 'Divers' },
      { name: 'Fil de fer', unit: 'kg', qty: 1, category: 'Divers' },
      { name: 'Pointes N°6 et N°10', unit: 'kg', qty: 2, category: 'Divers' },
      { name: 'Porte métallique', unit: 'unité', qty: 1, category: 'Menuiserie' },
      { name: 'Colliers de fixation', unit: 'pièces', qty: 1, category: 'Plomberie' },
      { name: 'Gravier / Bourrettes de gravier', unit: 'kg', qty: 1, category: 'Maçonnerie' },
      { name: 'Sable', unit: 'brouettes', qty: 3, category: 'Maçonnerie' }
    ]
  };
}

let APP = getData();

// ─── HELPERS ──────────────────────────────────────────────

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatMonth(m) {
  if (!m) return '—';
  const [y, mo] = m.split('-');
  const months = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  return `${months[parseInt(mo)-1]} ${y}`;
}

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function getSiteLatrines(siteId) {
  return APP.sites.find(s => s.id === siteId)?.latrines || [];
}

function getSiteProgress(siteId) {
  const latrines = getSiteLatrines(siteId);
  if (!latrines.length) return 0;
  const done = latrines.filter(l => l.status === 'termine').length;
  return Math.round((done / latrines.length) * 100);
}

function getAllLatrines() {
  let all = [];
  APP.sites.forEach(s => {
    (s.latrines || []).forEach(l => {
      all.push({ ...l, siteId: s.id, siteName: s.name });
    });
  });
  return all;
}

function getTotalCompleted() {
  return getAllLatrines().filter(l => l.status === 'termine').length;
}

function getTotalPlanned() {
  let total = 0;
  APP.sites.forEach(s => total += (s.latrines || []).length);
  return total;
}

function showToast(msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3000);
}

function closeModal(id) { document.getElementById(id).style.display = 'none'; }
function openModal(id) { document.getElementById(id).style.display = 'flex'; }

// Close modals on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.style.display = 'none';
  }
});

// ── TAB NAVIGATION ───────────────────────────────────────

function switchTab(tabName, btn) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + tabName).classList.add('active');
  if (btn) btn.classList.add('active');
  renderAll();
}

// ─── HEADER DATE ──────────────────────────────────────────

function updateHeaderDate() {
  const el = document.getElementById('header-date');
  if (el) {
    el.textContent = new Date().toLocaleDateString('fr-FR', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
    });
  }
}

// ─── RENDER ALL ───────────────────────────────────────────

function renderAll() {
  renderDashboard();
  renderSites();
  renderTeam();
  renderMaterials();
  renderPlanning();
  renderReports();
}

// ─── DASHBOARD ────────────────────────────────────────────

function renderDashboard() {
  const completed = getTotalCompleted();
  const total = APP.project.totalLatrines;
  const remaining = total - completed;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const siteCount = APP.sites.length;

  document.getElementById('kpi-total').textContent = `${completed}/${total}`;
  document.getElementById('kpi-percent').textContent = `${percent}%`;
  document.getElementById('kpi-remaining').textContent = remaining;
  document.getElementById('kpi-sites').textContent = siteCount;

  const barWidth = total > 0 ? (percent) : 0;
  document.getElementById('kpi-total-bar').style.width = `${barWidth}%`;
  document.getElementById('kpi-percent-bar').style.width = `${barWidth}%`;
  document.getElementById('kpi-remaining-bar').style.width = `${remaining > 0 ? (remaining/total)*100 : 0}%`;
  document.getElementById('kpi-sites-bar').style.width = '100%';

  // Speed calculation
  const startDate = APP.project.startDate ? new Date(APP.project.startDate + '-01') : new Date();
  const now = new Date();
  const monthsElapsed = Math.max(1, Math.round((now - startDate) / (30.44 * 24 * 60 * 60 * 1000)));
  const speedPerMonth = completed / monthsElapsed;

  document.getElementById('speed-months').textContent = speedPerMonth > 0 ? speedPerMonth.toFixed(1) : '—';
  document.getElementById('target-monthly').textContent = `~${APP.project.monthlyTarget}`;

  if (speedPerMonth > 0) {
    if (speedPerMonth >= APP.project.monthlyTarget) {
      document.getElementById('speed-info').innerHTML = `✅ Rythme excellent ! Vous produisez <strong>${speedPerMonth.toFixed(1)}</strong> latrines/mois.`;
    } else {
      const deficit = APP.project.monthlyTarget - speedPerMonth;
      document.getElementById('speed-info').innerHTML = `⚠️ Vous produisez <strong>${speedPerMonth.toFixed(1)}</strong>/mois, il faut <strong>${APP.project.monthlyTarget}</strong>/mois. +${deficit.toFixed(1)} latrines/mois nécessaires.`;
    }
  } else {
    document.getElementById('speed-info').textContent = 'Commencez à enregistrer les latrines pour voir la vitesse.';
  }

  // Sites breakdown
  const breakdownEl = document.getElementById('dashboard-sites-breakdown');
  if (!APP.sites.length) {
    breakdownEl.innerHTML = '<p style="color:var(--text-muted);font-size:0.82rem;text-align:center;padding:1rem">Aucun site enregistré. Allez dans l\'onglet Sites pour commencer.</p>';
  } else {
    breakdownEl.innerHTML = APP.sites.map(site => {
      const latrines = site.latrines || [];
      const done = latrines.filter(l => l.status === 'termine').length;
      const pct = latrines.length > 0 ? Math.round((done / latrines.length) * 100) : 0;
      const barColor = pct >= 100 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--blue)';
      return `<div class="site-breakdown-item">
        <span class="sb-name">${escapeHtml(site.name)}</span>
        <div class="sb-bar"><div class="sb-bar-fill" style="width:${pct}%;background:${barColor}"></div></div>
        <span class="sb-count">${done}/${latrines.length}</span>
      </div>`;
    }).join('');
  }

  // Recent activity
  const recentEl = document.getElementById('dashboard-recent');
  const reports = [...APP.reports].reverse().slice(0, 8);
  const latrines = getAllLatrines().filter(l => l.status === 'termine').reverse().slice(0, 8);

  const items = [];
  reports.forEach(r => {
    items.push({ date: r.date, text: `Journal: ${r.siteName} — ${r.completed} terminée(s), ${r.inProgress} en cours`, type: 'report' });
  });

  const sorted = items.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

  if (!sorted.length) {
    recentEl.innerHTML = '<p style="color:var(--text-muted);font-size:0.82rem;text-align:center;padding:1rem">Aucune activité enregistrée.</p>';
  } else {
    recentEl.innerHTML = sorted.map(item => `
      <div class="recent-item">
        <span class="recent-dot"></span>
        <span class="recent-date">${formatDate(item.date)}</span>
        <span>${escapeHtml(item.text)}</span>
      </div>`).join('');
  }
}

// ─── SITES ────────────────────────────────────────────────

function renderSites() {
  const container = document.getElementById('sites-list');

  // Update manager select in site modal
  const managerSelect = document.getElementById('site-manager');
  if (managerSelect) {
    managerSelect.innerHTML = '<option value="">— Non assigné —</option>' +
      APP.members.map(m => `<option value="${m.id}">${escapeHtml(m.name)} (${m.role})</option>`).join('');
  }

  if (!APP.sites.length) {
    container.innerHTML = `
      <div style="text-align:center;padding:3rem;color:var(--text-muted)">
        <div style="font-size:3rem;margin-bottom:1rem">📍</div>
        <p>Aucun site enregistré.</p>
        <p style="font-size:0.82rem;margin-top:0.5rem">Cliquez sur "+ Ajouter un site" pour commencer.</p>
      </div>`;
    return;
  }

  container.innerHTML = APP.sites.map(site => {
    const latrines = site.latrines || [];
    const done = latrines.filter(l => l.status === 'termine').length;
    const started = latrines.filter(l => l.status === 'en_cours' || l.status === 'demarre').length;
    const planned = latrines.length - done - started;
    const pct = latrines.length > 0 ? Math.round((done / latrines.length) * 100) : 0;
    const manager = APP.members.find(m => m.id === site.managerId);
    const barColor = pct >= 100 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--blue)';

    const latrineTags = latrines.map(l => {
      const statusLabel = { planifie: 'Planifié', demarre: 'Démarré', en_cours: 'En cours', termine: '✓ Terminé' };
      const statusClass = `latrine-tag-${l.status}`;
      return `<span class="latrine-tag ${statusClass}" onclick="editLatrine('${site.id}','${l.id}')" title="${statusLabel[l.status] || l.status}">${l.number || latrines.indexOf(l) + 1}</span>`;
    }).join('');

    return `
      <div class="site-card">
        <div class="site-card-header">
          <span class="site-card-name">${escapeHtml(site.name)}</span>
          <div class="site-card-actions">
            <button class="btn-sm btn-secondary" onclick="editSite('${site.id}')">✎</button>
            <button class="btn-sm btn-primary" onclick="addLatrineToSite('${site.id}')">+ Latrine</button>
            <button class="btn-sm btn-danger" onclick="deleteSite('${site.id}')">🗑</button>
          </div>
        </div>
        <div class="site-card-meta">
          ${site.address ? `<span>📍 ${escapeHtml(site.address)}</span>` : ''}
          ${manager ? `<span>👤 ${escapeHtml(manager.name)}</span>` : ''}
          ${site.teamId ? `<span>👥 Équipe: ${escapeHtml(APP.members.find(m => m.id === site.teamId)?.name || '—')}</span>` : ''}
          <span>📋 ${latrines.length} latrine(s) prévue(s) — ${done} terminée(s), ${started} en cours</span>
        </div>
        <div class="site-card-progress">
          <div class="site-card-progress-fill" style="width:${pct}%;background:${barColor}"></div>
        </div>
        <div class="site-card-progress-text">
          <span>${pct}% terminé</span>
          <span>${planned > 0 ? planned + ' planifié(es)' : ''}</span>
        </div>
        ${latrines.length ? `
          <div class="site-card-latrines">
            <h4>Latrines (${latrines.length})</h4>
            ${latrineTags}
          </div>` : ''}
      </div>`;
  }).join('');
}

// ─── SITE CRUD ────────────────────────────────────────────

function openSiteModal(siteId) {
  const modal = document.getElementById('modal-site');
  const title = document.getElementById('site-modal-title');

  if (siteId) {
    const site = APP.sites.find(s => s.id === siteId);
    if (!site) return;
    title.textContent = 'Modifier le site';
    document.getElementById('site-id').value = site.id;
    document.getElementById('site-name').value = site.name;
    document.getElementById('site-count').value = site.latrines.length || 1;
    document.getElementById('site-manager').value = site.managerId || '';
    document.getElementById('site-address').value = site.address || '';
    document.getElementById('site-notes').value = site.notes || '';
  } else {
    title.textContent = 'Nouveau Site';
    document.getElementById('site-id').value = '';
    document.getElementById('site-name').value = '';
    document.getElementById('site-count').value = 1;
    document.getElementById('site-manager').value = '';
    document.getElementById('site-address').value = '';
    document.getElementById('site-notes').value = '';
  }

  // Refresh manager select
  const managerSelect = document.getElementById('site-manager');
  managerSelect.innerHTML = '<option value="">— Non assigné —</option>' +
    APP.members.map(m => `<option value="${m.id}">${escapeHtml(m.name)} (${m.role})</option>`).join('');

  openModal('modal-site');
}

function saveSite() {
  const name = document.getElementById('site-name').value.trim();
  if (!validateRequired(name, 'Veuillez entrer un nom de site.')) return;

  const id = document.getElementById('site-id').value;
  const count = document.getElementById('site-count').value;
  if (!validatePositiveNumber(count, 'Le nombre de latrines doit être un entier positif.')) return;

  const safeCount = Math.max(1, parseInt(count, 10) || 1);
  const managerId = document.getElementById('site-manager').value || '';
  const address = document.getElementById('site-address').value.trim();
  const notes = document.getElementById('site-notes').value.trim();

  if (id) {
    // Edit
    const site = APP.sites.find(s => s.id === id);
    if (site) {
      const oldCount = site.latrines.length;
      site.name = name;
      site.managerId = managerId;
      site.address = address;
      site.notes = notes;

      // Adjust latrines if count changed
      if (safeCount > oldCount) {
        for (let i = oldCount; i < safeCount; i++) {
          site.latrines.push({ id: genId(), number: `LAT-${String(site.latrines.length + 1).padStart(3, '0')}`, status: 'planifie', notes: '', endDate: '' });
        }
      } else if (safeCount < oldCount) {
        site.latrines = site.latrines.slice(0, safeCount);
      }
    }
    showToast('Site modifié.');
  } else {
    // New site
    const latrines = [];
    for (let i = 0; i < safeCount; i++) {
      latrines.push({
        id: genId(),
        number: `LAT-${String(getAllLatrines().length + i + 1).padStart(3, '0')}`,
        status: 'planifie',
        notes: '',
        endDate: ''
      });
    }
    APP.sites.push({ id: genId(), name, managerId, address, notes, latrines, createdAt: new Date().toISOString() });
    showToast(`Site "${name}" créé avec ${count} latrine(s).`);
  }

  saveAppState({ reason: 'save' });
  closeModal('modal-site');
  renderAll();
}

function editSite(siteId) { openSiteModal(siteId); }

function deleteSite(siteId) {
  if (!confirm('Supprimer ce site et toutes ses latrines ?')) return;
  APP.sites = APP.sites.filter(s => s.id !== siteId);
  saveAppState({ reason: 'save' });
  renderAll();
  showToast('Site supprimé.');
}

// ─── LATRINE CRUD ─────────────────────────────────────────

function addLatrineToSite(siteId) {
  const site = APP.sites.find(s => s.id === siteId);
  if (!site) return;

  document.getElementById('latrine-site-id').value = siteId;
  document.getElementById('latrine-site-name').value = site.name;
  document.getElementById('latrine-number').value = `LAT-${String(getAllLatrines().length + 1).padStart(3, '0')}`;
  document.getElementById('latrine-status').value = 'planifie';
  document.getElementById('latrine-end-date').value = '';
  document.getElementById('latrine-notes').value = '';

  openModal('modal-latrine');
}

function editLatrine(siteId, latrineId) {
  const site = APP.sites.find(s => s.id === siteId);
  if (!site) return;
  const latrine = site.latrines.find(l => l.id === latrineId);
  if (!latrine) return;

  document.getElementById('latrine-site-id').value = siteId;
  document.getElementById('latrine-site-name').value = site.name;
  document.getElementById('latrine-number').value = latrine.number || '';
  document.getElementById('latrine-status').value = latrine.status;
  document.getElementById('latrine-end-date').value = latrine.endDate || '';
  document.getElementById('latrine-notes').value = latrine.notes || '';

  // Store current latrine id for update
  document.getElementById('latrine-site-id').dataset.latrineId = latrineId;

  openModal('modal-latrine');
}

function saveLatrine() {
  const siteId = document.getElementById('latrine-site-id').value;
  const site = APP.sites.find(s => s.id === siteId);
  if (!site) return;

  const number = document.getElementById('latrine-number').value.trim();
  if (!validateRequired(number, 'Veuillez entrer un numéro de latrine.')) return;

  const status = document.getElementById('latrine-status').value;
  const endDate = document.getElementById('latrine-end-date').value;
  const notes = document.getElementById('latrine-notes').value.trim();

  // Check if editing existing latrine
  const existingLatrineId = document.getElementById('latrine-site-id').dataset.latrineId;
  if (existingLatrineId) {
    const latrine = site.latrines.find(l => l.id === existingLatrineId);
    if (latrine) {
      latrine.number = number;
      latrine.status = status;
      latrine.endDate = endDate;
      latrine.notes = notes;
    }
    delete document.getElementById('latrine-site-id').dataset.latrineId;
  } else {
    site.latrines.push({ id: genId(), number, status, endDate, notes });
  }

  saveAppState({ reason: 'save' });
  closeModal('modal-latrine');
  renderAll();
  showToast('Latrine enregistrée.');
}

// ─── TEAM ─────────────────────────────────────────────────

function renderTeam() {
  const container = document.getElementById('team-list');

  // Update report team select
  const reportTeamSelect = document.getElementById('report-team');
  if (reportTeamSelect) {
    reportTeamSelect.innerHTML = APP.members.map(m => `<option value="${m.id}">${escapeHtml(m.name)} (${m.role})</option>`).join('');
  }

  if (!APP.members.length) {
    container.innerHTML = `
      <div style="text-align:center;padding:3rem;color:var(--text-muted)">
        <div style="font-size:3rem;margin-bottom:1rem">👥</div>
        <p>Aucun membre dans l'équipe.</p>
        <p style="font-size:0.82rem;margin-top:0.5rem">Ajoutez vos 8 travailleurs.</p>
      </div>`;
    return;
  }

  container.innerHTML = APP.members.map(m => `
    <div class="member-card">
      <div class="member-avatar">${getInitials(m.name)}</div>
      <div class="member-info">
        <div class="member-name">${escapeHtml(m.name)}</div>
        <div class="member-role">${escapeHtml(m.role)}</div>
        ${m.phone ? `<div class="member-phone">📞 ${escapeHtml(m.phone)}</div>` : ''}
        ${m.notes ? `<div class="member-notes">${escapeHtml(m.notes)}</div>` : ''}
        <div class="member-actions">
          <button class="btn-sm btn-secondary" onclick="editMember('${m.id}')">✎ Modifier</button>
          <button class="btn-sm btn-danger" onclick="deleteMember('${m.id}')">🗑</button>
        </div>
      </div>
    </div>`).join('');
}

// ─── MEMBER CRUD ──────────────────────────────────────────

function openMemberModal(memberId) {
  const title = document.getElementById('member-modal-title');

  if (memberId) {
    const m = APP.members.find(x => x.id === memberId);
    if (!m) return;
    title.textContent = 'Modifier le membre';
    document.getElementById('member-id').value = m.id;
    document.getElementById('member-name').value = m.name;
    document.getElementById('member-role').value = m.role;
    document.getElementById('member-phone').value = m.phone || '';
    document.getElementById('member-notes').value = m.notes || '';
  } else {
    title.textContent = 'Nouveau Membre';
    document.getElementById('member-id').value = '';
    document.getElementById('member-name').value = '';
    document.getElementById('member-role').value = 'Ouvrier';
    document.getElementById('member-phone').value = '';
    document.getElementById('member-notes').value = '';
  }

  openModal('modal-member');
}

function saveMember() {
  const name = document.getElementById('member-name').value.trim();
  if (!validateRequired(name, 'Veuillez entrer un nom.')) return;

  const id = document.getElementById('member-id').value;
  const role = document.getElementById('member-role').value;
  const phone = document.getElementById('member-phone').value.trim();
  const notes = document.getElementById('member-notes').value.trim();

  if (id) {
    const m = APP.members.find(x => x.id === id);
    if (m) { m.name = name; m.role = role; m.phone = phone; m.notes = notes; }
    showToast('Membre modifié.');
  } else {
    APP.members.push({ id: genId(), name, role, phone, notes, createdAt: new Date().toISOString() });
    showToast(`${name} ajouté à l'équipe.`);
  }

  saveAppState({ reason: 'save' });
  closeModal('modal-member');
  renderAll();
}

function editMember(memberId) { openMemberModal(memberId); }

function deleteMember(memberId) {
  if (!confirm('Supprimer ce membre ?')) return;
  APP.members = APP.members.filter(m => m.id !== memberId);
  saveAppState({ reason: 'save' });
  renderAll();
  showToast('Membre supprimé.');
}

// ─── MATERIALS ────────────────────────────────────────────

function renderMaterials() {
  const table = document.getElementById('materials-table');
  const calcCount = parseInt(document.getElementById('mat-calc-count')?.value) || 1;

  const categories = {};
  APP.materialsPerLatrine.forEach(mat => {
    if (!categories[mat.category]) categories[mat.category] = [];
    categories[mat.category].push(mat);
  });

  let html = `
    <thead>
      <tr>
        <th>Catégorie</th>
        <th>Matériau</th>
        <th>Pour 1 latrine</th>
        <th>Pour ${calcCount} latrines</th>
      </tr>
    </thead>
    <tbody>`;

  Object.entries(categories).forEach(([cat, mats]) => {
    html += `<tr><td colspan="4" style="background:var(--bg-input);font-weight:500;color:var(--blue);font-size:0.78rem;text-transform:uppercase;letter-spacing:0.5px">${cat}</td></tr>`;
    mats.forEach(mat => {
      const total = mat.qty * calcCount;
      html += `<tr>
        <td></td>
        <td>${escapeHtml(mat.name)}</td>
        <td>${mat.qty} <span class="mat-unit">${mat.unit}</span></td>
        <td class="mat-total">${formatNumber(total)} <span class="mat-unit">${mat.unit}</span></td>
      </tr>`;
    });
  });

  html += '</tbody>';
  table.innerHTML = html;

  updateMaterialCalculation();
}

function updateMaterialCalculation() {
  const calcCount = parseInt(document.getElementById('mat-calc-count')?.value) || 1;
  const totalItems = APP.materialsPerLatrine.length;
  const totalQty = APP.materialsPerLatrine.reduce((sum, m) => sum + (m.qty * calcCount), 0);
  const el = document.getElementById('mat-calc-total');
  if (el) el.textContent = `${calcCount} latrine(s) — ${totalItems} types de matériaux`;
}

function formatNumber(n) {
  if (n === Math.floor(n)) return n.toLocaleString('fr-FR');
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
}

// ─── PLANNING ─────────────────────────────────────────────

function renderPlanning() {
  const container = document.getElementById('planning-view');
  const startInput = document.getElementById('planning-start');

  const startMonth = startInput.value || APP.project.startDate || new Date().toISOString().slice(0, 7);

  const startDate = new Date(startMonth + '-01');
  const allLatrines = getAllLatrines();
  const completed = allLatrines.filter(l => l.status === 'termine');
  const started = allLatrines.filter(l => l.status === 'en_cours' || l.status === 'demarre');

  const monthNames = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const targetPerMonth = Math.ceil(APP.project.totalLatrines / APP.project.months);

  let html = '';
  for (let i = 0; i < APP.project.months; i++) {
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + i);
    const monthKey = d.toISOString().slice(0, 7);
    const monthName = monthNames[d.getMonth()];
    const year = d.getFullYear();

    // Latrines completed in this month
    const monthCompleted = completed.filter(l => {
      if (!l.endDate) return false;
      return l.endDate.startsWith(monthKey);
    }).length;

    // Latrines started in this month
    const monthStarted = started.length; // simplified: any started latrine

    const pct = APP.project.totalLatrines > 0 ? Math.round((completed.length / APP.project.totalLatrines) * 100) : 0;
    const isPast = d < new Date();
    const isCurrent = d.getMonth() === new Date().getMonth() && d.getFullYear() === new Date().getFullYear();

    let barColor = 'var(--border)';
    let barWidth = '0%';

    if (i === 0) {
      barWidth = `${Math.min(100, (completed.length / APP.project.totalLatrines) * 100)}%`;
      barColor = completed.length > 0 ? 'var(--green)' : 'var(--blue)';
    } else {
      barWidth = `${Math.min(100, (completed.length / APP.project.totalLatrines) * 100)}%`;
      barColor = completed.length >= targetPerMonth * (i + 1) ? 'var(--green)' : 'var(--amber)';
    }

    const monthStatus = completed.length >= targetPerMonth * (i + 1) ? '✅ Objectif atteint' :
      completed.length > 0 ? `🔶 ${completed.length} terminée(s)` : '⏳ Non démarré';

    html += `
      <div class="planning-month" style="${isCurrent ? 'border-color:var(--blue);' : ''} ${isPast ? 'opacity:0.85' : ''}">
        <div class="planning-month-name">${monthName} ${year}</div>
        <div class="planning-month-bar">
          <div class="planning-month-fill" style="width:${barWidth};background:${barColor}"></div>
        </div>
        <div class="planning-month-info">
          <div>Objectif: ${targetPerMonth} latrines</div>
          <div>${monthStatus}</div>
          <div>${isCurrent ? '📍 Mois en cours' : ''}</div>
        </div>
      </div>`;
  }

  container.innerHTML = html;
}

// ─── REPORTS ─────────────────────────────────────────────

const WEATHER_MAP={ensoleille:'☀️ Ensoleillé',nuageux:'⛅ Nuageux',pluvieux:'🌧 Pluvieux',orageux:'⛈ Orageux',venteux:'💨 Venteux',chaud:'🌡 Très chaud'};

function renderReports() {
  const container = document.getElementById('reports-list');
  const siteSelect = document.getElementById('report-site');
  if (siteSelect) {
    siteSelect.innerHTML = APP.sites.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
  }

  if (!APP.reports.length) {
    container.innerHTML = `
      <div style="text-align:center;padding:3rem;color:var(--text-muted)">
        <div style="font-size:3rem;margin-bottom:1rem">📋</div>
        <p>Aucune entrée dans le journal de chantier.</p>
        <p style="font-size:0.82rem;margin-top:0.5rem">Créez votre première entrée journalière.</p>
      </div>`;
    return;
  }

  const sorted = [...APP.reports].sort((a, b) => new Date(b.date) - new Date(a.date));

  container.innerHTML = sorted.map(r => {
    const wfTotal=(r.wfMasons||0)+(r.wfCarpenters||0)+(r.wfPlumbers||0)+(r.wfLaborers||0)+(r.wfOther||0);
    const weatherIcon=r.weather?WEATHER_MAP[r.weather]||r.weather:'';
    return `
    <div class="report-card journal-card">
      <div class="report-header">
        <div>
          <span class="report-date">${weatherIcon ? weatherIcon+' ' : ''}${formatDate(r.date)}</span>
          <span class="report-site-name"> — ${escapeHtml(r.siteName)}</span>
        </div>
        <button class="btn-sm btn-danger" onclick="deleteReport('${r.id}')">🗑</button>
      </div>
      <div class="report-stats">
        <span style="color:var(--green)">✅ ${r.completed} terminée(s)</span>
        <span style="color:var(--amber)">🔨 ${r.inProgress} en cours</span>
        <span>👥 ${r.teamNames?.length || 0} présent(s)</span>
        ${wfTotal>0?`<span>👷 ${wfTotal} ouvrier(s)</span>`:''}
      </div>
      ${r.materialsDelivered ? `<div class="report-section"><h4>📦 Matériaux livrés</h4><p>${escapeHtml(r.materialsDelivered)}</p></div>` : ''}
      ${r.materials ? `<div class="report-section"><h4>🔧 Matériaux utilisés</h4><p>${escapeHtml(r.materials)}</p></div>` : ''}
      ${r.tasks ? `<div class="report-section"><h4>🔨 Tâches effectuées</h4><p>${escapeHtml(r.tasks)}</p></div>` : ''}
      ${r.issues ? `<div class="report-section"><h4>⚠️ Incidents / anomalies</h4><p>${escapeHtml(r.issues)}</p></div>` : ''}
      ${r.inspections ? `<div class="report-section"><h4>🔍 Visites de contrôle</h4><p>${escapeHtml(r.inspections)}</p></div>` : ''}
      ${r.notes ? `<div class="report-section"><h4>📝 Notes</h4><p>${escapeHtml(r.notes)}</p></div>` : ''}
    </div>`}).join('');
}

function openReportModal() {
  document.getElementById('report-date').value = new Date().toISOString().slice(0, 10);
  document.getElementById('report-weather').value = 'ensoleille';
  document.getElementById('report-completed').value = 0;
  document.getElementById('report-inprogress').value = 0;
  document.getElementById('report-wf-masons').value = 0;
  document.getElementById('report-wf-carpenters').value = 0;
  document.getElementById('report-wf-plumbers').value = 0;
  document.getElementById('report-wf-laborers').value = 0;
  document.getElementById('report-wf-other').value = 0;
  document.getElementById('report-materials-delivered').value = '';
  document.getElementById('report-materials').value = '';
  document.getElementById('report-tasks').value = '';
  document.getElementById('report-issues').value = '';
  document.getElementById('report-inspections').value = '';
  document.getElementById('report-notes').value = '';

  const teamSelect = document.getElementById('report-team');
  Array.from(teamSelect.options).forEach(o => o.selected = false);

  openModal('modal-report');
}

function saveReport() {
  const date = document.getElementById('report-date').value;
  if (!validateRequired(date, 'Veuillez choisir une date.')) return;

  const siteId = document.getElementById('report-site').value;
  const site = APP.sites.find(s => s.id === siteId);
  if (!site) { showToast('Veuillez choisir un site.'); return; }

  const weather = document.getElementById('report-weather').value;
  const completed = parseInt(document.getElementById('report-completed').value, 10) || 0;
  const inProgress = parseInt(document.getElementById('report-inprogress').value, 10) || 0;
  if (!validatePositiveNumber(completed, 'Le nombre de latrines terminées doit être un entier positif.')) return;
  if (!validatePositiveNumber(inProgress, 'Le nombre de latrines en cours doit être un entier positif.')) return;
  const wfMasons = parseInt(document.getElementById('report-wf-masons').value) || 0;
  const wfCarpenters = parseInt(document.getElementById('report-wf-carpenters').value) || 0;
  const wfPlumbers = parseInt(document.getElementById('report-wf-plumbers').value) || 0;
  const wfLaborers = parseInt(document.getElementById('report-wf-laborers').value) || 0;
  const wfOther = parseInt(document.getElementById('report-wf-other').value) || 0;
  const materialsDelivered = document.getElementById('report-materials-delivered').value.trim();
  const materials = document.getElementById('report-materials').value.trim();
  const tasks = document.getElementById('report-tasks').value.trim();
  const issues = document.getElementById('report-issues').value.trim();
  const inspections = document.getElementById('report-inspections').value.trim();
  const notes = document.getElementById('report-notes').value.trim();

  const teamSelect = document.getElementById('report-team');
  const teamNames = Array.from(teamSelect.selectedOptions).map(o => o.textContent);

  APP.reports.push({
    id: genId(), date, weather,
    siteId, siteName: site.name,
    completed, inProgress, teamNames,
    wfMasons, wfCarpenters, wfPlumbers, wfLaborers, wfOther,
    materialsDelivered, materials, tasks, issues, inspections, notes,
    createdAt: new Date().toISOString()
  });

  saveAppState({ reason: 'save' });
  closeModal('modal-report');
  renderAll();
  showToast(`Entrée du ${formatDate(date)} enregistrée.`);
}

function deleteReport(reportId) {
  if (!confirm('Supprimer cette entrée du journal de chantier ?')) return;
  APP.reports = APP.reports.filter(r => r.id !== reportId);
  saveAppState({ reason: 'save' });
  renderAll();
  showToast('Entrée supprimée.');
}

// ─── EXPORT ──────────────────────────────────────────────

function exportData() {
  const dataStr = JSON.stringify(APP, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vision_noble_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Données exportées !');
}

// ─── INIT ─────────────────────────────────────────────────

function init() {
  setSaveStatus('Sauvegarde locale', 'saved');
  updateHeaderDate();
  setInterval(updateHeaderDate, 60000);

  // Set planning start from project
  const planningStart = document.getElementById('planning-start');
  if (planningStart && APP.project.startDate) {
    planningStart.value = APP.project.startDate;
  }

  renderAll();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}

window.addEventListener('beforeunload', () => saveAppState({ silent: true, reason: 'auto' }));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveAppState({ silent: true, reason: 'auto' });
  }
});

document.addEventListener('DOMContentLoaded', init);
