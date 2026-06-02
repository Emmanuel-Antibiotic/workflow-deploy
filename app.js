'use strict';

// ── STORAGE ──────────────────────────────────────────────────────
const DB = {
  get(key) { try { return JSON.parse(localStorage.getItem('sf_' + key)); } catch { return null; } },
  set(key, val) { try { localStorage.setItem('sf_' + key, JSON.stringify(val)); } catch {} },
  remove(key) { localStorage.removeItem('sf_' + key); }
};

// ── STATE ─────────────────────────────────────────────────────────
const State = {
  tasks: DB.get('tasks') || [],
  theme: DB.get('theme') || 'dark',
  sidebarCollapsed: DB.get('sidebarCollapsed') || false,
  lastTaskId: DB.get('lastTaskId') || null,
  notifications: DB.get('notifications') || [],
  settings: DB.get('settings') || { name: 'Your Name', email: 'you@example.com', currency: '₦', notifDeadline: true, notifPayment: true, notifInactive: true },

  save() { DB.set('tasks', this.tasks); DB.set('lastTaskId', this.lastTaskId); DB.set('notifications', this.notifications); DB.set('settings', this.settings); },
  getTask(id) { return this.tasks.find(t => t.id === id); },

  addTask(task) {
    task.id = 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2,6);
    task.createdAt = new Date().toISOString();
    task.updatedAt = new Date().toISOString();
    this.tasks.unshift(task); this.lastTaskId = task.id; this.save(); return task;
  },

  updateTask(id, updates) {
    const idx = this.tasks.findIndex(t => t.id === id);
    if (idx === -1) return null;
    this.tasks[idx] = { ...this.tasks[idx], ...updates, updatedAt: new Date().toISOString() };
    this.lastTaskId = id; this.save(); return this.tasks[idx];
  },

  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    if (this.lastTaskId === id) this.lastTaskId = this.tasks[0]?.id || null;
    this.save();
  },

  taskProgress(task) {
    if (!task.milestones || !task.milestones.length) {
      if (task.stage === 'Completed') return 100;
      if (task.stage === 'Review') return 75;
      if (task.stage === 'In Progress') return 40;
      return 0;
    }
    return Math.round((task.milestones.filter(m => m.done).length / task.milestones.length) * 100);
  },

  get stats() {
    return {
      total: this.tasks.length,
      completed: this.tasks.filter(t => t.stage === 'Completed').length,
      pending: this.tasks.filter(t => t.stage !== 'Completed').length,
      projects: [...new Set(this.tasks.map(t => t.category))].length,
      service: this.tasks.filter(t => t.category === 'Services'),
      personal: this.tasks.filter(t => t.category === 'Personal'),
      family: this.tasks.filter(t => t.category === 'Family')
    };
  },

  totalEarnings() { return this.tasks.filter(t => t.category === 'Services').reduce((s, t) => s + (t.payment?.total || 0), 0); },
  totalPaid() { return this.tasks.filter(t => t.category === 'Services').reduce((s, t) => s + (t.payment?.paid || 0), 0); }
};

// ── UTILS ─────────────────────────────────────────────────────────
const Utils = {
  fmt(date) {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  },
  timeAgo(date) {
    if (!date) return '';
    const sec = Math.floor((Date.now() - new Date(date)) / 1000);
    if (sec < 60) return 'just now';
    if (sec < 3600) return Math.floor(sec/60) + 'm ago';
    if (sec < 86400) return Math.floor(sec/3600) + 'h ago';
    if (sec < 604800) return Math.floor(sec/86400) + 'd ago';
    return Utils.fmt(date);
  },
  deadlineStatus(deadline) {
    if (!deadline) return null;
    const days = Math.floor((new Date(deadline) - Date.now()) / 86400000);
    if (days < 0) return { label: 'Overdue', cls: 'overdue' };
    if (days === 0) return { label: 'Today', cls: 'soon' };
    if (days <= 3) return { label: days + 'd left', cls: 'soon' };
    return { label: days + 'd left', cls: 'ok' };
  },
  esc(str) { return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); },
  cur(amount) { return (State.settings.currency || '₦') + Number(amount || 0).toLocaleString(); },
  stageClass(stage) { return { 'In Progress':'badge-progress', 'Review':'badge-review', 'Completed':'badge-done', 'Not Started':'badge-notstarted' }[stage] || 'badge-notstarted'; },
  catClass(cat) { return { 'Services':'chip-service', 'Personal':'chip-personal', 'Family':'chip-family' }[cat] || 'chip-service'; }
};

// ── SEED DATA (disabled — app starts empty) ────────────────────
function seedData() {
  // No demo data — app starts clean
}

// ── DOM HELPERS ───────────────────────────────────────────────────
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function toast(msg, type = 'info') {
  const c = $('.toast-container');
  const t = Object.assign(document.createElement('div'), { className: 'toast ' + type, textContent: msg });
  c.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(40px)'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ── THEME ─────────────────────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = $('#theme-toggle');
  if (!btn) return;
  btn.innerHTML = theme === 'dark'
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
}

window.toggleTheme = function() {
  State.theme = State.theme === 'dark' ? 'light' : 'dark';
  DB.set('theme', State.theme);
  applyTheme(State.theme);
};

// ── NAVIGATION ────────────────────────────────────────────────────
let currentPage = 'dashboard';

