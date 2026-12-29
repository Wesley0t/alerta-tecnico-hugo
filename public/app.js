(() => {
  const MONTHS_PT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  const MONTHS_SHORT_PT = [
    'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
    'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
  ];
  const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const state = {
    currentUser: null,
    view: 'dashboard',
    summary: null,
    technicians: [],
    allNotifications: [],
    notifications: [],
    recentNotifications: [],
    adminUsers: [],
    deletionRequests: [],
    sheetsStatus: null,
    activeRequests: 0,
    theme: 'light',
    deferredInstallPrompt: null,
    lastSyncTime: '',
    chartRange: '14d',
    chartType: 'area',
    chartSeries: 'all',
    chartBuckets: [],
    dashTeamFilter: 'all',
    dashTeamExpanded: false,
    techCatFilter: 'all',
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
    dashboard: { title: 'Visão Geral' },
    notifications: { title: 'Notificações' },
    technicians: { title: 'Técnicos de Campo' },
    reports: { title: 'Relatórios' },
    admin: { title: 'Administração' },
  };

  function isAdmin() {
    return state.currentUser && state.currentUser.role === 'admin';
  }

  // --- Theme Management (Crisp Light Default + Matte Graphite Dark) ---
  const SUN_SVG =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
  const MOON_SVG =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

  const ICONS = {
    bellPlus:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>',
    history:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
    copy:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    edit:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    trash:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
    dots:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>',
    eye:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
    flag:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>',
  };

  function applyTheme(theme) {
    const resolved = theme === 'dark' ? 'dark' : 'light';
    state.theme = resolved;
    document.documentElement.setAttribute('data-theme', resolved);
    try {
      localStorage.setItem('alerta_theme', resolved);
    } catch {
      // Ignore storage errors
    }

    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#131920' : '#ffffff');
    }

    const contextLabel = resolved === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro';
    document.querySelectorAll('[data-toggle-theme]').forEach((btn) => {
      const icon = btn.querySelector('.theme-icon');
      const label = btn.querySelector('.theme-label');
      const fullLabel = btn.querySelector('.theme-label-full');
      if (icon) icon.innerHTML = resolved === 'dark' ? SUN_SVG : MOON_SVG;
      if (label) label.textContent = resolved === 'dark' ? 'Claro' : 'Escuro';
      if (fullLabel) fullLabel.textContent = contextLabel;
      btn.dataset.context = contextLabel;
    });
  }

  function initTheme() {
    let saved = 'light';
    try {
      const stored = localStorage.getItem('alerta_theme');
      if (stored === 'light' || stored === 'dark') saved = stored;
    } catch {
      // Default light
    }
    applyTheme(saved);
  }

  // --- PWA Registration & Install Prompt ---
  function setInstallButtonsVisible(visible) {
    const topInstall = document.getElementById('top-install-btn');
    const popInstall = document.getElementById('btn-popover-install');
    if (topInstall) topInstall.hidden = !visible;
    if (popInstall) popInstall.hidden = !visible;
  }

  function initPWA() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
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
      showToast('AlertaTécnico instalado no dispositivo.');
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

  function toIsoDate(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function todayIso() {
    return toIsoDate(new Date());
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
    return toIsoDate(dt);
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

  function getSeverityKey(count) {
    if (count >= 3) return 'critical';
    if (count >= 1) return 'warn';
    return 'ok';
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

  function alertCountLabel(count) {
    if (count === 0) return '0 alertas';
    if (count === 1) return '1 alerta';
    return `${count} alertas`;
  }

  function alertBadgeHtml(count, compact = false) {
    const cls = alertBadgeClass(count);
    const label = compact ? String(count) : alertCountLabel(count);
    return `<span class="alert-badge ${cls}">${label}</span>`;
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
    return '<span class="role-pill role-user-badge">Operador</span>';
  }

  function severityLabelText(severity) {
    return String(severity || '').toLowerCase() === 'grave' ? 'Grave' : 'Moderado';
  }

  function severityBadgeHtml(severity) {
    const isGrave = String(severity || '').toLowerCase() === 'grave';
    const cls = isGrave ? 'severity-grave' : 'severity-moderado';
    const label = isGrave ? 'Grave' : 'Moderado';
    return `<span class="severity-badge ${cls}"><span class="severity-dot"></span>${label}</span>`;
  }

  function getSelectedNotificationSeverity() {
    const checked = document.querySelector('input[name="notif-severity"]:checked');
    return checked && checked.value === 'grave' ? 'grave' : 'moderado';
  }

  function setSelectedNotificationSeverity(severity) {
    const val = String(severity || '').toLowerCase() === 'grave' ? 'grave' : 'moderado';
    const input = document.getElementById(`notif-severity-${val}`);
    if (input) input.checked = true;
  }

  function showToast(message, isError = false) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast${isError ? ' toast-error' : ''}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3400);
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
      `NOTIFICAÇÃO DE CAMPO (${notif.alert_sequence}º alerta)`,
      `${notif.technician_role || 'Técnico'}: ${notif.technician_name}`,
      `Gravidade: ${severityLabelText(notif.severity)}`,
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
      showToast(`Resumo da OS ${notif.service_order_id} copiado.`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(`Resumo da OS ${notif.service_order_id} copiado.`);
    }
  }

  // --- Secondary Action Hover Context System ---
  function hideContextTooltip() {
    const tip = document.getElementById('context-tooltip');
    if (tip) tip.hidden = true;
  }

  function showContextTooltipFor(anchor) {
    const tip = document.getElementById('context-tooltip');
    if (!tip || !anchor) return;
    const text = String(anchor.dataset.context || '').trim();
    if (!text) {
      tip.hidden = true;
      return;
    }

    tip.textContent = text;
    tip.hidden = false;

    const rect = anchor.getBoundingClientRect();
    const tipW = tip.offsetWidth || 200;
    const tipH = tip.offsetHeight || 32;

    let left = rect.left + rect.width / 2 - tipW / 2;
    if (left < 12) left = 12;
    if (left + tipW > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - tipW - 12);
    }

    let top = rect.bottom + 8;
    if (top + tipH > window.innerHeight - 12) {
      top = Math.max(12, rect.top - tipH - 8);
    }

    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  function initHoverContextTooltips() {
    let activeAnchor = null;
    const isTouchOrSmall = () =>
      window.innerWidth <= 740 || window.matchMedia('(pointer: coarse)').matches;

    document.addEventListener('mouseover', (e) => {
      if (isTouchOrSmall()) return;
      const target = e.target.closest('[data-context]');
      if (target === activeAnchor) return;
      activeAnchor = target;
      if (target) {
        showContextTooltipFor(target);
      } else {
        hideContextTooltip();
      }
    });

    document.addEventListener('pointerdown', () => {
      activeAnchor = null;
      hideContextTooltip();
    });

    document.addEventListener('focusin', (e) => {
      if (isTouchOrSmall()) return;
      const target = e.target.closest('[data-context]');
      if (target && target.matches(':focus-visible')) {
        activeAnchor = target;
        showContextTooltipFor(target);
      }
    });

    document.addEventListener('focusout', () => {
      activeAnchor = null;
      hideContextTooltip();
    });

    window.addEventListener('scroll', hideContextTooltip, { passive: true });
  }

  function updateDynamicHoverContexts() {
    const now = new Date();
    const curMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const curMonthLabel = `${MONTHS_PT[now.getMonth()]}/${now.getFullYear()}`;
    const today = todayIso();
    const sevenDaysIso = isoDaysAgo(7);

    const all = state.allNotifications;
    const monthCount = all.filter((n) => String(n.notification_date || '').startsWith(curMonthPrefix)).length;
    const todayCount = all.filter((n) => n.notification_date === today).length;
    const sevenDaysCount = all.filter((n) => n.notification_date >= sevenDaysIso && n.notification_date <= today).length;

    // Top "Criar relatório" secondary button shows which month and alert count
    const quickReportBtn = document.getElementById('btn-top-quick-report');
    if (quickReportBtn) {
      quickReportBtn.dataset.context = `Relatório de ${curMonthLabel} · ${alertCountLabel(monthCount)} registrados no mês`;
    }

    // Top "Exportar CSV" secondary button shows scope & exact count
    const exportBtn = document.getElementById('btn-top-export-csv');
    if (exportBtn) {
      const hasNotifFilters = Boolean(
        state.filters.notifSearch.trim() ||
        state.filters.notifTechId ||
        state.filters.notifFrom ||
        state.filters.notifTo
      );
      if (state.view === 'reports' && state.report.lastGenerated) {
        const rep = state.report.lastGenerated;
        exportBtn.dataset.context = `Baixar planilha deste relatório · ${rep.notifications.length} registros (${rep.periodLabel})`;
      } else if (state.view === 'notifications' && hasNotifFilters) {
        exportBtn.dataset.context = `Baixar filtro atual · ${state.notifications.length} registros em CSV (PT-BR)`;
      } else {
        exportBtn.dataset.context = `Baixar histórico completo · ${all.length} registros em CSV (PT-BR)`;
      }
    }

    // Refresh button shows last sync time
    const refreshBtn = document.getElementById('btn-refresh-data');
    if (refreshBtn) {
      refreshBtn.dataset.context = state.lastSyncTime
        ? `Sincronizado às ${state.lastSyncTime} · clique para atualizar`
        : 'Atualizar indicadores e histórico';
    }

    // Clear filters button shows active filter count
    const activeFilterCount =
      (state.filters.notifSearch.trim() ? 1 : 0) +
      (state.filters.notifTechId ? 1 : 0) +
      (state.filters.notifFrom ? 1 : 0) +
      (state.filters.notifTo ? 1 : 0);
    const clearNotifBtn = document.getElementById('btn-clear-notif-filters');
    if (clearNotifBtn) {
      clearNotifBtn.dataset.context = activeFilterCount
        ? `Remover ${activeFilterCount} ${activeFilterCount === 1 ? 'filtro ativo' : 'filtros ativos'}`
        : 'Nenhum filtro aplicado no momento';
    }

    // Preset chips (both in Notifications and Reports) show exact dates & counts on hover
    document.querySelectorAll('[data-date-preset]').forEach((chip) => {
      const preset = chip.dataset.datePreset;
      if (preset === 'today') {
        chip.dataset.context = `Hoje (${formatDateBR(today)}) · ${alertCountLabel(todayCount)}`;
      } else if (preset === '7d') {
        chip.dataset.context = `${formatDateCompactBR(sevenDaysIso)} a ${formatDateCompactBR(today)} · ${alertCountLabel(sevenDaysCount)}`;
      } else if (preset === 'month') {
        chip.dataset.context = `${curMonthLabel} · ${alertCountLabel(monthCount)}`;
      } else if (preset === 'all') {
        chip.dataset.context = `Todo o histórico · ${alertCountLabel(all.length)}`;
      }
    });

    // Generate Report button shows exact target report context
    const genBtn = document.getElementById('btn-generate-report');
    if (genBtn) {
      const fromVal = document.getElementById('report-date-from').value.trim();
      const toVal = document.getElementById('report-date-to').value.trim();
      const periodCtx =
        fromVal && toVal
          ? `${fromVal} a ${toVal}`
          : fromVal
            ? `a partir de ${fromVal}`
            : toVal
              ? `até ${toVal}`
              : `histórico completo (${all.length} registros)`;
      genBtn.dataset.context =
        state.report.type === 'technician'
          ? `Emitir ficha individual · ${periodCtx}`
          : `Emitir consolidado geral · ${periodCtx}`;
    }

    // Workspace context tag (factual operational summary at top, zero redundant prose)
    const contextTag = document.getElementById('workspace-context-tag');
    if (contextTag) {
      if (state.view === 'dashboard') {
        contextTag.textContent = `${MONTHS_PT[now.getMonth()]} ${now.getFullYear()}`;
      } else if (state.view === 'notifications') {
        contextTag.textContent = `${state.notifications.length} ${state.notifications.length === 1 ? 'registro exibido' : 'registros exibidos'}`;
      } else if (state.view === 'technicians') {
        const activeCount = state.technicians.filter((t) => t.active).length;
        contextTag.textContent = `${activeCount}/${state.technicians.length} ativos`;
      } else if (state.view === 'reports') {
        contextTag.textContent = curMonthLabel;
      } else if (state.view === 'admin') {
        contextTag.textContent = 'Controle de acesso';
      }
    }
  }

  // --- Auth Neon-Blue Microparticles Engine (runs ONLY while Login Screen is visible) ---
  const authParticles = {
    rafId: null,
    running: false,
    initialized: false,
    width: 0,
    height: 0,
    dpr: 1,
    nodes: [],
    pointer: { x: -9999, y: -9999, active: false },
  };

  function seedAuthParticleNodes(w, h) {
    const area = w * h;
    const count = Math.max(60, Math.min(125, Math.round(area / 11000)));
    const palette = [
      { r: 0, g: 229, b: 255 },   // Electric Neon Cyan-Blue
      { r: 56, g: 189, b: 248 },  // Sky Neon Blue
      { r: 59, g: 130, b: 246 },  // Signal Cobalt
      { r: 125, g: 211, b: 252 }, // Soft Ice Highlight
    ];

    authParticles.nodes = Array.from({ length: count }, (_, idx) => {
      const col = palette[idx % palette.length];
      const isBrightNode = idx % 4 === 0;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45 - 0.06,
        radius: isBrightNode ? 1.9 + Math.random() * 1.2 : 0.9 + Math.random() * 1.15,
        alpha: isBrightNode ? 0.8 + Math.random() * 0.2 : 0.36 + Math.random() * 0.44,
        pulseSpeed: 0.014 + Math.random() * 0.024,
        pulsePhase: Math.random() * Math.PI * 2,
        glow: isBrightNode,
        color: col,
      };
    });
  }

  function resizeAuthParticlesCanvas() {
    const canvas = document.getElementById('auth-particles-canvas');
    if (!canvas) return;
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    authParticles.width = w;
    authParticles.height = h;
    authParticles.dpr = dpr;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    seedAuthParticleNodes(w, h);
  }

  function drawAuthParticlesFrame(animate = true) {
    const canvas = document.getElementById('auth-particles-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: w, height: h, dpr, nodes, pointer } = authParticles;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const linkDist = 128;
    const linkDistSq = linkDist * linkDist;
    const ptrDist = 165;
    const ptrDistSq = ptrDist * ptrDist;

    // Update positions & draw subtle optical network links
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      if (animate) {
        p.x += p.vx;
        p.y += p.vy;
        p.pulsePhase += p.pulseSpeed;

        if (p.x < -12) p.x = w + 12;
        else if (p.x > w + 12) p.x = -12;
        if (p.y < -12) p.y = h + 12;
        else if (p.y > h + 12) p.y = -12;
      }

      for (let j = i + 1; j < nodes.length; j++) {
        const q = nodes[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < linkDistSq) {
          const ratio = 1 - Math.sqrt(dSq) / linkDist;
          ctx.strokeStyle = `rgba(56, 189, 248, ${(ratio * 0.14).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }

      if (pointer.active) {
        const pdx = pointer.x - p.x;
        const pdy = pointer.y - p.y;
        const pdSq = pdx * pdx + pdy * pdy;
        if (pdSq < ptrDistSq) {
          const pRatio = 1 - Math.sqrt(pdSq) / ptrDist;
          ctx.strokeStyle = `rgba(0, 229, 255, ${(pRatio * 0.26).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
          if (animate) {
            p.x += pdx * 0.003;
            p.y += pdy * 0.003;
          }
        }
      }
    }

    // Draw glowing neon-blue microparticles
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      const twinkle = 0.78 + 0.22 * Math.sin(p.pulsePhase);
      const a = Math.min(1, p.alpha * twinkle);
      const { r, g, b } = p.color;

      if (p.glow) {
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 5.2);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(a * 0.48).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(14, 165, 233, ${(a * 0.16).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 5.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function stepAuthParticles() {
    if (!authParticles.running) return;
    if (!document.hidden) {
      drawAuthParticlesFrame(true);
    }
    authParticles.rafId = window.requestAnimationFrame(stepAuthParticles);
  }

  function startAuthParticles() {
    const screen = document.getElementById('auth-screen');
    if (!screen || screen.hidden) return;

    if (!authParticles.initialized) {
      authParticles.initialized = true;
      window.addEventListener('resize', () => {
        if (!document.getElementById('auth-screen').hidden) {
          resizeAuthParticlesCanvas();
          if (!authParticles.running) drawAuthParticlesFrame(false);
        }
      });
      screen.addEventListener('mousemove', (e) => {
        authParticles.pointer.x = e.clientX;
        authParticles.pointer.y = e.clientY;
        authParticles.pointer.active = true;
      });
      screen.addEventListener('mouseleave', () => {
        authParticles.pointer.active = false;
      });
    }

    resizeAuthParticlesCanvas();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      authParticles.running = false;
      drawAuthParticlesFrame(false);
      return;
    }

    if (!authParticles.running) {
      authParticles.running = true;
      authParticles.rafId = window.requestAnimationFrame(stepAuthParticles);
    }
  }

  function stopAuthParticles() {
    authParticles.running = false;
    authParticles.pointer.active = false;
    if (authParticles.rafId !== null) {
      window.cancelAnimationFrame(authParticles.rafId);
      authParticles.rafId = null;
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
    startAuthParticles();

    const setupForm = document.getElementById('form-setup-admin');
    const loginForm = document.getElementById('form-login');
    const subtitle = document.getElementById('auth-subtitle');

    if (needsSetup) {
      setupForm.hidden = false;
      loginForm.hidden = true;
      subtitle.textContent = 'Configuração inicial da conta de administrador';
      setTimeout(() => document.getElementById('setup-name').focus(), 50);
    } else {
      setupForm.hidden = true;
      loginForm.hidden = false;
      subtitle.textContent = 'Insira suas credenciais corporativas para continuar';
      setTimeout(() => document.getElementById('login-email').focus(), 50);
    }
  }

  function applyRolePermissions() {
    const admin = isAdmin();
    document.getElementById('nav-admin').hidden = !admin;
    const bottomAdmin = document.getElementById('bottom-nav-admin');
    if (bottomAdmin) bottomAdmin.hidden = !admin;
    document.getElementById('tech-restricted-hint').hidden = admin;

    // Normal users request deletion instead of deleting directly
    const menuDelete = document.querySelector('#action-menu-popover [data-menu-exec="delete"]');
    const menuReqDelete = document.querySelector('#action-menu-popover [data-menu-exec="request-delete"]');
    const divider = document.querySelector('#action-menu-popover .action-menu-divider');
    if (menuDelete) menuDelete.hidden = !admin;
    if (menuReqDelete) menuReqDelete.hidden = admin;
    if (divider) divider.hidden = false;

    const user = state.currentUser;
    const currentUserNameEl = document.getElementById('current-user-name');
    if (currentUserNameEl) currentUserNameEl.textContent = user ? user.name : '—';
    const rolePill = document.getElementById('current-user-role');
    if (rolePill) {
      rolePill.textContent = admin ? 'Admin' : 'Operador';
      rolePill.classList.toggle('is-admin', admin);
    }

    const initialsEl = document.getElementById('mobile-account-initials');
    if (initialsEl) initialsEl.textContent = user ? getInitials(user.name) : 'U';
    const popName = document.getElementById('popover-user-name');
    if (popName) popName.textContent = user ? user.name : '—';
    const popEmail = document.getElementById('popover-user-email');
    if (popEmail) popEmail.textContent = user ? user.email : '—';
    const popRole = document.getElementById('popover-user-role');
    if (popRole) {
      popRole.textContent = admin ? 'Administrador' : 'Operador';
      popRole.classList.toggle('is-admin', admin);
    }

    if (!admin && state.view === 'admin') {
      switchView('dashboard');
    }
    syncTopActionButtons();
  }

  function syncTopActionButtons() {
    const admin = isAdmin();
    const viewName = state.view;

    const topNewNotif = document.getElementById('btn-new-notification');
    const fab = document.getElementById('mobile-fab');
    const addTechBtn = document.getElementById('btn-add-tech-inline');
    const newUserBtn = document.getElementById('btn-new-user-top');
    const quickRepBtn = document.getElementById('btn-top-quick-report');
    const exportCsvBtn = document.getElementById('btn-top-export-csv');

    const showNewNotif = viewName === 'dashboard' || viewName === 'notifications' || viewName === 'technicians';
    if (topNewNotif) topNewNotif.hidden = !showNewNotif;
    if (fab) fab.hidden = !(viewName === 'dashboard' || viewName === 'notifications');

    if (addTechBtn) addTechBtn.hidden = !(admin && viewName === 'technicians');
    if (newUserBtn) newUserBtn.hidden = !(admin && viewName === 'admin');
    if (quickRepBtn) quickRepBtn.hidden = viewName === 'reports' || viewName === 'admin';
    if (exportCsvBtn) exportCsvBtn.hidden = viewName === 'admin';
  }

  async function enterApp(user) {
    stopAuthParticles();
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
    const popWidth = 272;
    const popHeight = pop.offsetHeight || 288;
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
  function hasActiveNotificationFilters() {
    return Boolean(
      state.filters.notifSearch.trim() ||
      state.filters.notifTechId ||
      state.filters.notifFrom ||
      state.filters.notifTo
    );
  }

  async function loadAllData(showSkeletons = false) {
    if (showSkeletons) {
      renderSkeletonList(document.getElementById('dashboard-tech-list'), 4);
      renderSkeletonList(document.getElementById('dashboard-recent-list'), 3);
      renderLoadingBox(document.getElementById('notifications-table-wrap'), 'Carregando notificações...');
      renderLoadingBox(document.getElementById('technicians-grid'), 'Carregando técnicos...');
    }

    const tasks = [api('/api/dashboard'), api('/api/notifications')];
    if (hasActiveNotificationFilters()) {
      tasks.push(loadNotificationsData(false, false));
    } else {
      tasks.push(Promise.resolve(null));
    }
    if (isAdmin()) {
      tasks.push(api('/api/admin/users'));
      tasks.push(api('/api/admin/deletion-requests?status=pending').catch(() => ({ deletion_requests: [] })));
    }

    const [dashData, allNotifData, filteredNotifData, usersData, delReqData] = await Promise.all(tasks);
    state.summary = dashData.summary;
    state.technicians = dashData.technicians;
    state.recentNotifications = dashData.recent_notifications;
    state.allNotifications = allNotifData.notifications || [];
    state.notifications = filteredNotifData !== null ? filteredNotifData : state.allNotifications;

    if (usersData) {
      state.adminUsers = usersData.users || [];
    }
    if (delReqData) {
      state.deletionRequests = delReqData.deletion_requests || [];
    } else if (!isAdmin()) {
      state.deletionRequests = [];
    }

    const now = new Date();
    state.lastSyncTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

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
      renderLoadingBox(document.getElementById('notifications-table-wrap'), 'Filtrando registros...');
    }

    const params = new URLSearchParams();
    if (state.filters.notifSearch.trim()) params.set('search', state.filters.notifSearch.trim());
    if (state.filters.notifTechId) params.set('technician_id', state.filters.notifTechId);
    if (state.filters.notifFrom) params.set('date_from', state.filters.notifFrom);
    if (state.filters.notifTo) params.set('date_to', state.filters.notifTo);

    const qs = params.toString();
    const data = await api(`/api/notifications${qs ? `?${qs}` : ''}`);
    state.notifications = data.notifications;
    if (!qs) {
      state.allNotifications = data.notifications;
    }
    if (shouldRender) {
      renderNotificationsTable();
      updateDynamicHoverContexts();
    }
    return data.notifications;
  }

  async function loadAdminUsers(showLoader = true) {
    if (!isAdmin()) return;
    if (showLoader) {
      renderLoadingBox(document.getElementById('admin-users-table-wrap'), 'Carregando contas...');
    }
    const [data, sheetsStatus, delReqData] = await Promise.all([
      api('/api/admin/users'),
      api('/api/admin/google-sheets/status').catch(() => null),
      api('/api/admin/deletion-requests?status=pending').catch(() => ({ deletion_requests: [] })),
    ]);
    state.adminUsers = data.users || [];
    state.sheetsStatus = sheetsStatus;
    state.deletionRequests = (delReqData && delReqData.deletion_requests) || [];
    renderAdminPanel();
  }

  function renderSheetsSyncCard() {
    const pill = document.getElementById('sheets-status-pill');
    const desc = document.getElementById('sheets-status-desc');
    const errBox = document.getElementById('sheets-sync-error');
    const btn = document.getElementById('btn-sync-sheets');
    if (!pill || !desc || !btn) return;

    const st = state.sheetsStatus;
    if (!st) {
      pill.textContent = 'Verificando...';
      pill.className = 'status-pill status-inactive';
      btn.disabled = true;
      return;
    }

    if (!st.configured) {
      pill.textContent = 'Não configurada';
      pill.className = 'status-pill status-inactive';
      desc.innerHTML =
        'Configure <code>GOOGLE_SHEETS_WEBHOOK_URL</code> no <code>.env</code> (ou na Vercel) usando o script em <code>google-sheets/Code.gs</code> para salvar automaticamente cada alerta no Google Drive.';
      btn.disabled = true;
      if (errBox) errBox.hidden = true;
      return;
    }

    pill.textContent = 'Conectada';
    pill.className = 'status-pill status-active';
    btn.disabled = false;
    const lastText = st.last_sync_at
      ? `Última sincronização em ${formatTimestampBR(st.last_sync_at)}.`
      : 'Pronta para sincronizar. Novos alertas, edições e exclusões são salvos automaticamente.';
    desc.textContent = lastText;

    if (errBox) {
      if (st.last_error) {
        errBox.textContent = `Último aviso: ${st.last_error}`;
        errBox.hidden = false;
      } else {
        errBox.hidden = true;
      }
    }
  }

  async function handleManualSheetsSync() {
    const btn = document.getElementById('btn-sync-sheets');
    const errBox = document.getElementById('sheets-sync-error');
    if (errBox) errBox.hidden = true;
    setButtonLoading(btn, true, 'Sincronizando...');
    try {
      const res = await api('/api/admin/google-sheets/sync', { method: 'POST' });
      state.sheetsStatus = res.status || state.sheetsStatus;
      renderSheetsSyncCard();
      showToast(
        `Planilha atualizada: ${res.notifications_synced} alertas e ${res.technicians_synced} profissionais sincronizados.`
      );
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
      showToast(err.message, true);
    } finally {
      setButtonLoading(btn, false);
    }
  }

  // --- Rendering ---
  function renderAll() {
    renderDashboard();
    renderTechnicianFilterSelect();
    renderReportTechnicianSelect();
    renderNotificationsTable();
    renderTechniciansGrid();
    updateAdminPendingBadges();
    if (isAdmin()) {
      renderAdminPanel();
    }
    updateDynamicHoverContexts();
  }

  function updateAdminPendingBadges() {
    const count = isAdmin() ? state.deletionRequests.length : 0;
    const navBadge = document.getElementById('nav-admin-badge');
    const bottomBadge = document.getElementById('bottom-nav-admin-badge');
    const banner = document.getElementById('admin-pending-deletion-banner');
    const bannerText = document.getElementById('admin-pending-deletion-text');

    if (navBadge) {
      navBadge.textContent = String(count);
      navBadge.hidden = count === 0;
    }
    if (bottomBadge) {
      bottomBadge.textContent = String(count);
      bottomBadge.hidden = count === 0;
    }
    if (banner && bannerText) {
      banner.hidden = count === 0;
      if (count > 0) {
        bannerText.textContent =
          count === 1
            ? 'Há 1 solicitação de exclusão pendente de análise.'
            : `Há ${count} solicitações de exclusão pendentes de análise.`;
      }
    }
  }

  function renderDashboard() {
    if (!state.summary) return;
    const s = state.summary;
    const now = new Date();
    const curMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthCount = state.allNotifications.filter((n) =>
      String(n.notification_date || '').startsWith(curMonthPrefix)
    ).length;

    // 1. Volume & Separated Severity Status Cards (Zero Duplicated Values)
    const activeTechs = state.technicians.filter((t) => t.active);
    const denom = activeTechs.length || 1;
    const okCount = activeTechs.filter((t) => t.notification_count === 0).length;
    const warnCount = activeTechs.filter((t) => t.notification_count >= 1 && t.notification_count <= 2).length;
    const critCount = activeTechs.filter((t) => t.notification_count >= 3).length;

    const okPct = activeTechs.length ? Math.round((okCount / denom) * 100) : 0;
    const warnPct = activeTechs.length ? Math.round((warnCount / denom) * 100) : 0;
    const critPct = activeTechs.length ? Math.round((critCount / denom) * 100) : 0;
    const monthSharePct = s.total_notifications
      ? Math.min(100, Math.round((monthCount / s.total_notifications) * 100))
      : 0;

    document.getElementById('kpi-total-notifications').textContent = s.total_notifications;
    document.getElementById('kpi-last-7-days').textContent = `${s.notifications_last_7_days} em 7d`;
    document.getElementById('kpi-bar-total').style.width = `${monthSharePct}%`;
    document.getElementById('kpi-month-summary').textContent = `${monthCount} em ${MONTHS_PT[now.getMonth()]}`;
    document.getElementById('stat-card-total').dataset.context = `Abrir histórico completo (${s.total_notifications} registros)`;

    document.getElementById('kpi-status-ok').textContent = okCount;
    document.getElementById('kpi-status-ok-pct').textContent = `${okPct}%`;
    document.getElementById('kpi-bar-ok').style.width = `${okPct}%`;
    document.getElementById('kpi-status-ok-meta').textContent = `de ${activeTechs.length} ativos sem ocorrências`;
    document.getElementById('stat-card-ok').dataset.context = `Filtrar profissionais regulares (${okCount})`;

    document.getElementById('kpi-status-warn').textContent = warnCount;
    document.getElementById('kpi-status-warn-pct').textContent = `${warnPct}%`;
    document.getElementById('kpi-bar-warn').style.width = `${warnPct}%`;
    document.getElementById('kpi-status-warn-meta').textContent = 'com 1 ou 2 notificações';
    document.getElementById('stat-card-warn').dataset.context = `Filtrar profissionais em atenção (${warnCount})`;

    document.getElementById('kpi-status-critical').textContent = critCount;
    document.getElementById('kpi-status-critical-pct').textContent = `${critPct}%`;
    document.getElementById('kpi-bar-critical').style.width = `${critPct}%`;
    document.getElementById('kpi-status-critical-meta').textContent = 'com 3 ou mais notificações';
    document.getElementById('stat-card-critical').dataset.context = `Filtrar profissionais em nível crítico (${critCount})`;

    ['ok', 'warn', 'critical'].forEach((key) => {
      const card = document.getElementById(`stat-card-${key}`);
      if (card) card.classList.toggle('is-active-filter', state.dashTeamFilter === key);
    });

    // 2. Main Analytical Chart + Dedicated Category Cards
    renderDashboardChart();
    renderCategoryCards();

    // 3. Unified Team List (with inline severity filter tabs)
    renderDashboardTeamList();

    // 4. Recent Occurrences Feed
    const recentEl = document.getElementById('dashboard-recent-list');
    const linkGoNotif = document.getElementById('link-go-notifications');
    if (linkGoNotif) {
      linkGoNotif.dataset.context = `Abrir tabela completa com ${s.total_notifications} notificações`;
    }

    if (!state.recentNotifications.length) {
      recentEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
          </div>
          <h3>Sem ocorrências registradas</h3>
          <p>Utilize o botão <strong>Nova Notificação</strong> no topo para lançar o primeiro registro.</p>
        </div>
      `;
    } else {
      recentEl.innerHTML = state.recentNotifications
        .slice(0, 6)
        .map((n) => renderCompactNotificationItem(n, 'recent-item'))
        .join('');
    }
  }

  function renderCategoryCards() {
    const all = state.allNotifications;
    const totalNotifs = all.length;

    const techProfessionals = state.technicians.filter((t) => (t.role || 'Técnico') !== 'Auxiliar');
    const auxProfessionals = state.technicians.filter((t) => t.role === 'Auxiliar');

    const techAlerts = all.filter((n) => (n.technician_role || 'Técnico') !== 'Auxiliar').length;
    const auxAlerts = all.filter((n) => n.technician_role === 'Auxiliar').length;

    const techShare = totalNotifs ? Math.round((techAlerts / totalNotifs) * 100) : 0;
    const auxShare = totalNotifs ? Math.round((auxAlerts / totalNotifs) * 100) : 0;

    const techAvg = techProfessionals.length
      ? (techAlerts / techProfessionals.length).toFixed(1).replace('.', ',')
      : '0,0';
    const auxAvg = auxProfessionals.length
      ? (auxAlerts / auxProfessionals.length).toFixed(1).replace('.', ',')
      : '0,0';

    document.getElementById('cat-tech-share').textContent = `${techShare}% do volume`;
    document.getElementById('cat-tech-alerts').textContent = techAlerts;
    document.getElementById('cat-tech-headcount').textContent = `${techProfessionals.length} prof.`;
    document.getElementById('cat-tech-avg').textContent = `média ${techAvg}/téc.`;
    document.getElementById('cat-card-tech').dataset.context = `Ver os ${techProfessionals.length} técnicos cadastrados`;

    document.getElementById('cat-aux-share').textContent = `${auxShare}% do volume`;
    document.getElementById('cat-aux-alerts').textContent = auxAlerts;
    document.getElementById('cat-aux-headcount').textContent = `${auxProfessionals.length} prof.`;
    document.getElementById('cat-aux-avg').textContent = `média ${auxAvg}/aux.`;
    document.getElementById('cat-card-aux').dataset.context = `Ver os ${auxProfessionals.length} auxiliares cadastrados`;

    let sameDay = 0;
    let delayed = 0;
    all.forEach((n) => {
      const inc = n.incident_date || n.notification_date;
      if (inc === n.notification_date) sameDay += 1;
      else delayed += 1;
    });

    const activeCount = state.technicians.filter((t) => t.active).length;
    const inactiveCount = state.technicians.length - activeCount;

    document.getElementById('cat-team-active-label').textContent = `${activeCount}/${state.technicians.length} ativos`;
    document.getElementById('cat-sameday-count').textContent = sameDay;
    document.getElementById('cat-delayed-count').textContent = delayed;
    document.getElementById('cat-inactive-sub').textContent = 'dias seguintes';
  }

  function buildChartBuckets(rangeKey) {
    const all = state.allNotifications;
    const now = new Date();
    const buckets = [];

    if (rangeKey === '6m') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const y = d.getFullYear();
        const m = d.getMonth();
        const key = `${y}-${String(m + 1).padStart(2, '0')}`;
        buckets.push({
          key,
          xLabel: `${MONTHS_SHORT_PT[m]}/${String(y).slice(-2)}`,
          tooltipTitle: `${MONTHS_PT[m]} de ${y}`,
          showTick: true,
          tech: 0,
          aux: 0,
          total: 0,
          items: [],
        });
      }
      const map = new Map(buckets.map((b) => [b.key, b]));
      all.forEach((n) => {
        const key = String(n.notification_date || '').slice(0, 7);
        const b = map.get(key);
        if (!b) return;
        if (n.technician_role === 'Auxiliar') b.aux += 1;
        else b.tech += 1;
        b.total += 1;
        b.items.push(n);
      });
    } else {
      const days = rangeKey === '14d' ? 14 : 30;
      const tickStep = rangeKey === '14d' ? 2 : 5;
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const iso = toIsoDate(d);
        const wd = WEEKDAYS_PT[d.getDay()];
        const idxFromStart = days - 1 - i;
        const showTick = i === 0 || idxFromStart === 0 || idxFromStart % tickStep === 0;
        buckets.push({
          key: iso,
          xLabel: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
          tooltipTitle: `${wd}, ${formatDateBR(iso)}`,
          showTick,
          tech: 0,
          aux: 0,
          total: 0,
          items: [],
        });
      }
      const map = new Map(buckets.map((b) => [b.key, b]));
      all.forEach((n) => {
        const b = map.get(n.notification_date);
        if (!b) return;
        if (n.technician_role === 'Auxiliar') b.aux += 1;
        else b.tech += 1;
        b.total += 1;
        b.items.push(n);
      });
    }

    return buckets;
  }

  function topRoundedBarPath(x, y, w, h, r = 3) {
    if (h <= 0) return '';
    const rad = Math.min(r, w / 2, h);
    return `M${x.toFixed(1)},${(y + h).toFixed(1)} V${(y + rad).toFixed(1)} Q${x.toFixed(1)},${y.toFixed(1)} ${(x + rad).toFixed(1)},${y.toFixed(1)} H${(x + w - rad).toFixed(1)} Q${(x + w).toFixed(1)},${y.toFixed(1)} ${(x + w).toFixed(1)},${(y + rad).toFixed(1)} V${(y + h).toFixed(1)} Z`;
  }

  // Fritsch-Carlson Monotone Cubic Spline (smooth curve with zero overshoot below y=0)
  function buildMonotoneSplinePath(pts) {
    const n = pts.length;
    if (n === 0) return '';
    if (n === 1) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    if (n === 2) {
      return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} L${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
    }

    const dx = new Array(n - 1);
    const dy = new Array(n - 1);
    const m = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1].x - pts[i].x;
      dy[i] = pts[i + 1].y - pts[i].y;
      m[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
    }

    const t = new Array(n);
    t[0] = m[0];
    t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] <= 0) {
        t[i] = 0;
      } else {
        t[i] = (m[i - 1] + m[i]) / 2;
      }
    }

    for (let i = 0; i < n - 1; i++) {
      if (m[i] === 0) {
        t[i] = 0;
        t[i + 1] = 0;
      } else {
        const a = t[i] / m[i];
        const b = t[i + 1] / m[i];
        const s = a * a + b * b;
        if (s > 9) {
          const tau = 3 / Math.sqrt(s);
          t[i] = tau * a * m[i];
          t[i + 1] = tau * b * m[i];
        }
      }
    }

    let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i];
      const cp1x = pts[i].x + h / 3;
      const cp1y = pts[i].y + (t[i] * h) / 3;
      const cp2x = pts[i + 1].x - h / 3;
      const cp2y = pts[i + 1].y - (t[i + 1] * h) / 3;
      d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
    }
    return d;
  }

  function getBucketSeriesValue(bucket) {
    if (state.chartSeries === 'tech') return bucket.tech;
    if (state.chartSeries === 'aux') return bucket.aux;
    return bucket.total;
  }

  function renderDashboardChart() {
    const wrap = document.getElementById('dashboard-chart-svg-wrap');
    const tooltip = document.getElementById('chart-tooltip');
    if (!wrap) return;
    if (tooltip) tooltip.hidden = true;

    const buckets = buildChartBuckets(state.chartRange);
    state.chartBuckets = buckets;

    const periodTech = buckets.reduce((acc, b) => acc + b.tech, 0);
    const periodAux = buckets.reduce((acc, b) => acc + b.aux, 0);
    const periodAll = periodTech + periodAux;

    const allLbl = document.getElementById('legend-all-label');
    if (allLbl) allLbl.textContent = `Todos (${periodAll})`;
    document.getElementById('legend-tech-label').textContent = `Técnicos (${periodTech})`;
    document.getElementById('legend-aux-label').textContent = `Auxiliares (${periodAux})`;

    document.querySelectorAll('[data-chart-range]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.chartRange === state.chartRange);
    });
    document.querySelectorAll('[data-chart-type]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.chartType === state.chartType);
    });
    document.querySelectorAll('[data-chart-series]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.chartSeries === state.chartSeries);
    });

    // Update period summary strip
    const values = buckets.map((b) => getBucketSeriesValue(b));
    const seriesTotal = values.reduce((a, b) => a + b, 0);
    const avg = buckets.length ? seriesTotal / buckets.length : 0;
    const activeSlots = values.filter((v) => v > 0).length;
    let peakVal = 0;
    let peakLabel = '';
    buckets.forEach((b, idx) => {
      const v = values[idx];
      if (v > peakVal) {
        peakVal = v;
        peakLabel = b.xLabel;
      }
    });

    const isMonthly = state.chartRange === '6m';
    const avgStr = avg.toFixed(1).replace('.', ',');
    document.getElementById('chart-stat-total').textContent = alertCountLabel(seriesTotal);
    document.getElementById('chart-stat-avg-label').textContent = isMonthly ? 'Média mensal' : 'Média diária';
    document.getElementById('chart-stat-avg').textContent = `${avgStr} / ${isMonthly ? 'mês' : 'dia'}`;
    document.getElementById('chart-stat-peak').textContent = peakVal > 0 ? `${peakVal} (${peakLabel})` : '—';
    document.getElementById('chart-stat-freq-label').textContent = isMonthly ? 'Meses com alerta' : 'Dias com alerta';
    document.getElementById('chart-stat-freq').textContent = `${activeSlots} de ${buckets.length}`;

    const W = 720;
    const H = 224;
    const padL = 38;
    const padR = 20;
    const padT = 26;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const baseY = padT + plotH;

    // Smart tight Y-axis scale (no wasted top whitespace)
    const rawMax = Math.max(0, ...values);
    const step = rawMax <= 3 ? 1 : rawMax <= 8 ? 2 : Math.ceil(rawMax / 4);
    const yMax = rawMax === 0 ? 3 : Math.max(rawMax + (rawMax <= 2 ? 1 : 0), Math.ceil(rawMax / step) * step);
    const yTicks = [];
    for (let v = 0; v <= yMax; v += step) {
      yTicks.push(v);
    }

    const colW = plotW / buckets.length;
    const yPos = (val) => padT + plotH - (val / yMax) * plotH;
    const activeColor = state.chartSeries === 'aux' ? 'var(--chart-aux)' : 'var(--chart-tech)';

    const gridHtml = yTicks
      .map((v) => {
        const y = yPos(v).toFixed(1);
        const isZero = v === 0;
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}"
            stroke="var(--chart-grid)"
            stroke-width="1"
            ${isZero ? '' : 'stroke-dasharray="3 4"'} />
          <text x="${padL - 10}" y="${(Number(y) + 4).toFixed(1)}"
            text-anchor="end"
            fill="var(--chart-axis)"
            font-family="var(--font-mono)"
            font-size="11">${v}</text>
        `;
      })
      .join('');

    // Average reference line when there is activity
    let avgLineHtml = '';
    if (avg > 0) {
      const avgY = yPos(avg).toFixed(1);
      avgLineHtml = `
        <line x1="${padL}" y1="${avgY}" x2="${W - padR}" y2="${avgY}"
          stroke="${activeColor}" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="4 4" pointer-events="none" />
        <text x="${W - padR}" y="${(Number(avgY) - 5).toFixed(1)}"
          text-anchor="end" fill="${activeColor}" opacity="0.8"
          font-family="var(--font-mono)" font-size="10" font-weight="600" pointer-events="none">média ${avgStr}</text>
      `;
    }

    let seriesVisualHtml = '';
    let interactiveGroupsHtml = '';

    if (state.chartType === 'area') {
      const pts = buckets.map((b, i) => ({
        x: padL + i * colW + colW / 2,
        y: yPos(values[i]),
      }));
      const linePath = buildMonotoneSplinePath(pts);
      const areaPath = pts.length
        ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${baseY.toFixed(1)} L${pts[0].x.toFixed(1)},${baseY.toFixed(1)} Z`
        : '';

      seriesVisualHtml = `
        ${areaPath ? `<path d="${areaPath}" fill="url(#chartAreaGrad)" pointer-events="none" />` : ''}
        ${linePath ? `<path d="${linePath}" fill="none" stroke="${activeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" />` : ''}
      `;

      interactiveGroupsHtml = buckets
        .map((b, i) => {
          const val = values[i];
          const cx = padL + i * colW + colW / 2;
          const cy = yPos(val);
          const hitX = padL + i * colW;

          const xTick = b.showTick
            ? `
              <line x1="${cx.toFixed(1)}" y1="${baseY}" x2="${cx.toFixed(1)}" y2="${baseY + 4}" stroke="var(--border-strong)" stroke-width="1" />
              <text x="${cx.toFixed(1)}" y="${baseY + 18}" text-anchor="middle" fill="var(--chart-axis)" font-family="var(--font-mono)" font-size="10.5">${escapeHtml(b.xLabel)}</text>
            `
            : '';

          const dotColor =
            state.chartSeries === 'all' && b.aux > 0 && b.tech === 0 ? 'var(--chart-aux)' : activeColor;

          const pointMarker =
            val > 0
              ? `
                <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="${dotColor}" stroke="var(--surface)" stroke-width="2.2" pointer-events="none" />
                <text x="${cx.toFixed(1)}" y="${Math.max(14, cy - 10).toFixed(1)}" text-anchor="middle" fill="var(--text)" font-family="var(--font-mono)" font-size="11" font-weight="700" pointer-events="none">${val}</text>
              `
              : '';

          return `
            <g class="chart-col-group" data-col-idx="${i}">
              <line class="chart-crosshair" x1="${cx.toFixed(1)}" y1="${padT}" x2="${cx.toFixed(1)}" y2="${baseY}" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="3 3" />
              <circle class="chart-hover-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="8.5" fill="${dotColor}" fill-opacity="0.18" />
              <circle class="chart-hover-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="${dotColor}" stroke="var(--surface)" stroke-width="2" />
              ${pointMarker}
              ${xTick}
              <rect class="chart-hit-col" data-chart-idx="${i}" x="${hitX.toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH}" rx="4" />
            </g>
          `;
        })
        .join('');
    } else {
      // Bar mode: crisp wide columns with subtle background slot tracks
      const barW = Math.max(12, Math.min(38, colW * 0.62));
      interactiveGroupsHtml = buckets
        .map((b, i) => {
          const val = values[i];
          const cx = padL + i * colW + colW / 2;
          const bx = cx - barW / 2;
          const hitX = padL + i * colW;

          const techVal = state.chartSeries === 'aux' ? 0 : b.tech;
          const auxVal = state.chartSeries === 'tech' ? 0 : b.aux;

          const techH = (techVal / yMax) * plotH;
          const auxH = (auxVal / yMax) * plotH;
          const techY = baseY - techH;
          const auxY = techY - auxH;

          let techShape = '';
          if (techVal > 0) {
            techShape =
              auxVal > 0
                ? `<rect x="${bx.toFixed(1)}" y="${techY.toFixed(1)}" width="${barW.toFixed(1)}" height="${techH.toFixed(1)}" fill="url(#chartBrandBarGrad)" />`
                : `<path d="${topRoundedBarPath(bx, techY, barW, techH, 4)}" fill="url(#chartBrandBarGrad)" />`;
          }
          const auxShape =
            auxVal > 0
              ? `<path d="${topRoundedBarPath(bx, auxY, barW, auxH, 4)}" fill="var(--chart-aux)" />`
              : '';

          const topY = baseY - techH - auxH;
          const valLabel =
            val > 0
              ? `<text x="${cx.toFixed(1)}" y="${Math.max(14, topY - 6).toFixed(1)}" text-anchor="middle" fill="var(--text)" font-family="var(--font-mono)" font-size="11" font-weight="700" pointer-events="none">${val}</text>`
              : '';

          const xTick = b.showTick
            ? `
              <line x1="${cx.toFixed(1)}" y1="${baseY}" x2="${cx.toFixed(1)}" y2="${baseY + 4}" stroke="var(--border-strong)" stroke-width="1" />
              <text x="${cx.toFixed(1)}" y="${baseY + 18}" text-anchor="middle" fill="var(--chart-axis)" font-family="var(--font-mono)" font-size="10.5">${escapeHtml(b.xLabel)}</text>
            `
            : '';

          return `
            <g class="chart-col-group" data-col-idx="${i}">
              <rect x="${bx.toFixed(1)}" y="${padT}" width="${barW.toFixed(1)}" height="${plotH}" rx="4" fill="var(--bg-subtle)" opacity="0.55" pointer-events="none" />
              ${techShape}
              ${auxShape}
              ${valLabel}
              ${xTick}
              <rect class="chart-hit-col" data-chart-idx="${i}" x="${hitX.toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH}" rx="4" />
            </g>
          `;
        })
        .join('');
    }

    wrap.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de evolução de notificações com eixos de data e quantidade">
        <defs>
          <linearGradient id="chartAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${activeColor}" stop-opacity="0.24" />
            <stop offset="85%" stop-color="${activeColor}" stop-opacity="0.03" />
            <stop offset="100%" stop-color="${activeColor}" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="chartBrandBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--chart-tech)" stop-opacity="1" />
            <stop offset="100%" stop-color="var(--primary-hover)" stop-opacity="0.88" />
          </linearGradient>
        </defs>

        <text x="${padL - 10}" y="13" text-anchor="end" fill="var(--text-muted)" font-size="10" font-weight="600">Qtd.</text>
        ${gridHtml}
        ${avgLineHtml}
        ${seriesVisualHtml}
        ${interactiveGroupsHtml}
      </svg>
    `;
  }

  function showChartTooltip(bucketIdx, hitEl) {
    const bucket = state.chartBuckets[bucketIdx];
    const tooltip = document.getElementById('chart-tooltip');
    const stage = document.getElementById('dashboard-chart-stage');
    if (!bucket || !tooltip || !stage || !hitEl) return;

    const osPreview = bucket.items.length
      ? `<div class="chart-tt-os">${bucket.items
          .slice(0, 3)
          .map((n) => `<div><strong>${escapeHtml(n.service_order_id)}</strong> · ${escapeHtml(n.technician_name)}</div>`)
          .join('')}${bucket.items.length > 3 ? `<div>+${bucket.items.length - 3} registros adicionais</div>` : ''}</div>`
      : '';

    tooltip.innerHTML = `
      <div class="chart-tt-date">${escapeHtml(bucket.tooltipTitle)}</div>
      <div class="chart-tt-row"><span>Total registrado</span><strong>${bucket.total}</strong></div>
      <div class="chart-tt-row"><span>Técnicos</span><strong>${bucket.tech}</strong></div>
      <div class="chart-tt-row"><span>Auxiliares</span><strong>${bucket.aux}</strong></div>
      ${osPreview}
    `;
    tooltip.hidden = false;

    const stageRect = stage.getBoundingClientRect();
    const hitRect = hitEl.getBoundingClientRect();
    const ttW = tooltip.offsetWidth || 210;
    const ttH = tooltip.offsetHeight || 110;

    const hitCenterX = hitRect.left - stageRect.left + hitRect.width / 2;
    let left =
      hitCenterX > stageRect.width * 0.55
        ? hitCenterX - ttW - 16
        : hitCenterX + 16;
    if (left < 12) left = 12;
    if (left + ttW > stageRect.width - 12) {
      left = Math.max(12, stageRect.width - ttW - 12);
    }

    const top = Math.max(8, Math.min(stageRect.height - ttH - 12, 16));

    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
  }

  function renderDashboardTeamList() {
    const techListEl = document.getElementById('dashboard-tech-list');
    if (!techListEl) return;

    document.querySelectorAll('[data-dash-team-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.dashTeamFilter === state.dashTeamFilter);
    });

    const linkGoTech = document.getElementById('link-go-technicians');
    if (linkGoTech) {
      linkGoTech.dataset.context = `Gerenciar ${state.technicians.length} cadastros na aba Técnicos`;
    }

    if (!state.technicians.length) {
      techListEl.innerHTML = `
        <div class="empty-state">
          <h3>Nenhum profissional cadastrado</h3>
          <p>${
            isAdmin()
              ? 'Adicione os técnicos e auxiliares da equipe para iniciar o controle.'
              : 'Solicite ao administrador o cadastro da equipe de campo.'
          }</p>
          ${isAdmin() ? '<button type="button" class="btn btn-primary btn-sm" data-action="new-tech">Cadastrar Técnico</button>' : ''}
        </div>
      `;
      return;
    }

    const filtered = state.technicians
      .filter((t) => {
        if (state.dashTeamFilter === 'all') return true;
        return getSeverityKey(t.notification_count) === state.dashTeamFilter;
      })
      .sort((a, b) => {
        const diff = Number(b.notification_count || 0) - Number(a.notification_count || 0);
        if (diff !== 0) return diff;
        const dateDiff = String(b.last_notification_date || '').localeCompare(String(a.last_notification_date || ''));
        if (dateDiff !== 0) return dateDiff;
        return String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR');
      });

    if (!filtered.length) {
      techListEl.innerHTML = `
        <div class="empty-state">
          <h3>Nenhum profissional nesta faixa</h3>
          <p>Não há integrantes com o status selecionado no momento.</p>
          <button type="button" class="btn btn-secondary btn-sm" data-dash-team-filter="all">Mostrar todos</button>
        </div>
      `;
      return;
    }

    const TOP_LIMIT = 5;
    const hasMore = filtered.length > TOP_LIMIT;
    const visibleList = hasMore && !state.dashTeamExpanded ? filtered.slice(0, TOP_LIMIT) : filtered;
    const hiddenCount = filtered.length - TOP_LIMIT;

    const rowsHtml = visibleList
      .map((t) => {
        const lastAlertText = t.last_notification_date
          ? `Último em ${formatDateCompactBR(t.last_notification_date)}`
          : 'Sem alertas';
        const nextSeq = t.notification_count + 1;

        return `
          <div class="tech-counter-row ${severityRowClass(t.notification_count)}">
            <div class="tech-row-main" data-action="open-history" data-id="${t.id}" data-context="Ver linha do tempo de ${escapeHtml(t.name)} (${alertCountLabel(t.notification_count)})">
              <div class="avatar">${escapeHtml(getInitials(t.name))}</div>
              <div class="tech-row-info">
                <div class="tech-row-name">
                  <span>${escapeHtml(t.name)}</span>
                  ${roleBadgeHtml(t.role)}
                  ${!t.active ? '<span class="status-pill status-inactive">Inativo</span>' : ''}
                </div>
                <div class="tech-row-sub">${escapeHtml(lastAlertText)}</div>
              </div>
            </div>
            <div class="tech-row-actions">
              ${alertBadgeHtml(t.notification_count, false)}
              <button type="button" class="btn btn-action-notify btn-sm tech-bell-btn" data-action="notify-tech" data-id="${t.id}" aria-label="Notificar ${escapeHtml(t.name)}" data-context="Registrar ${nextSeq}º alerta para ${escapeHtml(t.name)}">
                ${ICONS.bellPlus}
                <span>Alertar</span>
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    const toggleFooterHtml = hasMore
      ? `
        <div class="dash-team-footer">
          <button type="button" class="btn btn-ghost btn-sm dash-team-more-btn" data-action="toggle-dash-team-expand">
            ${state.dashTeamExpanded ? 'Ver menos' : `Ver mais (+${hiddenCount})`}
          </button>
        </div>
      `
      : '';

    techListEl.innerHTML = rowsHtml + toggleFooterHtml;
  }

  function renderTechnicianFilterSelect() {
    const select = document.getElementById('filter-notif-tech');
    const current = state.filters.notifTechId;
    select.innerHTML =
      '<option value="">Todos os profissionais</option>' +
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

  function buildDescriptionPreviewContext(n) {
    const osLabel = /^os[\s-]/i.test(String(n.service_order_id || ''))
      ? n.service_order_id
      : `OS ${n.service_order_id}`;
    const raw = String(n.description || '').replace(/\s+/g, ' ').trim();
    if (!raw) return `Abrir detalhes completos (${osLabel})`;
    const snippet = raw.length > 76 ? `${raw.slice(0, 76)}…` : raw;
    return `${osLabel}: "${snippet}" — clique para ver tudo`;
  }

  function renderCompactNotificationItem(n, cardClass = 'notif-mobile-card') {
    const incShort = formatDateCompactBR(n.incident_date || n.notification_date);
    const notShort = formatDateCompactBR(n.notification_date);
    const previewCtx = buildDescriptionPreviewContext(n);

    return `
      <article class="${cardClass}">
        <div class="notif-card-head">
          <div class="notif-card-title-group">
            <button type="button" class="recent-tech" style="background:none; border:none; padding:0; text-align:left; font-size:14px;" data-action="open-history" data-id="${n.technician_id}" data-context="Abrir histórico de ${escapeHtml(n.technician_name)}">${escapeHtml(n.technician_name)}</button>
            ${roleBadgeHtml(n.technician_role)}
            ${severityBadgeHtml(n.severity)}
            <span class="seq-pill">${n.alert_sequence}º</span>
            ${n.has_pending_deletion_request ? '<span class="pending-del-pill">Exclusão solicitada</span>' : ''}
          </div>
          <div class="notif-card-right">
            <span class="os-pill">${escapeHtml(n.service_order_id)}</span>
            <button type="button" class="menu-dots-btn" data-action="open-notif-menu" data-id="${n.id}" aria-label="Ações da notificação" aria-haspopup="menu" data-context="Opções da OS ${escapeHtml(n.service_order_id)}">
              ${ICONS.dots}
            </button>
          </div>
        </div>
        <div class="notif-card-subrow">
          <div class="notif-inline-dates">
            Ocorrido <strong>${incShort}</strong> · Notificado <strong>${notShort}</strong>
          </div>
          <button type="button" class="link-btn notif-detail-link" data-action="view-notif" data-id="${n.id}" data-context="${escapeHtml(previewCtx)}">
            Ver descrição →
          </button>
        </div>
      </article>
    `;
  }

  function renderNotificationsTable() {
    const wrap = document.getElementById('notifications-table-wrap');
    if (!state.notifications.length) {
      const hasFilters = hasActiveNotificationFilters();
      wrap.innerHTML = `
        <div class="empty-state">
          <h3>${hasFilters ? 'Nenhum registro corresponde aos filtros' : 'Nenhuma notificação cadastrada'}</h3>
          <p>${
            hasFilters
              ? 'Limpe ou ajuste o período selecionado para visualizar outros registros.'
              : 'Clique em Nova Notificação no topo para iniciar o registro.'
          }</p>
          ${hasFilters ? '<button type="button" class="btn btn-secondary btn-sm" data-action="clear-filters">Limpar filtros</button>' : ''}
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
            <th>Gravidade</th>
            <th>Ordem de Serviço</th>
            <th>Sequência</th>
            <th style="text-align:right;">Ações</th>
          </tr>
        </thead>
        <tbody>
          ${state.notifications
            .map((n) => {
              const previewCtx = buildDescriptionPreviewContext(n);
              return `
            <tr>
              <td style="white-space:nowrap; font-family:var(--font-mono); font-size:12px;">${formatDateBR(n.incident_date || n.notification_date)}</td>
              <td style="white-space:nowrap; font-family:var(--font-mono); font-size:12px; color:var(--text-secondary);">${formatDateBR(n.notification_date)}</td>
              <td>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <button type="button" class="link-btn" data-action="open-history" data-id="${n.technician_id}" data-context="Ver todos os ${n.technician_total_alerts} alertas de ${escapeHtml(n.technician_name)}" style="text-align:left; padding:0;">
                    ${escapeHtml(n.technician_name)}
                  </button>
                  ${roleBadgeHtml(n.technician_role)}
                </div>
              </td>
              <td style="white-space:nowrap;">
                ${severityBadgeHtml(n.severity)}
              </td>
              <td style="white-space:nowrap;">
                <span class="os-pill">${escapeHtml(n.service_order_id)}</span>
              </td>
              <td style="white-space:nowrap;">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span class="seq-pill">${n.alert_sequence}º de ${n.technician_total_alerts}</span>
                  ${n.has_pending_deletion_request ? '<span class="pending-del-pill">Exclusão solicitada</span>' : ''}
                </div>
              </td>
              <td>
                <div class="table-actions" style="justify-content:flex-end;">
                  <button type="button" class="btn btn-secondary btn-sm" data-action="view-notif" data-id="${n.id}" data-context="${escapeHtml(previewCtx)}">${ICONS.eye}<span>Ver detalhes</span></button>
                  <button type="button" class="btn btn-action-copy btn-sm btn-icon-only" data-action="copy-notif" data-id="${n.id}" aria-label="Copiar" data-context="Copiar texto formatado da OS ${escapeHtml(n.service_order_id)}">${ICONS.copy}</button>
                  <button type="button" class="btn btn-action-edit btn-sm btn-icon-only" data-action="edit-notif" data-id="${n.id}" aria-label="Editar" data-context="Corrigir OS, gravidade ou descrição (profissional e datas são bloqueados)">${ICONS.edit}</button>
                  ${
                    isAdmin()
                      ? `<button type="button" class="btn btn-action-delete btn-sm btn-icon-only" data-action="delete-notif" data-id="${n.id}" aria-label="Excluir" data-context="Remover alerta e recalcular contador">${ICONS.trash}</button>`
                      : n.has_pending_deletion_request
                        ? `<button type="button" class="btn btn-action-req-delete btn-sm btn-icon-only is-pending" disabled aria-label="Exclusão já solicitada" data-context="Solicitação de exclusão aguardando análise do administrador">${ICONS.flag}</button>`
                        : `<button type="button" class="btn btn-action-req-delete btn-sm btn-icon-only" data-action="request-delete-notif" data-id="${n.id}" aria-label="Solicitar exclusão" data-context="Solicitar ao administrador a exclusão desta notificação">${ICONS.flag}</button>`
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
      <div class="notif-mobile-list">
        ${state.notifications.map((n) => renderCompactNotificationItem(n, 'notif-mobile-card')).join('')}
      </div>
    `;

    wrap.innerHTML = desktopTableHtml + mobileCardsHtml;
  }

  function renderTechniciansGrid() {
    const grid = document.getElementById('technicians-grid');
    const q = state.filters.techSearch.trim().toLowerCase();

    document.querySelectorAll('[data-tech-cat]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.techCat === state.techCatFilter);
    });

    const list = state.technicians.filter((t) => {
      if (!state.filters.techShowInactive && !t.active) return false;
      if (state.techCatFilter === 'Técnico' && (t.role || 'Técnico') !== 'Técnico') return false;
      if (state.techCatFilter === 'Auxiliar' && t.role !== 'Auxiliar') return false;
      if (
        (state.techCatFilter === 'ok' || state.techCatFilter === 'warn' || state.techCatFilter === 'critical') &&
        getSeverityKey(t.notification_count) !== state.techCatFilter
      ) {
        return false;
      }
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || (t.role || '').toLowerCase().includes(q);
    });

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>Nenhum profissional encontrado</h3>
          <p>${
            q || state.techCatFilter !== 'all'
              ? 'Ajuste a busca ou a categoria selecionada.'
              : isAdmin()
                ? 'Utilize o botão Cadastrar Técnico no topo para adicionar integrantes.'
                : 'Aguardando cadastro da equipe pelo administrador.'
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
              <div class="tech-card-role-wrap">${roleBadgeHtml(t.role)}</div>
            </div>
          </div>
          <span class="status-pill ${t.active ? 'status-active' : 'status-inactive'}">
            ${t.active ? 'Ativo' : 'Inativo'}
          </span>
        </div>

        <div class="tech-card-stats">
          <div>
            <div style="font-size:11px; color:var(--text-muted); font-weight:700; text-transform:uppercase; letter-spacing:0.04em;">Histórico</div>
            <div style="font-size:12px; color:var(--text-secondary);">
              ${t.last_notification_date ? `Última em ${formatDateBR(t.last_notification_date)}` : 'Nenhuma ocorrência'}
            </div>
          </div>
          ${alertBadgeHtml(t.notification_count, false)}
        </div>

        <div class="tech-card-actions">
          <button type="button" class="btn btn-action-notify btn-sm btn-tech-main" data-action="notify-tech" data-id="${t.id}" data-context="Registrar ${t.notification_count + 1}º alerta para ${escapeHtml(t.name)}">${ICONS.bellPlus}<span>Notificar</span></button>
          <button type="button" class="btn btn-secondary btn-sm btn-tech-main" data-action="open-history" data-id="${t.id}" data-context="${t.notification_count ? `Consultar ${alertCountLabel(t.notification_count)} de ${escapeHtml(t.name)}` : 'Sem alertas anteriores'}">${ICONS.history}<span>Histórico</span></button>
          ${isAdmin() ? `<button type="button" class="btn btn-action-edit btn-sm btn-icon-only" data-action="edit-tech" data-id="${t.id}" aria-label="Editar" data-context="Editar nome, função ou status cadastral">${ICONS.edit}</button>
          <button type="button" class="btn btn-action-delete btn-sm btn-icon-only" data-action="delete-tech" data-id="${t.id}" aria-label="Excluir" data-context="Excluir cadastro de ${escapeHtml(t.name)}">${ICONS.trash}</button>` : ''}
        </div>
      </article>
    `
      )
      .join('');
  }

  function renderAdminDeletionRequests() {
    const wrap = document.getElementById('admin-deletion-requests-wrap');
    const pill = document.getElementById('admin-deletion-requests-pill');
    if (!wrap || !pill) return;

    const list = state.deletionRequests || [];
    pill.textContent = `${list.length} ${list.length === 1 ? 'pendente' : 'pendentes'}`;
    pill.classList.toggle('is-alert', list.length > 0);

    if (!list.length) {
      wrap.innerHTML = `
        <div class="deletion-requests-empty">
          Nenhuma solicitação de exclusão pendente no momento.
        </div>
      `;
      return;
    }

    wrap.innerHTML = `
      <div class="deletion-requests-list">
        ${list
          .map(
            (req) => `
          <article class="deletion-request-card">
            <div class="del-req-card-top">
              <div class="del-req-card-meta">
                <strong>${escapeHtml(req.technician_name)}</strong>
                ${roleBadgeHtml(req.technician_role)}
                ${severityBadgeHtml(req.severity)}
                <span class="os-pill">${escapeHtml(req.service_order_id)}</span>
              </div>
              <span class="del-req-card-date">Ocorrido em ${formatDateBR(req.incident_date || req.notification_date)}</span>
            </div>

            <div class="del-req-reason-box">
              <span class="del-req-reason-label">Motivo informado por ${escapeHtml(req.requested_by_name)} (${escapeHtml(req.requested_by_email)}) em ${escapeHtml(formatTimestampBR(req.created_at))}:</span>
              <p class="del-req-reason-text">${escapeHtml(req.reason)}</p>
            </div>

            <div class="del-req-notif-desc">
              <strong>Descrição da notificação:</strong> ${escapeHtml(req.description)}
            </div>

            <div class="del-req-card-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="reject-deletion-request" data-id="${req.id}">
                Recusar
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="approve-deletion-request" data-id="${req.id}">
                ${ICONS.trash}<span>Aprovar e Excluir</span>
              </button>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;
  }

  function renderAdminPanel() {
    if (!isAdmin()) return;
    updateAdminPendingBadges();
    renderAdminDeletionRequests();
    renderSheetsSyncCard();

    const adminsCount = state.adminUsers.filter((u) => u.role === 'admin').length;
    const summaryPill = document.getElementById('admin-users-summary-pill');
    if (summaryPill) {
      summaryPill.textContent = `${state.adminUsers.length} ${state.adminUsers.length === 1 ? 'conta' : 'contas'} · ${adminsCount} admin`;
    }

    const wrap = document.getElementById('admin-users-table-wrap');
    if (!state.adminUsers.length) {
      wrap.innerHTML = '<div class="empty-state"><h3>Nenhuma conta encontrada</h3></div>';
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
                    <div style="font-weight:600;">${escapeHtml(u.name)} ${isSelf ? '<span class="seq-pill">Atual</span>' : ''}</div>
                    <div style="font-size:12px; color:var(--text-muted);">${escapeHtml(u.email)}</div>
                  </td>
                  <td style="white-space:nowrap;">${userRoleBadgeHtml(u.role)}</td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-action-edit btn-sm" data-action="edit-user" data-user-id="${escapeHtml(u.id)}" data-context="Alterar perfil ou redefinir senha de ${escapeHtml(u.name)}">${ICONS.edit}<span>Editar</span></button>
                      ${
                        !isSelf
                          ? `<button type="button" class="btn btn-action-delete btn-sm" data-action="delete-user" data-user-id="${escapeHtml(u.id)}" data-context="Revogar acesso de ${escapeHtml(u.email)}">${ICONS.trash}<span>Remover</span></button>`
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
                      ${isSelf ? '<span class="seq-pill">Atual</span>' : ''}
                    </div>
                  </div>
                  ${userRoleBadgeHtml(u.role)}
                </div>
                <div class="admin-user-card-email">${escapeHtml(u.email)}</div>
                <div class="admin-user-card-actions">
                  <button type="button" class="btn btn-action-edit btn-sm" data-action="edit-user" data-user-id="${escapeHtml(u.id)}">${ICONS.edit}<span>Editar</span></button>
                  ${
                    !isSelf
                      ? `<button type="button" class="btn btn-action-delete btn-sm" data-action="delete-user" data-user-id="${escapeHtml(u.id)}">${ICONS.trash}<span>Remover</span></button>`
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
            : 'Consolidado Geral',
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
      localStorage.setItem(RECENT_REPORTS_KEY, JSON.stringify([entry, ...existing].slice(0, 4)));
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
        <button type="button" class="recent-report-item" data-reopen-report="${idx}" data-context="Reemitir relatório (${escapeHtml(r.periodLabel)})">
          <div>
            <div style="font-weight:700; font-size:13px;">${escapeHtml(r.title)}</div>
            <div style="font-size:12px; color:var(--text-muted);">${escapeHtml(r.periodLabel)} · ${alertCountLabel(r.count)}</div>
          </div>
          <span class="seq-pill">Abrir</span>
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
      updateDynamicHoverContexts();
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
    updateDynamicHoverContexts();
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
      showToast('Data inicial inválida. Use DD/MM/AAAA.', true);
      return;
    }
    if (rawTo && !isoTo) {
      showToast('Data final inválida. Use DD/MM/AAAA.', true);
      return;
    }

    const type = state.report.type;
    const techId = document.getElementById('report-tech-select').value;
    if (type === 'technician' && !techId) {
      showToast('Selecione o profissional para gerar o relatório individual.', true);
      return;
    }

    state.report.technicianId = techId;
    state.report.dateFrom = isoFrom;
    state.report.dateTo = isoTo;

    const btn = document.getElementById('btn-generate-report');
    const outputPanel = document.getElementById('report-output-panel');
    const sheet = document.getElementById('report-sheet');

    setButtonLoading(btn, true, 'Emitindo...');
    outputPanel.hidden = false;
    renderLoadingBox(sheet, 'Consolidando registros...');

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
          ? `${formatDateBR(isoFrom)} a ${formatDateBR(isoTo)}`
          : isoFrom
            ? `A partir de ${formatDateBR(isoFrom)}`
            : isoTo
              ? `Até ${formatDateBR(isoTo)}`
              : 'Todo o histórico';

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
      updateDynamicHoverContexts();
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
        : 'Relatório Consolidado de Notificações';

    heading.textContent = title;
    sub.textContent = `Período: ${rep.periodLabel} · Emitido em ${rep.generatedAt}`;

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
          <h3 class="report-section-title">Distribuição por Profissional</h3>
          ${
            ranked.length
              ? `
            <div class="table-wrap">
              <table class="responsive-table">
                <thead>
                  <tr>
                    <th>Profissional</th>
                    <th>Função</th>
                    <th>Alertas no Período</th>
                    <th>Último Registro</th>
                  </tr>
                </thead>
                <tbody>
                  ${ranked
                    .map(
                      (r) => `
                    <tr>
                      <td data-label="Profissional"><strong>${escapeHtml(r.name)}</strong></td>
                      <td data-label="Função">${roleBadgeHtml(r.role)}</td>
                      <td data-label="Alertas">${alertBadgeHtml(r.count, false)}</td>
                      <td data-label="Último" style="font-family:var(--font-mono); font-size:12px;">${r.lastDate ? formatDateBR(r.lastDate) : '—'}</td>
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

    const techAlertsInRep = rep.notifications.filter((n) => (n.technician_role || 'Técnico') !== 'Auxiliar').length;
    const auxAlertsInRep = rep.notifications.filter((n) => n.technician_role === 'Auxiliar').length;

    const kpisHtml =
      rep.type === 'technician' && rep.selectedTech
        ? `
        <div class="report-kpis">
          <div class="report-kpi">
            <div class="report-kpi-label">Função</div>
            <div class="report-kpi-value" style="font-size:16px;">${escapeHtml(rep.selectedTech.role || 'Técnico')}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Alertas no Período</div>
            <div class="report-kpi-value">${rep.notifications.length}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Acumulado Geral</div>
            <div class="report-kpi-value">${rep.selectedTech.notification_count}</div>
          </div>
        </div>
      `
        : `
        <div class="report-kpis">
          <div class="report-kpi">
            <div class="report-kpi-label">Notificações no Período</div>
            <div class="report-kpi-value">${rep.notifications.length}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Profissionais Envolvidos</div>
            <div class="report-kpi-value">${new Set(rep.notifications.map((n) => n.technician_id)).size}</div>
          </div>
          <div class="report-kpi">
            <div class="report-kpi-label">Técnicos / Auxiliares</div>
            <div class="report-kpi-value">${techAlertsInRep} / ${auxAlertsInRep}</div>
          </div>
        </div>
      `;

    const notificationsTableHtml = rep.notifications.length
      ? `
      <div class="table-wrap">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Datas</th>
              ${rep.type === 'general' ? '<th>Profissional</th>' : ''}
              <th>OS / Alerta</th>
              <th>Descrição</th>
            </tr>
          </thead>
          <tbody>
            ${rep.notifications
              .map(
                (n) => `
              <tr>
                <td data-label="Datas" style="white-space:nowrap; font-family:var(--font-mono); font-size:12px;">
                  <div>${formatDateBR(n.incident_date || n.notification_date)}</div>
                  <div style="font-size:11px; color:var(--text-muted);">Notif. ${formatDateCompactBR(n.notification_date)}</div>
                </td>
                ${
                  rep.type === 'general'
                    ? `<td data-label="Profissional" style="white-space:nowrap;"><div><strong>${escapeHtml(n.technician_name)}</strong></div><div style="margin-top:2px;">${roleBadgeHtml(n.technician_role)}</div></td>`
                    : ''
                }
                <td data-label="OS / Alerta" style="white-space:nowrap;">
                  <div><span class="os-pill">${escapeHtml(n.service_order_id)}</span></div>
                  <div style="margin-top:4px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span class="seq-pill">${n.alert_sequence}º alerta</span>
                    ${severityBadgeHtml(n.severity)}
                  </div>
                </td>
                <td data-label="Descrição" class="desc-cell cell-block">${escapeHtml(n.description)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `
      : '<div class="empty-state"><h3>Sem registros no período</h3><p>Não foram encontradas notificações para os filtros informados.</p></div>';

    // Note: No duplicate visual header banner on screen; print-only header appears solely on paper/PDF
    sheet.innerHTML = `
      <div class="report-print-only-head">
        <div>
          <strong>${escapeHtml(title)}</strong>
          <div style="font-size:12px; color:#64748B;">Período: ${escapeHtml(rep.periodLabel)} · Emitido em ${escapeHtml(rep.generatedAt)}</div>
        </div>
        <span class="os-pill">AlertaTécnico ISP</span>
      </div>

      ${kpisHtml}
      ${breakdownHtml}

      <div>
        <h3 class="report-section-title">Registros Detalhados (${rep.notifications.length})</h3>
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
        ? `RELATÓRIO INDIVIDUAL — ${rep.selectedTech.name} (${rep.selectedTech.role})`
        : 'RELATÓRIO CONSOLIDADO DE NOTIFICAÇÕES',
      `Período: ${rep.periodLabel} | Emitido em ${rep.generatedAt}`,
      `Total: ${rep.notifications.length}`,
      '',
    ];

    if (!rep.notifications.length) {
      lines.push('Nenhuma notificação registrada neste período.');
    } else {
      rep.notifications.forEach((n) => {
        lines.push(
          `• [Ocorr.: ${formatDateBR(n.incident_date || n.notification_date)} | Notif.: ${formatDateBR(n.notification_date)}] ${n.technician_name} (${n.technician_role}) — ${n.alert_sequence}º alerta | Gravidade: ${severityLabelText(n.severity)} | OS: ${n.service_order_id} — ${n.description}`
        );
      });
    }

    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast('Texto do relatório copiado.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Texto do relatório copiado.');
    }
  }

  // --- Navigation ---
  function switchView(viewName) {
    if (viewName === 'admin' && !isAdmin()) {
      showToast('Acesso restrito ao administrador.', true);
      return;
    }

    state.view = viewName;
    closeAllPopovers();
    hideContextTooltip();

    document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
    document.getElementById(`view-${viewName}`).classList.add('active');

    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.view === viewName);
    });

    const meta = VIEW_META[viewName] || VIEW_META.dashboard;
    document.getElementById('page-title').textContent = meta.title;

    syncTopActionButtons();
    updateDynamicHoverContexts();

    if (viewName === 'reports') {
      renderRecentReportsHub();
    }

    if (viewName === 'admin') {
      loadAdminUsers(true).catch((err) => showToast(err.message, true));
    }
  }

  function closeAllPopovers() {
    closeCalendar();
    const accPop = document.getElementById('mobile-account-popover');
    if (accPop) accPop.hidden = true;
    const actPop = document.getElementById('action-menu-popover');
    if (actPop) actPop.hidden = true;
    state.activeMenuNotifId = null;
  }

  function positionPopoverNear(pop, anchorEl, preferredWidth = 200) {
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
      showToast('Indicadores atualizados.');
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
        showToast('Indicadores atualizados.');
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
    hideContextTooltip();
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
    banner.textContent = `Registro contabilizará o ${nextCount}º alerta para ${tech.name}.`;
  }

  function openNotificationModal({ preselectTechId = null, notification = null } = {}) {
    const errorEl = document.getElementById('notif-form-error');
    errorEl.hidden = true;

    const select = document.getElementById('notif-technician');
    const hint = document.getElementById('notif-tech-hint');
    const saveBtn = document.getElementById('btn-save-notification');
    const lockedFieldIds = ['notif-technician', 'notif-incident-date', 'notif-date'];
    const isEditing = Boolean(notification);
    lockedFieldIds.forEach((fid) => {
      document.getElementById(fid).disabled = isEditing;
    });
    document
      .querySelectorAll('#modal-notification .br-date-btn')
      .forEach((b) => {
        b.disabled = isEditing;
      });

    if (!state.technicians.length) {
      if (isAdmin()) {
        showToast('Cadastre ao menos um profissional antes de criar uma notificação.', true);
        openTechnicianModal();
      } else {
        showToast('Nenhum profissional cadastrado. Solicite ao administrador.', true);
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
      setSelectedNotificationSeverity(notification.severity);
      document.getElementById('notif-incident-date').value = formatDateBR(
        notification.incident_date || notification.notification_date
      );
      document.getElementById('notif-date').value = formatDateBR(notification.notification_date);
      document.getElementById('notif-description').value = notification.description;
      hint.textContent = 'Profissional e datas são bloqueados após o registro. OS, gravidade e descrição podem ser corrigidas.';
    } else {
      const todayBr = formatDateBR(todayIso());
      document.getElementById('modal-notification-title').textContent = 'Nova Notificação';
      saveBtn.textContent = 'Registrar Notificação';
      document.getElementById('notif-id').value = '';
      select.value = preselectTechId ? String(preselectTechId) : '';
      document.getElementById('notif-os-id').value = '';
      setSelectedNotificationSeverity('moderado');
      document.getElementById('notif-incident-date').value = todayBr;
      document.getElementById('notif-date').value = todayBr;
      document.getElementById('notif-description').value = '';
      hint.textContent = '';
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
      showToast('Apenas administradores podem cadastrar novos profissionais.', true);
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
      document.getElementById('modal-user-title').textContent = 'Editar Conta';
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
      document.getElementById('drawer-tech-meta').textContent = `${technician.role || 'Técnico'}${technician.active ? ' · Em atividade' : ' · Inativo'}`;

      document.getElementById('drawer-tech-summary').innerHTML = `
        <div>
          <div style="font-size:11px; color:var(--text-muted); font-weight:700; text-transform:uppercase; letter-spacing:0.04em;">Total Acumulado</div>
          <div style="margin-top:4px;">
            ${alertBadgeHtml(technician.notification_count, false)}
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="notify-tech" data-id="${technician.id}">
          + Nova Notificação
        </button>
      `;

      const timeline = document.getElementById('drawer-tech-timeline');
      if (!notifications.length) {
        timeline.innerHTML = `
          <div class="empty-state">
            <h3>Sem registros</h3>
            <p>${escapeHtml(technician.name)} não possui alertas cadastrados.</p>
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
                ${severityBadgeHtml(n.severity)}
                <span class="os-pill">${escapeHtml(n.service_order_id)}</span>
                ${n.has_pending_deletion_request ? '<span class="pending-del-pill">Exclusão solicitada</span>' : ''}
              </div>
            </div>
            <div class="recent-dates-strip">
              <span><strong>Ocorrido</strong><code>${formatDateBR(n.incident_date || n.notification_date)}</code></span>
              <span><strong>Notificado</strong><code>${formatDateBR(n.notification_date)}</code></span>
            </div>
            <p class="timeline-desc">${escapeHtml(n.description)}</p>
            <div class="timeline-actions">
              <button type="button" class="btn btn-action-copy btn-sm" data-action="copy-notif" data-id="${n.id}">${ICONS.copy}<span>Copiar</span></button>
              <button type="button" class="btn btn-action-edit btn-sm" data-action="edit-notif" data-id="${n.id}">${ICONS.edit}<span>Editar</span></button>
              ${
                isAdmin()
                  ? `<button type="button" class="btn btn-action-delete btn-sm" style="margin-left:auto;" data-action="delete-notif" data-id="${n.id}">${ICONS.trash}<span>Excluir</span></button>`
                  : n.has_pending_deletion_request
                    ? `<span class="pending-del-pill" style="margin-left:auto;">Exclusão solicitada</span>`
                    : `<button type="button" class="btn btn-action-req-delete btn-sm" style="margin-left:auto;" data-action="request-delete-notif" data-id="${n.id}">${ICONS.flag}<span>Solicitar exclusão</span></button>`
              }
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
    document.getElementById('detail-modal-title').textContent = `Notificação · ${notif.service_order_id}`;
    document.getElementById('detail-modal-subtitle').textContent = `${notif.alert_sequence}º registro de ${notif.technician_name}`;

    const creatorName = notif.created_by_name || '';
    const creatorEmail = notif.created_by_email || '';
    const creatorHtml =
      creatorName || creatorEmail
        ? `
          <div class="detail-value">${escapeHtml(creatorName || creatorEmail)}</div>
          ${creatorName && creatorEmail ? `<div class="detail-sub">${escapeHtml(creatorEmail)}</div>` : ''}
        `
        : '<div class="detail-sub">Registro sem vínculo de operador</div>';

    document.getElementById('detail-modal-body').innerHTML = `
      <div class="detail-grid">
        <div class="detail-item detail-item-full">
          <span class="detail-label">Profissional</span>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="detail-value">${escapeHtml(notif.technician_name)}</span>
              ${roleBadgeHtml(notif.technician_role)}
            </div>
            ${alertBadgeHtml(notif.technician_total_alerts, false)}
          </div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Ordem de Serviço</span>
          <div><span class="os-pill">${escapeHtml(notif.service_order_id)}</span></div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Gravidade</span>
          <div>${severityBadgeHtml(notif.severity)}</div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Sequência</span>
          <div><span class="seq-pill">${notif.alert_sequence}º alerta</span></div>
        </div>

        <div class="detail-item">
          <span class="detail-label">Data do Ocorrido</span>
          <div class="detail-value" style="font-family:var(--font-mono); font-size:13px;">${formatDateBR(notif.incident_date || notif.notification_date)}</div>
        </div>

        <div class="detail-item detail-item-full">
          <span class="detail-label">Data da Notificação</span>
          <div class="detail-value" style="font-family:var(--font-mono); font-size:13px;">${formatDateBR(notif.notification_date)}</div>
        </div>

        <div class="detail-item detail-item-full">
          <span class="detail-label">Registrado por</span>
          ${creatorHtml}
          <div class="detail-sub">Em ${escapeHtml(formatTimestampBR(notif.created_at))}</div>
        </div>
      </div>

      <div class="form-group">
        <span class="detail-label">Descrição Técnica</span>
        <div class="detail-desc-box">${escapeHtml(notif.description)}</div>
      </div>

      <div class="detail-footer-actions">
        <button type="button" class="btn btn-action-copy btn-sm" data-action="copy-notif" data-id="${notif.id}">${ICONS.copy}<span>Copiar aviso</span></button>
        <button type="button" class="btn btn-action-edit btn-sm" data-action="edit-from-details" data-id="${notif.id}">${ICONS.edit}<span>Editar</span></button>
        ${
          !isAdmin()
            ? notif.has_pending_deletion_request
              ? '<span class="pending-del-pill">Exclusão solicitada</span>'
              : `<button type="button" class="btn btn-action-req-delete btn-sm" data-action="request-delete-from-details" data-id="${notif.id}">${ICONS.flag}<span>Solicitar exclusão</span></button>`
            : ''
        }
        <button type="button" class="btn btn-secondary btn-sm" data-close-modal="modal-notification-details">Fechar</button>
      </div>
    `;

    openModal('modal-notification-details');
  }

  function openDeletionRequestModal(notif) {
    if (!notif) return;
    if (notif.has_pending_deletion_request) {
      showToast('Já existe uma solicitação de exclusão pendente para esta notificação.', true);
      return;
    }
    const errEl = document.getElementById('del-req-form-error');
    if (errEl) errEl.hidden = true;
    document.getElementById('del-req-notif-id').value = String(notif.id);
    document.getElementById('del-req-reason').value = '';
    document.getElementById('del-req-summary').innerHTML = `
      <div class="del-req-summary-row">
        <strong>${escapeHtml(notif.technician_name)}</strong>
        ${roleBadgeHtml(notif.technician_role)}
        ${severityBadgeHtml(notif.severity)}
        <span class="os-pill">${escapeHtml(notif.service_order_id)}</span>
      </div>
      <div class="del-req-summary-meta">
        Ocorrido em ${formatDateBR(notif.incident_date || notif.notification_date)} · Notificado em ${formatDateBR(notif.notification_date)}
      </div>
    `;
    openModal('modal-deletion-request');
    setTimeout(() => document.getElementById('del-req-reason').focus(), 50);
  }

  async function handleDeletionRequestSubmit(e) {
    e.preventDefault();
    const errEl = document.getElementById('del-req-form-error');
    errEl.hidden = true;

    const notifId = Number(document.getElementById('del-req-notif-id').value);
    const reason = document.getElementById('del-req-reason').value.trim();

    if (reason.length < 5) {
      errEl.textContent = 'Descreva o motivo da solicitação (mínimo 5 caracteres).';
      errEl.hidden = false;
      document.getElementById('del-req-reason').focus();
      return;
    }

    const btn = document.getElementById('btn-submit-deletion-request');
    setButtonLoading(btn, true, 'Enviando...');
    try {
      await api(`/api/notifications/${notifId}/deletion-request`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      closeModal('modal-deletion-request');
      showToast('Solicitação de exclusão enviada ao administrador.');
      await loadAllData();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    } finally {
      setButtonLoading(btn, false);
    }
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
      errorEl.textContent = 'As senhas informadas não coincidem.';
      errorEl.hidden = false;
      return;
    }

    const btn = document.getElementById('btn-setup-submit');
    setButtonLoading(btn, true, 'Configurando...');
    try {
      const data = await api('/api/auth/setup', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      showToast('Conta de administrador configurada.');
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
    setButtonLoading(btn, true, 'Autenticando...');
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      document.getElementById('login-password').value = '';
      await enterApp(data.user);
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      setButtonLoading(btn, false);
    }
  }

  async function handleLogout() {
    const btn = document.getElementById('btn-popover-logout') || document.getElementById('btn-logout');
    if (btn) setButtonLoading(btn, true, 'Saindo...');
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    } finally {
      if (btn) setButtonLoading(btn, false);
      state.currentUser = null;
      state.adminUsers = [];
      state.deletionRequests = [];
      showAuthScreen(false);
    }
  }

  async function handleNotificationSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('notif-form-error');
    errorEl.hidden = true;

    const id = document.getElementById('notif-id').value;

    if (id) {
      const editPayload = {
        service_order_id: document.getElementById('notif-os-id').value.trim(),
        severity: getSelectedNotificationSeverity(),
        description: document.getElementById('notif-description').value.trim(),
      };
      const editBtn = document.getElementById('btn-save-notification');
      setButtonLoading(editBtn, true, 'Salvando...');
      try {
        await api(`/api/notifications/${id}`, {
          method: 'PUT',
          body: JSON.stringify(editPayload),
        });
        showToast('Notificação atualizada.');
        closeModal('modal-notification');
        await loadAllData();
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.hidden = false;
      } finally {
        setButtonLoading(editBtn, false);
      }
      return;
    }

    const rawIncidentDate = document.getElementById('notif-incident-date').value.trim();
    const isoIncidentDate = parseBRDateToIso(rawIncidentDate);
    if (!isoIncidentDate) {
      errorEl.textContent = 'Informe a data do ocorrido no formato DD/MM/AAAA.';
      errorEl.hidden = false;
      document.getElementById('notif-incident-date').focus();
      return;
    }

    const rawDate = document.getElementById('notif-date').value.trim();
    const isoDate = parseBRDateToIso(rawDate);
    if (!isoDate) {
      errorEl.textContent = 'Informe a data da notificação no formato DD/MM/AAAA.';
      errorEl.hidden = false;
      document.getElementById('notif-date').focus();
      return;
    }

    const payload = {
      technician_id: Number(document.getElementById('notif-technician').value),
      service_order_id: document.getElementById('notif-os-id').value.trim(),
      severity: getSelectedNotificationSeverity(),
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
        showToast('Notificação atualizada.');
      } else {
        const res = await api('/api/notifications', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const created = res.notification;
        showToast(
          `OS ${created.service_order_id} registrada (${alertCountLabel(created.technician_total_alerts)} para ${created.technician_name}).`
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
        showToast('Cadastro atualizado.');
      } else {
        await api('/api/technicians', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`${payload.role} ${payload.name} adicionado.`);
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

    setButtonLoading(btn, true, 'Adicionando...');
    try {
      await api('/api/technicians', {
        method: 'POST',
        body: JSON.stringify({ name, role }),
      });
      document.getElementById('admin-tech-name').value = '';
      document.getElementById('admin-tech-role').value = 'Técnico';
      showToast(`${role} ${name} adicionado à equipe.`);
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
        showToast('Conta atualizada.');
      } else {
        await api('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`Conta ${payload.name} criada.`);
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
      state.allNotifications.find((n) => n.id === numId) ||
      state.notifications.find((n) => n.id === numId) ||
      state.recentNotifications.find((n) => n.id === numId) ||
      null
    );
  }

  async function handleDelegatedClick(e) {
    hideContextTooltip();

    if (e.target.closest('[data-toggle-theme]')) {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      return;
    }

    if (e.target.closest('[data-install-pwa]')) {
      triggerPwaInstall();
      return;
    }

    const chartRangeBtn = e.target.closest('[data-chart-range]');
    if (chartRangeBtn) {
      state.chartRange = chartRangeBtn.dataset.chartRange;
      renderDashboardChart();
      return;
    }

    const chartTypeBtn = e.target.closest('[data-chart-type]');
    if (chartTypeBtn) {
      state.chartType = chartTypeBtn.dataset.chartType;
      renderDashboardChart();
      return;
    }

    const chartSeriesBtn = e.target.closest('[data-chart-series]');
    if (chartSeriesBtn) {
      state.chartSeries = chartSeriesBtn.dataset.chartSeries;
      renderDashboardChart();
      return;
    }

    const dashTeamFilterBtn = e.target.closest('[data-dash-team-filter]');
    if (dashTeamFilterBtn) {
      state.dashTeamFilter = dashTeamFilterBtn.dataset.dashTeamFilter;
      state.dashTeamExpanded = false;
      renderDashboard();
      return;
    }

    const kpiStatusBtn = e.target.closest('[data-kpi-status]');
    if (kpiStatusBtn) {
      const statusKey = kpiStatusBtn.dataset.kpiStatus;
      state.dashTeamFilter = state.dashTeamFilter === statusKey ? 'all' : statusKey;
      state.dashTeamExpanded = false;
      renderDashboard();
      return;
    }

    const roleGoCard = e.target.closest('[data-role-go]');
    if (roleGoCard) {
      state.techCatFilter = roleGoCard.dataset.roleGo;
      renderTechniciansGrid();
      switchView('technicians');
      return;
    }

    const techCatBtn = e.target.closest('[data-tech-cat]');
    if (techCatBtn) {
      state.techCatFilter = techCatBtn.dataset.techCat;
      renderTechniciansGrid();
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
      if (accPop && !accPop.hidden) {
        accPop.hidden = true;
        const accBtn = document.getElementById('btn-mobile-account');
        if (accBtn) accBtn.setAttribute('aria-expanded', 'false');
      }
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
      } else if (mode === 'request-delete') {
        let notif = findNotificationById(targetId);
        if (!notif) notif = (await api(`/api/notifications/${targetId}`)).notification;
        if (notif) openDeletionRequestModal(notif);
      } else if (mode === 'delete') {
        if (!isAdmin()) {
          showToast('Apenas administradores podem excluir notificações.', true);
          return;
        }
        openConfirmModal(
          'Excluir notificação',
          'Deseja remover esta notificação? O contador acumulado será recalculado.',
          async () => {
            await api(`/api/notifications/${targetId}`, { method: 'DELETE' });
            showToast('Notificação removida.');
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

    const quickReasonBtn = e.target.closest('[data-quick-reason]');
    if (quickReasonBtn) {
      const ta = document.getElementById('del-req-reason');
      if (ta) {
        ta.value = quickReasonBtn.dataset.quickReason;
        ta.focus();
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
      } else if (dest === 'technicians') {
        switchView('technicians');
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
        positionPopoverNear(pop, actionEl, 192);
      }
      return;
    }

    if (action === 'toggle-dash-team-expand') {
      state.dashTeamExpanded = !state.dashTeamExpanded;
      renderDashboardTeamList();
      return;
    }

    if (action === 'toggle-desc') {
      const card = actionEl.closest('article');
      const descEl = card ? card.querySelector('.notif-card-desc') : null;
      if (descEl) {
        const expanded = descEl.classList.toggle('is-expanded');
        actionEl.textContent = expanded ? 'Recolher' : 'Expandir descrição';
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
      if (!isAdmin()) return;
      const tech = state.technicians.find((t) => t.id === id);
      if (tech) openTechnicianModal(tech);
      return;
    }

    if (action === 'delete-tech') {
      if (!isAdmin()) return;
      const tech = state.technicians.find((t) => t.id === id);
      if (!tech) return;
      const warnExtra =
        tech.notification_count === 1
          ? ' A notificação vinculada também será removida.'
          : tech.notification_count > 1
            ? ` As ${tech.notification_count} notificações vinculadas também serão removidas.`
            : '';
      openConfirmModal(
        'Excluir profissional',
        `Confirma a exclusão de "${tech.name}"?${warnExtra}`,
        async () => {
          await api(`/api/technicians/${id}`, { method: 'DELETE' });
          if (state.drawerTechId === id) closeModal('drawer-tech-history');
          showToast('Cadastro removido.');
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

    if (action === 'request-delete-notif') {
      let notif = findNotificationById(id);
      if (!notif) {
        const res = await api(`/api/notifications/${id}`);
        notif = res.notification;
      }
      if (notif) openDeletionRequestModal(notif);
      return;
    }

    if (action === 'request-delete-from-details') {
      closeModal('modal-notification-details');
      let notif = findNotificationById(id);
      if (!notif) {
        const res = await api(`/api/notifications/${id}`);
        notif = res.notification;
      }
      if (notif) openDeletionRequestModal(notif);
      return;
    }

    if (action === 'approve-deletion-request') {
      if (!isAdmin()) return;
      const reqItem = state.deletionRequests.find((r) => r.id === id);
      const osLabel = reqItem ? ` (${reqItem.service_order_id} — ${reqItem.technician_name})` : '';
      openConfirmModal(
        'Aprovar solicitação e excluir',
        `Confirma a aprovação desta solicitação? A notificação${osLabel} será excluída permanentemente e o contador será recalculado.`,
        async () => {
          await api(`/api/admin/deletion-requests/${id}/approve`, { method: 'POST' });
          showToast('Solicitação aprovada e notificação excluída.');
          await loadAllData();
        }
      );
      return;
    }

    if (action === 'reject-deletion-request') {
      if (!isAdmin()) return;
      try {
        await api(`/api/admin/deletion-requests/${id}/reject`, { method: 'POST' });
        showToast('Solicitação recusada. A notificação foi mantida.');
        await loadAllData();
      } catch (err) {
        showToast(err.message, true);
      }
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
      if (!isAdmin()) {
        showToast('Apenas administradores podem excluir notificações.', true);
        return;
      }
      openConfirmModal(
        'Excluir notificação',
        'Deseja remover esta notificação? O contador acumulado será recalculado.',
        async () => {
          await api(`/api/notifications/${id}`, { method: 'DELETE' });
          showToast('Notificação removida.');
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
        'Remover acesso',
        `Confirma a exclusão da conta de "${user.name}" (${user.email})?`,
        async () => {
          await api(`/api/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
          showToast('Conta removida.');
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
    if (state.view === 'reports' && state.report.lastGenerated) {
      exportReportCsv();
      return;
    }
    const params = new URLSearchParams();
    if (state.view === 'notifications') {
      if (state.filters.notifSearch.trim()) params.set('search', state.filters.notifSearch.trim());
      if (state.filters.notifTechId) params.set('technician_id', state.filters.notifTechId);
      if (state.filters.notifFrom) params.set('date_from', state.filters.notifFrom);
      if (state.filters.notifTo) params.set('date_to', state.filters.notifTo);
    }
    const qs = params.toString();
    window.location.href = `/api/notifications/export${qs ? `?${qs}` : ''}`;
  }

  function wireChartHoverEvents() {
    const stage = document.getElementById('dashboard-chart-stage');
    const tooltip = document.getElementById('chart-tooltip');
    if (!stage || !tooltip) return;

    stage.addEventListener('mousemove', (e) => {
      const hit = e.target.closest('[data-chart-idx]');
      const activeGroup = hit ? hit.closest('.chart-col-group') : null;
      stage.querySelectorAll('.chart-col-group.is-hovered').forEach((g) => {
        if (g !== activeGroup) g.classList.remove('is-hovered');
      });
      stage.querySelectorAll('.chart-hit-col.is-hovered').forEach((el) => {
        if (el !== hit) el.classList.remove('is-hovered');
      });
      if (!hit) {
        tooltip.hidden = true;
        return;
      }
      if (activeGroup) activeGroup.classList.add('is-hovered');
      hit.classList.add('is-hovered');
      showChartTooltip(Number(hit.dataset.chartIdx), hit);
    });

    stage.addEventListener('mouseleave', () => {
      stage.querySelectorAll('.chart-col-group.is-hovered').forEach((g) => g.classList.remove('is-hovered'));
      stage.querySelectorAll('.chart-hit-col.is-hovered').forEach((el) => el.classList.remove('is-hovered'));
      tooltip.hidden = true;
    });

    stage.addEventListener('click', (e) => {
      const hit = e.target.closest('[data-chart-idx]');
      if (!hit) {
        tooltip.hidden = true;
        return;
      }
      showChartTooltip(Number(hit.dataset.chartIdx), hit);
    });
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
        showToast('Data inválida. Use DD/MM/AAAA.', true);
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

    const repFrom = document.getElementById('report-date-from');
    const repTo = document.getElementById('report-date-to');
    repFrom.addEventListener('change', updateDynamicHoverContexts);
    repTo.addEventListener('change', updateDynamicHoverContexts);
  }

  function init() {
    document.addEventListener('click', handleDelegatedClick);
    initHoverContextTooltips();
    wireChartHoverEvents();

    // Auth listeners
    document.getElementById('form-setup-admin').addEventListener('submit', handleSetupSubmit);
    document.getElementById('form-login').addEventListener('submit', handleLoginSubmit);
    const legacyLogoutBtn = document.getElementById('btn-logout');
    if (legacyLogoutBtn) legacyLogoutBtn.addEventListener('click', handleLogout);
    document.getElementById('btn-popover-logout').addEventListener('click', () => {
      document.getElementById('mobile-account-popover').hidden = true;
      const accBtn = document.getElementById('btn-mobile-account');
      if (accBtn) accBtn.setAttribute('aria-expanded', 'false');
      handleLogout();
    });
    document.getElementById('btn-mobile-account').addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.currentTarget;
      const pop = document.getElementById('mobile-account-popover');
      const willOpen = pop.hidden;
      pop.hidden = !willOpen;
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen) {
        const rect = btn.getBoundingClientRect();
        const rightOffset = Math.max(12, window.innerWidth - rect.right);
        pop.style.top = `${Math.round(rect.bottom + 8)}px`;
        pop.style.right = `${Math.round(rightOffset)}px`;
      }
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

    // Navigation (Top Bar + Mobile Bottom Bar)
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Top Workspace Action Bar
    document.getElementById('btn-refresh-data').addEventListener('click', refreshAllWithFeedback);
    document.getElementById('mobile-fab').addEventListener('click', () => openNotificationModal());
    document.getElementById('btn-new-notification').addEventListener('click', () => openNotificationModal());
    document.getElementById('btn-add-tech-inline').addEventListener('click', () => openTechnicianModal());
    document.getElementById('btn-new-user-top').addEventListener('click', () => openUserModal());
    document.getElementById('btn-top-export-csv').addEventListener('click', exportCsv);
    document.getElementById('btn-top-quick-report').addEventListener('click', () => {
      switchView('reports');
      setReportType('general');
      applyDatePreset('month', 'report');
      generateReport();
    });
    document.getElementById('btn-clear-notif-filters').addEventListener('click', clearNotificationFilters);

    // Forms
    document.getElementById('form-notification').addEventListener('submit', handleNotificationSubmit);
    document.getElementById('form-deletion-request').addEventListener('submit', handleDeletionRequestSubmit);
    document.getElementById('form-technician').addEventListener('submit', handleTechnicianSubmit);
    document.getElementById('form-admin-quick-tech').addEventListener('submit', handleAdminQuickTechSubmit);
    const syncSheetsBtn = document.getElementById('btn-sync-sheets');
    if (syncSheetsBtn) syncSheetsBtn.addEventListener('click', handleManualSheetsSync);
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
      updateDynamicHoverContexts();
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
        hideContextTooltip();
        const anyPopOpen =
          !document.getElementById('br-calendar-popover').hidden ||
          !document.getElementById('mobile-account-popover').hidden ||
          !document.getElementById('action-menu-popover').hidden;
        if (anyPopOpen) {
          closeAllPopovers();
          return;
        }
        document.querySelectorAll('.modal-overlay.open').forEach((el) => closeModal(el.id));
      }
    });

    window.addEventListener('resize', () => {
      closeAllPopovers();
      hideContextTooltip();
    });

    initTheme();
    initPWA();
    initPullToRefresh();
    bootstrapAuth();
  }

  init();
})();
