(() => {
  const MONTHS_PT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const state = {
    currentUser: null,
    view: 'dashboard',
    summary: null,
    technicians: [],
    notifications: [],
    recentNotifications: [],
    adminUsers: [],
    activeRequests: 0,
    theme: 'dark',
    deferredInstallPrompt: null,
    filters: {
      notifSearch: '',
      notifTechId: '',
      notifFrom: '',
      notifTo: '',
      techSearch: '',
      techShowInactive: true,
    },
    drawerTechId: null,
    confirmCallback: null,
    activeMenuNotifId: null,
    calendar: {
      targetInputId: null,
      year: new Date().getFullYear(),
      month: new Date().getMonth(),
    },
    report: {
      type: 'general',
      technicianId: '',
      dateFrom: '',
      dateTo: '',
      lastGenerated: null,
    },
  };

  const VIEW_META = {
    dashboard: {
      title: 'Painel Geral',
      subtitle: 'Acompanhamento de notificações e contador de alertas por técnico',
    },
    notifications: {
      title: 'Notificações',
      subtitle: 'Consulte, filtre, edite ou exporte os alertas registrados por ordem de serviço',
    },
    technicians: {
      title: 'Técnicos',
      subtitle: 'Acompanhe a equipe de campo e o total acumulado de alertas de cada profissional',
    },
    reports: {
      title: 'Relatórios',
      subtitle: 'Gere relatórios gerais de todas as notificações ou relatórios individuais por técnico',
    },
    admin: {
      title: 'Painel Admin',
      subtitle: 'Cadastre novos técnicos e gerencie usuários e permissões de acesso',
    },
  };

  function isAdmin() {
    return state.currentUser && state.currentUser.role === 'admin';
  }

  // --- Theme Management (Light & Deep-Navy Dark) ---
  const SUN_SVG =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
  const MOON_SVG =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
  const ICONS = {
    bellPlus:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>',
    history:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
    copy:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    edit:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    trash:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
    dots:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>',
    eye:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
  };

  function applyTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    state.theme = resolved;
    document.documentElement.setAttribute('data-theme', resolved);
    try {
      localStorage.setItem('alerta_theme', resolved);
    } catch {
      // Ignore storage errors
    }

    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#0a1326' : '#eef2f8');
    }

    document.querySelectorAll('[data-toggle-theme]').forEach((btn) => {
      const icon = btn.querySelector('.theme-icon');
      const label = btn.querySelector('.theme-label');
      const fullLabel = btn.querySelector('.theme-label-full');
      if (icon) icon.innerHTML = resolved === 'dark' ? SUN_SVG : MOON_SVG;
      if (label) label.textContent = resolved === 'dark' ? 'Claro' : 'Escuro';
      if (fullLabel) {
        fullLabel.textContent =
          resolved === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro';
      }
      btn.setAttribute(
        'title',
        resolved === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'
      );
    });
  }

  function initTheme() {
    let saved = 'dark';
    try {
      const stored = localStorage.getItem('alerta_theme');
      if (stored === 'light' || stored === 'dark') saved = stored;
    } catch {
      // Default dark
    }
    applyTheme(saved);
  }

  // --- PWA Registration & Android/Desktop Install Prompt ---
  function setInstallButtonsVisible(visible) {
    const sidebarWrap = document.getElementById('sidebar-install-wrap');
    const popInstall = document.getElementById('btn-popover-install');
    if (sidebarWrap) sidebarWrap.hidden = !visible;
    if (popInstall) popInstall.hidden = !visible;
  }

  function initPWA() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
          // Non-fatal in restricted contexts
        });
      });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      setInstallButtonsVisible(true);
    });

    window.addEventListener('appinstalled', () => {
      state.deferredInstallPrompt = null;
      setInstallButtonsVisible(false);
      showToast('AlertaTécnico instalado no dispositivo!');
    });
  }

  async function triggerPwaInstall() {
    const promptEvent = state.deferredInstallPrompt;
    if (!promptEvent) {
      showToast('Use o menu do navegador ("Adicionar à tela inicial") para instalar.', false);
      return;
    }
    promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      state.deferredInstallPrompt = null;
      setInstallButtonsVisible(false);
    }
  }

  // --- Loading Helpers ---
  function beginNetworkLoad() {
    state.activeRequests += 1;
    document.getElementById('top-progress').classList.add('active');
  }

  function endNetworkLoad() {
    state.activeRequests = Math.max(0, state.activeRequests - 1);
    if (state.activeRequests === 0) {
      document.getElementById('top-progress').classList.remove('active');
    }
  }

  function setButtonLoading(btn, loading, loadingLabel = 'Salvando...') {
    if (!btn) return;
    if (loading) {
      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = btn.innerHTML;
      }
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(loadingLabel)}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
        delete btn.dataset.originalHtml;
      }
    }
  }

  function renderLoadingBox(container, message = 'Carregando dados...') {
    if (!container) return;
    container.innerHTML = `
      <div class="loading-state" role="status" aria-live="polite">
        <div class="spinner"></div>
        <span>${escapeHtml(message)}</span>
      </div>
    `;
  }

  function renderSkeletonList(container, count = 4) {
    if (!container) return;
    const rows = Array.from({ length: count }, () => '<div class="skeleton-row"></div>').join('');
    container.innerHTML = `<div class="skeleton-list" role="status" aria-label="Carregando...">${rows}</div>`;
  }

  // --- Utilities ---
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return '—';
    const [y, m, d] = String(isoDate).split('-');
    if (!y || !m || !d) return isoDate;
    return `${d}/${m}/${y}`;
  }

  function formatDateCompactBR(isoDate) {
    if (!isoDate) return '—';
    const [y, m, d] = String(isoDate).split('-');
    if (!y || !m || !d) return isoDate;
    const currentYear = String(new Date().getFullYear());
    return y === currentYear ? `${d}/${m}` : `${d}/${m}/${y.slice(-2)}`;
  }

  function isoDaysAgo(days) {
    const dt = new Date();
    dt.setDate(dt.getDate() - days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function isoStartOfMonth() {
    const dt = new Date();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}-01`;
  }

  function parseBRDateToIso(brValue) {
    const str = String(brValue || '').trim();
    if (!str) return '';
    const match = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) {
      return null;
    }
    const probe = new Date(year, month - 1, day);
    if (
      probe.getFullYear() !== year ||
      probe.getMonth() !== month - 1 ||
      probe.getDate() !== day
    ) {
      return null;
    }
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function maskBRDateInput(raw) {
    const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }

  function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function alertBadgeClass(count) {
    if (count >= 3) return 'alert-badge-danger';
    if (count >= 1) return 'alert-badge-warn';
    return 'alert-badge-ok';
  }

  function severityRowClass(count) {
    if (count >= 3) return 'severity-critical';
    if (count >= 1) return 'severity-warn';
    return 'severity-ok';
  }

  function severitySymbol(count) {
    if (count >= 3) return '⚠';
    if (count >= 1) return '!';
    return '✓';
  }

  function alertCountLabel(count) {
    if (count === 0) return '0 alertas';
    if (count === 1) return '1 alerta';
    return `${count} alertas`;
  }

  function alertBadgeHtml(count, compact = false) {
    const sym = severitySymbol(count);
    const cls = alertBadgeClass(count);
    const label = compact ? `${sym} ${count}` : `${sym} ${alertCountLabel(count)}`;
    return `<span class="alert-badge ${cls}" title="${alertCountLabel(count)}">${label}</span>`;
  }

  function roleBadgeHtml(role) {
    const normalized = role === 'Auxiliar' ? 'Auxiliar' : 'Técnico';
    const cls = normalized === 'Auxiliar' ? 'role-auxiliar' : 'role-tecnico';
    return `<span class="role-pill ${cls}">${normalized}</span>`;
  }

  function userRoleBadgeHtml(role) {
    if (role === 'admin') {
      return '<span class="role-pill role-admin-badge">Administrador</span>';
    }
    return '<span class="role-pill role-user-badge">Usuário Normal</span>';
  }

  function showToast(message, isError = false) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast${isError ? ' toast-error' : ''}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3600);
  }

  async function api(path, options = {}) {
    beginNetworkLoad();
    try {
      const res = await fetch(path, {
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && !path.startsWith('/api/auth/')) {
        handleSessionExpired();
        throw new Error(data.error || 'Sessão expirada. Faça login novamente.');
      }
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao comunicar com o servidor.');
      }
      return data;
    } finally {
      endNetworkLoad();
    }
  }

  function buildCopyMessage(notif) {
    return [
      `⚠️ NOTIFICAÇÃO DE CAMPO (${notif.alert_sequence}º alerta)`,
      `${notif.technician_role || 'Técnico'}: ${notif.technician_name}`,
      `Ordem de Serviço: ${notif.service_order_id}`,
      `Data do Ocorrido: ${formatDateBR(notif.incident_date || notif.notification_date)}`,
      `Data da Notificação: ${formatDateBR(notif.notification_date)}`,
      `Ocorrido: ${notif.description}`,
      `Total de alertas acumulados: ${notif.technician_total_alerts}`,
    ].join('\n');
  }

  async function copyNotificationSummary(notif) {
    const text = buildCopyMessage(notif);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Resumo do alerta copiado para a área de transferência!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Resumo do alerta copiado!');
    }
  }

  // --- Auth & Permissions UI ---
  function handleSessionExpired() {
    state.currentUser = null;
    document.querySelectorAll('.modal-overlay.open').forEach((el) => closeModal(el.id));
    showAuthScreen(false);
  }

  function showAuthScreen(needsSetup) {
    document.getElementById('boot-loader').hidden = true;
    document.getElementById('app-shell').hidden = true;
    document.getElementById('auth-screen').hidden = false;

    const setupForm = document.getElementById('form-setup-admin');
    const loginForm = document.getElementById('form-login');
    const subtitle = document.getElementById('auth-subtitle');

    if (needsSetup) {
      setupForm.hidden = false;
      loginForm.hidden = true;
      subtitle.textContent = 'Configuração inicial — criar administrador';
      setTimeout(() => document.getElementById('setup-name').focus(), 50);
    } else {
      setupForm.hidden = true;
      loginForm.hidden = false;
      subtitle.textContent = 'Entre com seu e-mail e senha para continuar';
      setTimeout(() => document.getElementById('login-email').focus(), 50);
    }
  }

  function applyRolePermissions() {
    const admin = isAdmin();
    document.getElementById('nav-admin').hidden = !admin;
    const bottomAdmin = document.getElementById('bottom-nav-admin');
    if (bottomAdmin) bottomAdmin.hidden = !admin;
    document.getElementById('btn-add-tech-inline').hidden = !admin;
    document.getElementById('tech-restricted-hint').hidden = admin;

    const user = state.currentUser;
    document.getElementById('current-user-name').textContent = user ? user.name : '—';
    const rolePill = document.getElementById('current-user-role');
    rolePill.textContent = admin ? 'Administrador' : 'Usuário Normal';
    rolePill.classList.toggle('is-admin', admin);

    const initialsEl = document.getElementById('mobile-account-initials');
    if (initialsEl) initialsEl.textContent = user ? getInitials(user.name) : 'U';
    const popName = document.getElementById('popover-user-name');
    if (popName) popName.textContent = user ? user.name : '—';
    const popEmail = document.getElementById('popover-user-email');
    if (popEmail) popEmail.textContent = user ? user.email : '—';
    const popRole = document.getElementById('popover-user-role');
    if (popRole) {
      popRole.textContent = admin ? 'Administrador' : 'Usuário Normal';
      popRole.classList.toggle('is-admin', admin);
    }

    if (!admin && state.view === 'admin') {
      switchView('dashboard');
    }
  }

  async function enterApp(user) {
    state.currentUser = user;
    document.getElementById('boot-loader').hidden = true;
    document.getElementById('auth-screen').hidden = true;
    document.getElementById('app-shell').hidden = false;
    applyRolePermissions();
    switchView('dashboard');
    await loadAllData(true);
  }

  async function bootstrapAuth() {
    try {
      const data = await api('/api/auth/me');
      if (data.authenticated && data.user) {
        await enterApp(data.user);
      } else {
        showAuthScreen(Boolean(data.needs_setup));
      }
    } catch (err) {
      showAuthScreen(false);
      showToast(err.message, true);
    }
  }

  // --- PT-BR Calendar Popover ---
  function closeCalendar() {
    const pop = document.getElementById('br-calendar-popover');
    pop.hidden = true;
    state.calendar.targetInputId = null;
  }

  function openCalendarFor(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const parsedIso = parseBRDateToIso(input.value);
    const baseDate = parsedIso
      ? new Date(Number(parsedIso.slice(0, 4)), Number(parsedIso.slice(5, 7)) - 1, Number(parsedIso.slice(8, 10)))
      : new Date();

    state.calendar.targetInputId = inputId;
    state.calendar.year = baseDate.getFullYear();
    state.calendar.month = baseDate.getMonth();

    renderCalendarPopover();

    const pop = document.getElementById('br-calendar-popover');
    pop.hidden = false;

    const rect = input.getBoundingClientRect();
    const popWidth = 276;
    const popHeight = pop.offsetHeight || 295;
    let left = rect.left;
    let top = rect.bottom + 6;

    if (left + popWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popWidth - 12);
    }
    if (top + popHeight > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popHeight - 6);
    }

    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  function renderCalendarPopover() {
    const pop = document.getElementById('br-calendar-popover');
    const { year, month, targetInputId } = state.calendar;
    const input = targetInputId ? document.getElementById(targetInputId) : null;
    const selectedIso = input ? parseBRDateToIso(input.value) : '';
    const today = todayIso();

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const isFilterField =
      targetInputId && (targetInputId.startsWith('filter-') || targetInputId.startsWith('report-'));

    const dayCells = [];
    for (let i = 0; i < firstWeekday; i++) {
      dayCells.push('<span class="br-cal-day is-empty"></span>');
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const classes = ['br-cal-day'];
      if (iso === today) classes.push('is-today');
      if (iso === selectedIso) classes.push('is-selected');
      dayCells.push(`<button type="button" class="${classes.join(' ')}" data-cal-iso="${iso}">${d}</button>`);
    }

    pop.innerHTML = `
      <div class="br-cal-header">
        <button type="button" class="br-cal-nav" data-cal-nav="-1" aria-label="Mês anterior">‹</button>
        <div class="br-cal-title">${MONTHS_PT[month]} ${year}</div>
        <button type="button" class="br-cal-nav" data-cal-nav="1" aria-label="Próximo mês">›</button>
      </div>
      <div class="br-cal-weekdays">
        ${WEEKDAYS_PT.map((w) => `<span>${w}</span>`).join('')}
      </div>
      <div class="br-cal-days">${dayCells.join('')}</div>
      <div class="br-cal-footer">
        <button type="button" class="link-btn" data-cal-today="true">Hoje</button>
        ${isFilterField ? '<button type="button" class="link-btn" style="color:var(--text-muted);" data-cal-clear="true">Limpar</button>' : '<button type="button" class="link-btn" style="color:var(--text-muted);" data-cal-close="true">Fechar</button>'}
      </div>
    `;
  }

  function applyCalendarValue(isoValue) {
    const targetId = state.calendar.targetInputId;
    if (!targetId) return;
    const input = document.getElementById(targetId);
    if (!input) return;

    input.value = isoValue ? formatDateBR(isoValue) : '';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    closeCalendar();
  }

  // --- Data Loading ---
  async function loadAllData(showSkeletons = false) {
    if (showSkeletons) {
      renderSkeletonList(document.getElementById('dashboard-tech-list'), 4);
      renderSkeletonList(document.getElementById('dashboard-recent-list'), 3);
      renderLoadingBox(document.getElementById('notifications-table-wrap'), 'Carregando notificações...');
      renderLoadingBox(document.getElementById('technicians-grid'), 'Carregando técnicos...');
    }

    const tasks = [api('/api/dashboard'), loadNotificationsData(false, false)];
    if (isAdmin()) {
      tasks.push(api('/api/admin/users'));
    }

    const [dashData, notifData, usersData] = await Promise.all(tasks);
    state.summary = dashData.summary;
    state.technicians = dashData.technicians;
    state.recentNotifications = dashData.recent_notifications;
    state.notifications = notifData;
    if (usersData) {
      state.adminUsers = usersData.users || [];
    }
    renderAll();

    if (state.drawerTechId !== null) {
      await openTechnicianDrawer(state.drawerTechId, false);
    }
  }

  function updateMobileFilterBadge() {
    const count =
      (state.filters.notifTechId ? 1 : 0) +
      (state.filters.notifFrom ? 1 : 0) +
      (state.filters.notifTo ? 1 : 0);
    const pill = document.getElementById('mobile-filter-count');
    if (!pill) return;
    pill.textContent = String(count);
    pill.hidden = count === 0;
  }

  async function loadNotificationsData(shouldRender = true, showLoader = true) {
    updateMobileFilterBadge();
    if (shouldRender && showLoader) {
      renderLoadingBox(document.getElementById('notifications-table-wrap'), 'Buscando notificações...');
    }

    const params = new URLSearchParams();
    if (state.filters.notifSearch.trim()) params.set('search', state.filters.notifSearch.trim());
    if (state.filters.notifTechId) params.set('technician_id', state.filters.notifTechId);
    if (state.filters.notifFrom) params.set('date_from', state.filters.notifFrom);
    if (state.filters.notifTo) params.set('date_to', state.filters.notifTo);

    const qs = params.toString();
    const data = await api(`/api/notifications${qs ? `?${qs}` : ''}`);
    state.notifications = data.notifications;
    if (shouldRender) {
      renderNotificationsTable();
    }
    return data.notifications;
  }

  async function loadAdminUsers(showLoader = true) {
    if (!isAdmin()) return;
    if (showLoader) {
      renderLoadingBox(document.getElementById('admin-users-table-wrap'), 'Carregando usuários...');
    }
    const data = await api('/api/admin/users');
    state.adminUsers = data.users || [];
    renderAdminPanel();
  }

  // --- Rendering ---
  function renderAll() {
    renderNavBadges();
    renderDashboard();
    renderTechnicianFilterSelect();
    renderReportTechnicianSelect();
    renderNotificationsTable();
    renderTechniciansGrid();
    if (isAdmin()) {
      renderAdminPanel();
    }
  }

  function renderNavBadges() {
    if (!state.summary) return;
    document.getElementById('nav-notif-count').textContent = state.summary.total_notifications;
    document.getElementById('nav-tech-count').textContent = state.summary.total_technicians;
  }

  function renderDashboard() {
    if (!state.summary) return;
    const s = state.summary;

    document.getElementById('kpi-total-notifications').textContent = s.total_notifications;
    document.getElementById('kpi-last-7-days').textContent = `${s.notifications_last_7_days} nos últimos 7 dias`;
    document.getElementById('kpi-total-technicians').textContent = s.total_technicians;
    document.getElementById('kpi-active-technicians').textContent =
      s.active_technicians === 1 ? '1 ativo' : `${s.active_technicians} ativos`;
    document.getElementById('kpi-techs-with-alerts').textContent = s.technicians_with_alerts;

    if (s.top_technician) {
      const topCount = s.top_technician.notification_count;
      document.getElementById('kpi-top-tech-name').textContent = s.top_technician.name;
      document.getElementById('kpi-top-tech-count').textContent =
        topCount === 1 ? '1 alerta acumulado' : `${topCount} alertas acumulados`;
    } else {
      document.getElementById('kpi-top-tech-name').textContent = '—';
      document.getElementById('kpi-top-tech-count').textContent = 'Nenhum alerta registrado';
    }

    const techListEl = document.getElementById('dashboard-tech-list');
    if (!state.technicians.length) {
      techListEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="8.5" cy="7" r="4"></circle>
              <line x1="20" y1="8" x2="20" y2="14"></line>
              <line x1="23" y1="11" x2="17" y2="11"></line>
            </svg>
          </div>
          <h3>Nenhum técnico cadastrado</h3>
          <p>${
            isAdmin()
              ? 'Cadastre os técnicos e auxiliares de campo para começar a registrar e contabilizar notificações.'
              : 'Solicite a um administrador o cadastro dos técnicos de campo.'
          }</p>
          ${isAdmin() ? '<button class="btn btn-primary btn-sm" data-action="new-tech">Cadastrar Primeiro Técnico</button>' : ''}
        </div>
      `;
    } else {
      techListEl.innerHTML = state.technicians
        .map((t) => {
          const lastAlertText = t.last_notification_date
            ? `${t.role || 'Técnico'} · último ${formatDateCompactBR(t.last_notification_date)}`
            : `${t.role || 'Técnico'} · sem alertas`;

          return `
            <div class="tech-counter-row ${severityRowClass(t.notification_count)}">
              <div class="tech-row-main" data-action="open-history" data-id="${t.id}">
                <div class="avatar">${escapeHtml(getInitials(t.name))}</div>
                <div class="tech-row-info">
                  <div class="tech-row-name">
                    <span>${escapeHtml(t.name)}</span>
                    ${!t.active ? '<span class="status-pill status-inactive">Inativo</span>' : ''}
                  </div>
                  <div class="tech-row-sub">${escapeHtml(lastAlertText)}</div>
                </div>
              </div>
              <div class="tech-row-actions">
                ${alertBadgeHtml(t.notification_count, true)}
                <button class="btn btn-action-notify btn-sm tech-bell-btn" data-action="notify-tech" data-id="${t.id}" aria-label="Alertar ${escapeHtml(t.name)}" title="Inserir nova notificação para ${escapeHtml(t.name)}">
                  ${ICONS.bellPlus}
                  <span>Alertar</span>
                </button>
              </div>
            </div>
          `;
        })
        .join('');
    }

    const recentEl = document.getElementById('dashboard-recent-list');
    if (!state.recentNotifications.length) {
      recentEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
          </div>
          <h3>Nenhuma notificação registrada</h3>
          <p>Use o botão <strong>+</strong> para registrar o primeiro alerta.</p>
        </div>
      `;
    } else {
      recentEl.innerHTML = state.recentNotifications
        .map((n) => renderCompactNotificationItem(n, 'recent-item'))
        .join('');
    }
  }

  function renderTechnicianFilterSelect() {
    const select = document.getElementById('filter-notif-tech');
    const current = state.filters.notifTechId;
    select.innerHTML =
      '<option value="">Todos os técnicos</option>' +
      state.technicians
        .map(
          (t) =>
            `<option value="${t.id}" ${String(t.id) === String(current) ? 'selected' : ''}>${escapeHtml(t.name)} — ${escapeHtml(t.role)} (${t.notification_count})</option>`
        )
        .join('');
  }

  function renderReportTechnicianSelect() {
    const select = document.getElementById('report-tech-select');
    if (!select) return;
    const current = state.report.technicianId || select.value;
    select.innerHTML =
      '<option value="">Selecione um profissional...</option>' +
      state.technicians
        .map(
          (t) =>
            `<option value="${t.id}" ${String(t.id) === String(current) ? 'selected' : ''}>${escapeHtml(t.name)} (${escapeHtml(t.role)}) — ${alertCountLabel(t.notification_count)}</option>`
        )
        .join('');
  }

  function renderCompactNotificationItem(n, cardClass = 'notif-mobile-card') {
    const desc = String(n.description || '');
    const isLong = desc.length > 92 || desc.includes('\n');
    const incShort = formatDateCompactBR(n.incident_date || n.notification_date);
    const notShort = formatDateCompactBR(n.notification_date);

    return `
      <article class="${cardClass}">
        <div class="notif-card-head">
          <div class="notif-card-title-group">
            <button type="button" class="recent-tech" style="background:none; border:none; padding:0; text-align:left; font-size:14.5px;" data-action="open-history" data-id="${n.technician_id}">${escapeHtml(n.technician_name)}</button>
            <span class="seq-pill">${n.alert_sequence}º alerta</span>
          </div>
          <div class="notif-card-right">
            <span class="os-pill">OS ${escapeHtml(n.service_order_id)}</span>
            <button type="button" class="menu-dots-btn" data-action="open-notif-menu" data-id="${n.id}" aria-label="Ações da notificação" aria-haspopup="menu" title="Mais ações">
              ${ICONS.dots}
            </button>
          </div>
        </div>
        <div class="notif-inline-dates">
          Ocorrido <strong>${incShort}</strong> · Notificado <strong>${notShort}</strong>
        </div>
        <p class="notif-card-desc">${escapeHtml(desc)}</p>
        ${isLong ? '<button type="button" class="ver-mais-btn" data-action="toggle-desc">Ver mais</button>' : ''}
      </article>
    `;
  }

  function renderNotificationsTable() {
    const wrap = document.getElementById('notifications-table-wrap');
    if (!state.notifications.length) {
      const hasFilters =
        state.filters.notifSearch ||
        state.filters.notifTechId ||
        state.filters.notifFrom ||
        state.filters.notifTo;
      wrap.innerHTML = `
        <div class="empty-state">
          <h3>${hasFilters ? 'Nenhuma notificação encontrada para os filtros aplicados' : 'Nenhuma notificação registrada'}</h3>
          <p>${
            hasFilters
              ? 'Tente limpar os filtros ou ajustar o período de busca.'
              : 'Use o botão + para registrar o primeiro alerta.'
          }</p>
          ${
            hasFilters
              ? '<button class="btn btn-secondary btn-sm" data-action="clear-filters">Limpar filtros</button>'
              : ''
          }
        </div>
      `;
      return;
    }

    const desktopTableHtml = `
      <table class="notif-desktop-table">
        <thead>
          <tr>
            <th>Ocorrido</th>
            <th>Notificação</th>
            <th>Profissional</th>
            <th>Alerta</th>
            <th>ID da OS</th>
            <th>Descrição do Ocorrido</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          ${state.notifications
            .map(
              (n) => `
            <tr>
              <td style="white-space:nowrap; font-family:var(--font-mono); font-size:12.5px;">${formatDateBR(n.incident_date || n.notification_date)}</td>
              <td style="white-space:nowrap; font-family:var(--font-mono); font-size:12.5px; color:var(--text-secondary);">${formatDateBR(n.notification_date)}</td>
              <td>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <button class="link-btn" data-action="open-history" data-id="${n.technician_id}" style="text-align:left; font-size:13.5px;">
                    ${escapeHtml(n.technician_name)}
                  </button>
                  ${roleBadgeHtml(n.technician_role)}
                </div>
                <div style="font-size:12px; color:var(--text-muted);">
                  Total: ${alertCountLabel(n.technician_total_alerts)}
                </div>
              </td>
              <td style="white-space:nowrap;">
                <span class="seq-pill">${n.alert_sequence}º alerta</span>
              </td>
              <td style="white-space:nowrap;">
                <span class="os-pill">${escapeHtml(n.service_order_id)}</span>
              </td>
              <td class="desc-cell">${escapeHtml(n.description)}</td>
              <td>
                <div class="table-actions">
                  <button class="btn btn-secondary btn-sm" data-action="view-notif" data-id="${n.id}" title="Visualizar informações completas">${ICONS.eye}<span>Ver</span></button>
                  <button class="btn btn-action-copy btn-sm" data-action="copy-notif" data-id="${n.id}" title="Copiar texto para enviar ao técnico">${ICONS.copy}<span>Copiar</span></button>
                  <button class="btn btn-action-edit btn-sm" data-action="edit-notif" data-id="${n.id}" title="Editar notificação">${ICONS.edit}<span>Editar</span></button>
                  <button class="btn btn-action-delete btn-sm" data-action="delete-notif" data-id="${n.id}" title="Excluir notificação">${ICONS.trash}<span>Excluir</span></button>
                </div>
              </td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;

    const mobileCardsHtml = `
      <div class="notif-mobile-list">
        ${state.notifications.map((n) => renderCompactNotificationItem(n, 'notif-mobile-card')).join('')}
      </div>
    `;

    wrap.innerHTML = desktopTableHtml + mobileCardsHtml;
  }

  function renderTechniciansGrid() {
    const grid = document.getElementById('technicians-grid');
    const q = state.filters.techSearch.trim().toLowerCase();
    const list = state.technicians.filter((t) => {
      if (!state.filters.techShowInactive && !t.active) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        (t.role || '').toLowerCase().includes(q)
      );
    });

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>Nenhum profissional encontrado</h3>
          <p>${
            q
              ? 'Nenhum cadastro corresponde ao termo buscado.'
              : isAdmin()
                ? 'Use o botão Cadastrar Técnico acima para incluir o primeiro profissional.'
                : 'Aguardando cadastro de técnicos pelo administrador.'
          }</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = list
      .map(
        (t) => `
      <article class="tech-card ${severityRowClass(t.notification_count)}${t.active ? '' : ' inactive'}">
        <div class="tech-card-top">
          <div class="tech-card-identity">
            <div class="avatar">${escapeHtml(getInitials(t.name))}</div>
            <div>
              <div class="tech-card-name">${escapeHtml(t.name)}</div>
              <div style="margin-top:3px;">${roleBadgeHtml(t.role)}</div>
            </div>
          </div>
          <span class="status-pill ${t.active ? 'status-active' : 'status-inactive'}">
            ${t.active ? 'Ativo' : 'Inativo'}
          </span>
        </div>

        <div class="tech-card-stats">
          <div>
            <div style="font-size:12px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Notificações</div>
            <div style="font-size:13px; color:var(--text-secondary);">
              ${t.last_notification_date ? `Última em ${formatDateBR(t.last_notification_date)}` : 'Nenhum alerta registrado'}
            </div>
          </div>
          ${alertBadgeHtml(t.notification_count, false)}
        </div>

        <div class="tech-card-actions">
          <button class="btn btn-action-notify btn-sm" data-action="notify-tech" data-id="${t.id}">${ICONS.bellPlus}<span>Notificar</span></button>
          <button class="btn btn-secondary btn-sm" data-action="open-history" data-id="${t.id}">${ICONS.history}<span>Histórico</span></button>
          <button class="btn btn-action-edit btn-sm" data-action="edit-tech" data-id="${t.id}">${ICONS.edit}<span>Editar</span></button>
          <button class="btn btn-action-delete btn-sm" style="margin-left:auto;" data-action="delete-tech" data-id="${t.id}">${ICONS.trash}<span>Excluir</span></button>
        </div>
      </article>
    `
      )
      .join('');
  }

  function renderAdminPanel() {
    if (!isAdmin()) return;

    const adminsCount = state.adminUsers.filter((u) => u.role === 'admin').length;
    document.getElementById('admin-kpi-users').textContent = state.adminUsers.length;
    document.getElementById('admin-kpi-admins').textContent =
      adminsCount === 1 ? '1 administrador' : `${adminsCount} administradores`;
    document.getElementById('admin-kpi-techs').textContent = state.summary
      ? state.summary.total_technicians
      : state.technicians.length;
    document.getElementById('admin-kpi-notifs').textContent = state.summary
      ? state.summary.total_notifications
      : 0;

    const wrap = document.getElementById('admin-users-table-wrap');
    if (!state.adminUsers.length) {
      wrap.innerHTML = '<div class="empty-state"><h3>Nenhum usuário encontrado</h3></div>';
      return;
    }

    const desktopTableHtml = `
      <table class="admin-users-desktop-table">
        <thead>
          <tr>
            <th>Usuário</th>
            <th>Perfil</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          ${state.adminUsers
            .map((u) => {
              const isSelf = state.currentUser && u.id === state.currentUser.id;
              return `
                <tr>
                  <td>
                    <div style="font-weight:600;">${escapeHtml(u.name)} ${isSelf ? '<span class="seq-pill">Você</span>' : ''}</div>
                    <div style="font-size:12.5px; color:var(--text-muted);">${escapeHtml(u.email)}</div>
                  </td>
                  <td style="white-space:nowrap;">${userRoleBadgeHtml(u.role)}</td>
                  <td>
                    <div class="table-actions">
                      <button class="btn btn-action-edit btn-sm" data-action="edit-user" data-user-id="${escapeHtml(u.id)}">${ICONS.edit}<span>Editar</span></button>
                      ${
                        !isSelf
                          ? `<button class="btn btn-action-delete btn-sm" data-action="delete-user" data-user-id="${escapeHtml(u.id)}">${ICONS.trash}<span>Excluir</span></button>`
                          : ''
                      }
                    </div>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    `;

    const mobileCardsHtml = `
      <div class="admin-users-mobile-list">
        ${state.adminUsers
          .map((u) => {
            const isSelf = state.currentUser && u.id === state.currentUser.id;
            return `
              <article class="admin-user-card">
                <div class="admin-user-card-head">
                  <div class="admin-user-card-id">
                    <div class="avatar">${escapeHtml(getInitials(u.name))}</div>
                    <div class="admin-user-card-name">
                      <span>${escapeHtml(u.name)}</span>
                      ${isSelf ? '<span class="seq-pill">Você</span>' : ''}
                    </div>
                  </div>
                  ${userRoleBadgeHtml(u.role)}
                </div>
                <div class="admin-user-card-email">${escapeHtml(u.email)}</div>
                <div class="admin-user-card-actions">
                  <button class="btn btn-action-edit btn-sm" data-action="edit-user" data-user-id="${escapeHtml(u.id)}">${ICONS.edit}<span>Editar</span></button>
                  ${
                    !isSelf
                      ? `<button class="btn btn-action-delete btn-sm" data-action="delete-user" data-user-id="${escapeHtml(u.id)}">${ICONS.trash}<span>Excluir</span></button>`
                      : ''
                  }
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;

    wrap.innerHTML = desktopTableHtml + mobileCardsHtml;
  }

  // --- Reports & Recent Reports History ---
  const RECENT_REPORTS_KEY = 'alerta_recent_reports_v1';

  function loadRecentReports() {
    try {
      const raw = localStorage.getItem(RECENT_REPORTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveRecentReport(rep) {
    try {
      const entry = {
        type: rep.type,
        technicianId: rep.selectedTech ? String(rep.selectedTech.id) : '',
        title:
          rep.type === 'technician' && rep.selectedTech
            ? `Individual — ${rep.selectedTech.name}`
            : 'Relatório Geral',
        periodLabel: rep.periodLabel,
        dateFrom: rep.dateFrom || '',
        dateTo: rep.dateTo || '',
        count: rep.notifications.length,
        generatedAt: rep.generatedAt,
      };
      const existing = loadRecentReports().filter(
        (r) =>
          !(
            r.type === entry.type &&
            r.technicianId === entry.technicianId &&
            r.dateFrom === entry.dateFrom &&
            r.dateTo === entry.dateTo
          )
      );
      localStorage.setItem(RECENT_REPORTS_KEY, JSON.stringify([entry, ...existing].slice(0, 5)));
      renderRecentReportsHub();
    } catch {
      // Ignore storage errors
    }
  }

  function renderRecentReportsHub() {
    const section = document.getElementById('recent-reports-section');
    const listEl = document.getElementById('recent-reports-list');
    if (!section || !listEl) return;
    const recent = loadRecentReports();
    if (!recent.length) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    listEl.innerHTML = recent
      .map(
        (r, idx) => `
        <button type="button" class="recent-report-item" data-reopen-report="${idx}">
          <div>
            <div style="font-weight:700; font-size:13.5px;">${escapeHtml(r.title)}</div>
            <div style="font-size:12.5px; color:var(--text-muted);">${escapeHtml(r.periodLabel)} · ${r.count} ${r.count === 1 ? 'alerta' : 'alertas'}</div>
          </div>
          <span class="seq-pill">Abrir →</span>
        </button>
      `
      )
      .join('');
  }

  function applyDatePreset(preset, target) {
    const today = todayIso();
    let fromIso = '';
    let toIso = today;

    if (preset === 'today') {
      fromIso = today;
    } else if (preset === '7d') {
      fromIso = isoDaysAgo(7);
    } else if (preset === 'month') {
      fromIso = isoStartOfMonth();
    } else if (preset === 'all') {
      fromIso = '';
      toIso = '';
    }

    if (target === 'filter') {
      document.getElementById('filter-notif-from').value = fromIso ? formatDateBR(fromIso) : '';
      document.getElementById('filter-notif-to').value = toIso ? formatDateBR(toIso) : '';
      state.filters.notifFrom = fromIso;
      state.filters.notifTo = toIso;
      loadNotificationsData(true, true);
    } else if (target === 'report') {
      document.getElementById('report-date-from').value = fromIso ? formatDateBR(fromIso) : '';
      document.getElementById('report-date-to').value = toIso ? formatDateBR(toIso) : '';
      state.report.dateFrom = fromIso;
      state.report.dateTo = toIso;
    }
  }

  function setReportType(type) {
    state.report.type = type === 'technician' ? 'technician' : 'general';
    document.querySelectorAll('.report-type-btn').forEach((btn) => {
      const isActive = btn.dataset.reportType === state.report.type;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    document.getElementById('report-tech-field').hidden = state.report.type !== 'technician';
  }

  function formatDateTimeBR(dateObj) {
    const d = String(dateObj.getDate()).padStart(2, '0');
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const y = dateObj.getFullYear();
    const hh = String(dateObj.getHours()).padStart(2, '0');
    const mm = String(dateObj.getMinutes()).padStart(2, '0');
    return `${d}/${m}/${y} às ${hh}:${mm}`;
  }

  async function generateReport() {
    const rawFrom = document.getElementById('report-date-from').value.trim();
    const rawTo = document.getElementById('report-date-to').value.trim();
    const isoFrom = rawFrom ? parseBRDateToIso(rawFrom) : '';
    const isoTo = rawTo ? parseBRDateToIso(rawTo) : '';

    if (rawFrom && !isoFrom) {
      showToast('Data inicial inválida. Use o formato DD/MM/AAAA.', true);
      return;
    }
    if (rawTo && !isoTo) {
      showToast('Data final inválida. Use o formato DD/MM/AAAA.', true);
      return;
    }

    const type = state.report.type;
    const techId = document.getElementById('report-tech-select').value;
    if (type === 'technician' && !techId) {
      showToast('Selecione o técnico ou auxiliar para gerar o relatório individual.', true);
      return;
    }

    state.report.technicianId = techId;
    state.report.dateFrom = isoFrom;
    state.report.dateTo = isoTo;

    const btn = document.getElementById('btn-generate-report');
    const outputPanel = document.getElementById('report-output-panel');
    const sheet = document.getElementById('report-sheet');

    setButtonLoading(btn, true, 'Gerando...');
    outputPanel.hidden = false;
    renderLoadingBox(sheet, 'Gerando relatório...');

    const params = new URLSearchParams();
    if (type === 'technician') params.set('technician_id', techId);
    if (isoFrom) params.set('date_from', isoFrom);
    if (isoTo) params.set('date_to', isoTo);

    try {
      const data = await api(`/api/notifications${params.toString() ? `?${params.toString()}` : ''}`);
      const notifications = data.notifications;
      const generatedAt = formatDateTimeBR(new Date());
      const periodLabel =
        isoFrom && isoTo
          ? `Período: ${formatDateBR(isoFrom)} a ${formatDateBR(isoTo)}`
          : isoFrom
            ? `A partir de ${formatDateBR(isoFrom)}`
            : isoTo
              ? `Até ${formatDateBR(isoTo)}`
              : 'Período: Todo o histórico';

      const selectedTech =
        type === 'technician'
          ? state.technicians.find((t) => String(t.id) === String(techId)) || null
          : null;

      state.report.lastGenerated = {
        type,
        selectedTech,
        periodLabel,
        generatedAt,
        notifications,
        dateFrom: isoFrom,
        dateTo: isoTo,
      };

      renderGeneratedReport(state.report.lastGenerated);
      saveRecentReport(state.report.lastGenerated);
      const emptyHub = document.getElementById('report-empty-hub');
      if (emptyHub) emptyHub.hidden = true;
    } catch (err) {
      outputPanel.hidden = true;
      showToast(err.message, true);
    } finally {
      setButtonLoading(btn, false);
    }
  }

  function renderGeneratedReport(rep) {
    const panel = document.getElementById('report-output-panel');
    const sheet = document.getElementById('report-sheet');
    const heading = document.getElementById('report-output-heading');
    const sub = document.getElementById('report-output-sub');

    const title =
      rep.type === 'technician' && rep.selectedTech
        ? `Relatório Individual — ${rep.selectedTech.name}`
        : 'Relatório Geral de Notificações';

    heading.textContent = title;
    sub.textContent = `${rep.periodLabel} • Gerado em ${rep.generatedAt}`;

    let breakdownHtml = '';
    if (rep.type === 'general') {
      const countsByTech = new Map();
      state.technicians.forEach((t) => {
        countsByTech.set(t.id, {
          name: t.name,
          role: t.role || 'Técnico',
          count: 0,
          lastDate: null,
        });
      });

      rep.notifications.forEach((n) => {
        const current = countsByTech.get(n.technician_id) || {
          name: n.technician_name,
          role: n.technician_role || 'Técnico',
          count: 0,
          lastDate: null,
        };
        current.count += 1;
        if (!current.lastDate || n.notification_date > current.lastDate) {
          current.lastDate = n.notification_date;
        }
        countsByTech.set(n.technician_id, current);
      });

      const ranked = Array.from(countsByTech.values()).sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR')
      );

      breakdownHtml = `
        <div>
          <h4 class="report-section-title">Resumo de Alertas por Profissional</h4>
          ${
            ranked.length
              ? `
            <div class="table-wrap">
              <table class="responsive-table">
                <thead>
                  <tr>
                    <th>Profissional</th>
                    <th>Cargo</th>
                    <th>Alertas no Período</th>
                    <th>Última Notificação</th>
                  </tr>
                </thead>
                <tbody>
                  ${ranked
                    .map(
                      (r) => `
                    <tr>
                      <td data-label="Profissional"><strong>${escapeHtml(r.name)}</strong></td>
                      <td data-label="Cargo">${roleBadgeHtml(r.role)}</td>
                      <td data-label="Alertas">${alertBadgeHtml(r.count, false)}</td>
                      <td data-label="Último Alerta" style="font-family:var(--font-mono); font-size:12.5px;">${r.lastDate ? formatDateBR(r.lastDate) : '—'}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : '<p style="color:var(--text-muted); margin:0;">Nenhum profissional cadastrado.</p>'
          }
        </div>
      `;
    }

    const kpisHtml =
      rep.type === 'technician' && rep.selectedTech
        ? `
        <div class="report-kpis">
          <div class="report-kpi">
            <div class="report-kpi-label">Profissional</div>
            <div class="report-kpi-value" style="font-size:17px;">${escapeHtml(rep.selectedTech.name)}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Cargo</div>
            <div class="report-kpi-value" style="font-size:17px;">${escapeHtml(rep.selectedTech.role || 'Técnico')}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Notificações no Período</div>
            <div class="report-kpi-value">${rep.notifications.length}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Total Acumulado</div>
            <div class="report-kpi-value">${rep.selectedTech.notification_count}</div>
          </div>
        </div>
      `
        : `
        <div class="report-kpis">
          <div class="report-kpi">
            <div class="report-kpi-label">Total de Notificações</div>
            <div class="report-kpi-value">${rep.notifications.length}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Profissionais Alertados</div>
            <div class="report-kpi-value">${new Set(rep.notifications.map((n) => n.technician_id)).size}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Equipe Cadastrada</div>
            <div class="report-kpi-value">${state.technicians.length}</div>
          </div>
        </div>
      `;

    const notificationsTableHtml = rep.notifications.length
      ? `
      <div class="table-wrap">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Ocorrido</th>
              <th>Notificação</th>
              ${rep.type === 'general' ? '<th>Profissional</th><th>Cargo</th>' : ''}
              <th>Alerta</th>
              <th>ID da OS</th>
              <th>Descrição do Ocorrido</th>
            </tr>
          </thead>
          <tbody>
            ${rep.notifications
              .map(
                (n) => `
              <tr>
                <td data-label="Ocorrido" style="white-space:nowrap; font-family:var(--font-mono); font-size:12.5px;">${formatDateBR(n.incident_date || n.notification_date)}</td>
                <td data-label="Notificação" style="white-space:nowrap; font-family:var(--font-mono); font-size:12.5px;">${formatDateBR(n.notification_date)}</td>
                ${
                  rep.type === 'general'
                    ? `<td data-label="Profissional"><strong>${escapeHtml(n.technician_name)}</strong></td><td data-label="Cargo">${roleBadgeHtml(n.technician_role)}</td>`
                    : ''
                }
                <td data-label="Alerta" style="white-space:nowrap;"><span class="seq-pill">${n.alert_sequence}º alerta</span></td>
                <td data-label="ID da OS" style="white-space:nowrap;"><span class="os-pill">${escapeHtml(n.service_order_id)}</span></td>
                <td data-label="Descrição" class="desc-cell cell-block">${escapeHtml(n.description)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `
      : '<div class="empty-state"><h3>Nenhuma notificação encontrada</h3><p>Não há alertas registrados para os critérios selecionados.</p></div>';

    sheet.innerHTML = `
      <div class="report-banner">
        <div>
          <h3>${escapeHtml(title)}</h3>
          <div class="report-banner-meta">${escapeHtml(rep.periodLabel)} • Emitido em ${escapeHtml(rep.generatedAt)}</div>
        </div>
        <span class="os-pill">AlertaTécnico • ISP</span>
      </div>

      ${kpisHtml}
      ${breakdownHtml}

      <div>
        <h4 class="report-section-title">Detalhamento das Notificações (${rep.notifications.length})</h4>
        ${notificationsTableHtml}
      </div>
    `;

    panel.hidden = false;
  }

  function exportReportCsv() {
    const rep = state.report.lastGenerated;
    if (!rep) return;
    const params = new URLSearchParams();
    if (rep.type === 'technician' && rep.selectedTech) {
      params.set('technician_id', rep.selectedTech.id);
    }
    if (rep.dateFrom) params.set('date_from', rep.dateFrom);
    if (rep.dateTo) params.set('date_to', rep.dateTo);
    window.location.href = `/api/notifications/export${params.toString() ? `?${params.toString()}` : ''}`;
  }

  async function copyReportText() {
    const rep = state.report.lastGenerated;
    if (!rep) return;

    const lines = [
      rep.type === 'technician' && rep.selectedTech
        ? `📋 RELATÓRIO INDIVIDUAL — ${rep.selectedTech.name} (${rep.selectedTech.role})`
        : '📋 RELATÓRIO GERAL DE NOTIFICAÇÕES',
      `${rep.periodLabel} | Gerado em ${rep.generatedAt}`,
      `Total de notificações: ${rep.notifications.length}`,
      '',
    ];

    if (!rep.notifications.length) {
      lines.push('Nenhuma notificação registrada neste período.');
    } else {
      rep.notifications.forEach((n) => {
        lines.push(
          `• [Ocorr.: ${formatDateBR(n.incident_date || n.notification_date)} | Notif.: ${formatDateBR(n.notification_date)}] ${n.technician_name} (${n.technician_role}) — ${n.alert_sequence}º alerta | OS: ${n.service_order_id} — ${n.description}`
        );
      });
    }

    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast('Relatório copiado para a área de transferência!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Relatório copiado!');
    }
  }

  // --- Navigation ---
  function switchView(viewName) {
    if (viewName === 'admin' && !isAdmin()) {
      showToast('Acesso restrito ao administrador.', true);
      return;
    }

    state.view = viewName;
    closeCalendar();
    document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
    document.getElementById(`view-${viewName}`).classList.add('active');

    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.view === viewName);
    });

    const meta = VIEW_META[viewName];
    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = meta.subtitle;

    // Show topbar "Nova Notificação" (desktop) and FAB (mobile) on dashboard and notifications
    const showNewNotif = viewName === 'dashboard' || viewName === 'notifications';
    const topNewNotif = document.getElementById('btn-new-notification');
    if (topNewNotif) topNewNotif.hidden = !showNewNotif;
    const fab = document.getElementById('mobile-fab');
    if (fab) fab.hidden = !showNewNotif;

    if (viewName === 'reports') {
      renderRecentReportsHub();
    }

    if (viewName === 'admin') {
      loadAdminUsers(true).catch((err) => showToast(err.message, true));
    }

    closeMobileSidebar();
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.remove('open');
  }

  function closeAllPopovers() {
    closeCalendar();
    const accPop = document.getElementById('mobile-account-popover');
    if (accPop) accPop.hidden = true;
    const legPop = document.getElementById('alert-legend-popover');
    if (legPop) legPop.hidden = true;
    const actPop = document.getElementById('action-menu-popover');
    if (actPop) actPop.hidden = true;
    state.activeMenuNotifId = null;
  }

  function positionPopoverNear(pop, anchorEl, preferredWidth = 220) {
    pop.hidden = false;
    const rect = anchorEl.getBoundingClientRect();
    const w = pop.offsetWidth || preferredWidth;
    const h = pop.offsetHeight || 160;
    let left = rect.right - w;
    let top = rect.bottom + 6;
    if (left < 12) left = Math.min(rect.left, window.innerWidth - w - 12);
    if (left < 12) left = 12;
    if (top + h > window.innerHeight - 16) {
      top = Math.max(12, rect.top - h - 6);
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  async function refreshAllWithFeedback() {
    const btn = document.getElementById('btn-refresh-data');
    if (btn) btn.classList.add('is-spinning');
    try {
      await loadAllData(false);
      showToast('Dados atualizados.');
    } catch (err) {
      showToast(err.message, true);
    } finally {
      if (btn) btn.classList.remove('is-spinning');
    }
  }

  function initPullToRefresh() {
    let startY = 0;
    let pulling = false;
    let ready = false;
    const indicator = document.getElementById('ptr-indicator');
    const label = document.getElementById('ptr-label');
    const spinner = document.getElementById('ptr-spinner');
    const arrow = document.getElementById('ptr-arrow');

    document.addEventListener(
      'touchstart',
      (e) => {
        if (!state.currentUser) return;
        if (document.querySelector('.modal-overlay.open')) return;
        if (window.scrollY > 2) return;
        startY = e.touches[0].clientY;
        pulling = true;
        ready = false;
      },
      { passive: true }
    );

    document.addEventListener(
      'touchmove',
      (e) => {
        if (!pulling) return;
        const delta = e.touches[0].clientY - startY;
        if (delta < 20) {
          indicator.hidden = true;
          ready = false;
          return;
        }
        indicator.hidden = false;
        spinner.hidden = true;
        arrow.hidden = false;
        if (delta >= 72) {
          ready = true;
          label.textContent = 'Solte para atualizar';
          arrow.style.transform = 'rotate(180deg)';
        } else {
          ready = false;
          label.textContent = 'Puxe para atualizar';
          arrow.style.transform = 'rotate(0deg)';
        }
      },
      { passive: true }
    );

    document.addEventListener('touchend', async () => {
      if (!pulling) return;
      pulling = false;
      if (!ready) {
        indicator.hidden = true;
        return;
      }
      ready = false;
      arrow.hidden = true;
      spinner.hidden = false;
      label.textContent = 'Atualizando...';
      try {
        await loadAllData(false);
        showToast('Dados atualizados.');
      } catch (err) {
        showToast(err.message, true);
      } finally {
        indicator.hidden = true;
        spinner.hidden = true;
        arrow.hidden = false;
      }
    });
  }

  // --- Modals & Drawers ---
  function openModal(id) {
    closeCalendar();
    document.getElementById(id).classList.add('open');
  }

  function closeModal(id) {
    closeCalendar();
    document.getElementById(id).classList.remove('open');
    if (id === 'drawer-tech-history') {
      state.drawerTechId = null;
    }
  }

  function updateNotificationPreview() {
    const idField = document.getElementById('notif-id').value;
    const select = document.getElementById('notif-technician');
    const banner = document.getElementById('notif-preview-banner');
    const techId = Number(select.value);
    const tech = state.technicians.find((t) => t.id === techId);

    if (!tech || idField) {
      banner.hidden = true;
      return;
    }

    const nextCount = tech.notification_count + 1;
    banner.hidden = false;
    banner.textContent = `Este será o ${nextCount}º alerta registrado para ${tech.name}.`;
  }

  function openNotificationModal({ preselectTechId = null, notification = null } = {}) {
    const errorEl = document.getElementById('notif-form-error');
    errorEl.hidden = true;

    const select = document.getElementById('notif-technician');
    const hint = document.getElementById('notif-tech-hint');
    const saveBtn = document.getElementById('btn-save-notification');

    if (!state.technicians.length) {
      if (isAdmin()) {
        showToast('Cadastre ao menos um técnico ou auxiliar antes de criar uma notificação.', true);
        openTechnicianModal();
      } else {
        showToast('Nenhum técnico cadastrado ainda. Solicite ao administrador.', true);
      }
      return;
    }

    const activeOrCurrent = state.technicians.filter(
      (t) => t.active || (notification && t.id === notification.technician_id) || t.id === Number(preselectTechId)
    );
    const optionsList = activeOrCurrent.length ? activeOrCurrent : state.technicians;

    select.innerHTML =
      '<option value="">Selecione um profissional...</option>' +
      optionsList
        .map(
          (t) =>
            `<option value="${t.id}">${escapeHtml(t.name)} (${escapeHtml(t.role)}) — ${alertCountLabel(t.notification_count)}${t.active ? '' : ' [Inativo]'}</option>`
        )
        .join('');

    if (notification) {
      document.getElementById('modal-notification-title').textContent = 'Editar Notificação';
      saveBtn.textContent = 'Salvar Alterações';
      document.getElementById('notif-id').value = notification.id;
      select.value = String(notification.technician_id);
      document.getElementById('notif-os-id').value = notification.service_order_id;
      document.getElementById('notif-incident-date').value = formatDateBR(
        notification.incident_date || notification.notification_date
      );
      document.getElementById('notif-date').value = formatDateBR(notification.notification_date);
      document.getElementById('notif-description').value = notification.description;
      hint.textContent = '';
    } else {
      const todayBr = formatDateBR(todayIso());
      document.getElementById('modal-notification-title').textContent = 'Nova Notificação';
      saveBtn.textContent = 'Registrar Notificação';
      document.getElementById('notif-id').value = '';
      select.value = preselectTechId ? String(preselectTechId) : '';
      document.getElementById('notif-os-id').value = '';
      document.getElementById('notif-incident-date').value = todayBr;
      document.getElementById('notif-date').value = todayBr;
      document.getElementById('notif-description').value = '';
      hint.textContent = 'A notificação ficará vinculada ao histórico e incrementará o contador.';
    }

    updateNotificationPreview();
    openModal('modal-notification');
    setTimeout(() => {
      if (!select.value) select.focus();
      else document.getElementById('notif-os-id').focus();
    }, 50);
  }

  function openTechnicianModal(technician = null) {
    if (!technician && !isAdmin()) {
      showToast('Apenas administradores podem cadastrar novos técnicos.', true);
      return;
    }

    const errorEl = document.getElementById('tech-form-error');
    errorEl.hidden = true;

    const activeGroup = document.getElementById('tech-active-group');

    if (technician) {
      document.getElementById('modal-technician-title').textContent = 'Editar Cadastro';
      document.getElementById('btn-save-technician').textContent = 'Salvar Alterações';
      document.getElementById('tech-id').value = technician.id;
      document.getElementById('tech-name').value = technician.name;
      document.getElementById('tech-role').value = technician.role === 'Auxiliar' ? 'Auxiliar' : 'Técnico';
      document.getElementById('tech-active').checked = Boolean(technician.active);
      activeGroup.hidden = false;
    } else {
      document.getElementById('modal-technician-title').textContent = 'Cadastrar Técnico';
      document.getElementById('btn-save-technician').textContent = 'Cadastrar';
      document.getElementById('tech-id').value = '';
      document.getElementById('tech-name').value = '';
      document.getElementById('tech-role').value = 'Técnico';
      document.getElementById('tech-active').checked = true;
      activeGroup.hidden = true;
    }

    openModal('modal-technician');
    setTimeout(() => document.getElementById('tech-name').focus(), 50);
  }

  function openUserModal(user = null) {
    if (!isAdmin()) return;
    const errorEl = document.getElementById('user-form-error');
    errorEl.hidden = true;

    const emailGroup = document.getElementById('user-email-group');
    const emailInput = document.getElementById('user-email');
    const passInput = document.getElementById('user-password');
    const passLabel = document.getElementById('user-password-label');
    const passHint = document.getElementById('user-password-hint');

    if (user) {
      document.getElementById('modal-user-title').textContent = 'Editar Usuário';
      document.getElementById('btn-save-user').textContent = 'Salvar Alterações';
      document.getElementById('user-id').value = user.id;
      document.getElementById('user-name').value = user.name;
      emailInput.value = user.email;
      emailInput.disabled = true;
      emailGroup.hidden = false;
      document.getElementById('user-role').value = user.role === 'admin' ? 'admin' : 'user';
      passInput.value = '';
      passInput.required = false;
      passLabel.innerHTML = 'Nova Senha (opcional)';
      passHint.hidden = false;
    } else {
      document.getElementById('modal-user-title').textContent = 'Novo Usuário';
      document.getElementById('btn-save-user').textContent = 'Criar Usuário';
      document.getElementById('user-id').value = '';
      document.getElementById('user-name').value = '';
      emailInput.value = '';
      emailInput.disabled = false;
      emailGroup.hidden = false;
      document.getElementById('user-role').value = 'user';
      passInput.value = '';
      passInput.required = true;
      passLabel.innerHTML = 'Senha (mínimo 6 caracteres) <span class="req">*</span>';
      passHint.hidden = true;
    }

    openModal('modal-user');
    setTimeout(() => document.getElementById('user-name').focus(), 50);
  }

  async function openTechnicianDrawer(techId, showDrawer = true) {
    if (showDrawer) {
      state.drawerTechId = techId;
      document.getElementById('drawer-tech-name').textContent = 'Carregando...';
      document.getElementById('drawer-tech-meta').textContent = '';
      document.getElementById('drawer-tech-summary').innerHTML = '';
      renderLoadingBox(document.getElementById('drawer-tech-timeline'), 'Carregando histórico...');
      openModal('drawer-tech-history');
    }

    try {
      const data = await api(`/api/technicians/${techId}`);
      const { technician, notifications } = data;
      state.drawerTechId = technician.id;

      document.getElementById('drawer-tech-name').textContent = technician.name;
      document.getElementById('drawer-tech-meta').textContent = `Cargo: ${technician.role || 'Técnico'}${technician.active ? '' : ' • Inativo'}`;

      document.getElementById('drawer-tech-summary').innerHTML = `
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Alertas Acumulados</div>
          <div style="margin-top:4px;">
            ${alertBadgeHtml(technician.notification_count, false)}
          </div>
        </div>
        <button class="btn btn-primary btn-sm" data-action="notify-tech" data-id="${technician.id}">
          + Nova Notificação
        </button>
      `;

      const timeline = document.getElementById('drawer-tech-timeline');
      if (!notifications.length) {
        timeline.innerHTML = `
          <div class="empty-state">
            <h3>Nenhuma notificação registrada</h3>
            <p>${escapeHtml(technician.name)} ainda não recebeu nenhum alerta.</p>
          </div>
        `;
      } else {
        timeline.innerHTML = notifications
          .map(
            (n) => `
          <article class="timeline-card">
            <div class="timeline-head">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="seq-pill">${n.alert_sequence}º alerta</span>
                <span class="os-pill">OS: ${escapeHtml(n.service_order_id)}</span>
              </div>
            </div>
            <div class="recent-dates-strip">
              <span><strong>Ocorrido</strong><code>${formatDateBR(n.incident_date || n.notification_date)}</code></span>
              <span><strong>Notificação</strong><code>${formatDateBR(n.notification_date)}</code></span>
            </div>
            <p class="timeline-desc">${escapeHtml(n.description)}</p>
            <div class="timeline-actions">
              <button class="btn btn-action-copy btn-sm" data-action="copy-notif" data-id="${n.id}">${ICONS.copy}<span>Copiar</span></button>
              <button class="btn btn-action-edit btn-sm" data-action="edit-notif" data-id="${n.id}">${ICONS.edit}<span>Editar</span></button>
              <button class="btn btn-action-delete btn-sm" style="margin-left:auto;" data-action="delete-notif" data-id="${n.id}">${ICONS.trash}<span>Excluir</span></button>
            </div>
          </article>
        `
          )
          .join('');
      }
    } catch (err) {
      closeModal('drawer-tech-history');
      showToast(err.message, true);
    }
  }

  function formatTimestampBR(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return String(ts);
    return formatDateTimeBR(d);
  }

  function openNotificationDetailsModal(notif) {
    if (!notif) return;
    document.getElementById('detail-modal-title').textContent = `Notificação · OS ${notif.service_order_id}`;
    document.getElementById('detail-modal-subtitle').textContent = `${notif.alert_sequence}º alerta registrado para ${notif.technician_name}`;

    const creatorName = notif.created_by_name || '';
    const creatorEmail = notif.created_by_email || '';
    const creatorHtml =
      creatorName || creatorEmail
        ? `
          <div class="detail-value">${escapeHtml(creatorName || creatorEmail)}</div>
          ${creatorName && creatorEmail ? `<div class="detail-sub">${escapeHtml(creatorEmail)}</div>` : ''}
        `
        : '<div class="detail-sub">Registro anterior (sem usuário vinculado)</div>';

    document.getElementById('detail-modal-body').innerHTML = `
      <div class="detail-grid">
        <div class="detail-item detail-item-full">
          <span class="detail-label">Profissional</span>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-top:2px;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="detail-value">${escapeHtml(notif.technician_name)}</span>
              ${roleBadgeHtml(notif.technician_role)}
            </div>
            ${alertBadgeHtml(notif.technician_total_alerts, false)}
          </div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Ordem de Serviço</span>
          <div style="margin-top:2px;"><span class="os-pill">OS ${escapeHtml(notif.service_order_id)}</span></div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Sequência</span>
          <div style="margin-top:2px;"><span class="seq-pill">${notif.alert_sequence}º alerta</span></div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Data do Ocorrido</span>
          <div class="detail-value" style="font-family:var(--font-mono); font-size:13.5px;">${formatDateBR(notif.incident_date || notif.notification_date)}</div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Data da Notificação</span>
          <div class="detail-value" style="font-family:var(--font-mono); font-size:13.5px;">${formatDateBR(notif.notification_date)}</div>
        </div>

        <div class="detail-item detail-item-full">
          <span class="detail-label">Criado por</span>
          ${creatorHtml}
          <div class="detail-sub" style="margin-top:2px;">Registrado em ${escapeHtml(formatTimestampBR(notif.created_at))}</div>
        </div>
      </div>

      <div class="form-group">
        <span class="detail-label">Descrição do Ocorrido</span>
        <div class="detail-desc-box">${escapeHtml(notif.description)}</div>
      </div>

      <div class="detail-footer-actions">
        <button type="button" class="btn btn-action-copy btn-sm" data-action="copy-notif" data-id="${notif.id}">${ICONS.copy}<span>Copiar aviso</span></button>
        <button type="button" class="btn btn-action-edit btn-sm" data-action="edit-from-details" data-id="${notif.id}">${ICONS.edit}<span>Editar</span></button>
        <button type="button" class="btn btn-secondary btn-sm" data-close-modal="modal-notification-details">Fechar</button>
      </div>
    `;

    openModal('modal-notification-details');
  }

  function openConfirmModal(title, message, onConfirm) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    state.confirmCallback = onConfirm;
    openModal('modal-confirm');
  }

  // --- Form Submissions ---
  async function handleSetupSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('setup-form-error');
    errorEl.hidden = true;

    const name = document.getElementById('setup-name').value.trim();
    const email = document.getElementById('setup-email').value.trim();
    const password = document.getElementById('setup-password').value;
    const confirm = document.getElementById('setup-password-confirm').value;

    if (password !== confirm) {
      errorEl.textContent = 'As senhas não coincidem.';
      errorEl.hidden = false;
      return;
    }

    const btn = document.getElementById('btn-setup-submit');
    setButtonLoading(btn, true, 'Criando conta...');
    try {
      const data = await api('/api/auth/setup', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      showToast(`Conta administrador criada! Bem-vindo, ${data.user.name}.`);
      await enterApp(data.user);
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      setButtonLoading(btn, false);
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('login-form-error');
    errorEl.hidden = true;

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const btn = document.getElementById('btn-login-submit');
    setButtonLoading(btn, true, 'Entrando...');
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      document.getElementById('login-password').value = '';
      showToast(`Bem-vindo, ${data.user.name}!`);
      await enterApp(data.user);
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      setButtonLoading(btn, false);
    }
  }

  async function handleLogout() {
    const btn = document.getElementById('btn-logout');
    setButtonLoading(btn, true, '...');
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    } finally {
      setButtonLoading(btn, false);
      state.currentUser = null;
      state.adminUsers = [];
      showAuthScreen(false);
      showToast('Você saiu da conta.');
    }
  }

  async function handleNotificationSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('notif-form-error');
    errorEl.hidden = true;

    const rawIncidentDate = document.getElementById('notif-incident-date').value.trim();
    const isoIncidentDate = parseBRDateToIso(rawIncidentDate);
    if (!isoIncidentDate) {
      errorEl.textContent = 'Informe a data do ocorrido no formato brasileiro DD/MM/AAAA.';
      errorEl.hidden = false;
      document.getElementById('notif-incident-date').focus();
      return;
    }

    const rawDate = document.getElementById('notif-date').value.trim();
    const isoDate = parseBRDateToIso(rawDate);
    if (!isoDate) {
      errorEl.textContent = 'Informe a data da notificação no formato brasileiro DD/MM/AAAA.';
      errorEl.hidden = false;
      document.getElementById('notif-date').focus();
      return;
    }

    const id = document.getElementById('notif-id').value;
    const payload = {
      technician_id: Number(document.getElementById('notif-technician').value),
      service_order_id: document.getElementById('notif-os-id').value.trim(),
      incident_date: isoIncidentDate,
      notification_date: isoDate,
      description: document.getElementById('notif-description').value.trim(),
    };

    const btn = document.getElementById('btn-save-notification');
    setButtonLoading(btn, true, id ? 'Salvando...' : 'Registrando...');

    try {
      if (id) {
        await api(`/api/notifications/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Notificação atualizada com sucesso!');
      } else {
        const res = await api('/api/notifications', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const created = res.notification;
        showToast(
          `Notificação registrada! ${created.technician_name} agora possui ${alertCountLabel(created.technician_total_alerts)}.`
        );
      }

      closeModal('modal-notification');
      await loadAllData();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      setButtonLoading(btn, false);
    }
  }

  async function handleTechnicianSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('tech-form-error');
    errorEl.hidden = true;

    const id = document.getElementById('tech-id').value;
    const payload = {
      name: document.getElementById('tech-name').value.trim(),
      role: document.getElementById('tech-role').value,
      active: document.getElementById('tech-active').checked,
    };

    const btn = document.getElementById('btn-save-technician');
    setButtonLoading(btn, true, id ? 'Salvando...' : 'Cadastrando...');

    try {
      if (id) {
        await api(`/api/technicians/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Cadastro atualizado com sucesso!');
      } else {
        await api('/api/technicians', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`${payload.role} ${payload.name} cadastrado com sucesso!`);
      }

      closeModal('modal-technician');
      await loadAllData();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      setButtonLoading(btn, false);
    }
  }

  async function handleAdminQuickTechSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('admin-tech-error');
    errorEl.hidden = true;

    const name = document.getElementById('admin-tech-name').value.trim();
    const role = document.getElementById('admin-tech-role').value;
    const btn = document.getElementById('btn-admin-add-tech');

    setButtonLoading(btn, true, 'Cadastrando...');
    try {
      await api('/api/technicians', {
        method: 'POST',
        body: JSON.stringify({ name, role }),
      });
      document.getElementById('admin-tech-name').value = '';
      document.getElementById('admin-tech-role').value = 'Técnico';
      showToast(`${role} ${name} cadastrado com sucesso!`);
      await loadAllData();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      setButtonLoading(btn, false);
    }
  }

  async function handleUserSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('user-form-error');
    errorEl.hidden = true;

    const id = document.getElementById('user-id').value;
    const payload = {
      name: document.getElementById('user-name').value.trim(),
      email: document.getElementById('user-email').value.trim(),
      role: document.getElementById('user-role').value,
      password: document.getElementById('user-password').value,
    };

    const btn = document.getElementById('btn-save-user');
    setButtonLoading(btn, true, id ? 'Salvando...' : 'Criando...');

    try {
      if (id) {
        const updateBody = { name: payload.name, role: payload.role };
        if (payload.password) updateBody.password = payload.password;
        await api(`/api/admin/users/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(updateBody),
        });
        showToast('Usuário atualizado com sucesso!');
      } else {
        await api('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`Usuário ${payload.name} criado com sucesso!`);
      }

      closeModal('modal-user');
      await loadAdminUsers(false);
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      setButtonLoading(btn, false);
    }
  }

  function findNotificationById(id) {
    const numId = Number(id);
    return (
      state.notifications.find((n) => n.id === numId) ||
      state.recentNotifications.find((n) => n.id === numId) ||
      null
    );
  }

  async function handleDelegatedClick(e) {
    if (e.target.closest('[data-toggle-theme]')) {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      return;
    }

    if (e.target.closest('[data-install-pwa]')) {
      triggerPwaInstall();
      return;
    }

    const calBtn = e.target.closest('[data-calendar-for]');
    if (calBtn) {
      e.stopPropagation();
      const targetId = calBtn.dataset.calendarFor;
      const pop = document.getElementById('br-calendar-popover');
      if (!pop.hidden && state.calendar.targetInputId === targetId) {
        closeCalendar();
      } else {
        openCalendarFor(targetId);
      }
      return;
    }

    const calNav = e.target.closest('[data-cal-nav]');
    if (calNav) {
      e.stopPropagation();
      const delta = Number(calNav.dataset.calNav);
      state.calendar.month += delta;
      if (state.calendar.month < 0) {
        state.calendar.month = 11;
        state.calendar.year -= 1;
      } else if (state.calendar.month > 11) {
        state.calendar.month = 0;
        state.calendar.year += 1;
      }
      renderCalendarPopover();
      return;
    }

    const calDay = e.target.closest('[data-cal-iso]');
    if (calDay) {
      e.stopPropagation();
      applyCalendarValue(calDay.dataset.calIso);
      return;
    }

    if (e.target.closest('[data-cal-today]')) {
      e.stopPropagation();
      applyCalendarValue(todayIso());
      return;
    }

    if (e.target.closest('[data-cal-clear]')) {
      e.stopPropagation();
      applyCalendarValue('');
      return;
    }

    if (e.target.closest('[data-cal-close]')) {
      e.stopPropagation();
      closeCalendar();
      return;
    }

    if (!e.target.closest('#br-calendar-popover') && !e.target.closest('.br-date-wrap')) {
      closeCalendar();
    }

    if (!e.target.closest('#mobile-account-popover') && !e.target.closest('#btn-mobile-account')) {
      const accPop = document.getElementById('mobile-account-popover');
      if (accPop) accPop.hidden = true;
    }

    if (!e.target.closest('#alert-legend-popover') && !e.target.closest('#btn-alert-legend-info')) {
      const legPop = document.getElementById('alert-legend-popover');
      if (legPop) legPop.hidden = true;
    }

    if (!e.target.closest('#action-menu-popover') && !e.target.closest('[data-action="open-notif-menu"]')) {
      const actPop = document.getElementById('action-menu-popover');
      if (actPop) actPop.hidden = true;
      state.activeMenuNotifId = null;
    }

    const menuExec = e.target.closest('[data-menu-exec]');
    if (menuExec) {
      e.stopPropagation();
      const targetId = state.activeMenuNotifId;
      const mode = menuExec.dataset.menuExec;
      const actPop = document.getElementById('action-menu-popover');
      if (actPop) actPop.hidden = true;
      state.activeMenuNotifId = null;
      if (!targetId) return;

      if (mode === 'view') {
        let notif = findNotificationById(targetId);
        if (!notif) notif = (await api(`/api/notifications/${targetId}`)).notification;
        if (notif) openNotificationDetailsModal(notif);
      } else if (mode === 'copy') {
        let notif = findNotificationById(targetId);
        if (!notif) notif = (await api(`/api/notifications/${targetId}`)).notification;
        if (notif) copyNotificationSummary(notif);
      } else if (mode === 'edit') {
        let notif = findNotificationById(targetId);
        if (!notif) notif = (await api(`/api/notifications/${targetId}`)).notification;
        if (notif) openNotificationModal({ notification: notif });
      } else if (mode === 'delete') {
        openConfirmModal(
          'Excluir notificação',
          'Tem certeza que deseja remover esta notificação? O contador de alertas será recalculado automaticamente.',
          async () => {
            await api(`/api/notifications/${targetId}`, { method: 'DELETE' });
            showToast('Notificação removida e contador atualizado.');
            await loadAllData();
          }
        );
      }
      return;
    }

    const presetBtn = e.target.closest('[data-date-preset]');
    if (presetBtn) {
      applyDatePreset(presetBtn.dataset.datePreset, presetBtn.dataset.presetTarget);
      return;
    }

    const quickRepBtn = e.target.closest('[data-quick-report]');
    if (quickRepBtn) {
      setReportType('general');
      applyDatePreset(quickRepBtn.dataset.quickReport, 'report');
      generateReport();
      return;
    }

    const reopenBtn = e.target.closest('[data-reopen-report]');
    if (reopenBtn) {
      const list = loadRecentReports();
      const item = list[Number(reopenBtn.dataset.reopenReport)];
      if (item) {
        setReportType(item.type);
        if (item.type === 'technician' && item.technicianId) {
          document.getElementById('report-tech-select').value = item.technicianId;
        }
        document.getElementById('report-date-from').value = item.dateFrom ? formatDateBR(item.dateFrom) : '';
        document.getElementById('report-date-to').value = item.dateTo ? formatDateBR(item.dateTo) : '';
        generateReport();
      }
      return;
    }

    const closeTarget = e.target.closest('[data-close-modal]');
    if (closeTarget) {
      closeModal(closeTarget.dataset.closeModal);
      return;
    }

    const kpiTarget = e.target.closest('[data-kpi-go]');
    if (kpiTarget) {
      const dest = kpiTarget.dataset.kpiGo;
      if (dest === 'notifications') {
        clearNotificationFilters();
        switchView('notifications');
      } else if (dest === 'technicians' || dest === 'alerted-technicians') {
        switchView('technicians');
      } else if (dest === 'top-technician') {
        const top = state.summary && state.summary.top_technician;
        if (top && top.id) {
          openTechnicianDrawer(top.id);
        } else {
          switchView('notifications');
        }
      }
      return;
    }

    const goTarget = e.target.closest('[data-go]');
    if (goTarget) {
      switchView(goTarget.dataset.go);
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    const id = Number(actionEl.dataset.id);
    const userId = actionEl.dataset.userId;

    if (action === 'open-notif-menu') {
      e.stopPropagation();
      const pop = document.getElementById('action-menu-popover');
      if (!pop.hidden && state.activeMenuNotifId === id) {
        pop.hidden = true;
        state.activeMenuNotifId = null;
      } else {
        state.activeMenuNotifId = id;
        positionPopoverNear(pop, actionEl, 196);
      }
      return;
    }

    if (action === 'toggle-desc') {
      const card = actionEl.closest('article');
      const descEl = card ? card.querySelector('.notif-card-desc') : null;
      if (descEl) {
        const expanded = descEl.classList.toggle('is-expanded');
        actionEl.textContent = expanded ? 'Ver menos' : 'Ver mais';
      }
      return;
    }

    if (action === 'new-tech') {
      openTechnicianModal();
      return;
    }

    if (action === 'new-notif') {
      openNotificationModal();
      return;
    }

    if (action === 'notify-tech') {
      openNotificationModal({ preselectTechId: id });
      return;
    }

    if (action === 'open-history') {
      openTechnicianDrawer(id);
      return;
    }

    if (action === 'edit-tech') {
      const tech = state.technicians.find((t) => t.id === id);
      if (tech) openTechnicianModal(tech);
      return;
    }

    if (action === 'delete-tech') {
      const tech = state.technicians.find((t) => t.id === id);
      if (!tech) return;
      const warnExtra =
        tech.notification_count === 1
          ? ' A notificação vinculada a ele também será removida.'
          : tech.notification_count > 1
            ? ` As ${tech.notification_count} notificações vinculadas a ele também serão removidas.`
            : '';
      openConfirmModal(
        'Excluir cadastro',
        `Tem certeza que deseja excluir "${tech.name}"?${warnExtra}`,
        async () => {
          await api(`/api/technicians/${id}`, { method: 'DELETE' });
          if (state.drawerTechId === id) closeModal('drawer-tech-history');
          showToast('Cadastro excluído.');
          await loadAllData();
        }
      );
      return;
    }

    if (action === 'view-notif') {
      let notif = findNotificationById(id);
      if (!notif) {
        const res = await api(`/api/notifications/${id}`);
        notif = res.notification;
      }
      if (notif) openNotificationDetailsModal(notif);
      return;
    }

    if (action === 'edit-from-details') {
      closeModal('modal-notification-details');
      let notif = findNotificationById(id);
      if (!notif) {
        const res = await api(`/api/notifications/${id}`);
        notif = res.notification;
      }
      if (notif) openNotificationModal({ notification: notif });
      return;
    }

    if (action === 'copy-notif') {
      let notif = findNotificationById(id);
      if (!notif) {
        const res = await api(`/api/notifications/${id}`);
        notif = res.notification;
      }
      if (notif) copyNotificationSummary(notif);
      return;
    }

    if (action === 'edit-notif') {
      let notif = findNotificationById(id);
      if (!notif) {
        const res = await api(`/api/notifications/${id}`);
        notif = res.notification;
      }
      if (notif) openNotificationModal({ notification: notif });
      return;
    }

    if (action === 'delete-notif') {
      openConfirmModal(
        'Excluir notificação',
        'Tem certeza que deseja remover esta notificação? O contador de alertas será recalculado automaticamente.',
        async () => {
          await api(`/api/notifications/${id}`, { method: 'DELETE' });
          showToast('Notificação removida e contador atualizado.');
          await loadAllData();
        }
      );
      return;
    }

    if (action === 'edit-user') {
      const user = state.adminUsers.find((u) => u.id === userId);
      if (user) openUserModal(user);
      return;
    }

    if (action === 'delete-user') {
      const user = state.adminUsers.find((u) => u.id === userId);
      if (!user) return;
      openConfirmModal(
        'Excluir usuário',
        `Tem certeza que deseja remover o acesso de "${user.name}" (${user.email})?`,
        async () => {
          await api(`/api/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
          showToast('Usuário removido.');
          await loadAdminUsers(false);
        }
      );
      return;
    }

    if (action === 'clear-filters') {
      clearNotificationFilters();
    }
  }

  function clearNotificationFilters() {
    state.filters.notifSearch = '';
    state.filters.notifTechId = '';
    state.filters.notifFrom = '';
    state.filters.notifTo = '';
    document.getElementById('filter-notif-search').value = '';
    document.getElementById('filter-notif-tech').value = '';
    document.getElementById('filter-notif-from').value = '';
    document.getElementById('filter-notif-to').value = '';
    loadNotificationsData(true, true);
  }

  function exportCsv() {
    const params = new URLSearchParams();
    if (state.filters.notifSearch.trim()) params.set('search', state.filters.notifSearch.trim());
    if (state.filters.notifTechId) params.set('technician_id', state.filters.notifTechId);
    if (state.filters.notifFrom) params.set('date_from', state.filters.notifFrom);
    if (state.filters.notifTo) params.set('date_to', state.filters.notifTo);
    const qs = params.toString();
    window.location.href = `/api/notifications/export${qs ? `?${qs}` : ''}`;
  }

  function wireBRDateInputs() {
    document.querySelectorAll('.br-date-input').forEach((input) => {
      input.addEventListener('input', (e) => {
        e.target.value = maskBRDateInput(e.target.value);
      });
    });

    const handleFilterDate = (inputEl, filterKey) => {
      const val = inputEl.value.trim();
      if (!val) {
        state.filters[filterKey] = '';
        loadNotificationsData(true, true);
        return;
      }
      const iso = parseBRDateToIso(val);
      if (iso) {
        state.filters[filterKey] = iso;
        loadNotificationsData(true, true);
      } else if (val.length === 10) {
        showToast('Data inválida. Use o formato DD/MM/AAAA.', true);
      }
    };

    const fromEl = document.getElementById('filter-notif-from');
    const toEl = document.getElementById('filter-notif-to');

    fromEl.addEventListener('change', () => handleFilterDate(fromEl, 'notifFrom'));
    fromEl.addEventListener('input', () => {
      if (!fromEl.value.trim() || fromEl.value.length === 10) {
        handleFilterDate(fromEl, 'notifFrom');
      }
    });

    toEl.addEventListener('change', () => handleFilterDate(toEl, 'notifTo'));
    toEl.addEventListener('input', () => {
      if (!toEl.value.trim() || toEl.value.length === 10) {
        handleFilterDate(toEl, 'notifTo');
      }
    });
  }

  function init() {
    document.addEventListener('click', handleDelegatedClick);

    // Auth listeners
    document.getElementById('form-setup-admin').addEventListener('submit', handleSetupSubmit);
    document.getElementById('form-login').addEventListener('submit', handleLoginSubmit);
    document.getElementById('btn-logout').addEventListener('click', handleLogout);
    document.getElementById('btn-popover-logout').addEventListener('click', () => {
      document.getElementById('mobile-account-popover').hidden = true;
      handleLogout();
    });
    document.getElementById('btn-mobile-account').addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = document.getElementById('mobile-account-popover');
      pop.hidden = !pop.hidden;
    });
    document.getElementById('btn-toggle-mobile-filters').addEventListener('click', () => {
      const toolbar = document.getElementById('notif-toolbar');
      const btn = document.getElementById('btn-toggle-mobile-filters');
      const isOpen = toolbar.classList.toggle('filters-open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    document.getElementById('btn-toggle-login-pass').addEventListener('click', () => {
      const input = document.getElementById('login-password');
      const btn = document.getElementById('btn-toggle-login-pass');
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Mostrar' : 'Ocultar';
    });

    // Nav listeners (desktop sidebar + mobile bottom bar)
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('btn-refresh-data').addEventListener('click', refreshAllWithFeedback);
    document.getElementById('btn-alert-legend-info').addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = document.getElementById('alert-legend-popover');
      if (!pop.hidden) {
        pop.hidden = true;
      } else {
        positionPopoverNear(pop, e.currentTarget, 274);
      }
    });
    document.getElementById('mobile-fab').addEventListener('click', () => openNotificationModal());
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    document.getElementById('btn-new-notification').addEventListener('click', () => openNotificationModal());
    document.getElementById('btn-add-tech-inline').addEventListener('click', () => openTechnicianModal());
    document.getElementById('btn-new-user').addEventListener('click', () => openUserModal());
    document.getElementById('btn-export-csv').addEventListener('click', exportCsv);
    document.getElementById('btn-clear-notif-filters').addEventListener('click', clearNotificationFilters);

    document.getElementById('form-notification').addEventListener('submit', handleNotificationSubmit);
    document.getElementById('form-technician').addEventListener('submit', handleTechnicianSubmit);
    document.getElementById('form-admin-quick-tech').addEventListener('submit', handleAdminQuickTechSubmit);
    document.getElementById('form-user').addEventListener('submit', handleUserSubmit);
    document.getElementById('notif-technician').addEventListener('change', updateNotificationPreview);

    document.getElementById('btn-confirm-action').addEventListener('click', async () => {
      const btn = document.getElementById('btn-confirm-action');
      if (typeof state.confirmCallback === 'function') {
        setButtonLoading(btn, true, 'Excluindo...');
        try {
          await state.confirmCallback();
        } catch (err) {
          showToast(err.message, true);
        } finally {
          setButtonLoading(btn, false);
        }
      }
      state.confirmCallback = null;
      closeModal('modal-confirm');
    });

    // Filters
    let searchTimer = null;
    document.getElementById('filter-notif-search').addEventListener('input', (e) => {
      state.filters.notifSearch = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => loadNotificationsData(true, true), 220);
    });
    document.getElementById('filter-notif-tech').addEventListener('change', (e) => {
      state.filters.notifTechId = e.target.value;
      loadNotificationsData(true, true);
    });

    document.getElementById('filter-tech-search').addEventListener('input', (e) => {
      state.filters.techSearch = e.target.value;
      renderTechniciansGrid();
    });
    document.getElementById('filter-tech-inactive').addEventListener('change', (e) => {
      state.filters.techShowInactive = e.target.checked;
      renderTechniciansGrid();
    });

    // Reports controls
    document.querySelectorAll('.report-type-btn').forEach((btn) => {
      btn.addEventListener('click', () => setReportType(btn.dataset.reportType));
    });
    document.getElementById('btn-generate-report').addEventListener('click', generateReport);
    document.getElementById('btn-clear-report-dates').addEventListener('click', () => {
      document.getElementById('report-date-from').value = '';
      document.getElementById('report-date-to').value = '';
      state.report.dateFrom = '';
      state.report.dateTo = '';
    });
    document.getElementById('btn-report-csv').addEventListener('click', exportReportCsv);
    document.getElementById('btn-report-copy').addEventListener('click', copyReportText);
    document.getElementById('btn-report-print').addEventListener('click', () => window.print());

    wireBRDateInputs();

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal(overlay.id);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const anyPopOpen =
          !document.getElementById('br-calendar-popover').hidden ||
          !document.getElementById('mobile-account-popover').hidden ||
          !document.getElementById('alert-legend-popover').hidden ||
          !document.getElementById('action-menu-popover').hidden;
        if (anyPopOpen) {
          closeAllPopovers();
          return;
        }
        document.querySelectorAll('.modal-overlay.open').forEach((el) => closeModal(el.id));
        closeMobileSidebar();
      }
    });

    window.addEventListener('resize', closeAllPopovers);

    initTheme();
    initPWA();
    initPullToRefresh();
    bootstrapAuth();
  }

  init();
})();