window.navigate = function(page) {
  currentPage = page;
  $$('.page').forEach(p => p.classList.remove('active'));
  $$('.nav-item').forEach(n => n.classList.remove('active'));
  const pageEl = $('#page-' + page);
  if (pageEl) pageEl.classList.add('active');
  const navEl = $(`.nav-item[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');
  ({ dashboard: renderDashboard, services: () => renderTaskPage('Services'), personal: () => renderTaskPage('Personal'), family: () => renderTaskPage('Family'), payments: renderPaymentsPage, files: renderFilesPage, settings: renderSettingsPage })[page]?.();
  closeMobileSidebar();
};

function closeMobileSidebar() {
  if (window.innerWidth <= 768) {
    $('.sidebar').classList.remove('mobile-open');
    $('.mobile-overlay').classList.remove('show');
  }
}

// ── SIDEBAR ───────────────────────────────────────────────────────
function initSidebar() {
  if (State.sidebarCollapsed) $('.sidebar').classList.add('collapsed');
  $('#sidebar-toggle').addEventListener('click', () => {
    $('.sidebar').classList.toggle('collapsed');
    State.sidebarCollapsed = $('.sidebar').classList.contains('collapsed');
    DB.set('sidebarCollapsed', State.sidebarCollapsed);
  });
  $$('.nav-item').forEach(item => item.addEventListener('click', () => navigate(item.dataset.page)));
}

// ── SEARCH ────────────────────────────────────────────────────────
function initSearch() {
  function doSearch(query, resultsEl) {
    if (!resultsEl) return;
    if (!query || query.length < 2) { resultsEl.classList.remove('open'); return; }
    const matches = State.tasks.filter(t => t.title.toLowerCase().includes(query.toLowerCase()) || (t.description||'').toLowerCase().includes(query.toLowerCase()) || t.category.toLowerCase().includes(query.toLowerCase())).slice(0, 6);
    resultsEl.innerHTML = matches.length
      ? matches.map(t => `<div class="search-result-item" onclick="openTask('${t.id}')"><div class="search-result-icon" style="background:var(--accent-soft);color:var(--accent)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/></svg></div><div class="search-result-info"><div class="search-result-title">${Utils.esc(t.title)}</div><div class="search-result-sub">${t.category} · ${t.stage}</div></div></div>`).join('')
      : `<div class="search-result-item"><div class="search-result-info"><div class="search-result-title">No results found</div></div></div>`;
    resultsEl.classList.add('open');
  }

  [['#main-search', '#search-results'], ['#hero-search-input', '#hero-search-results']].forEach(([inp, res]) => {
    const i = $(inp), r = $(res);
    if (i && r) {
      i.addEventListener('input', e => doSearch(e.target.value, r));
      i.addEventListener('blur', () => setTimeout(() => r.classList.remove('open'), 200));
    }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.topbar-search') && !e.target.closest('.hero-search')) $$('.search-results').forEach(r => r.classList.remove('open')); });
}

// ── NOTIFICATIONS ─────────────────────────────────────────────────
function renderNotifications() {
  const list = $('#notif-list');
  if (!list) return;
  const icons = { warn: '⚠️', info: '💬', success: '✅' };
  if (!State.notifications.length) { list.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🔔</div><p>No notifications</p></div>`; return; }
  list.innerHTML = State.notifications.map(n => `
    <div class="notif-item" onclick="openTask('${n.taskId}')">
      <div class="notif-item-icon ${n.type || 'info'}">${icons[n.type] || '💬'}</div>
      <div class="notif-item-body">
        <div class="notif-item-title">${Utils.esc(n.title)}</div>
        <div class="notif-item-desc">${Utils.esc(n.desc)}</div>
        <div class="notif-item-time">${Utils.timeAgo(n.time)}</div>
      </div>
    </div>`).join('');
  const dot = $('.notif-dot');
  if (dot) dot.style.display = State.notifications.length ? 'block' : 'none';
}

// ── DASHBOARD ─────────────────────────────────────────────────────
function renderDashboard() {
  const s = State.stats;
  const greetEl = $('.dashboard-greeting');
  if (greetEl) {
    const h = new Date().getHours();
    const greet = h < 12 ? 'Good morning,' : h < 17 ? 'Good afternoon,' : 'Good evening,';
    const name = State.settings.name && State.settings.name !== 'Your Name'
      ? State.settings.name.split(' ')[0] + '.'
      : '';
    greetEl.innerHTML = name
      ? `${greet} <span>${name}</span>`
      : `<span>${greet}</span>`;
  }
  const dateEl = $('.dashboard-sub');
  if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  const set = (id, val) => { const el = $('#' + id); if (el) el.textContent = val; };
  set('stat-total', s.total); set('stat-done', s.completed); set('stat-pending', s.pending); set('stat-projects', s.projects);
  set('cat-service-count', s.service.length + ' task' + (s.service.length !== 1 ? 's' : ''));
  set('cat-personal-count', s.personal.length + ' task' + (s.personal.length !== 1 ? 's' : ''));
  set('cat-family-count', s.family.length + ' task' + (s.family.length !== 1 ? 's' : ''));

  const avg = tasks => tasks.length ? Math.round(tasks.reduce((s, t) => s + State.taskProgress(t), 0) / tasks.length) : 0;
  [['cat-service', s.service], ['cat-personal', s.personal], ['cat-family', s.family]].forEach(([id, tasks]) => {
    const pct = avg(tasks);
    const bar = $('#' + id + '-bar'), lbl = $('#' + id + '-pct');
    if (bar) bar.style.width = pct + '%';
    if (lbl) lbl.textContent = pct + '%';
  });

  const recentList = $('#recent-tasks-list');
  if (recentList) {
    const recent = [...State.tasks].sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 4);
    recentList.innerHTML = recent.length
      ? recent.map(taskCardHTML).join('')
      : `<div class="empty-state" style="grid-column:1/-1;padding:32px 20px">
          <div class="empty-state-icon">✦</div>
          <h3>Welcome to SoloFlow</h3>
          <p>Your workspace is ready. Create your first task to get started.</p>
          <button class="btn btn-primary" onclick="openNewTaskModal()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" width="15" height="15"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Create First Task
          </button>
        </div>`;
  }

  const banner = $('#resume-banner');
  if (banner) {
    const last = State.lastTaskId ? State.getTask(State.lastTaskId) : null;
    if (last) {
      banner.style.display = 'flex';
      const t = $('#resume-title'), sub = $('#resume-sub');
      if (t) t.textContent = last.title;
      if (sub) sub.textContent = last.category + ' · ' + last.stage + ' · Updated ' + Utils.timeAgo(last.updatedAt);
      banner.onclick = () => openTask(last.id);
    } else {
      banner.style.display = 'none';
    }
  }
}

function taskCardHTML(t) {
  const pct = State.taskProgress(t);
  const ds = Utils.deadlineStatus(t.deadline);
  const calSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="11" height="11"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
  return `<div class="task-card" onclick="openTask('${t.id}')">
    <div class="task-card-top"><div class="task-card-title">${Utils.esc(t.title)}</div><span class="task-stage-badge ${Utils.stageClass(t.stage)}">${t.stage}</span></div>
    <div class="task-card-meta"><span class="task-cat-chip ${Utils.catClass(t.category)}">${t.category}</span><span>·</span><span>${Utils.timeAgo(t.updatedAt)}</span>${ds ? `<span class="deadline-badge ${ds.cls}">${calSvg}${ds.label}</span>` : ''}</div>
    <div class="progress-wrap"><div class="progress-info"><span>${t.milestones?.length ? t.milestones.filter(m=>m.done).length+'/'+t.milestones.length+' milestones' : t.stage}</span><span>${pct}%</span></div><div class="progress-bar"><div class="progress-fill ${t.category==='Personal'?'cool':t.category==='Family'?'warm':''}" style="width:${pct}%"></div></div></div>
  </div>`;
}

// ── TASK PAGES ────────────────────────────────────────────────────
function renderTaskPage(category) {
  const container = $('#page-' + category.toLowerCase());
  if (!container) return;
  const tasks = State.tasks.filter(t => t.category === category);
  const emoji = { Services: '💼', Personal: '✨', Family: '👨‍👩‍👧' }[category] || '';
  container.innerHTML = `
    <div class="page-title-bar">
      <div><div class="page-title">${emoji} ${category}</div><div class="page-subtitle">${tasks.length} task${tasks.length!==1?'s':''} · ${tasks.filter(t=>t.stage==='Completed').length} completed</div></div>
      <button class="btn btn-primary" onclick="openNewTaskModal('${category}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> New Task</button>
    </div>
    <div class="filter-tabs" id="ftabs-${category}">
      ${[['all','All'],['In Progress','In Progress'],['Not Started','Not Started'],['Review','Review'],['Completed','Completed']].map(([f, label]) => {
        const cnt = f === 'all' ? tasks.length : tasks.filter(t=>t.stage===f).length;
        return `<button class="filter-tab${f==='all'?' active':''}" onclick="filterTasks('${category}','${f}',this)">${label} (${cnt})</button>`;
      }).join('')}
    </div>
    <div class="task-list" id="tlist-${category}">
      ${tasks.length ? tasks.map(taskListItemHTML).join('') : emptyState(emoji + ' No ' + category + ' tasks yet', 'openNewTaskModal("' + category + '")')}
    </div>`;
}

function taskListItemHTML(t) {
  const pct = State.taskProgress(t);
  const ds = Utils.deadlineStatus(t.deadline);
  return `<div class="task-list-item" onclick="openTask('${t.id}')">
    <div class="task-list-left">
      <div class="task-list-title">${Utils.esc(t.title)}</div>
      <div class="task-list-meta"><span>${Utils.timeAgo(t.updatedAt)}</span>${t.milestones?.length?`<span>·</span><span>${t.milestones.filter(m=>m.done).length}/${t.milestones.length} milestones</span>`:''} ${ds?`<span class="deadline-badge ${ds.cls}">${ds.label}</span>`:''}</div>
    </div>
    <div class="task-list-right">
      <div class="task-list-progress"><div class="progress-info" style="margin-bottom:3px"><span>${pct}%</span></div><div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div></div>
      <span class="task-stage-badge ${Utils.stageClass(t.stage)}">${t.stage}</span>
    </div>
  </div>`;
}

function emptyState(msg, onclick) {
  return `<div class="empty-state"><div class="empty-state-icon">📭</div><h3>${msg}</h3><p>Click below to create your first task.</p><button class="btn btn-primary" onclick="${onclick}">+ Create Task</button></div>`;
}

window.filterTasks = function(category, filter, btn) {
  $$('#ftabs-' + category + ' .filter-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const tasks = filter === 'all' ? State.tasks.filter(t => t.category === category) : State.tasks.filter(t => t.category === category && t.stage === filter);
  const list = $('#tlist-' + category);
  if (list) list.innerHTML = tasks.length ? tasks.map(taskListItemHTML).join('') : `<div class="empty-state"><div class="empty-state-icon">🔍</div><h3>No ${filter === 'all' ? '' : filter} tasks</h3></div>`;
};

// ── TASK DETAIL ───────────────────────────────────────────────────
window.openTask = function(id) {
  const task = State.getTask(id);
  if (!task) return;
  State.lastTaskId = id; State.save();
  const modal = $('#task-detail-modal'), body = $('#task-detail-body');
  if (!modal || !body) return;
  const pct = State.taskProgress(task);
  const ds = Utils.deadlineStatus(task.deadline);
  const calSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
  const clkSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
  body.innerHTML = `
    <div class="task-detail-header">
      <div class="task-detail-badges">
        <span class="task-cat-chip ${Utils.catClass(task.category)}">${task.category}</span>
        <span class="task-stage-badge ${Utils.stageClass(task.stage)}">${task.stage}</span>
        ${ds ? `<span class="deadline-badge ${ds.cls}">${ds.label}</span>` : ''}
      </div>
      <div class="task-detail-title">${Utils.esc(task.title)}</div>
      ${task.description ? `<div class="task-detail-desc">${Utils.esc(task.description)}</div>` : ''}
      <div class="task-detail-meta">
        <span class="task-meta-item">${calSvg} Created ${Utils.fmt(task.createdAt)}</span>
        <span class="task-meta-item">${clkSvg} Updated ${Utils.timeAgo(task.updatedAt)}</span>
        ${task.deadline ? `<span class="task-meta-item">${calSvg} Due ${Utils.fmt(task.deadline)}</span>` : ''}
      </div>
      <div class="progress-wrap"><div class="progress-info"><span>Overall Progress</span><span>${pct}%</span></div><div class="progress-bar"><div class="progress-fill ${task.category==='Personal'?'cool':task.category==='Family'?'warm':''}" style="width:${pct}%"></div></div></div>
    </div>
    <div class="task-detail-body">
      <div>
        <div class="detail-section-title">Stage</div>
        <div class="stage-selector">${['Not Started','In Progress','Review','Completed'].map(s => `<button class="stage-btn${task.stage===s?' active-stage':''}" onclick="updateStage('${id}','${s}')">${s}</button>`).join('')}</div>
      </div>
      <div>
        <div class="detail-section-title">Milestones <button class="btn btn-sm btn-secondary" onclick="addMilestoneToTask('${id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" width="14" height="14"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add</button></div>
        <div class="milestone-list" id="mslist-${id}">${milestonesHTML(task)}</div>
      </div>
      <div>
        <div class="detail-section-title">Files <button class="btn btn-sm btn-secondary" onclick="handleFileUpload('${id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg> Upload</button></div>
        <div id="files-${id}">${filesHTML(task)}</div>
      </div>
      ${task.category === 'Services' && task.payment ? paymentDetailHTML(task) : ''}
      <div style="display:flex;gap:10px;flex-wrap:wrap;border-top:1px solid var(--border);padding-top:20px">
        <button class="btn btn-secondary" onclick="openEditTaskModal('${id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Edit</button>
        <button class="btn btn-danger" onclick="confirmDeleteTask('${id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg> Delete</button>
      </div>
    </div>`;
  modal.classList.add('open');
};

function milestonesHTML(task) {
  if (!task.milestones?.length) return `<div style="text-align:center;color:var(--text-tertiary);font-size:0.85rem;padding:16px">No milestones yet.</div>`;
  const checkSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="12" height="12"><polyline points="20 6 9 17 4 12"/></svg>`;
  const trashSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
  return task.milestones.map(m => `
    <div class="milestone-item ${m.done?'done':''}" id="ms-${m.id}">
      <button class="milestone-check ${m.done?'checked':''}" onclick="toggleMilestone('${task.id}','${m.id}')">${checkSvg}</button>
      <span class="milestone-title">${Utils.esc(m.title)}</span>
      <button class="milestone-del" onclick="deleteMilestone('${task.id}','${m.id}')">${trashSvg}</button>
    </div>`).join('');
}

function filesHTML(task) {
  const icons = { pdf:'📄', doc:'📝', docx:'📝', jpg:'🖼️', jpeg:'🖼️', png:'🖼️', mp4:'🎬', zip:'📦' };
  if (!task.files?.length) return `<div class="file-upload-zone" onclick="handleFileUpload('${task.id}')"><div style="color:var(--text-tertiary);font-size:1.5rem">📎</div><p>Drop files here or click to upload</p></div>`;
  return `<div class="file-grid">${task.files.map(f => { const ext = f.name.split('.').pop().toLowerCase(); return `<div class="file-item"><div class="file-icon">${icons[ext]||'📎'}</div><div class="file-name">${Utils.esc(f.name)}</div><div class="file-size">${f.size||''}</div></div>`; }).join('')}</div>`;
}

function paymentDetailHTML(task) {
  const p = task.payment;
  const balance = (p.total||0)-(p.paid||0);
  const pct = p.total ? Math.round((p.paid/p.total)*100) : 0;
  return `<div>
    <div class="detail-section-title">Payment <button class="btn btn-sm btn-secondary" onclick="addPaymentEntry('${task.id}')">+ Record</button></div>
    <div class="payment-summary">
      <div><div class="pay-stat-label">Total</div><div class="pay-stat-val">${Utils.cur(p.total)}</div></div>
      <div><div class="pay-stat-label">Paid</div><div class="pay-stat-val">${Utils.cur(p.paid)}</div></div>
      <div><div class="pay-stat-label">Balance</div><div class="pay-stat-val">${Utils.cur(balance)}</div></div>
    </div>
    <div class="progress-wrap" style="margin-bottom:14px"><div class="progress-info"><span>Collected</span><span>${pct}%</span></div><div class="progress-bar"><div class="progress-fill cool" style="width:${pct}%"></div></div></div>
    <div class="payment-timeline">${(p.history||[]).map(h=>`<div class="payment-entry"><div class="payment-dot ${h.status}"></div><div class="payment-entry-info"><div class="payment-entry-label">${Utils.esc(h.label)}</div><div class="payment-entry-date">${Utils.fmt(h.date)} · ${h.status}</div></div><div class="payment-amount">${Utils.cur(h.amount)}</div></div>`).join('')}</div>
  </div>`;
}

window.updateStage = function(id, stage) {
  State.updateTask(id, { stage });
  $$('.stage-btn').forEach(b => b.classList.toggle('active-stage', b.textContent.trim() === stage));
  const pct = State.taskProgress(State.getTask(id));
  const fill = $('.task-detail-header .progress-fill');
  if (fill) fill.style.width = pct + '%';
  const pctLbl = document.querySelector('.task-detail-header .progress-info span:last-child');
  if (pctLbl) pctLbl.textContent = pct + '%';
  toast('Stage → ' + stage, 'success');
  updateNavBadges();
};

window.toggleMilestone = function(taskId, msId) {
  const task = State.getTask(taskId);
  if (!task) return;
  const ms = task.milestones.find(m => m.id === msId);
  if (!ms) return;
  ms.done = !ms.done;
  State.updateTask(taskId, { milestones: task.milestones });
  const el = $('#ms-' + msId);
  if (el) { el.classList.toggle('done', ms.done); el.querySelector('.milestone-check')?.classList.toggle('checked', ms.done); }
  const pct = State.taskProgress(task);
  const fill = document.querySelector('.task-detail-header .progress-fill');
  if (fill) fill.style.width = pct + '%';
  const pctLbl = document.querySelector('.task-detail-header .progress-info span:last-child');
  if (pctLbl) pctLbl.textContent = pct + '%';
  toast(ms.done ? '✅ Done!' : 'Reopened', ms.done ? 'success' : 'info');
};

window.deleteMilestone = function(taskId, msId) {
  const task = State.getTask(taskId);
  if (!task) return;
  task.milestones = task.milestones.filter(m => m.id !== msId);
  State.updateTask(taskId, { milestones: task.milestones });
  $('#ms-' + msId)?.remove();
  toast('Milestone removed', 'info');
};

window.addMilestoneToTask = function(taskId) {
  const title = prompt('New milestone title:');
  if (!title?.trim()) return;
  const task = State.getTask(taskId);
  if (!task) return;
  const ms = { id: 'ms_' + Date.now(), title: title.trim(), done: false };
  task.milestones = [...(task.milestones||[]), ms];
  State.updateTask(taskId, { milestones: task.milestones });
  const list = $('#mslist-' + taskId);
  if (list) list.innerHTML = milestonesHTML(task);
  toast('Milestone added', 'success');
};

window.handleFileUpload = function(taskId) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.multiple = true;
  inp.onchange = () => {
    const task = State.getTask(taskId);
    if (!task) return;
    const files = [...inp.files].map(f => ({ name: f.name, size: fmtBytes(f.size), type: f.type, addedAt: new Date().toISOString() }));
    task.files = [...(task.files||[]), ...files];
    State.updateTask(taskId, { files: task.files });
    const area = $('#files-' + taskId);
    if (area) area.innerHTML = filesHTML(task);
    toast(files.length + ' file' + (files.length>1?'s':'') + ' uploaded', 'success');
  };
  inp.click();
};

function fmtBytes(b) { if (b < 1024) return b + 'B'; if (b < 1048576) return (b/1024).toFixed(1) + 'KB'; return (b/1048576).toFixed(1) + 'MB'; }

window.addPaymentEntry = function(taskId) {
  const label = prompt('Payment description:');
  if (!label?.trim()) return;
  const amount = parseFloat(prompt('Amount:'));
  if (!amount || isNaN(amount)) return;
  const task = State.getTask(taskId);
  if (!task?.payment) return;
  task.payment.history = [...(task.payment.history||[]), { label: label.trim(), amount, date: new Date().toISOString(), status: 'paid' }];
  task.payment.paid = (task.payment.paid||0) + amount;
  State.updateTask(taskId, { payment: task.payment });
  openTask(taskId);
  toast('Payment recorded', 'success');
};

window.confirmDeleteTask = function(id) {
  if (confirm('Delete this task permanently?')) {
    State.deleteTask(id);
    $('#task-detail-modal').classList.remove('open');
    ['services','personal','family'].includes(currentPage) ? renderTaskPage(currentPage.charAt(0).toUpperCase() + currentPage.slice(1)) : renderDashboard();
    toast('Task deleted', 'info');
    updateNavBadges();
  }
};

// ── TASK FORM ─────────────────────────────────────────────────────
window.openNewTaskModal = function(defaultCat = 'Services') {
  $('#task-form-title').textContent = 'New Task';
  populateTaskForm(null, defaultCat);
  $('#task-form-modal').classList.add('open');
};

window.openEditTaskModal = function(id) {
  const task = State.getTask(id);
  if (!task) return;
  $('#task-form-title').textContent = 'Edit Task';
  populateTaskForm(task);
  $('#task-form-modal').classList.add('open');
};

function populateTaskForm(task, defaultCat = 'Services') {
  const form = $('#task-form');
  form.dataset.taskId = task?.id || '';
  $('#tf-title').value = task?.title || '';
  $('#tf-desc').value = task?.description || '';
  $('#tf-category').value = task?.category || defaultCat;
  $('#tf-stage').value = task?.stage || 'Not Started';
  $('#tf-deadline').value = task?.deadline || '';
  $('#tf-payment-total').value = task?.payment?.total || '';
  $('#tf-payment-paid').value = task?.payment?.paid || '';
  const togglePayment = () => { $('#payment-section').style.display = $('#tf-category').value === 'Services' ? 'block' : 'none'; };
  $('#tf-category').onchange = togglePayment;
  togglePayment();
  window._formMilestones = task?.milestones ? JSON.parse(JSON.stringify(task.milestones)) : [];
  renderFormMilestones();
}

function renderFormMilestones() {
  const list = $('#form-milestone-list');
  if (!list) return;
  const checkSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="12" height="12"><polyline points="20 6 9 17 4 12"/></svg>`;
  const trashSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
  list.innerHTML = window._formMilestones.length
    ? window._formMilestones.map((m,i) => `<div class="milestone-item${m.done?' done':''}"><button class="milestone-check${m.done?' checked':''}" type="button" onclick="toggleFM(${i})">${checkSvg}</button><span class="milestone-title">${Utils.esc(m.title)}</span><button class="milestone-del" type="button" onclick="removeFM(${i})">${trashSvg}</button></div>`).join('')
    : `<div style="color:var(--text-tertiary);font-size:0.82rem;text-align:center;padding:8px">No milestones yet.</div>`;
}

window.toggleFM = i => { window._formMilestones[i].done = !window._formMilestones[i].done; renderFormMilestones(); };
window.removeFM = i => { window._formMilestones.splice(i,1); renderFormMilestones(); };
window.addFormMilestone = function() {
  const inp = $('#form-ms-input');
  if (!inp?.value.trim()) return;
  window._formMilestones.push({ id:'ms_'+Date.now(), title:inp.value.trim(), done:false });
  inp.value = '';
  renderFormMilestones();
};

function saveTaskForm() {
  const form = $('#task-form'), id = form.dataset.taskId;
  const title = $('#tf-title').value.trim();
  if (!title) { toast('Please enter a task title', 'error'); return; }
  const cat = $('#tf-category').value;
  const payTotal = parseFloat($('#tf-payment-total').value)||0;
  const payPaid = parseFloat($('#tf-payment-paid').value)||0;
  const data = {
    title, description: $('#tf-desc').value.trim(), category: cat,
    stage: $('#tf-stage').value, deadline: $('#tf-deadline').value||null,
    milestones: window._formMilestones,
    payment: cat==='Services' ? { total:payTotal, paid:payPaid, history: id ? State.getTask(id)?.payment?.history||[] : (payPaid?[{label:'Initial payment',amount:payPaid,date:new Date().toISOString(),status:'paid'}]:[]) } : null,
    files: id ? State.getTask(id)?.files||[] : []
  };
  id ? State.updateTask(id, data) : State.addTask(data);
  toast(id ? 'Task updated!' : 'Task created!', 'success');
  $('#task-form-modal').classList.remove('open');
  if (['services','personal','family'].includes(currentPage)) renderTaskPage(currentPage.charAt(0).toUpperCase()+currentPage.slice(1));
  renderDashboard();
  updateNavBadges();
}

// ── PAYMENTS PAGE ─────────────────────────────────────────────────
function renderPaymentsPage() {
  const c = $('#page-payments');
  if (!c) return;
  const st = State.tasks.filter(t => t.category==='Services' && t.payment);
  const earn = State.totalEarnings(), paid = State.totalPaid();
  c.innerHTML = `
    <div class="page-title-bar"><div><div class="page-title">💳 Payments</div><div class="page-subtitle">Track earnings and invoices</div></div></div>
    <div class="payments-overview">
      <div><div class="pay-overview-label">Total Invoiced</div><div class="pay-overview-value">${Utils.cur(earn)}</div><div class="pay-overview-sub">${st.length} projects</div></div>
      <div><div class="pay-overview-label">Received</div><div class="pay-overview-value">${Utils.cur(paid)}</div><div class="pay-overview-sub">${earn?Math.round((paid/earn)*100):0}% collected</div></div>
      <div><div class="pay-overview-label">Outstanding</div><div class="pay-overview-value">${Utils.cur(earn-paid)}</div><div class="pay-overview-sub">Balance due</div></div>
    </div>
    ${st.length ? st.map(t => {
      const p=t.payment, pct=p.total?Math.round((p.paid/p.total)*100):0;
      return `<div class="task-card" style="margin-bottom:12px" onclick="openTask('${t.id}')">
        <div class="task-card-top"><div class="task-card-title">${Utils.esc(t.title)}</div><span class="task-stage-badge ${Utils.stageClass(t.stage)}">${t.stage}</span></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;background:var(--bg-surface-2);border-radius:var(--radius-sm);padding:14px;margin:4px 0">
          <div><div style="font-size:0.7rem;font-weight:600;color:var(--text-tertiary);text-transform:uppercase;margin-bottom:4px">Total</div><div style="font-family:var(--font-display);font-weight:700;font-size:1rem;color:var(--text-primary)">${Utils.cur(p.total)}</div></div>
          <div><div style="font-size:0.7rem;font-weight:600;color:var(--text-tertiary);text-transform:uppercase;margin-bottom:4px">Paid</div><div style="font-family:var(--font-display);font-weight:700;font-size:1rem;color:var(--accent-3)">${Utils.cur(p.paid)}</div></div>
          <div><div style="font-size:0.7rem;font-weight:600;color:var(--text-tertiary);text-transform:uppercase;margin-bottom:4px">Balance</div><div style="font-family:var(--font-display);font-weight:700;font-size:1rem;color:var(--accent-2)">${Utils.cur((p.total||0)-(p.paid||0))}</div></div>
        </div>
        <div class="progress-wrap"><div class="progress-info"><span>Payment collected</span><span>${pct}%</span></div><div class="progress-bar"><div class="progress-fill cool" style="width:${pct}%"></div></div></div>
      </div>`;
    }).join('') : `<div class="empty-state"><div class="empty-state-icon">💳</div><h3>No payment data</h3><p>Add payment info to your Services tasks.</p></div>`}`;
}

// ── FILES PAGE ────────────────────────────────────────────────────
function renderFilesPage() {
  const c = $('#page-files');
  if (!c) return;
  const allFiles = State.tasks.flatMap(t => (t.files||[]).map(f => ({...f, taskTitle:t.title, taskId:t.id})));
  const icons = { pdf:'📄', doc:'📝', docx:'📝', jpg:'🖼️', jpeg:'🖼️', png:'🖼️', mp4:'🎬', zip:'📦' };
  c.innerHTML = `
    <div class="page-title-bar"><div><div class="page-title">📁 Files</div><div class="page-subtitle">${allFiles.length} file${allFiles.length!==1?'s':''} across all tasks</div></div></div>
    ${allFiles.length ? `<div class="file-grid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px">${allFiles.map(f=>{const ext=f.name.split('.').pop().toLowerCase();return `<div class="file-item" onclick="openTask('${f.taskId}')"><div class="file-icon">${icons[ext]||'📎'}</div><div class="file-name">${Utils.esc(f.name)}</div><div class="file-size">${f.size||''}</div><div class="file-size" style="margin-top:4px;color:var(--accent);font-size:0.65rem">${Utils.esc(f.taskTitle)}</div></div>`;}).join('')}</div>`
    : `<div class="empty-state"><div class="empty-state-icon">📁</div><h3>No files yet</h3><p>Upload files to tasks to see them here.</p></div>`}`;
}

// ── SETTINGS PAGE ─────────────────────────────────────────────────
function renderSettingsPage() {
  const c = $('#page-settings'), s = State.settings;
  if (!c) return;
  c.innerHTML = `
    <div class="page-title-bar"><div><div class="page-title">⚙️ Settings</div><div class="page-subtitle">Customize your workspace</div></div></div>
    <div class="settings-grid">
      <div class="settings-card">
        <div class="settings-card-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg> Profile</div>
        <div class="form-group"><label class="form-label">Your Name</label><input class="form-control" id="set-name" value="${Utils.esc(s.name)}"></div>
        <div class="form-group"><label class="form-label">Email</label><input class="form-control" id="set-email" type="email" value="${Utils.esc(s.email)}"></div>
        <div class="form-group"><label class="form-label">Currency Symbol</label><input class="form-control" id="set-currency" value="${Utils.esc(s.currency)}" style="max-width:80px"></div>
        <button class="btn btn-primary btn-sm" onclick="saveSettings()">Save Profile</button>
      </div>
      <div class="settings-card">
        <div class="settings-card-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg> Notifications</div>
        ${[['set-notif-deadline','notifDeadline','Deadline Reminders','Alert 3 days before due'],['set-notif-payment','notifPayment','Payment Alerts','Remind about pending payments'],['set-notif-inactive','notifInactive','Inactive Tasks','Remind about stale tasks']].map(([id,key,lbl,sub])=>`
        <div class="setting-row"><div><div class="setting-row-label">${lbl}</div><div class="setting-row-sub">${sub}</div></div>
        <label class="toggle-switch"><input type="checkbox" id="${id}" ${s[key]?'checked':''} onchange="saveNotifSettings()"><span class="toggle-slider"></span></label></div>`).join('')}
      </div>
      <div class="settings-card">
        <div class="settings-card-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg> Appearance</div>
        <div class="setting-row"><div><div class="setting-row-label">Dark Mode</div><div class="setting-row-sub">Use dark color scheme</div></div>
        <label class="toggle-switch"><input type="checkbox" id="set-dark" ${State.theme==='dark'?'checked':''} onchange="toggleTheme()"><span class="toggle-slider"></span></label></div>
      </div>
      <div class="settings-card">
        <div class="settings-card-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg> Data</div>
        <div class="setting-row"><div><div class="setting-row-label">Total Tasks</div><div class="setting-row-sub">${State.tasks.length} tasks stored locally</div></div></div>
        <div class="setting-row"><div><div class="setting-row-label">Storage</div><div class="setting-row-sub">Data lives in your browser (localStorage)</div></div></div>
        <button class="btn btn-danger btn-sm" style="margin-top:12px" onclick="clearAllData()">Clear All Data</button>
      </div>
    </div>`;
}

window.saveSettings = function() {
  State.settings.name = $('#set-name').value.trim() || State.settings.name;
  State.settings.email = $('#set-email').value.trim() || State.settings.email;
  State.settings.currency = $('#set-currency').value.trim() || State.settings.currency;
  State.save();
  updateProfileDisplay();
  renderDashboard();
  toast('Settings saved!', 'success');
};
window.saveNotifSettings = function() {
  ['notifDeadline','notifPayment','notifInactive'].forEach((k,i) => {
    const el = document.getElementById(['set-notif-deadline','set-notif-payment','set-notif-inactive'][i]);
    if (el) State.settings[k] = el.checked;
  });
  State.save(); toast('Notification settings saved', 'success');
};
window.clearAllData = function() {
  if (confirm('This will delete ALL your tasks and settings permanently. Are you sure?')) {
    ['tasks','lastTaskId','notifications','settings','theme','sidebarCollapsed'].forEach(k => DB.remove(k));
    window.location.reload();
  }
};

function updateNavBadges() {
  const s = State.stats;
  [['services', s.service], ['personal', s.personal], ['family', s.family]].forEach(([page, tasks]) => {
    const active = tasks.filter(t => t.stage !== 'Completed').length;
    const badge = $(`.nav-item[data-page="${page}"] .nav-badge`);
    if (badge) { badge.textContent = active || ''; badge.style.display = active ? 'inline-flex' : 'none'; }
  });
}

// ── INIT ──────────────────────────────────────────────────────────
function updateProfileDisplay() {
  const nameEl = document.getElementById('profile-name-display');
  const emailEl = document.getElementById('profile-email-display');
  const avatarEl = document.getElementById('user-avatar');
  const s = State.settings;
  if (nameEl) nameEl.textContent = s.name && s.name !== 'Your Name' ? s.name : 'Your Name';
  if (emailEl) emailEl.textContent = s.email && s.email !== 'you@example.com' ? s.email : 'you@example.com';
  if (avatarEl && s.name && s.name !== 'Your Name') {
    const parts = s.name.trim().split(' ');
    avatarEl.textContent = parts.length >= 2
      ? (parts[0][0] + parts[parts.length-1][0]).toUpperCase()
      : parts[0].slice(0,2).toUpperCase();
  }
}

function init() {
  seedData();
  applyTheme(State.theme);

  // PWA install
  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferredPrompt = e;
    const btn = $('#install-btn');
    if (btn) btn.style.display = 'flex';
  });
  $('#install-btn')?.addEventListener('click', async () => {
    if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; }
  });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/service-worker.js').catch(() => {});

  initSidebar();
  $('#theme-toggle').addEventListener('click', toggleTheme);
  $('#mobile-menu-btn').addEventListener('click', () => { $('.sidebar').classList.toggle('mobile-open'); $('.mobile-overlay').classList.toggle('show'); });
  $('.mobile-overlay').addEventListener('click', closeMobileSidebar);

  $('#close-task-detail').addEventListener('click', () => $('#task-detail-modal').classList.remove('open'));
  $('#task-detail-modal').addEventListener('click', e => { if (e.target === e.currentTarget) $('#task-detail-modal').classList.remove('open'); });
  $('#close-task-form').addEventListener('click', () => $('#task-form-modal').classList.remove('open'));
  $('#task-form-modal').addEventListener('click', e => { if (e.target === e.currentTarget) $('#task-form-modal').classList.remove('open'); });

  $('#save-task-btn').addEventListener('click', saveTaskForm);
  $('#form-ms-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addFormMilestone(); } });
  $('.fab').addEventListener('click', () => openNewTaskModal());

  const avatar = $('#user-avatar'), dropdown = $('#profile-dropdown');
  avatar?.addEventListener('click', e => { e.stopPropagation(); dropdown?.classList.toggle('open'); });
  document.addEventListener('click', e => { if (!e.target.closest('.profile-wrap')) dropdown?.classList.remove('open'); });
  $('#profile-goto-settings')?.addEventListener('click', () => { dropdown?.classList.remove('open'); navigate('settings'); });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('#task-detail-modal').classList.remove('open'); $('#task-form-modal').classList.remove('open'); $('#notif-panel').classList.remove('open'); }
  });

  $('#notif-btn').addEventListener('click', e => { e.stopPropagation(); $('#notif-panel').classList.toggle('open'); });
  document.addEventListener('click', e => { if (!e.target.closest('#notif-panel') && !e.target.closest('#notif-btn')) $('#notif-panel').classList.remove('open'); });

  initSearch();
  renderNotifications();
  updateNavBadges();
  updateProfileDisplay();
  navigate('dashboard');
}

document.addEventListener('DOMContentLoaded', init);
