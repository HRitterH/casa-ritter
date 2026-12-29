/**
 * Controlador Principal v2 — Web App Casa Ritter (Familia Ritter-Lizondo)
 * Incorpora las 14 observaciones de Helmut:
 * 1) Perfil fijo en localStorage  2) Dormitorio compartido Helmut+Carolina (ropa ordenada)
 * 3-4) Privacidad de tareas + botón Admin "Ver tareas de otros"
 * 5) Completar tareas atrasadas o adelantadas  6) Filtros superiores sticky
 * 7) Alerta persistente actividades críticas  8) Apartado Mascotas (perros, paseos, CATIO)
 * 9) Premios 100% semanal en Tickets canjeables  10) Sugerencias de mejoras
 * 11) Delegación con aceptación obligatoria  12) Compras con aprobación Admin
 * 13) Notificaciones internas + respaldo  14) Foto de perfil subida por usuario
 */
(function () {
  const FIXED_UID_KEY = 'casa_ritter_fixed_uid_v3';
  let state = window.CASA_SYNC.loadLocal();
  let currentUserId = localStorage.getItem(FIXED_UID_KEY) || null;
  let currentView = 'today';
  let selectedDate = window.CASA_DATA.toDateKey(new Date());
  let adminShowOthers = false;
  let adminInspectUser = 'all';
  let petsFilter = 'all';
  let selectedHistoryWeek = '';
  let pendingLoginUser = null;
  let waLangOverrides = {};
  let syncTimer = null;

  const THEME_LIST = [
    { id: 'bosque', label: '🌿 Bosque Cálido', color: '#154739' },
    { id: 'azul_gris', label: '🌊 Azul y Gris', color: '#1E446D' },
    { id: 'rosa', label: '🌸 Tonos Rosados', color: '#A83B67' },
    { id: 'lavanda', label: '💜 Lavanda y Cielo', color: '#54428E' },
    { id: 'terracota', label: '☀️ Sol y Terracota', color: '#9E472A' }
  ];

  function applyUserTheme(themeId) {
    const valid = THEME_LIST.find((x) => x.id === themeId) || THEME_LIST[0];
    document.documentElement.setAttribute('data-theme', valid.id);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', valid.color);
    const sel = document.getElementById('topbar-theme-select');
    if (sel) sel.value = valid.id;
  }

  function sortTasksDoneBottom(tasks, bucket) {
    const pending = [];
    const completed = [];
    tasks.forEach((t) => {
      if (bucket[t.id] && bucket[t.id].done) completed.push(t);
      else pending.push(t);
    });
    return pending.concat(completed);
  }

  window.APP_LANG = localStorage.getItem('casa_ritter_lang') || 'es';

  /* ---------- Utilities ---------- */
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getUser(id) {
    return state.users.find((u) => u.id === id);
  }

  function isAdmin(user) {
    return user && (user.role === 'superadmin' || user.role === 'admin');
  }

  function isSuperAdmin(user) {
    return user && user.role === 'superadmin';
  }

  function roleLabel(role) {
    if (role === 'superadmin') return window.t('roleSuperAdmin');
    if (role === 'admin') return window.t('roleAdmin');
    return window.t('roleMember');
  }

  function renderAvatarHtml(user, sizeClass) {
    if (!user) return `<span class="${sizeClass || 'avatar-sm'}" style="background:#849089">👤</span>`;
    if (user.photo) {
      return `<span class="${sizeClass || 'avatar-sm'}" style="background:${user.color}"><img class="avatar-img" src="${user.photo}" alt="${esc(user.name)}" /></span>`;
    }
    return `<span class="${sizeClass || 'avatar-sm'}" style="background:${user.color}">${user.avatar}</span>`;
  }

  function fillAvatarEl(el, user) {
    if (!el || !user) return;
    el.style.background = user.color;
    el.innerHTML = user.photo
      ? `<img class="avatar-img" src="${user.photo}" alt="${esc(user.name)}" />`
      : user.avatar;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2900);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(window.t('copiedOk'))).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(window.t('copiedOk')); } catch (e) {}
    document.body.removeChild(ta);
  }

  function burstConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#154739', '#D97736', '#2B7A62', '#F3B664', '#E06D53'];
    const pieces = Array.from({ length: 42 }, () => ({
      x: canvas.width * (0.3 + Math.random() * 0.4),
      y: canvas.height * 0.45,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 10 - 4,
      size: 6 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 6,
      life: 1
    }));
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      pieces.forEach((p) => {
        if (p.life <= 0) return;
        alive = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        p.rot += 0.14;
        p.life -= 0.022;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      if (alive) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  /**
   * Comprime y recorta en cuadrado (128x128) la foto de perfil subida por el usuario (~4 KB)
   */
  function compressProfileImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const size = 128;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.75));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function applyStaticI18n() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = window.t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === window.APP_LANG);
    });
    document.documentElement.lang = window.APP_LANG;
  }

  function updateSyncBadges(status) {
    const map = {
      local: { cls: '', text: window.t('syncLocal') },
      live: { cls: 'live', text: window.t('syncLive') },
      syncing: { cls: 'syncing', text: window.t('syncSyncing') },
      error: { cls: 'error', text: window.t('syncError') }
    };
    const info = map[status] || map.local;
    const curUser = getUser(currentUserId);
    const showSync = isSuperAdmin(curUser);
    ['topbar-sync', 'login-sync-badge'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        const hideCls = (id === 'topbar-sync' && !showSync) ? ' hidden' : '';
        el.className = `sync-pill superadmin-only ${info.cls}${hideCls}`;
        el.textContent = info.text;
      }
    });
  }

  async function persist(silent) {
    const actor = getUser(currentUserId)?.name || 'familia';
    await window.CASA_SYNC.pushRemote(state, actor);
    if (!silent) showToast(window.t('savedOk'));
  }

  /* ---------- Login (Observación #1: ingreso 1 vez y queda fijo en localStorage) ---------- */
  function renderLogin() {
    document.getElementById('login-overlay').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
    applyStaticI18n();
    updateSyncBadges(window.CASA_SYNC.getStatus());

    const grid = document.getElementById('profile-grid');
    grid.innerHTML = state.users.map((u) => {
      const inactiveNote = !u.active ? ` · ${window.t('inactiveMar')}` : '';
      return `
        <button type="button" class="profile-card ${!u.active ? 'inactive-member' : ''}" data-uid="${u.id}">
          ${renderAvatarHtml(u, 'avatar-md')}
          <div class="profile-info">
            <strong>${esc(u.name)}</strong>
            <small>${esc(roleLabel(u.role))}${esc(inactiveNote)}</small>
          </div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.profile-card').forEach((card) => {
      card.addEventListener('click', () => {
        const u = getUser(card.dataset.uid);
        if (!u) return;
        pendingLoginUser = u;
        fillAvatarEl(document.getElementById('pin-avatar'), u);
        document.getElementById('pin-name').textContent = u.fullName || u.name;
        document.getElementById('pin-role-badge').textContent = roleLabel(u.role);
        document.getElementById('pin-hint').textContent = `${window.t('pinHintPrefix')} ${u.pin}`;
        document.getElementById('pin-error').classList.add('hidden');
        document.getElementById('pin-panel').classList.remove('hidden');
        const inp = document.getElementById('pin-input');
        inp.value = '';
        inp.focus();
      });
    });
  }

  function tryLogin() {
    if (!pendingLoginUser) return;
    const val = document.getElementById('pin-input').value.trim();
    if (val === String(pendingLoginUser.pin)) {
      currentUserId = pendingLoginUser.id;
      localStorage.setItem(FIXED_UID_KEY, currentUserId);
      if (pendingLoginUser.lang && !localStorage.getItem('casa_ritter_lang_manual')) {
        window.APP_LANG = pendingLoginUser.lang;
      }
      pendingLoginUser = null;
      adminShowOthers = false;
      currentView = 'today';
      document.getElementById('pin-panel').classList.add('hidden');
      enterApp();
    } else {
      const err = document.getElementById('pin-error');
      err.textContent = window.t('pinWrong');
      err.classList.remove('hidden');
    }
  }

  function enterApp() {
    const user = getUser(currentUserId);
    if (!user) {
      renderLogin();
      return;
    }
    document.getElementById('login-overlay').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');

    fillAvatarEl(document.getElementById('sidebar-avatar'), user);
    fillAvatarEl(document.getElementById('topbar-avatar'), user);
    document.getElementById('sidebar-username').textContent = user.name;
    document.getElementById('topbar-username').textContent = user.name;

    const adminVisible = isAdmin(user);
    const superVisible = isSuperAdmin(user);
    document.querySelectorAll('.admin-only').forEach((el) => {
      el.classList.toggle('hidden', !adminVisible);
    });
    document.querySelectorAll('.superadmin-only').forEach((el) => {
      el.classList.toggle('hidden', !superVisible);
    });
    if (!adminVisible) {
      adminShowOthers = false;
      if (currentView === 'admin' || currentView === 'whatsapp') currentView = 'today';
    }

    // Aplicar idioma y paleta de color preferida del usuario
    if (user.lang) window.APP_LANG = user.lang;
    applyUserTheme(user.theme || 'bosque');

    renderApp();

    // Onboarding obligatorio la primera vez que ingresa cada usuario
    if (!user.onboarded) {
      setTimeout(() => openOnboardingModal(), 120);
    }
  }

  /* ---------- Sticky Header, Critical Alerts & Contextual Filters (Obs. #4, #6, #7, #13) ---------- */
  function renderStickyChrome() {
    const user = getUser(currentUserId);
    applyStaticI18n();
    updateSyncBadges(window.CASA_SYNC.getStatus());
    fillAvatarEl(document.getElementById('sidebar-avatar'), user);
    fillAvatarEl(document.getElementById('topbar-avatar'), user);

    const now = new Date();
    const todayKey = window.CASA_DATA.toDateKey(now);
    const locale = window.APP_LANG === 'en' ? 'en-US' : 'es-CL';
    document.getElementById('topbar-date').textContent = now.toLocaleDateString(locale, {
      weekday: 'short', day: 'numeric', month: 'short'
    });

    // 1. Critical Alerts Bar compacta (agrupa areneros y comidas 3x para mantener barra limpia en móvil)
    const criticals = window.CASA_DATA.getCriticalAlerts(state, todayKey);
    const critBar = document.getElementById('critical-alert-bar');
    if (criticals.length) {
      const todayCrits = criticals.filter((c) => c.kind === 'task' && !c.isYesterday);
      const yestCrits = criticals.filter((c) => c.kind === 'task' && c.isYesterday);
      const catIncs = criticals.filter((c) => c.kind === 'cat_incident');
      const parts = [];
      if (catIncs.length) parts.push(`🚨 ${catIncs.length} ${window.APP_LANG === 'en' ? 'cat urine alert' : 'alerta orina gato'}`);
      const litterPend = todayCrits.filter((c) => c.task.isLitterBox);
      if (litterPend.length) parts.push(`🧼 ${window.APP_LANG === 'en' ? 'Litter boxes' : 'Areneros'} (${3 - litterPend.length}/3)`);
      const dogMealPend = todayCrits.filter((c) => c.task.id.startsWith('dogs_food_'));
      if (dogMealPend.length) parts.push(`🥣 ${window.APP_LANG === 'en' ? 'Dog meals' : 'Comida perros'} (${3 - dogMealPend.length}/3)`);
      const catMealPend = todayCrits.filter((c) => c.task.id.startsWith('cats_food_'));
      if (catMealPend.length) parts.push(`🍽️ ${window.APP_LANG === 'en' ? 'Cat meals' : 'Comida gatos'} (${3 - catMealPend.length}/3)`);
      const yardPend = todayCrits.find((c) => c.task.id === 'dogs_yard');
      if (yardPend) parts.push(`🌱 ${window.APP_LANG === 'en' ? 'Dog yard' : 'Patio perros'}`);
      if (yestCrits.length) parts.push(`⏪ ${yestCrits.length} ${window.APP_LANG === 'en' ? 'from yesterday' : 'de ayer'}`);

      critBar.innerHTML = `
        <span><strong>${window.t('criticalBannerTitle')}</strong> ${parts.join(' · ')}</span>
        <button type="button" class="critical-bar-btn" id="crit-goto-pets">${window.APP_LANG === 'en' ? 'Go to Pets →' : 'Ir a Mascotas →'}</button>
      `;
      critBar.classList.remove('hidden');
      document.getElementById('crit-goto-pets').addEventListener('click', () => switchView('pets'));
    } else {
      critBar.classList.add('hidden');
      critBar.innerHTML = '';
    }

    // 2. Notification Bell Counter (Delegations to me + Criticals + Admin pending shopping/redemptions)
    const myPendingDel = (state.delegations || []).filter((d) => d.toUser === user.id && d.status === 'pending');
    const adminPendingShop = isAdmin(user) ? (state.shopping || []).filter((s) => s.status === 'propuesto') : [];
    const adminPendingRedeem = isAdmin(user) ? (state.redemptions || []).filter((r) => r.status === 'solicitado') : [];
    const notifTotal = myPendingDel.length + criticals.length + adminPendingShop.length + adminPendingRedeem.length;
    const badgeEl = document.getElementById('notif-count');
    if (notifTotal > 0) {
      badgeEl.textContent = notifTotal;
      badgeEl.classList.remove('hidden');
    } else {
      badgeEl.classList.add('hidden');
    }

    // 3. Sticky Context Bar (Always visible when scrolling!)
    const ctxBar = document.getElementById('sticky-context-bar');
    if (currentView === 'today' || currentView === 'calendar') {
      const isToday = selectedDate === todayKey;
      const adminFilterHtml = isAdmin(user) ? `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" id="sticky-admin-others" class="admin-toggle-chip ${adminShowOthers ? 'active' : ''}">
            ${window.t('adminViewOthers')}
          </button>
          ${adminShowOthers ? `
            <select id="sticky-admin-member" class="select-field" style="width:auto;padding:5px 10px;font-size:12px;border-radius:999px;">
              <option value="all" ${adminInspectUser === 'all' ? 'selected' : ''}>${window.t('allMembersOption')}</option>
              ${state.users.filter((u) => u.active).map((u) => `<option value="${u.id}" ${adminInspectUser === u.id ? 'selected' : ''}>${u.avatar} ${esc(u.name)}</option>`).join('')}
            </select>
          ` : ''}
        </div>
      ` : '';

      ctxBar.innerHTML = `
        <div class="date-nav-group">
          <button type="button" class="date-nav-btn" id="sticky-prev-day">${window.t('datePrev')}</button>
          <button type="button" class="date-nav-btn ${isToday ? 'is-today' : ''}" id="sticky-today-btn">${window.t('dateToday')}</button>
          <button type="button" class="date-nav-btn" id="sticky-next-day">${window.t('dateNext')}</button>
          <input type="date" id="sticky-date-picker" class="date-picker-mini" value="${selectedDate}" aria-label="Elegir fecha" />
        </div>
        ${adminFilterHtml}
      `;

      document.getElementById('sticky-prev-day').addEventListener('click', () => {
        selectedDate = window.CASA_DATA.addDays(selectedDate, -1);
        renderApp();
      });
      document.getElementById('sticky-today-btn').addEventListener('click', () => {
        selectedDate = todayKey;
        renderApp();
      });
      document.getElementById('sticky-next-day').addEventListener('click', () => {
        selectedDate = window.CASA_DATA.addDays(selectedDate, 1);
        renderApp();
      });
      document.getElementById('sticky-date-picker').addEventListener('change', (e) => {
        if (e.target.value) {
          selectedDate = e.target.value;
          renderApp();
        }
      });

      const admToggle = document.getElementById('sticky-admin-others');
      if (admToggle) {
        admToggle.addEventListener('click', () => {
          adminShowOthers = !adminShowOthers;
          renderApp();
        });
      }
      const admSel = document.getElementById('sticky-admin-member');
      if (admSel) {
        admSel.addEventListener('change', () => {
          adminInspectUser = admSel.value;
          renderApp();
        });
      }
    } else if (currentView === 'pets') {
      ctxBar.innerHTML = `
        <div class="date-nav-group">
          <button type="button" class="date-nav-btn ${petsFilter === 'all' ? 'is-today' : ''}" data-pfilter="all">🐾 ${window.APP_LANG === 'en' ? 'All Pets' : 'Todas'}</button>
          <button type="button" class="date-nav-btn ${petsFilter === 'dogs' ? 'is-today' : ''}" data-pfilter="dogs">🐶 Matte &amp; Kal-El</button>
          <button type="button" class="date-nav-btn ${petsFilter === 'cats' ? 'is-today' : ''}" data-pfilter="cats">🐱 6 Gatos CATIO</button>
        </div>
        <div class="date-nav-group">
          <button type="button" class="date-nav-btn" id="pet-prev-day">◀</button>
          <span style="font-size:12px;font-weight:800;padding:0 6px;">${selectedDate}</span>
          <button type="button" class="date-nav-btn" id="pet-next-day">▶</button>
        </div>
      `;
      ctxBar.querySelectorAll('[data-pfilter]').forEach((b) => {
        b.addEventListener('click', () => { petsFilter = b.dataset.pfilter; renderApp(); });
      });
      document.getElementById('pet-prev-day').addEventListener('click', () => { selectedDate = window.CASA_DATA.addDays(selectedDate, -1); renderApp(); });
      document.getElementById('pet-next-day').addEventListener('click', () => { selectedDate = window.CASA_DATA.addDays(selectedDate, 1); renderApp(); });
    } else if (currentView === 'home') {
      ctxBar.innerHTML = `
        <div class="date-nav-group">
          <a class="date-nav-btn" href="#sec-shopping" style="text-decoration:none;">🛒 ${window.APP_LANG === 'en' ? 'Shopping' : 'Compras'}</a>
          <a class="date-nav-btn" href="#sec-suggestions" style="text-decoration:none;">💡 ${window.APP_LANG === 'en' ? 'Suggestions' : 'Sugerencias'}</a>
          <a class="date-nav-btn" href="#sec-incidents" style="text-decoration:none;">🚨 ${window.APP_LANG === 'en' ? 'Alerts' : 'Alertas'}</a>
        </div>
      `;
    } else {
      ctxBar.innerHTML = '';
    }

    // 4. Compact Status Strip
    const dow = now.getDay();
    const dayNum = window.CASA_DATA.dayNumberEpoch(todayKey);
    const laundryOwner = state.users.find((u) => u.active && Number(u.laundryDay) === dow && !(u.id === 'helmut' && state.config.helmutEnTurno));
    const catioUser = dayNum % 2 === 0 ? 'Carolina' : 'Josefa';
    const chips = [];
    if (state.config.helmutEnTurno) chips.push(`<span class="status-chip shift-on">${window.t('shiftModeOn')}</span>`);
    if (state.config.mabelActiva) chips.push(`<span class="status-chip vac-on">${window.t('marchModeOn')}</span>`);
    else if (state.config.modoVacaciones) chips.push(`<span class="status-chip vac-on">${window.t('vacationModeOn')}</span>`);
    chips.push(`<span class="status-chip">${window.t('laundryToday')} <strong>${laundryOwner ? esc(laundryOwner.name) : window.t('laundryFree')}</strong></span>`);
    chips.push(`<span class="status-chip">${window.t('catioToday')} <strong>${catioUser}</strong></span>`);
    document.getElementById('status-strip').innerHTML = chips.join('');

    // Toggle visibility of topbar Marcha Blanca pill
    const betaPill = document.getElementById('btn-beta-quick');
    if (betaPill) betaPill.classList.toggle('hidden', state.config.marchaBlancaActiva === false);

    // Nav highlights
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === currentView);
    });
  }

  function switchView(view) {
    currentView = view;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderApp() {
    renderStickyChrome();
    const container = document.getElementById('view-container');
    if (currentView === 'today') renderTodayView(container);
    else if (currentView === 'pets') renderPetsView(container);
    else if (currentView === 'calendar') renderCalendarView(container);
    else if (currentView === 'ranking') renderRankingView(container);
    else if (currentView === 'home') renderHomeHubView(container);
    else if (currentView === 'whatsapp') renderWhatsAppView(container);
    else if (currentView === 'admin') renderAdminView(container);
  }

  /**
   * Filtra tareas según privacidad (Obs. #3 y #4):
   * - Usuario normal SIEMPRE ve solo sus tareas.
   * - Admin ve solo sus tareas, a menos que active explícitamente "Ver tareas de otros".
   */
  function filterTasksByPrivacy(tasks, user) {
    if (isAdmin(user) && adminShowOthers) {
      if (adminInspectUser && adminInspectUser !== 'all') {
        return tasks.filter((t) => t.assignee === adminInspectUser);
      }
      return tasks;
    }
    return tasks.filter((t) => t.assignee === user.id);
  }

  /* ---------- VIEW 1: HOY (Personal + Overdue + Delegations) ---------- */
  function renderTodayView(container) {
    const user = getUser(currentUserId);
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const stats = window.CASA_DATA.computeStats(state, todayKey);
    const mySt = stats.byUser[user.id] || { weekPoints: 0, weekPct: 100, streak: 0, rank: '-' };

    const allDayTasks = window.CASA_DATA.getTasksForDate(state, selectedDate);
    const bucket = state.completions[selectedDate] || {};
    const visibleTasks = sortTasksDoneBottom(filterTasksByPrivacy(allDayTasks, user), bucket);
    const myDayTasks = allDayTasks.filter((t) => t.assignee === user.id && !t.isVoluntary);
    const myDayDone = myDayTasks.filter((t) => bucket[t.id] && bucket[t.id].done).length;
    const myDayPct = myDayTasks.length ? Math.round((myDayDone / myDayTasks.length) * 100) : 0;

    // Overdue tasks for this user (Obs. #5)
    const overdue = window.CASA_DATA.getOverdueTasksForUser(state, user.id, todayKey);

    // Incoming delegation requests for me (Obs. #11)
    const incomingDel = (state.delegations || []).filter((d) => d.toUser === user.id && d.status === 'pending');

    const workshopKey = 'bonus_workshop_carolina';
    const workshopDone = !!(state.completions[todayKey] && state.completions[todayKey][workshopKey]?.done);
    const isFuture = selectedDate > todayKey;
    const isPast = selectedDate < todayKey;
    const dateBadge = isFuture
      ? (window.APP_LANG === 'en' ? '⏩ Ahead of schedule' : '⏩ Adelantando fecha futura')
      : (isPast ? (window.APP_LANG === 'en' ? '⏪ Past date catch-up' : '⏪ Recuperando fecha atrasada') : todayKey);

    container.innerHTML = `
      <div class="bento-grid">
        <!-- Hero Greeting -->
        <section class="card hero-card span-12">
          <div class="hero-top">
            <div>
              <h2 class="hero-greeting">${renderAvatarHtml(user, 'avatar-md')} ${window.t('hello')} ${esc(user.name)}</h2>
              <p class="hero-sub">${window.t('todaySummarySub')}</p>
            </div>
            <div class="hero-progress-wrap">
              <div class="hero-progress-label">
                <span>${window.t('dailyProgress')} (${selectedDate})</span>
                <span class="tabular">${myDayDone}/${myDayTasks.length} (${myDayPct}%)</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${myDayPct}%"></div></div>
            </div>
          </div>
        </section>

        <!-- Incoming Delegation Requests (Obs. #11) -->
        ${incomingDel.length ? `
          <section class="card inbox-card span-12">
            <h3 class="section-title" style="margin-bottom:10px;">${window.t('delegationInboxTitle')} (${incomingDel.length})</h3>
            <div class="task-list">
              ${incomingDel.map((del) => {
                const fromU = getUser(del.fromUser);
                const dTasks = window.CASA_DATA.getTasksForDate(state, del.dateKey);
                const tk = dTasks.find((x) => x.id === del.taskId);
                const tkTitle = tk ? (window.APP_LANG === 'en' ? tk.titleEn : tk.titleEs) : del.taskId;
                return `
                  <div class="task-item" style="background:#fff;">
                    ${renderAvatarHtml(fromU, 'avatar-sm')}
                    <div class="task-body">
                      <div class="task-title">${esc(fromU?.name || del.fromUser)} · ${window.t('delegationFrom')} <strong>${esc(tkTitle)}</strong></div>
                      <div class="task-meta">
                        <span class="tag-pill">📅 ${del.dateKey}</span>
                        ${del.note ? `<span>“${esc(del.note)}”</span>` : ''}
                        <span class="pts-badge">+15 pts bonus</span>
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn-primary" style="padding:7px 11px;font-size:12px;" data-accept-del="${del.id}">${window.t('delegationAccept')}</button>
                      <button type="button" class="btn-secondary" style="padding:7px 10px;font-size:12px;" data-reject-del="${del.id}">${window.t('delegationReject')}</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        ` : ''}

        <!-- 4 KPI Cards -->
        <article class="card kpi-card span-3">
          <div class="kpi-label"><span>${window.t('kpiMyPoints')}</span><span>⭐</span></div>
          <div class="kpi-value tabular">${mySt.weekPoints} <small style="font-size:13px;font-weight:700;color:var(--ink-soft)">pts</small></div>
          <div class="kpi-sub">#${mySt.rank} ${window.t('ofMembers')} ${stats.ranked.length}</div>
        </article>
        <article class="card kpi-card span-3">
          <div class="kpi-label"><span>${window.t('kpiCompliance')}</span><span>🎯</span></div>
          <div class="kpi-value tabular">${mySt.weekPct}%</div>
          <div class="kpi-sub">${mySt.weekDone || 0}/${mySt.weekTotal || 0} ${window.APP_LANG === 'es' ? 'esta semana' : 'this week'}</div>
        </article>
        <article class="card kpi-card span-3">
          <div class="kpi-label"><span>${window.t('kpiStreak')}</span><span>🔥</span></div>
          <div class="kpi-value tabular">${mySt.streak} <small style="font-size:13px;font-weight:700;color:var(--ink-soft)">${window.t('daysUnit')}</small></div>
          <div class="kpi-sub">+10 pts ≥ 3 ${window.t('daysUnit')}</div>
        </article>
        <article class="card kpi-card span-3" style="cursor:pointer;" id="kpi-tickets-card">
          <div class="kpi-label"><span>${window.t('kpiTickets')}</span><span>🎟️</span></div>
          <div class="kpi-value tabular" style="color:var(--gold-dark);">${user.tickets || 0}</div>
          <div class="kpi-sub">${mySt.canClaimWeeklyTicket ? '🎉 ¡Reclama 1 ahora!' : (window.APP_LANG === 'es' ? '100% sem. = 1 Ticket' : '100% wk = 1 Ticket')}</div>
        </article>

        <!-- Main Tasks List (Privacy filtered + Done moves to bottom + Voluntary +25 pts) -->
        <section class="card span-8">
          <div class="section-head">
            <div>
              <h3 class="section-title">✅ ${adminShowOthers && isAdmin(user) ? (window.APP_LANG === 'en' ? 'Admin View: Household Tasks' : 'Vista Admin: Tareas de Otros') : window.t('myTasksTitle')}</h3>
              <p class="section-sub">${dateBadge} · ${selectedDate}</p>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button type="button" id="btn-add-voluntary" class="btn-gold" style="padding:6px 12px;font-size:12px;">${window.t('voluntaryBtn')}</button>
              <span class="tag-pill rule">${visibleTasks.length} ${window.APP_LANG === 'en' ? 'items' : 'actividades'}</span>
            </div>
          </div>

          <div class="task-list">
            ${visibleTasks.length ? visibleTasks.map((task) => renderTaskRow(task, selectedDate, bucket, user)).join('') : `<div class="empty-state">${window.t('noTasksToday')}</div>`}
          </div>
        </section>

        <!-- Right Column: Overdue Catch-Up, Quick Shift, Workshop, Pets Shortcut -->
        <div class="span-4" style="display:flex;flex-direction:column;gap:14px;">
          ${overdue.length ? `
            <section class="card overdue-card">
              <h3 class="section-title" style="font-size:16px;margin-bottom:4px;">${window.t('overdueTitle')} (${overdue.length})</h3>
              <p class="section-sub" style="margin-bottom:10px;">${window.t('overdueSub')}</p>
              <div class="task-list">
                ${overdue.slice(0, 5).map((item) => {
                  const title = window.APP_LANG === 'en' ? item.task.titleEn : item.task.titleEs;
                  return `
                    <div class="task-item" style="padding:10px;background:#fff;">
                      <button type="button" class="task-check" data-check-task="${esc(item.task.id)}" data-check-date="${item.dateKey}" aria-label="Completar atrasada"></button>
                      <div class="task-body">
                        <div class="task-title" style="font-size:13px;">${item.task.icon} ${esc(title)}</div>
                        <div class="task-meta"><span class="tag-pill">📅 ${item.dateKey}</span><span class="pts-badge">+${item.task.points}</span></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          ` : ''}

          ${isAdmin(user) ? `
            <section class="card">
              <div class="switch-row" style="padding:0;border:none;background:none;">
                <div>
                  <strong>✈️ ${window.t('toggleShiftTitle')}</strong>
                  <small>${window.t('toggleShiftDesc')}</small>
                </div>
                <label class="switch">
                  <input type="checkbox" id="quick-shift-toggle" ${state.config.helmutEnTurno ? 'checked' : ''} />
                  <span class="slider"></span>
                </label>
              </div>
            </section>
          ` : ''}

          ${(user.id === 'carolina' || isAdmin(user)) ? `
            <section class="card" style="background:linear-gradient(180deg,#FFFBF6,#FFFFFF);">
              <h3 class="section-title" style="font-size:16px;margin-bottom:5px;">🧁 ${window.t('workshopCardTitle')}</h3>
              <p class="section-sub" style="margin-bottom:10px;">${window.t('workshopCardSub')}</p>
              ${workshopDone
                ? `<span class="tag-pill" style="background:var(--ok-soft);color:var(--ok);padding:7px 12px;">${window.t('workshopLogged')}</span>`
                : `<button type="button" id="btn-log-workshop" class="btn-primary" style="width:100%;">${window.t('logWorkshopBtn')}</button>`}
            </section>
          ` : ''}

          <section class="card">
            <h3 class="section-title" style="font-size:16px;margin-bottom:8px;">🐾 ${window.APP_LANG === 'en' ? 'Pets Mood Live' : 'Estado Mascotas en Vivo'}</h3>
            ${window.CASA_PETS.renderDogsScene(window.CASA_DATA.computeDogWalkIndex(state, todayKey).pct, window.APP_LANG)}
            <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:var(--ink-soft);">
              <div>📺 ${window.t('tvRemoteRule')}</div>
              <div>🪟 ${window.t('windowsRule')}</div>
              <button type="button" id="btn-goto-pets-card" class="btn-primary" style="margin-top:6px;width:100%;">🐾 ${window.APP_LANG === 'en' ? 'Open Dogs & 6 Cats Control' : 'Abrir Control Perros y 6 Gatos'}</button>
            </div>
          </section>
        </div>

        ${state.config.marchaBlancaActiva !== false ? renderBetaFeedbackCard(user) : ''}
      </div>
    `;

    bindTaskInteractions(container, selectedDate);

    document.getElementById('kpi-tickets-card')?.addEventListener('click', () => switchView('ranking'));
    document.getElementById('btn-goto-pets-card')?.addEventListener('click', () => switchView('pets'));
    document.getElementById('btn-add-voluntary')?.addEventListener('click', () => openVoluntaryTaskModal(selectedDate));
    bindBetaFeedbackCard(container, user);

    document.getElementById('quick-shift-toggle')?.addEventListener('change', async (e) => {
      state.config.helmutEnTurno = e.target.checked;
      await persist(false);
      renderApp();
    });

    document.getElementById('btn-log-workshop')?.addEventListener('click', async () => {
      state.completions[todayKey] = state.completions[todayKey] || {};
      state.completions[todayKey][workshopKey] = {
        done: true,
        taskId: workshopKey,
        title: 'Jornada Taller Cocina 20 m² (Dulcería Caroliz)',
        titleEn: '20 m² Kitchen Studio Shift (Dulcería Caroliz)',
        completedBy: 'carolina',
        points: state.points.workshop || 30,
        weekKey: window.CASA_DATA.getWeekStartKey(todayKey),
        completedAt: new Date().toISOString()
      };
      burstConfetti();
      showToast(`🧁 +${state.points.workshop || 30} ${window.t('pointsEarned')} (Carolina)`);
      await persist(true);
      renderApp();
    });

    // Accept / Reject incoming delegations
    container.querySelectorAll('[data-accept-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const del = state.delegations.find((d) => d.id === btn.dataset.acceptDel);
        if (!del) return;
        del.status = 'accepted';
        del.acceptedAt = new Date().toISOString();
        showToast(window.APP_LANG === 'en' ? '✅ Delegation accepted! Added to your tasks (+15 bonus).' : '✅ ¡Delegación aceptada! Sumada a tus tareas (+15 pts bonus).');
        await persist(true);
        renderApp();
      });
    });

    container.querySelectorAll('[data-reject-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const del = state.delegations.find((d) => d.id === btn.dataset.rejectDel);
        if (!del) return;
        del.status = 'rejected';
        showToast(window.APP_LANG === 'en' ? '❌ Declined. Task remains with original owner.' : '❌ Rechazada. La tarea sigue a cargo del responsable original.');
        await persist(true);
        renderApp();
      });
    });
  }

  function renderTaskRow(task, dateKey, bucket, viewer) {
    const rec = bucket[task.id];
    const done = !!(rec && rec.done);
    const owner = getUser(task.assignee);
    const title = window.APP_LANG === 'en' ? task.titleEn : task.titleEs;
    const isMine = viewer && task.assignee === viewer.id;
    const pendDel = task.pendingDelegation;
    const pendTarget = pendDel ? getUser(pendDel.toUser) : null;
    const boxNote = task.allowNote
      ? (state.petNotes || []).slice().reverse().find((n) => n.dateKey === dateKey && n.taskId === task.id)
      : null;

    return `
      <div class="task-item ${done ? 'done' : ''} ${task.delegated || task.acceptedDelegation ? 'delegated' : ''} ${task.critical && !done ? 'critical-pending' : ''}">
        <button type="button" class="task-check" data-check-task="${esc(task.id)}" data-check-date="${dateKey}" aria-label="Completar tarea">
          ${done ? '✓' : ''}
        </button>
        <div class="task-body">
          <div class="task-title">${task.icon || '•'} ${esc(title)}</div>
          <div class="task-meta">
            <span class="tag-pill">${owner ? `${owner.avatar} ${esc(owner.name)}` : esc(task.assignee)}</span>
            <span class="tag-pill rule">${task.isVoluntary ? '🙋 Voluntaria' : `${window.t('rulePrefix')} #${task.ruleNum}`}</span>
            ${task.critical && !done ? `<span class="tag-pill crit">🚨 ${window.t('criticalTag')}</span>` : ''}
            ${task.delegated ? `<span class="tag-pill relevo">✈️ ${window.t('delegatedTag')}</span>` : ''}
            ${task.acceptedDelegation ? `<span class="tag-pill relevo">🤝 ${window.APP_LANG === 'en' ? 'Accepted cover' : 'Relevo aceptado'}</span>` : ''}
            <span>${esc(task.sector)}</span>
          </div>
          ${boxNote ? `
            <div class="litter-note-pill">
              📝 <strong>${esc(boxNote.note)}</strong>
              ${boxNote.addedToShopping ? ` · <span style="color:var(--ok);font-weight:800;">🛒 ${window.APP_LANG === 'en' ? 'Added to Shopping' : 'Enviado a Compras'}</span>` : ''}
            </div>
          ` : ''}
          ${pendDel && !done ? `
            <div class="delegation-banner">
              <span>${window.t('delegationPendingSent')} <strong>${esc(pendTarget?.name || pendDel.toUser)}</strong> ${window.t('delegationStillYours')}</span>
              <button type="button" class="btn-ghost-sm" data-cancel-del="${pendDel.id}">${window.t('delegationCancel')}</button>
            </div>
          ` : ''}
        </div>
        <div class="task-right">
          <span class="pts-badge tabular">+${task.points} pts</span>
          ${task.allowNote ? `<button type="button" class="btn-ghost-sm" data-open-note="${esc(task.id)}" data-note-date="${dateKey}">${window.t('addNoteBtn')}</button>` : ''}
          ${(!done && isMine && !pendDel) ? `
            <button type="button" class="btn-ghost-sm" data-open-delegate="${esc(task.id)}" data-del-date="${dateKey}">${window.t('delegateBtn')}</button>
          ` : ''}
        </div>
      </div>
    `;
  }

  function bindTaskInteractions(container, defaultDateKey) {
    container.querySelectorAll('[data-check-task]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const taskId = btn.dataset.checkTask;
        const dk = btn.dataset.checkDate || defaultDateKey;
        const tasks = window.CASA_DATA.getTasksForDate(state, dk);
        const task = tasks.find((x) => x.id === taskId);
        if (!task) return;

        state.completions[dk] = state.completions[dk] || {};
        const wasDone = !!(state.completions[dk][taskId] && state.completions[dk][taskId].done);
        if (wasDone) {
          delete state.completions[dk][taskId];
        } else {
          state.completions[dk][taskId] = {
            done: true,
            taskId: task.id,
            title: task.titleEs,
            completedBy: task.assignee,
            points: task.points,
            weekKey: window.CASA_DATA.getWeekStartKey(dk),
            completedAt: new Date().toISOString()
          };
          // Cancelar delegaciones pendientes si el titular ya la realizó
          (state.delegations || []).forEach((d) => {
            if (d.dateKey === dk && d.taskId === taskId && d.status === 'pending') d.status = 'cancelled';
          });
          burstConfetti();
          showToast(`✨ +${task.points} ${window.t('pointsEarned')}!`);
        }
        await persist(true);
        renderApp();
      });
    });

    container.querySelectorAll('[data-open-delegate]').forEach((btn) => {
      btn.addEventListener('click', () => openDelegateModal(btn.dataset.openDelegate, btn.dataset.delDate));
    });

    container.querySelectorAll('[data-open-note]').forEach((btn) => {
      btn.addEventListener('click', () => openLitterNoteModal(btn.dataset.openNote, btn.dataset.noteDate));
    });

    container.querySelectorAll('[data-cancel-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.delegations = (state.delegations || []).filter((d) => d.id !== btn.dataset.cancelDel);
        await persist(false);
        renderApp();
      });
    });
  }

  /* ---------- VIEW 2: CONTROL DE MASCOTAS (Escenas animadas + 3 comidas + 3 areneros + índice paseos) ---------- */
  function renderPetsView(container) {
    const user = getUser(currentUserId);
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const allTasks = window.CASA_DATA.getTasksForDate(state, selectedDate);
    const bucket = state.completions[selectedDate] || {};
    const dogTasks = sortTasksDoneBottom(allTasks.filter((t) => t.petType === 'dogs'), bucket);
    const catTasks = sortTasksDoneBottom(allTasks.filter((t) => t.petType === 'cats'), bucket);
    const openCatAlerts = (state.incidents || []).filter((i) => i.type === 'orina_gato' && !i.resolved);
    const startDate = (state.config && state.config.startDate) || window.CASA_DATA.START_DATE_OFFICIAL;

    const walkIdx = window.CASA_DATA.computeDogWalkIndex(state, todayKey);
    const dayNum = window.CASA_DATA.dayNumberEpoch(selectedDate);
    const catioTodayWho = dayNum % 2 === 0 ? 'Carolina' : 'Josefa';
    const catioTmrwWho = (dayNum + 1) % 2 === 0 ? 'Carolina' : 'Josefa';
    const recentNotes = (state.petNotes || []).slice(-5).reverse();

    // Historial 7 días mascotas (respeta startDate 29/12 -> fechas previas muestran —)
    const last7 = [];
    for (let i = 6; i >= 0; i--) last7.push(window.CASA_DATA.addDays(todayKey, -i));
    const countGroup = (dk, ids) => {
      if (dk < startDate) return '<span style="color:var(--ink-muted)">—</span>';
      const b = state.completions[dk] || {};
      const done = ids.filter((id) => b[id] && b[id].done).length;
      if (done === ids.length) return `<span style="color:var(--ok);font-weight:800;">${done}/${ids.length} ✅</span>`;
      if (done > 0) return `<span style="color:var(--warn);font-weight:700;">${done}/${ids.length} ⏳</span>`;
      return dk === todayKey ? '0/3 ⏳' : '<span style="color:var(--danger)">0/3 ⚠️</span>';
    };

    container.innerHTML = `
      <div class="bento-grid">
        <section class="card span-12" style="background:linear-gradient(135deg,#204E43,#2F6E5D);color:#fff;border:none;">
          <h2 class="hero-greeting" style="font-size:24px;">🐾 ${window.t('petsTitle')}</h2>
          <p class="hero-sub">${window.t('petsSub')} · 📅 ${selectedDate}</p>
        </section>

        ${(petsFilter === 'all' || petsFilter === 'dogs') ? `
          <section class="card ${petsFilter === 'dogs' ? 'span-12' : 'span-6'}">
            <div class="section-head">
              <div>
                <h3 class="section-title">${window.t('dogsSectionTitle')}</h3>
                <p class="section-sub">${state.config.helmutEnTurno ? '✈️ Relevo activo (Helmut en Turno)' : (window.APP_LANG === 'en' ? 'Golden (smaller) & Beige (tall & slim)' : 'Golden más pequeño y Beige flaco y alto')}</p>
              </div>
            </div>

            <!-- Escena animada 2 perritos según índice de paseos -->
            ${window.CASA_PETS.renderDogsScene(walkIdx.pct, window.APP_LANG)}

            <!-- Medidor Índice de Paseos -->
            <div class="walk-meter-box">
              <div style="flex:1;">
                <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:4px;">
                  <span>🦮 ${window.t('walkIndexLabel')} <strong>${walkIdx.pct}%</strong> (${walkIdx.done}/${walkIdx.total})</span>
                  <small style="color:var(--ink-muted);">&lt;50% 😢 · &lt;75% ⚡ · 100% 💖</small>
                </div>
                <div class="progress-track light">
                  <div class="progress-fill brand" style="width:${walkIdx.pct}%;background:${walkIdx.pct < 50 ? '#78899C' : (walkIdx.pct < 75 ? '#D97736' : '#1E7E57')}"></div>
                </div>
              </div>
            </div>

            <div class="task-list">
              ${dogTasks.map((tk) => renderTaskRow(tk, selectedDate, bucket, user)).join('')}
            </div>
          </section>
        ` : ''}

        ${(petsFilter === 'all' || petsFilter === 'cats') ? `
          <section class="card ${petsFilter === 'cats' ? 'span-12' : 'span-6'}">
            <div class="section-head">
              <div>
                <h3 class="section-title">${window.t('catsSectionTitle')}</h3>
                <p class="section-sub">${window.APP_LANG === 'en' ? 'Litter boxes today:' : 'Areneros hoy:'} <strong>${catioTodayWho}</strong> · ${window.APP_LANG === 'en' ? 'Tomorrow:' : 'Mañana:'} <strong>${catioTmrwWho}</strong></p>
              </div>
              <button type="button" id="pets-cat-alert-btn" class="btn-danger">🚨 ${window.t('catAlertShort')}</button>
            </div>

            <!-- Escena animada 6 gatos del CATIO jugando -->
            ${window.CASA_PETS.renderCatsScene(window.APP_LANG)}

            <div class="task-list">
              ${catTasks.map((tk) => renderTaskRow(tk, selectedDate, bucket, user)).join('')}
            </div>

            ${recentNotes.length ? `
              <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
                <strong style="font-size:12.5px;display:block;margin-bottom:6px;">📝 ${window.APP_LANG === 'en' ? 'Recent Litter Box Notes' : 'Notas recientes de areneros'}</strong>
                ${recentNotes.map((n) => `
                  <div class="litter-note-pill">
                    <span>${n.dateKey} · <strong>${esc(n.boxLabel)}:</strong> ${esc(n.note)}</span>
                    ${n.addedToShopping ? ' · <strong style="color:var(--ok);">🛒 Compras</strong>' : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${openCatAlerts.length ? `
              <div style="margin-top:12px;padding:12px;border-radius:15px;background:var(--danger-soft);border:1px solid #E98990;">
                <strong style="color:var(--danger);font-size:13px;">🚨 ${openCatAlerts.length} alerta(s) de orina abierta(s) para Carolina:</strong>
                ${openCatAlerts.map((inc) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;">
                    <span style="font-size:12.5px;">${esc(inc.title)} (${esc(inc.sector)})</span>
                    <button type="button" class="btn-primary" style="padding:5px 10px;font-size:11.5px;" data-resolve-cat="${inc.id}">${window.t('resolveBtn')}</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </section>
        ` : ''}

        <section class="card span-12">
          <h3 class="section-title" style="margin-bottom:10px;">${window.t('petHistoryTitle')}</h3>
          <div style="overflow-x:auto;">
            <table class="pet-matrix">
              <thead>
                <tr>
                  <th>${window.APP_LANG === 'en' ? 'Pet Activity' : 'Actividad'}</th>
                  ${last7.map((dk) => `<th class="tabular">${dk.slice(5)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>🧼 Areneros (2 CATIO + 1 Int.)</td>
                  ${last7.map((dk) => `<td>${countGroup(dk, ['catio_box_1', 'catio_box_2', 'cat_box_indoor'])}</td>`).join('')}
                </tr>
                <tr>
                  <td>🥣 Comida 6 Gatos (AM/Med/Tar)</td>
                  ${last7.map((dk) => `<td>${countGroup(dk, ['cats_food_am', 'cats_food_noon', 'cats_food_pm'])}</td>`).join('')}
                </tr>
                <tr>
                  <td>🍽️ Comida Perros (AM/Med/Tar)</td>
                  ${last7.map((dk) => `<td>${countGroup(dk, ['dogs_food_am', 'dogs_food_noon', 'dogs_food_pm'])}</td>`).join('')}
                </tr>
                <tr>
                  <td>🦮 Paseo Matte &amp; Kal-El</td>
                  ${last7.map((dk) => {
                    if (dk < startDate) return '<td style="color:var(--ink-muted)">—</td>';
                    const done = !!(state.completions[dk] && state.completions[dk].dogs_walk?.done);
                    return `<td>${done ? '✅' : (dk === todayKey ? '⏳' : '⚠️')}</td>`;
                  }).join('')}
                </tr>
                <tr>
                  <td>🌱 Patio Perros (cada 2 días)</td>
                  ${last7.map((dk) => {
                    if (dk < startDate) return '<td style="color:var(--ink-muted)">—</td>';
                    const exists = window.CASA_DATA.getTasksForDate(state, dk).some((t) => t.id === 'dogs_yard');
                    if (!exists) return '<td style="color:var(--ink-muted)">—</td>';
                    const done = !!(state.completions[dk] && state.completions[dk].dogs_yard?.done);
                    return `<td>${done ? '✅' : (dk === todayKey ? '⏳' : '⚠️')}</td>`;
                  }).join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Ranking Histórico Semanal (Reseteo Lunes 08:00 hrs) -->
        <section class="card span-12">
          <div class="section-head">
            <div>
              <h3 class="section-title">${window.t('historicalRankingTitle')}</h3>
              <p class="section-sub">${window.t('resetNotice')}</p>
            </div>
            ${histList.length ? `
              <select id="hist-week-select" class="select-field" style="width:auto;">
                ${histList.map((h) => `<option value="${h.weekKey}" ${selectedHist && selectedHist.weekKey === h.weekKey ? 'selected' : ''}>📅 ${esc(h.periodLabel)}</option>`).join('')}
              </select>
            ` : ''}
          </div>
          ${selectedHist ? `
            <div style="overflow-x:auto;">
              <table class="rank-table">
                <thead><tr><th>#</th><th>${window.t('memberCol')}</th><th>${window.t('doneCol')}</th><th>${window.t('ptsCol')}</th><th>${window.t('weekPctCol')}</th></tr></thead>
                <tbody>
                  ${(selectedHist.ranking || []).map((r) => `
                    <tr>
                      <td><strong>#${r.rank}</strong></td>
                      <td>${r.avatar || ''} <strong>${esc(r.name)}</strong></td>
                      <td class="tabular">${r.done}/${r.total}</td>
                      <td class="tabular"><strong>${r.points} pts</strong></td>
                      <td class="tabular">${r.pct}%</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty-state">${window.t('historicalEmpty')}</div>`}
        </section>
      </div>
    `;

    bindTaskInteractions(container, selectedDate);
    document.getElementById('pets-cat-alert-btn')?.addEventListener('click', openCatAlertModal);
    container.querySelectorAll('[data-resolve-cat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const inc = state.incidents.find((x) => x.id === btn.dataset.resolveCat);
        if (!inc) return;
        inc.resolved = true;
        state.completions[todayKey] = state.completions[todayKey] || {};
        state.completions[todayKey][`bonus_cat_incident_${inc.id}`] = {
          done: true,
          taskId: `bonus_cat_incident_${inc.id}`,
          title: `Lavado inmediato incidente gato (${inc.sector})`,
          completedBy: 'carolina',
          points: state.points.cat_incident || 30,
          weekKey: window.CASA_DATA.getWeekStartKey(todayKey),
          completedAt: new Date().toISOString()
        };
        burstConfetti();
        showToast('🐱 Heroína del Catio: +30 pts para Carolina!');
        await persist(true);
        renderApp();
      });
    });
  }

  /* ---------- VIEW 3: TURNOS / CALENDARIO (Respeta privacidad + fechas pasadas/futuras) ---------- */
  function renderCalendarView(container) {
    const user = getUser(currentUserId);
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const weekDates = window.CASA_DATA.getWeekDates(selectedDate);
    const daysShort = window.t('daysShort');
    const daysFull = window.t('daysFull');
    const allTasks = window.CASA_DATA.getTasksForDate(state, selectedDate);
    const bucket = state.completions[selectedDate] || {};
    const visibleTasks = sortTasksDoneBottom(filterTasksByPrivacy(allTasks, user), bucket);
    const todayDow = new Date().getDay();

    const laundryOrder = [1, 2, 3, 4, 5, 6, 0];
    const laundryCards = laundryOrder.map((dow) => {
      const owner = state.users.find((u) => Number(u.laundryDay) === dow);
      let label = window.t('laundryFree');
      let note = window.APP_LANG === 'es' ? 'Ropa de casa / emergencias' : 'Linens / emergencies';
      if (owner) {
        if (!owner.active) {
          label = `${owner.name} (${window.APP_LANG === 'es' ? 'Marzo' : 'March'})`;
          note = window.APP_LANG === 'es' ? 'Comodín hasta marzo' : 'Open until March';
        } else if (owner.id === 'helmut' && state.config.helmutEnTurno) {
          label = `${owner.name} · ✈️`;
          note = window.APP_LANG === 'es' ? 'Libre por turno' : 'Open (shift)';
        } else {
          label = `${owner.avatar} ${owner.name}`;
          note = window.APP_LANG === 'es' ? 'Día fijo personal' : 'Fixed personal day';
        }
      }
      return `
        <div class="laundry-card ${dow === todayDow ? 'today' : ''}">
          <div class="l-day">${daysFull[dow]}</div>
          <div class="l-who">${esc(label)}</div>
          <div class="l-note">${esc(note)}</div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="bento-grid">
        <section class="card span-12">
          <div class="section-head">
            <div>
              <h2 class="section-title">📅 ${window.t('calendarTitle')}</h2>
              <p class="section-sub">${window.t('calendarSub')}</p>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" id="cal-prev-wk" class="btn-secondary">◀ Sem</button>
              <button type="button" id="cal-next-wk" class="btn-secondary">Sem ▶</button>
            </div>
          </div>

          <div class="week-strip">
            ${weekDates.map((dk) => {
              const dt = window.CASA_DATA.parseDateKey(dk);
              return `
                <button type="button" class="day-btn ${dk === selectedDate ? 'active' : ''} ${dk === todayKey ? 'today-ring' : ''}" data-cal-date="${dk}">
                  <span class="d-name">${daysShort[dt.getDay()]}</span>
                  <span class="d-num tabular">${dt.getDate()}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="task-list">
            ${visibleTasks.length ? visibleTasks.map((task) => renderTaskRow(task, selectedDate, bucket, user)).join('') : `<div class="empty-state">${window.t('noTasksToday')}</div>`}
          </div>
        </section>

        <section class="card span-12">
          <h3 class="section-title" style="margin-bottom:4px;">🧺 ${window.t('laundryTitle')}</h3>
          <p class="section-sub" style="margin-bottom:12px;">${window.t('laundrySub')}</p>
          <div class="laundry-grid">${laundryCards}</div>
        </section>

        <section class="card span-12">
          <h3 class="section-title" style="margin-bottom:10px;">📜 ${window.t('rules20Title')}</h3>
          <div class="rules-list">
            ${window.CASA_DATA.OFFICIAL_RULES_20.map((r) => `
              <div class="rule-card">
                <span class="rule-num">${r.num}</span>
                <span>${esc(window.APP_LANG === 'en' ? r.en : r.es)}</span>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-cal-date]').forEach((btn) => {
      btn.addEventListener('click', () => { selectedDate = btn.dataset.calDate; renderApp(); });
    });
    document.getElementById('cal-prev-wk').addEventListener('click', () => { selectedDate = window.CASA_DATA.addDays(selectedDate, -7); renderApp(); });
    document.getElementById('cal-next-wk').addEventListener('click', () => { selectedDate = window.CASA_DATA.addDays(selectedDate, 7); renderApp(); });
    bindTaskInteractions(container, selectedDate);
  }

  /* ---------- VIEW 4: RANKING, GRÁFICOS Y PREMIOS EN TICKETS (Observación #9) ---------- */
  function renderRankingView(container) {
    const user = getUser(currentUserId);
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const stats = window.CASA_DATA.computeStats(state, todayKey);
    const mySt = stats.byUser[user.id] || { weekPct: 0, canClaimWeeklyTicket: false };
    const ranked = stats.ranked;
    const top3 = [ranked[1], ranked[0], ranked[2]].filter(Boolean);
    const myTickets = Number(user.tickets || 0);
    const catalog = (state.rewardsCatalog || []).filter((r) => r.active !== false).sort((a, b) => (a.cost || 1) - (b.cost || 1));
    const redemptions = isAdmin(user)
      ? (state.redemptions || [])
      : (state.redemptions || []).filter((r) => r.userId === user.id);
    const histList = state.weeklyHistory || [];
    if (!selectedHistoryWeek && histList.length) selectedHistoryWeek = histList[0].weekKey;
    const selectedHist = histList.find((h) => h.weekKey === selectedHistoryWeek) || histList[0] || null;

    container.innerHTML = `
      <div class="bento-grid">
        <!-- Premios por 100% Semanal & Tickets Acumulables por Niveles -->
        <section class="card span-12" style="background:linear-gradient(180deg,var(--gold-soft),#FFFFFF);border-color:var(--gold);">
          <div class="section-head">
            <div>
              <h2 class="section-title">${window.t('ticketsTitle')}</h2>
              <p class="section-sub">${window.t('ticketsSub')}</p>
            </div>
            <div class="ticket-wallet">🎟️ ${window.t('myTicketsWallet')}: <span class="tabular">${myTickets}</span></div>
          </div>

          <div style="margin-bottom:10px;padding:10px 13px;border-radius:14px;background:var(--surface);border:1px solid var(--border);font-size:12.5px;font-weight:700;color:var(--brand);text-align:center;">
            ${window.t('ticketsSaveHint')}
          </div>

          <div style="margin-bottom:14px;padding:12px 14px;border-radius:16px;background:var(--bg);border:1px solid var(--border);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
              <span style="font-size:13px;font-weight:700;">${window.t('progressTo100')} <strong>${mySt.weekPct}%</strong></span>
              ${mySt.canClaimWeeklyTicket
                ? `<button type="button" id="btn-claim-ticket" class="btn-gold">${window.t('claimTicketBtn')}</button>`
                : `<span class="tag-pill">${mySt.weekPct === 100 && mySt.weekTotal > 0 ? '✅ Ticket de esta semana ya reclamado' : `Falta ${100 - mySt.weekPct}% para 1 Ticket`}</span>`}
            </div>
            <div class="progress-track light"><div class="progress-fill brand" style="width:${mySt.weekPct}%"></div></div>
          </div>

          <h3 style="font-size:14.5px;margin-bottom:10px;color:var(--brand);text-align:center;">🎁 ${window.t('redeemCatalog')}</h3>
          <div class="reward-grid">
            ${catalog.map((rw) => {
              const cost = Number(rw.cost || 1);
              return `
                <div class="reward-card">
                  <span class="reward-tier-pill">${esc(rw.tier || (cost > 1 ? `Mejora · ${cost} 🎟️` : 'Básico · 1 🎟️'))}</span>
                  <div style="font-size:30px;">${rw.icon || '🎟️'}</div>
                  <strong style="font-size:14px;display:block;">${esc(window.APP_LANG === 'en' ? (rw.titleEn || rw.titleEs) : rw.titleEs)}</strong>
                  <small style="color:var(--ink-soft);font-weight:700;">${cost} ${cost === 1 ? 'Ticket 🎟️' : 'Tickets 🎟️'}</small>
                  <button type="button" class="${myTickets >= cost ? 'btn-primary' : 'btn-secondary'}" style="width:100%;" data-redeem-rw="${rw.id}" ${myTickets < cost ? 'disabled style="opacity:0.55;cursor:not-allowed;width:100%;"' : ''}>
                    🎟️ ${window.APP_LANG === 'en' ? `Redeem ${cost} ${cost === 1 ? 'Ticket' : 'Tickets'}` : `Canjear ${cost} ${cost === 1 ? 'Ticket' : 'Tickets'}`}
                  </button>
                </div>
              `;
            }).join('')}
          </div>

          ${redemptions.length ? `
            <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);">
              <h4 style="font-size:13.5px;margin-bottom:8px;">📋 ${window.t('pendingRedemptions')}</h4>
              <div class="task-list">
                ${redemptions.slice().reverse().map((rd) => {
                  const who = getUser(rd.userId);
                  return `
                    <div class="task-item ${rd.status === 'entregado' ? 'done' : ''}" style="padding:10px 12px;">
                      <div class="task-body">
                        <div class="task-title">${rd.icon || '🎟️'} ${esc(rd.rewardTitle)} · <strong>${esc(who?.name || rd.userId)}</strong></div>
                        <div class="task-meta">
                          <span>${(rd.createdAt || '').slice(0, 10)}</span>
                          <span class="tag-pill" style="background:${rd.status === 'entregado' ? 'var(--ok-soft)' : 'var(--warn-soft)'};color:${rd.status === 'entregado' ? 'var(--ok)' : 'var(--warn)'}">
                            ${rd.status === 'entregado' ? '✅ Entregado' : '⏳ Solicitado'}
                          </span>
                        </div>
                      </div>
                      ${(isAdmin(user) && rd.status === 'solicitado') ? `
                        <button type="button" class="btn-primary" style="padding:6px 10px;font-size:12px;" data-approve-rd="${rd.id}">${window.t('approveRedeemBtn')}</button>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </section>

        <!-- Podio y Gráficos -->
        <section class="card span-5">
          <h2 class="section-title">🏆 ${window.t('weeklyPodium')}</h2>
          <p class="section-sub">${stats.weekDates[0]} → ${stats.weekDates[6]} · ${window.t('resetNotice')}</p>
          <div class="podium-grid">
            ${top3.map((st) => {
              const isFirst = st.rank === 1;
              const medal = st.rank === 1 ? '🥇' : st.rank === 2 ? '🥈' : '🥉';
              return `
                <div class="podium-slot ${isFirst ? 'first' : ''}">
                  <span class="podium-medal">${medal}</span>
                  <div style="display:flex;justify-content:center;margin-bottom:6px;">${renderAvatarHtml(st.user, 'avatar-sm')}</div>
                  <span class="podium-name">${esc(st.user.name)}</span>
                  <span class="podium-pts tabular">${st.weekPoints} pts</span>
                  <span class="podium-pct">${st.weekPct}% · 🎟️${st.user.tickets || 0}</span>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="card span-7">
          <h3 class="section-title">📊 ${window.t('chartWeeklyPts')}</h3>
          <div class="chart-box"><canvas id="chart-weekly-points"></canvas></div>
        </section>

        <section class="card span-6">
          <h3 class="section-title">📈 ${window.t('chartCompliance')}</h3>
          <div class="chart-box"><canvas id="chart-compliance"></canvas></div>
        </section>

        <section class="card span-6">
          <h3 class="section-title">🏡 ${window.t('chartTrend')}</h3>
          <div class="chart-box"><canvas id="chart-trend"></canvas></div>
        </section>

        <section class="card span-12">
          <h3 class="section-title" style="margin-bottom:10px;">📋 ${window.t('rankingTitle')}</h3>
          <div style="overflow-x:auto;">
            <table class="rank-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>${window.t('memberCol')}</th>
                  <th>${window.t('doneCol')}</th>
                  <th>${window.t('pendingCol')}</th>
                  <th>${window.t('ptsCol')}</th>
                  <th>${window.t('weekPctCol')}</th>
                  <th>${window.t('monthPctCol')}</th>
                  <th>🎟️</th>
                  <th>${window.t('badgesTitle')}</th>
                </tr>
              </thead>
              <tbody>
                ${ranked.map((st) => `
                  <tr>
                    <td class="tabular"><strong>#${st.rank}</strong></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        ${renderAvatarHtml(st.user, 'avatar-xs')}
                        <strong>${esc(st.user.name)}</strong>
                      </div>
                    </td>
                    <td class="tabular">${st.weekDone}</td>
                    <td class="tabular">${st.weekPendingTasks.length}</td>
                    <td class="tabular"><strong>${st.weekPoints}</strong></td>
                    <td class="tabular"><span class="tag-pill" style="background:var(--ok-soft);color:var(--ok)">${st.weekPct}%</span></td>
                    <td class="tabular">${st.monthPct}%</td>
                    <td class="tabular"><strong>${st.user.tickets || 0}</strong></td>
                    <td>
                      <div class="badge-wall">
                        ${st.badges.map((b) => `<span class="badge-chip">${b.icon} ${esc(window.APP_LANG === 'en' ? b.en : b.es)}</span>`).join('')}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <!-- Ranking Histórico Semanal (Reseteo Lunes 08:00 hrs) -->
        <section class="card span-12">
          <div class="section-head">
            <div>
              <h3 class="section-title">${window.t('historicalRankingTitle')}</h3>
              <p class="section-sub">${window.t('resetNotice')}</p>
            </div>
            ${histList.length ? `
              <select id="hist-week-select" class="select-field" style="width:auto;">
                ${histList.map((h) => `<option value="${h.weekKey}" ${selectedHist && selectedHist.weekKey === h.weekKey ? 'selected' : ''}>📅 ${esc(h.periodLabel)}</option>`).join('')}
              </select>
            ` : ''}
          </div>
          ${selectedHist ? `
            <div style="overflow-x:auto;">
              <table class="rank-table">
                <thead><tr><th>#</th><th>${window.t('memberCol')}</th><th>${window.t('doneCol')}</th><th>${window.t('ptsCol')}</th><th>${window.t('weekPctCol')}</th></tr></thead>
                <tbody>
                  ${(selectedHist.ranking || []).map((r) => `
                    <tr>
                      <td><strong>#${r.rank}</strong></td>
                      <td>${r.avatar || ''} <strong>${esc(r.name)}</strong></td>
                      <td class="tabular">${r.done}/${r.total}</td>
                      <td class="tabular"><strong>${r.points} pts</strong></td>
                      <td class="tabular">${r.pct}%</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty-state">${window.t('historicalEmpty')}</div>`}
        </section>
      </div>
    `;

    document.getElementById('btn-claim-ticket')?.addEventListener('click', async () => {
      user.tickets = Number(user.tickets || 0) + 1;
      user.claimedWeeks = user.claimedWeeks || [];
      if (!user.claimedWeeks.includes(stats.weekKey)) user.claimedWeeks.push(stats.weekKey);
      burstConfetti();
      showToast('🎟️ ¡Ganaste 1 Ticket de Recompensa por tu 100% semanal!');
      await persist(true);
      renderApp();
    });

    container.querySelectorAll('[data-redeem-rw]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const rw = (state.rewardsCatalog || []).find((r) => r.id === btn.dataset.redeemRw);
        if (!rw) return;
        const cost = Number(rw.cost || 1);
        if (Number(user.tickets || 0) < cost) return;
        user.tickets = Number(user.tickets || 0) - cost;
        state.redemptions.push({
          id: 'rd-' + Date.now(),
          userId: user.id,
          rewardId: rw.id,
          rewardTitle: window.APP_LANG === 'en' ? (rw.titleEn || rw.titleEs) : rw.titleEs,
          icon: rw.icon || '🎟️',
          status: 'solicitado',
          createdAt: new Date().toISOString()
        });
        burstConfetti();
        showToast(`🎟️ Canje solicitado: ${rw.titleEs}`);
        await persist(true);
        renderApp();
      });
    });

    container.querySelectorAll('[data-approve-rd]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const rd = (state.redemptions || []).find((r) => r.id === btn.dataset.approveRd);
        if (!rd) return;
        rd.status = 'entregado';
        await persist(false);
        renderApp();
      });
    });

    document.getElementById('hist-week-select')?.addEventListener('change', (e) => {
      selectedHistoryWeek = e.target.value;
      renderRankingView(container);
    });

    setTimeout(() => window.CASA_CHARTS.renderRankingCharts(stats), 20);
  }

  /* ---------- VIEW 5: HOGAR — COMPRAS CON APROBACIÓN ADMIN (#12) + SUGERENCIAS (#10) + ALERTAS ---------- */
  function renderHomeHubView(container) {
    const cats = window.t('catOptions');
    const user = getUser(currentUserId);
    const adminFlag = isAdmin(user);

    const statusBadge = (st) => {
      if (st === 'comprado') return `<span class="tag-pill" style="background:var(--ok-soft);color:var(--ok)">${window.t('shopStatusBought')}</span>`;
      if (st === 'aprobado') return `<span class="tag-pill" style="background:var(--info-soft);color:var(--info)">${window.t('shopStatusApproved')}</span>`;
      return `<span class="tag-pill" style="background:var(--warn-soft);color:var(--warn)">${window.t('shopStatusProposed')}</span>`;
    };

    container.innerHTML = `
      <div class="bento-grid">
        <!-- Lista de Compras con Aprobación Admin (Obs. #12) -->
        <section class="card span-6" id="sec-shopping">
          <h2 class="section-title">🛒 ${window.t('shoppingTitle')}</h2>
          <p class="section-sub" style="margin-bottom:12px;">${window.t('shoppingSub')}</p>

          <form id="shopping-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            <div class="form-row cols-2">
              <input id="shop-text" class="input-field" placeholder="${esc(window.t('addShoppingPlaceholder'))}" required />
              <input id="shop-qty" class="input-field" placeholder="${esc(window.t('shopQtyPlaceholder'))}" />
            </div>
            <div style="display:flex;gap:8px;">
              <select id="shop-cat" class="select-field">
                ${cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>
              <button type="submit" class="btn-primary" style="white-space:nowrap;">+ ${window.t('addBtn')}</button>
            </div>
          </form>

          <div class="task-list">
            ${(state.shopping || []).length ? state.shopping.map((it) => {
              const adder = getUser(it.addedBy);
              const isBought = it.status === 'comprado';
              const isProposed = it.status === 'propuesto' || it.status === 'pendiente';
              const isApproved = it.status === 'aprobado';
              return `
                <div class="task-item ${isBought ? 'done' : ''}">
                  <div class="task-body">
                    <div class="task-title">${esc(it.text)} ${it.quantity ? `<span class="tag-pill rule">📦 ${esc(it.quantity)}</span>` : ''}</div>
                    <div class="task-meta">
                      ${statusBadge(it.status)}
                      <span class="tag-pill">${esc(it.category)}</span>
                      <span>${adder ? adder.name : ''}</span>
                    </div>
                  </div>
                  <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end;">
                    ${(adminFlag && isProposed) ? `<button type="button" class="btn-primary" style="padding:5px 10px;font-size:11.5px;" data-approve-shop="${it.id}">${window.t('approveShopBtn')}</button>` : ''}
                    ${(adminFlag && isApproved) ? `<button type="button" class="btn-gold" style="padding:5px 10px;font-size:11.5px;" data-buy-shop="${it.id}">${window.t('buyShopBtn')}</button>` : ''}
                    <div style="display:flex;gap:4px;">
                      ${!isBought ? `<button type="button" class="btn-ghost-sm" data-edit-shop="${it.id}" title="Editar cantidad o descripción">✏️</button>` : ''}
                      ${(adminFlag || it.addedBy === user.id) ? `<button type="button" class="btn-ghost-sm" data-del-shop="${it.id}" title="Eliminar">✕</button>` : ''}
                    </div>
                  </div>
                </div>
              `;
            }).join('') : `<div class="empty-state">${window.APP_LANG === 'es' ? 'Sin faltantes anotados.' : 'No items on list.'}</div>`}
          </div>
        </section>

        <!-- Sugerencias de Mejoras (Obs. #10) -->
        <section class="card span-6" id="sec-suggestions">
          <h2 class="section-title">${window.t('suggestionsTitle')}</h2>
          <p class="section-sub" style="margin-bottom:12px;">${window.t('suggestionsSub')}</p>

          <form id="suggestion-form" style="display:flex;gap:8px;margin-bottom:14px;">
            <input id="sug-text" class="input-field" placeholder="${esc(window.t('suggestionPlaceholder'))}" required />
            <button type="submit" class="btn-primary" style="white-space:nowrap;">+ ${window.t('addBtn')}</button>
          </form>

          <div class="task-list">
            ${(state.suggestions || []).length ? state.suggestions.slice().reverse().map((s) => {
              const author = getUser(s.authorId);
              const votes = Array.isArray(s.votes) ? s.votes : [];
              const voted = votes.includes(user.id);
              const done = s.status === 'implementada';
              return `
                <div class="task-item ${done ? 'done' : ''}">
                  ${renderAvatarHtml(author, 'avatar-xs')}
                  <div class="task-body">
                    <div class="task-title" style="font-size:13.5px;">${esc(s.text)}</div>
                    <div class="task-meta">
                      <span>${esc(author?.name || '')} · ${(s.createdAt || '').slice(0, 10)}</span>
                      <span class="tag-pill" style="background:${done ? 'var(--ok-soft)' : 'var(--info-soft)'};color:${done ? 'var(--ok)' : 'var(--info)'}">
                        ${done ? '✅ Implementada' : '💡 En revisión'}
                      </span>
                    </div>
                  </div>
                  <div style="display:flex;gap:5px;align-items:center;">
                    <button type="button" class="${voted ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 9px;font-size:11.5px;" data-vote-sug="${s.id}">👍 ${votes.length}</button>
                    ${adminFlag ? `<button type="button" class="btn-ghost-sm" data-toggle-sug="${s.id}" title="Cambiar estado">${done ? '↩' : '✓'}</button>` : ''}
                  </div>
                </div>
              `;
            }).join('') : `<div class="empty-state">${window.APP_LANG === 'es' ? 'Aún no hay sugerencias. ¡Comparte la primera idea!' : 'No suggestions yet. Share the first idea!'}</div>`}
          </div>
        </section>

        <!-- Alertas de Gatos y Avisos (#18, #20) -->
        <section class="card span-12" id="sec-incidents">
          <div class="section-head">
            <h2 class="section-title">${window.t('incidentsTitle')}</h2>
            <button type="button" id="hub-cat-alert-btn" class="btn-danger">🐱 + ${window.t('catAlertShort')}</button>
          </div>

          <form id="notice-form" style="display:flex;gap:8px;margin-bottom:14px;">
            <input id="notice-text" class="input-field" placeholder="${window.APP_LANG === 'es' ? 'Agregar aviso o incidencia del hogar...' : 'Add house note or incident...'}" required />
            <button type="submit" class="btn-secondary">${window.t('addBtn')}</button>
          </form>

          <div class="task-list">
            ${(state.incidents || []).length ? state.incidents.slice().reverse().map((inc) => {
              const reporter = getUser(inc.reportedBy);
              const isCat = inc.type === 'orina_gato';
              return `
                <div class="task-item ${inc.resolved ? 'done' : ''}" style="${isCat && !inc.resolved ? 'border-color:#E5737B;background:#FFF7F7;' : ''}">
                  <div class="task-body">
                    <div class="task-title">${isCat ? '🐱🚨 ' : '📢 '}${esc(inc.title)}</div>
                    <div class="task-meta">
                      <span class="tag-pill">${esc(inc.sector || 'Hogar')}</span>
                      <span>${reporter ? reporter.name : ''} · ${esc((inc.createdAt || '').slice(0, 10))}</span>
                      <span class="tag-pill" style="background:${inc.resolved ? 'var(--ok-soft)' : 'var(--warn-soft)'};color:${inc.resolved ? 'var(--ok)' : 'var(--warn)'}">
                        ${inc.resolved ? window.t('resolvedLabel') : window.t('openLabel')}
                      </span>
                    </div>
                  </div>
                  ${!inc.resolved ? `
                    <button type="button" class="btn-primary" style="padding:7px 11px;font-size:12px;" data-resolve-inc="${inc.id}">
                      ${isCat ? window.t('resolveBtn') : '✓'}
                    </button>
                  ` : ''}
                </div>
              `;
            }).join('') : `<div class="empty-state">${window.APP_LANG === 'es' ? 'Sin incidentes abiertos. ¡Todo tranquilo en el Catio!' : 'No open incidents. All calm in the Catio!'}</div>`}
          </div>
        </section>
      </div>
    `;

    // Shopping events
    document.getElementById('shopping-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = document.getElementById('shop-text').value.trim();
      const quantity = document.getElementById('shop-qty').value.trim();
      const category = document.getElementById('shop-cat').value;
      if (!text) return;
      state.shopping.unshift({
        id: 'sh-' + Date.now(),
        text,
        quantity,
        category,
        addedBy: user.id,
        status: adminFlag ? 'aprobado' : 'propuesto',
        approvedBy: adminFlag ? user.id : '',
        createdAt: window.CASA_DATA.toDateKey(new Date())
      });
      await persist(false);
      renderApp();
    });

    container.querySelectorAll('[data-edit-shop]').forEach((btn) => {
      btn.addEventListener('click', () => openEditShoppingModal(btn.dataset.editShop));
    });

    container.querySelectorAll('[data-approve-shop]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const it = state.shopping.find((x) => x.id === btn.dataset.approveShop);
        if (!it || !adminFlag) return;
        it.status = 'aprobado';
        it.approvedBy = user.id;
        await persist(false);
        renderApp();
      });
    });

    container.querySelectorAll('[data-buy-shop]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const it = state.shopping.find((x) => x.id === btn.dataset.buyShop);
        if (!it || !adminFlag) return;
        it.status = 'comprado';
        await persist(false);
        renderApp();
      });
    });

    container.querySelectorAll('[data-del-shop]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.shopping = state.shopping.filter((x) => x.id !== btn.dataset.delShop);
        await persist(true);
        renderApp();
      });
    });

    // Suggestions events
    document.getElementById('suggestion-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = document.getElementById('sug-text').value.trim();
      if (!text) return;
      state.suggestions.push({
        id: 'sug-' + Date.now(),
        authorId: user.id,
        text,
        votes: [user.id],
        status: 'en_revision',
        createdAt: window.CASA_DATA.toDateKey(new Date())
      });
      await persist(false);
      renderApp();
    });

    container.querySelectorAll('[data-vote-sug]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const s = state.suggestions.find((x) => x.id === btn.dataset.voteSug);
        if (!s) return;
        s.votes = Array.isArray(s.votes) ? s.votes : [];
        if (s.votes.includes(user.id)) s.votes = s.votes.filter((id) => id !== user.id);
        else s.votes.push(user.id);
        await persist(true);
        renderHomeHubView(container);
      });
    });

    container.querySelectorAll('[data-toggle-sug]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const s = state.suggestions.find((x) => x.id === btn.dataset.toggleSug);
        if (!s || !adminFlag) return;
        s.status = s.status === 'implementada' ? 'en_revision' : 'implementada';
        await persist(false);
        renderHomeHubView(container);
      });
    });

    // Incidents events
    document.getElementById('hub-cat-alert-btn').addEventListener('click', openCatAlertModal);
    document.getElementById('notice-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('notice-text').value.trim();
      if (!title) return;
      state.incidents.push({
        id: 'inc-' + Date.now(),
        type: 'aviso',
        title,
        sector: 'Hogar',
        reportedBy: user.id,
        resolved: false,
        points: 10,
        createdAt: new Date().toISOString()
      });
      await persist(false);
      renderApp();
    });

    container.querySelectorAll('[data-resolve-inc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const inc = state.incidents.find((x) => x.id === btn.dataset.resolveInc);
        if (!inc) return;
        inc.resolved = true;
        const todayKey = window.CASA_DATA.toDateKey(new Date());
        if (inc.type === 'orina_gato') {
          state.completions[todayKey] = state.completions[todayKey] || {};
          state.completions[todayKey][`bonus_cat_incident_${inc.id}`] = {
            done: true,
            taskId: `bonus_cat_incident_${inc.id}`,
            title: `Lavado inmediato incidente gato (${inc.sector})`,
            completedBy: 'carolina',
            points: state.points.cat_incident || 30,
            weekKey: window.CASA_DATA.getWeekStartKey(todayKey),
            completedAt: new Date().toISOString()
          };
          burstConfetti();
          showToast('🐱 Heroína del Catio: +30 pts para Carolina!');
        }
        await persist(true);
        renderApp();
      });
    });
  }

  /* ---------- VIEW 6: WHATSAPP ---------- */
  function renderWhatsAppView(container) {
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const stats = window.CASA_DATA.computeStats(state, todayKey);
    const activeUsers = state.users.filter((u) => u.active);
    const groupMsg = window.CASA_WA.formatGroupReport(state, stats, window.APP_LANG);
    const groupUrl = window.CASA_WA.buildWaUrl('', groupMsg);

    container.innerHTML = `
      <div class="bento-grid">
        <section class="card span-12">
          <div class="section-head">
            <div>
              <h2 class="section-title">💬 ${window.t('waTitle')}</h2>
              <p class="section-sub">${window.t('waSub')}</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a class="btn-wa" href="${groupUrl}" target="_blank" rel="noopener">👨‍👩‍👧‍👦 ${window.t('waGroupBtn')}</a>
              <button type="button" id="btn-copy-group-wa" class="btn-secondary">📋 ${window.t('waCopyBtn')}</button>
            </div>
          </div>

          <div class="wa-grid">
            ${activeUsers.map((u) => {
              const msgLang = waLangOverrides[u.id] || u.lang || 'es';
              const msg = window.CASA_WA.formatMemberReport(state, stats, u.id, msgLang);
              const waHref = window.CASA_WA.buildWaUrl(u.phone, msg);
              const st = stats.byUser[u.id];
              return `
                <article class="wa-card">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div style="display:flex;align-items:center;gap:10px;">
                      ${renderAvatarHtml(u, 'avatar-sm')}
                      <div>
                        <strong>${esc(u.name)}</strong>
                        <small style="display:block;color:var(--ink-soft);font-size:12px;">#${st.rank} · ${st.weekPoints} pts · ${st.weekPct}% · 🎟️${u.tickets || 0}</small>
                      </div>
                    </div>
                    <div class="lang-toggle compact">
                      <button type="button" class="lang-btn ${msgLang === 'es' ? 'active' : ''}" data-walang="${u.id}:es">ES</button>
                      <button type="button" class="lang-btn ${msgLang === 'en' ? 'active' : ''}" data-walang="${u.id}:en">EN</button>
                    </div>
                  </div>

                  <div style="display:flex;gap:6px;align-items:center;">
                    <input type="tel" class="input-field" style="padding:7px 10px;font-size:12.5px;" data-waphone="${u.id}" value="${esc(u.phone)}" placeholder="+56 9 1234 5678" />
                    <button type="button" class="btn-secondary" style="padding:7px 10px;font-size:12px;" data-save-waphone="${u.id}">💾</button>
                  </div>

                  <div class="wa-bubble">${esc(msg)}</div>

                  <div class="wa-actions">
                    <a class="btn-wa" style="flex:1;" href="${waHref}" target="_blank" rel="noopener">💬 ${window.t('waSendBtn')}</a>
                    <button type="button" class="btn-secondary" data-copy-wa="${u.id}">📋 ${window.t('waCopyBtn')}</button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>

        <section class="card span-12">
          <h3 class="section-title" style="margin-bottom:6px;">⏰ ${window.t('waScheduleTitle')}</h3>
          <p class="section-sub" style="margin-bottom:10px;">${window.t('waScheduleSub')}</p>
          <div class="code-block">${esc(window.CASA_WA.getSchedulePrompt())}</div>
          <div style="margin-top:10px;">
            <button type="button" id="btn-copy-schedule" class="btn-primary">📋 ${window.APP_LANG === 'es' ? 'Copiar comando /schedule' : 'Copy /schedule command'}</button>
          </div>
        </section>
      </div>
    `;

    document.getElementById('btn-copy-group-wa').addEventListener('click', () => copyText(groupMsg));
    document.getElementById('btn-copy-schedule').addEventListener('click', () => copyText(window.CASA_WA.getSchedulePrompt()));
    container.querySelectorAll('[data-walang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [uid, l] = btn.dataset.walang.split(':');
        waLangOverrides[uid] = l;
        renderWhatsAppView(container);
      });
    });
    container.querySelectorAll('[data-save-waphone]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const uid = btn.dataset.saveWaphone;
        const inp = container.querySelector(`[data-waphone="${uid}"]`);
        const u = getUser(uid);
        if (u && inp) { u.phone = inp.value.trim(); await persist(false); renderWhatsAppView(container); }
      });
    });
    container.querySelectorAll('[data-copy-wa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.copyWa;
        const u = getUser(uid);
        copyText(window.CASA_WA.formatMemberReport(state, stats, uid, waLangOverrides[uid] || u.lang || 'es'));
      });
    });
  }

  /* ---------- VIEW 7: ADMIN ---------- */
  function renderAdminView(container) {
    const user = getUser(currentUserId);
    const superFlag = isSuperAdmin(user);
    const activeUsers = state.users.filter((u) => u.active);
    const daysFull = window.t('daysFull');
    const apiUrl = window.CASA_SYNC.getApiUrl(state);

    const delegateSelect = (key, label) => `
      <div>
        <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">${label}</label>
        <select class="select-field" data-delegate="${key}">
          ${activeUsers.filter((u) => u.id !== 'helmut').map((u) => `
            <option value="${u.id}" ${state.config.shiftDelegates[key] === u.id ? 'selected' : ''}>${u.avatar} ${esc(u.name)}</option>
          `).join('')}
        </select>
      </div>
    `;

    container.innerHTML = `
      <div class="bento-grid">
        <section class="card span-12" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding:14px 18px;">
          <div>
            <h2 class="section-title">⚙️ ${window.t('adminTitle')}</h2>
            <p class="section-sub">${roleLabel(user.role)}: ${esc(user.fullName)}</p>
          </div>
          <button type="button" id="adm-open-wa" class="btn-wa">💬 ${window.t('waTitle')}</button>
        </section>

        <!-- Modos Maestros -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:10px;">🎛️ ${window.t('masterModesTitle')}</h3>
          <div style="display:flex;flex-direction:column;gap:9px;">
            <div class="switch-row">
              <div><strong>✈️ ${window.t('toggleShiftTitle')}</strong><small>${window.t('toggleShiftDesc')}</small></div>
              <label class="switch"><input type="checkbox" id="adm-shift" ${state.config.helmutEnTurno ? 'checked' : ''} /><span class="slider"></span></label>
            </div>
            <div class="switch-row">
              <div><strong>🎓 ${window.t('toggleMabelTitle')}</strong><small>${window.t('toggleMabelDesc')}</small></div>
              <label class="switch"><input type="checkbox" id="adm-mabel" ${state.config.mabelActiva ? 'checked' : ''} /><span class="slider"></span></label>
            </div>
            <div class="switch-row">
              <div><strong>☀️ ${window.t('toggleVacationTitle')}</strong><small>${window.t('toggleVacationDesc')}</small></div>
              <label class="switch"><input type="checkbox" id="adm-vac" ${state.config.modoVacaciones ? 'checked' : ''} /><span class="slider"></span></label>
            </div>
            <div class="switch-row">
              <div><strong>🧪 ${window.t('betaToggleTitle')}</strong><small>${window.t('betaToggleDesc')}</small></div>
              <label class="switch"><input type="checkbox" id="adm-beta" ${state.config.marchaBlancaActiva !== false ? 'checked' : ''} /><span class="slider"></span></label>
            </div>
          </div>

          <h4 style="font-size:13.5px;margin:14px 0 8px;color:var(--brand);">✈️ ${window.t('shiftDelegatesTitle')}</h4>
          <div class="form-row cols-2">
            ${delegateSelect('dogs_food', '🐕 Matte & Kal-El')}
            ${delegateSelect('dogs_walk', window.APP_LANG === 'en' ? '🦮 Dog Walks' : '🦮 Paseos Perros')}
            ${delegateSelect('trash', window.APP_LANG === 'en' ? '🗑️ Trash' : '🗑️ Basura')}
            ${delegateSelect('dogs_yard', window.APP_LANG === 'en' ? '🌱 Dog Yard' : '🌱 Patio perros')}
          </div>
        </section>

        <!-- Administrar Catálogo de Premios Tickets (Obs. #9) -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:10px;">${window.t('rewardsEditorTitle')}</h3>
          <form id="reward-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
            <div style="display:grid;grid-template-columns:64px 1fr 76px;gap:6px;">
              <input id="rw-icon" class="input-field" value="🍦" maxlength="4" style="text-align:center;" />
              <input id="rw-title" class="input-field" placeholder="${window.APP_LANG === 'en' ? 'New reward (e.g. Pizza night)' : 'Nuevo premio (ej. Noche de pizza)'}" required />
              <input id="rw-cost" type="number" class="input-field" value="1" min="1" max="5" title="Tickets" />
            </div>
            <button type="submit" class="btn-primary">+ ${window.APP_LANG === 'en' ? 'Add Ticket Reward' : 'Agregar Premio Ticket'}</button>
          </form>

          <div class="task-list" style="margin-bottom:14px;">
            ${(state.rewardsCatalog || []).map((rw) => `
              <div class="task-item" style="padding:8px 11px;">
                <div class="task-body"><strong style="font-size:13px;">${rw.icon} ${esc(rw.titleEs)}</strong> <small style="color:var(--ink-soft)">(${rw.cost || 1} 🎟️)</small></div>
                <button type="button" class="btn-ghost-sm" data-del-rw="${rw.id}">✕</button>
              </div>
            `).join('')}
          </div>

          <div style="padding-top:10px;border-top:1px solid var(--border);display:flex;gap:8px;align-items:center;">
            <select id="grant-ticket-user" class="select-field" style="flex:1;">
              ${activeUsers.map((u) => `<option value="${u.id}">${u.avatar} ${esc(u.name)} (🎟️ ${u.tickets || 0})</option>`).join('')}
            </select>
            <button type="button" id="btn-grant-ticket" class="btn-gold">🎁 +1 Ticket</button>
          </div>
        </section>

        <!-- Sincronización Google Sheets / Excel (EXCLUSIVO HELMUT SUPER-ADMIN) -->
        ${superFlag ? `
          <section class="card span-6">
            <h3 class="section-title" style="margin-bottom:8px;">☁️ ${window.t('syncConfigTitle')}</h3>
            <p class="section-sub" style="margin-bottom:10px;">Solo visible para Helmut (Super-Admin).</p>
            <input id="adm-api-url" class="input-field" value="${esc(apiUrl)}" placeholder="https://script.google.com/macros/s/.../exec" style="margin-bottom:10px;" />
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
              <button type="button" id="adm-save-sync" class="btn-primary">🔗 ${window.t('syncSaveBtn')}</button>
              <button type="button" id="adm-copy-magic" class="btn-secondary">✨ ${window.t('copyMagicLinkBtn')}</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid var(--border);">
              <button type="button" id="adm-export-json" class="btn-secondary">⬇️ ${window.t('exportJsonBtn')}</button>
              <button type="button" id="adm-reset-clean" class="btn-danger">🧹 ${window.t('resetDemoBtn')}</button>
            </div>
          </section>
        ` : ''}

        <!-- Días de Lavado (#19) -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:10px;">🧺 ${window.t('laundryEditorTitle')}</h3>
          <div class="form-row cols-2">
            ${state.users.map((u) => `
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:3px;">${u.avatar} ${esc(u.name)}</label>
                <select class="select-field" data-laundry-user="${u.id}">
                  ${[1, 2, 3, 4, 5, 6, 0].map((d) => `<option value="${d}" ${Number(u.laundryDay) === d ? 'selected' : ''}>${daysFull[d]}</option>`).join('')}
                </select>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Puntajes -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:10px;">🎯 ${window.t('scoresEditorTitle')}</h3>
          <div class="form-row cols-3">
            ${(window.APP_LANG === 'en' ? [
              ['table_set', '🍽️ Table'], ['floor', '🧹 Floors'], ['hall_bath', '🚿 Hall Bath'],
              ['catio', '🐱 CATIO'], ['dogs_food', '🐕 Dog Food'], ['dogs_walk', '🦮 Dog Walk'],
              ['dogs_yard', '🌱 Dog Yard'], ['meals', '🍲 Meals'], ['workshop', '🧁 Studio 20m²']
            ] : [
              ['table_set', '🍽️ Mesa'], ['floor', '🧹 Piso'], ['hall_bath', '🚿 Baño Pasillo'],
              ['catio', '🐱 Areneros'], ['dogs_food', '🐕 Comida Perros'], ['dogs_walk', '🦮 Paseo Perros'],
              ['dogs_yard', '🌱 Patio Perros'], ['meals', '🍲 Comidas'], ['workshop', '🧁 Taller 20m²']
            ]).map(([k, lbl]) => `
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;margin-bottom:3px;">${lbl}</label>
                <input type="number" class="input-field" min="5" max="100" step="5" data-pts-key="${k}" value="${state.points[k] || 15}" />
              </div>
            `).join('')}
          </div>
          <button type="button" id="adm-save-pts" class="btn-primary" style="margin-top:10px;">💾 ${window.APP_LANG === 'es' ? 'Guardar puntajes' : 'Save points'}</button>
        </section>

        <!-- Usuarios y PINs -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:10px;">👥 ${window.t('usersEditorTitle')}</h3>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.users.map((u) => `
              <div style="display:grid;grid-template-columns:1fr 105px 70px 60px;gap:6px;align-items:center;">
                <strong style="font-size:12.5px;">${u.avatar} ${esc(u.name)}</strong>
                <input class="input-field" style="padding:6px 8px;font-size:12px;" data-uphone="${u.id}" value="${esc(u.phone)}" placeholder="+569..." />
                <select class="select-field" style="padding:6px;font-size:12px;" data-ulang="${u.id}">
                  <option value="es" ${u.lang === 'es' ? 'selected' : ''}>ES</option>
                  <option value="en" ${u.lang === 'en' ? 'selected' : ''}>EN</option>
                </select>
                <input class="input-field" style="padding:6px 8px;font-size:12px;text-align:center;" maxlength="4" data-upin="${u.id}" value="${esc(u.pin)}" ${superFlag ? '' : 'disabled'} />
              </div>
            `).join('')}
          </div>
          <button type="button" id="adm-save-users" class="btn-primary" style="margin-top:10px;">💾 ${window.APP_LANG === 'es' ? 'Guardar integrantes' : 'Save members'}</button>
        </section>

        <!-- Reglas Extra (#20) -->
        <section class="card span-12">
          <h3 class="section-title" style="margin-bottom:10px;">⭐ ${window.t('customRuleTitle')}</h3>
          <form id="custom-task-form" class="form-row cols-3" style="align-items:end;">
            <input id="ct-title" class="input-field" placeholder="${window.APP_LANG === 'es' ? 'Ej: Regar plantas terraza' : 'e.g., Water plants'}" required />
            <select id="ct-assignee" class="select-field">
              ${activeUsers.map((u) => `<option value="${u.id}">${u.avatar} ${esc(u.name)}</option>`).join('')}
            </select>
            <div style="display:flex;gap:6px;">
              <select id="ct-freq" class="select-field">
                <option value="daily">${window.APP_LANG === 'es' ? 'Diaria' : 'Daily'}</option>
                <option value="weekly">${window.APP_LANG === 'es' ? 'Semanal (Sáb)' : 'Weekly (Sat)'}</option>
              </select>
              <button type="submit" class="btn-primary">+</button>
            </div>
          </form>
        </section>
      </div>
    `;

    document.getElementById('adm-open-wa').addEventListener('click', () => switchView('whatsapp'));
    document.getElementById('adm-shift').addEventListener('change', async (e) => { state.config.helmutEnTurno = e.target.checked; await persist(false); renderApp(); });
    document.getElementById('adm-mabel').addEventListener('change', async (e) => {
      state.config.mabelActiva = e.target.checked;
      const m = getUser('mabel'); if (m) m.active = e.target.checked;
      await persist(false); renderApp();
    });
    document.getElementById('adm-vac').addEventListener('change', async (e) => { state.config.modoVacaciones = e.target.checked; await persist(false); renderApp(); });
    document.getElementById('adm-beta').addEventListener('change', async (e) => { state.config.marchaBlancaActiva = e.target.checked; await persist(false); renderApp(); });

    container.querySelectorAll('[data-delegate]').forEach((sel) => {
      sel.addEventListener('change', async () => { state.config.shiftDelegates[sel.dataset.delegate] = sel.value; await persist(false); });
    });

    // Rewards CRUD
    document.getElementById('reward-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('rw-title').value.trim();
      if (!title) return;
      state.rewardsCatalog.push({
        id: 'rw-' + Date.now(),
        icon: document.getElementById('rw-icon').value.trim() || '🎟️',
        titleEs: title,
        titleEn: title,
        cost: Number(document.getElementById('rw-cost').value) || 1,
        active: true
      });
      await persist(false);
      renderAdminView(container);
    });

    container.querySelectorAll('[data-del-rw]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.rewardsCatalog = state.rewardsCatalog.filter((r) => r.id !== btn.dataset.delRw);
        await persist(true);
        renderAdminView(container);
      });
    });

    document.getElementById('btn-grant-ticket').addEventListener('click', async () => {
      const uid = document.getElementById('grant-ticket-user').value;
      const target = getUser(uid);
      if (!target) return;
      target.tickets = Number(target.tickets || 0) + 1;
      burstConfetti();
      showToast(`🎟️ +1 Ticket otorgado a ${target.name}!`);
      await persist(true);
      renderAdminView(container);
    });

    container.querySelectorAll('[data-laundry-user]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const u = getUser(sel.dataset.laundryUser);
        if (u) { u.laundryDay = Number(sel.value); await persist(false); renderStickyChrome(); }
      });
    });

    document.getElementById('adm-save-pts').addEventListener('click', async () => {
      container.querySelectorAll('[data-pts-key]').forEach((inp) => { state.points[inp.dataset.ptsKey] = Number(inp.value) || 15; });
      state.points.table_clear = state.points.table_set;
      await persist(false);
    });

    document.getElementById('adm-save-users').addEventListener('click', async () => {
      state.users.forEach((u) => {
        const p = container.querySelector(`[data-uphone="${u.id}"]`);
        const l = container.querySelector(`[data-ulang="${u.id}"]`);
        const pin = container.querySelector(`[data-upin="${u.id}"]`);
        if (p) u.phone = p.value.trim();
        if (l) u.lang = l.value;
        if (superFlag && pin && pin.value.trim().length === 4) u.pin = pin.value.trim();
      });
      await persist(false);
    });

    document.getElementById('custom-task-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const titleEs = document.getElementById('ct-title').value.trim();
      if (!titleEs) return;
      state.customTasks.push({
        id: 'ct-' + Date.now(), titleEs, titleEn: titleEs,
        assignee: document.getElementById('ct-assignee').value,
        frequency: document.getElementById('ct-freq').value,
        dayOfWeek: 6, points: 15, sector: 'Extras', active: true
      });
      await persist(false);
      renderAdminView(container);
    });

    document.getElementById('adm-save-sync')?.addEventListener('click', async () => {
      const url = document.getElementById('adm-api-url').value.trim();
      state.config.sheetApiUrl = url;
      window.CASA_SYNC.saveApiUrl(url);
      if (!url) { await persist(false); return; }
      const ok = await window.CASA_SYNC.testConnection(url);
      if (ok) { await persist(true); showToast('✅ Google Sheets conectado en vivo!'); }
      else showToast('⚠️ Verifica que el Apps Script esté publicado como "Cualquier persona".');
    });

    document.getElementById('adm-copy-magic')?.addEventListener('click', () => {
      copyText(window.CASA_SYNC.buildMagicLink(document.getElementById('adm-api-url').value.trim()));
    });

    document.getElementById('adm-export-json')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `casa-ritter-respaldo-${window.CASA_DATA.toDateKey(new Date())}.json`;
      a.click();
    });

    document.getElementById('adm-reset-clean')?.addEventListener('click', async () => {
      if (!confirm(window.APP_LANG === 'es' ? '¿Reiniciar semana a 0 puntos manteniendo usuarios y configuración?' : 'Reset points to 0 keeping users & config?')) return;
      const keepConfig = { ...state.config };
      const keepUsers = state.users.map((u) => ({ ...u, tickets: 0, claimedWeeks: [] }));
      const keepRewards = state.rewardsCatalog.map((r) => ({ ...r }));
      state = window.CASA_DATA.createDefaultState();
      state.config = keepConfig;
      state.users = keepUsers;
      state.rewardsCatalog = keepRewards;
      await persist(false);
      renderApp();
    });
  }

  /* ---------- MODALS: Perfil + Foto (#14), Delegar (#11), Alerta Gato (#18), Notificaciones (#13) ---------- */
  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  function openProfileModal() {
    const user = getUser(currentUserId);
    if (!user) return;
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h3 class="section-title">👤 ${window.t('myProfile')}</h3>
        <button type="button" id="m-close" class="btn-ghost-sm">✕</button>
      </div>

      <div style="display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;margin-bottom:18px;">
        <div id="profile-preview">${renderAvatarHtml(user, 'avatar-xl')}</div>
        <div>
          <strong style="font-size:18px;display:block;">${esc(user.fullName || user.name)}</strong>
          <span class="role-pill">${esc(roleLabel(user.role))}</span>
          <span class="tag-pill" style="margin-left:4px;">🎟️ ${user.tickets || 0} Tickets</span>
        </div>

        <label class="btn-primary" style="cursor:pointer;">
          ${window.t('uploadPhotoBtn')}
          <input type="file" id="profile-photo-input" accept="image/*" style="display:none;" />
        </label>
        ${user.photo ? `<button type="button" id="btn-remove-photo" class="btn-ghost-sm">${window.t('removePhotoBtn')}</button>` : ''}
        <small style="color:var(--ink-muted);max-width:340px;">${window.t('photoHint')}</small>
      </div>

      <div style="display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:16px;background:var(--bg);border:1px solid var(--border);margin-bottom:14px;font-size:13px;">
        <div><strong>🛏️ Espacio:</strong> ${esc(window.APP_LANG === 'en' ? user.roomEn : user.roomEs)} · <strong>🧺 Lavado:</strong> ${window.t('daysFull')[Number(user.laundryDay)]}</div>
        <div class="form-row cols-2">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">${window.t('langPrefLabel')}</label>
            <select id="prof-lang" class="select-field">
              <option value="es" ${user.lang === 'es' ? 'selected' : ''}>🇪🇸 Español</option>
              <option value="en" ${user.lang === 'en' ? 'selected' : ''}>🇬🇧 English</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">${window.t('themeLabel')}</label>
            <select id="prof-theme" class="select-field">
              ${THEME_LIST.map((th) => `<option value="${th.id}" ${(user.theme || 'bosque') === th.id ? 'selected' : ''}>${th.label}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">📱 WhatsApp</label>
          <input id="prof-phone" class="input-field" value="${esc(user.phone)}" placeholder="+56 9 1234 5678" />
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:12px;border-top:1px solid var(--border);">
        <button type="button" id="btn-logout-fixed" class="btn-secondary">🚪 ${window.t('logoutBtn')}</button>
        <button type="button" id="m-ok" class="btn-primary">💾 Guardar</button>
      </div>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');

    document.getElementById('m-close').addEventListener('click', closeModal);
    document.getElementById('prof-theme').addEventListener('change', (e) => applyUserTheme(e.target.value));
    document.getElementById('m-ok').addEventListener('click', async () => {
      user.lang = document.getElementById('prof-lang').value;
      user.theme = document.getElementById('prof-theme').value;
      user.phone = document.getElementById('prof-phone').value.trim();
      window.APP_LANG = user.lang;
      localStorage.setItem('casa_ritter_lang', user.lang);
      applyUserTheme(user.theme);
      closeModal();
      await persist(false);
      renderApp();
    });

    document.getElementById('profile-photo-input').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const dataUrl = await compressProfileImage(file);
        user.photo = dataUrl;
        await persist(true);
        showToast('📷 Foto de perfil actualizada!');
        openProfileModal();
        renderApp();
      } catch (err) {
        showToast('⚠️ No se pudo procesar la imagen.');
      }
    });

    document.getElementById('btn-remove-photo')?.addEventListener('click', async () => {
      user.photo = '';
      await persist(false);
      openProfileModal();
      renderApp();
    });

    document.getElementById('btn-logout-fixed').addEventListener('click', () => {
      closeModal();
      currentUserId = null;
      adminShowOthers = false;
      localStorage.removeItem(FIXED_UID_KEY);
      renderLogin();
    });
  }

  function openDelegateModal(taskId, dateKey) {
    const user = getUser(currentUserId);
    const task = window.CASA_DATA.getTasksForDate(state, dateKey).find((x) => x.id === taskId);
    if (!task) return;
    const candidates = state.users.filter((u) => u.active && u.id !== user.id);
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 class="section-title">🤝 ${window.APP_LANG === 'en' ? 'Delegate Activity' : 'Delegar Actividad'}</h3>
        <button type="button" id="m-close" class="btn-ghost-sm">✕</button>
      </div>
      <p class="section-sub" style="margin-bottom:12px;">
        <strong>${task.icon} ${esc(window.APP_LANG === 'en' ? task.titleEn : task.titleEs)}</strong> (${dateKey})<br/>
        <span style="color:var(--warn);font-weight:700;">⚠️ ${window.APP_LANG === 'en' ? 'Until the other person accepts, this task remains your responsibility.' : 'Mientras la otra persona no acepte, esta actividad sigue siendo tu responsabilidad.'}</span>
      </p>
      <form id="del-form" style="display:flex;flex-direction:column;gap:10px;">
        <label style="font-size:12.5px;font-weight:700;">${window.APP_LANG === 'en' ? 'Request to:' : 'Solicitar relevo a:'}</label>
        <select id="del-to" class="select-field">
          ${candidates.map((u) => `<option value="${u.id}">${u.avatar} ${esc(u.name)}</option>`).join('')}
        </select>
        <input id="del-note" class="input-field" placeholder="${window.APP_LANG === 'en' ? 'Optional note (e.g. arriving late today)' : 'Mensaje opcional (ej. llego tarde hoy)'}" />
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
          <button type="button" id="m-cancel" class="btn-secondary">${window.APP_LANG === 'en' ? 'Cancel' : 'Cancelar'}</button>
          <button type="submit" class="btn-primary">🤝 ${window.APP_LANG === 'en' ? 'Send Request' : 'Enviar Solicitud'}</button>
        </div>
      </form>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    document.getElementById('m-close').addEventListener('click', closeModal);
    document.getElementById('m-cancel').addEventListener('click', closeModal);
    document.getElementById('del-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      state.delegations.push({
        id: 'del-' + Date.now(),
        dateKey,
        taskId,
        fromUser: user.id,
        toUser: document.getElementById('del-to').value,
        note: document.getElementById('del-note').value.trim(),
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      closeModal();
      await persist(true);
      showToast(window.APP_LANG === 'en' ? '🤝 Request sent! Still yours until accepted.' : '🤝 Solicitud enviada. Sigue a tu cargo hasta que la acepten.');
      renderApp();
    });
  }

  function openNotificationsModal() {
    const user = getUser(currentUserId);
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const criticals = window.CASA_DATA.getCriticalAlerts(state, todayKey);
    const myDel = (state.delegations || []).filter((d) => d.toUser === user.id && d.status === 'pending');
    const shopPend = isAdmin(user) ? (state.shopping || []).filter((s) => s.status === 'propuesto') : [];
    const rdPend = isAdmin(user) ? (state.redemptions || []).filter((r) => r.status === 'solicitado') : [];

    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 class="section-title">🔔 ${window.APP_LANG === 'en' ? 'Home Notifications' : 'Centro de Avisos'}</h3>
        <button type="button" id="m-close" class="btn-ghost-sm">✕</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;font-size:13px;">
        <div class="switch-row">
          <div><strong>🚨 Alertas críticas de mascotas</strong><small>${criticals.length} pendiente(s)</small></div>
          <button type="button" class="btn-secondary" data-jump="pets">Ver</button>
        </div>
        <div class="switch-row">
          <div><strong>🤝 Solicitudes de delegación</strong><small>${myDel.length} esperando tu respuesta</small></div>
          <button type="button" class="btn-secondary" data-jump="today">Ver</button>
        </div>
        ${isAdmin(user) ? `
          <div class="switch-row">
            <div><strong>🛒 Compras por aprobar (Admin)</strong><small>${shopPend.length} ítem(s) propuestos</small></div>
            <button type="button" class="btn-secondary" data-jump="home">Ver</button>
          </div>
          <div class="switch-row">
            <div><strong>🎟️ Canjes de Tickets por entregar</strong><small>${rdPend.length} solicitud(es)</small></div>
            <button type="button" class="btn-secondary" data-jump="ranking">Ver</button>
          </div>
        ` : ''}
      </div>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    document.getElementById('m-close').addEventListener('click', closeModal);
    card.querySelectorAll('[data-jump]').forEach((b) => {
      b.addEventListener('click', () => { closeModal(); switchView(b.dataset.jump); });
    });
  }

  /* ---------- Modal Onboarding Inicial (Datos + Idioma + Paleta de Colores) ---------- */
  function openOnboardingModal() {
    const user = getUser(currentUserId);
    if (!user) return;
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div class="text-center" style="margin-bottom:14px;">
        <div style="display:flex;justify-content:center;margin-bottom:8px;">${renderAvatarHtml(user, 'avatar-xl')}</div>
        <h3 class="section-title" style="justify-content:center;">${window.t('onboardingTitle')}</h3>
        <p class="section-sub">${window.t('onboardingSub')}</p>
      </div>
      <form id="onboarding-form" style="display:flex;flex-direction:column;gap:11px;">
        <div>
          <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;">👤 ${window.APP_LANG === 'en' ? 'Your display name' : 'Tu nombre'}</label>
          <input id="ob-name" class="input-field" value="${esc(user.name)}" required />
        </div>
        <div class="form-row cols-2">
          <div>
            <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;">${window.t('langPrefLabel')}</label>
            <select id="ob-lang" class="select-field">
              <option value="es" ${user.lang === 'es' ? 'selected' : ''}>🇪🇸 Español</option>
              <option value="en" ${user.lang === 'en' ? 'selected' : ''}>🇬🇧 English</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;">${window.t('themeLabel')}</label>
            <select id="ob-theme" class="select-field">
              ${THEME_LIST.map((th) => `<option value="${th.id}" ${(user.theme || 'bosque') === th.id ? 'selected' : ''}>${th.label}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;">📱 WhatsApp (${window.APP_LANG === 'en' ? 'optional' : 'opcional'})</label>
          <input id="ob-phone" class="input-field" value="${esc(user.phone)}" placeholder="+56 9 1234 5678" />
        </div>
        <label class="btn-secondary" style="cursor:pointer;width:100%;">
          ${window.t('uploadPhotoBtn')} (${window.APP_LANG === 'en' ? 'optional' : 'opcional'})
          <input type="file" id="ob-photo" accept="image/*" style="display:none;" />
        </label>
        <button type="submit" class="btn-primary" style="width:100%;padding:12px;font-size:14.5px;">🚀 ${window.APP_LANG === 'en' ? 'Save & Start!' : '¡Guardar y Comenzar!'}</button>
      </form>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');

    document.getElementById('ob-theme').addEventListener('change', (e) => applyUserTheme(e.target.value));
    document.getElementById('ob-lang').addEventListener('change', (e) => {
      user.lang = e.target.value;
      window.APP_LANG = user.lang;
      localStorage.setItem('casa_ritter_lang', user.lang);
      openOnboardingModal();
    });
    document.getElementById('ob-photo').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        user.photo = await compressProfileImage(f);
        openOnboardingModal();
      } catch (err) {}
    });
    document.getElementById('onboarding-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      user.name = document.getElementById('ob-name').value.trim() || user.name;
      user.lang = document.getElementById('ob-lang').value;
      user.theme = document.getElementById('ob-theme').value;
      user.phone = document.getElementById('ob-phone').value.trim();
      user.onboarded = true;
      window.APP_LANG = user.lang;
      localStorage.setItem('casa_ritter_lang', user.lang);
      applyUserTheme(user.theme);
      closeModal();
      await persist(true);
      showToast(`✨ ¡Bienvenido/a, ${user.name}!`);
      enterApp();
    });
  }

  /* ---------- Modal Actividad Voluntaria (+25 pts) ---------- */
  function openVoluntaryTaskModal(dateKey) {
    const user = getUser(currentUserId);
    const volPts = state.points.voluntary || 25;
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 class="section-title">${window.t('voluntaryTitle')}</h3>
        <button type="button" id="m-close" class="btn-ghost-sm">✕</button>
      </div>
      <p class="section-sub" style="margin-bottom:12px;">${window.t('voluntarySub')}</p>
      <form id="vol-form" style="display:flex;flex-direction:column;gap:10px;">
        <input id="vol-text" class="input-field" placeholder="${esc(window.t('voluntaryPlaceholder'))}" required />
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="m-cancel" class="btn-secondary">${window.APP_LANG === 'en' ? 'Cancel' : 'Cancelar'}</button>
          <button type="submit" class="btn-gold">🙋 +${volPts} pts</button>
        </div>
      </form>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    document.getElementById('m-close').addEventListener('click', closeModal);
    document.getElementById('m-cancel').addEventListener('click', closeModal);
    document.getElementById('vol-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('vol-text').value.trim();
      if (!title) return;
      const key = 'vol_' + Date.now();
      state.completions[dateKey] = state.completions[dateKey] || {};
      state.completions[dateKey][key] = {
        done: true,
        taskId: key,
        title,
        titleEn: title,
        completedBy: user.id,
        points: volPts,
        weekKey: window.CASA_DATA.getWeekStartKey(dateKey),
        completedAt: new Date().toISOString()
      };
      closeModal();
      burstConfetti();
      showToast(`🙋 ¡Actividad voluntaria registrada! +${volPts} ${window.t('pointsEarned')}`);
      await persist(true);
      renderApp();
    });
  }

  /* ---------- Modal Editar Ítem Lista de Compras (Cantidad y Descripción) ---------- */
  function openEditShoppingModal(itemId) {
    const it = (state.shopping || []).find((x) => x.id === itemId);
    if (!it) return;
    const cats = window.t('catOptions');
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 class="section-title">${window.t('editShopTitle')}</h3>
        <button type="button" id="m-close" class="btn-ghost-sm">✕</button>
      </div>
      <form id="edit-shop-form" style="display:flex;flex-direction:column;gap:10px;">
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Descripción</label>
          <input id="es-text" class="input-field" value="${esc(it.text)}" required />
        </div>
        <div class="form-row cols-2">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Cantidad</label>
            <input id="es-qty" class="input-field" value="${esc(it.quantity || '')}" placeholder="${esc(window.t('shopQtyPlaceholder'))}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Categoría</label>
            <select id="es-cat" class="select-field">
              ${cats.map((c) => `<option value="${esc(c)}" ${it.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
          <button type="button" id="m-cancel" class="btn-secondary">${window.APP_LANG === 'en' ? 'Cancel' : 'Cancelar'}</button>
          <button type="submit" class="btn-primary">💾 Guardar cambios</button>
        </div>
      </form>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    document.getElementById('m-close').addEventListener('click', closeModal);
    document.getElementById('m-cancel').addEventListener('click', closeModal);
    document.getElementById('edit-shop-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      it.text = document.getElementById('es-text').value.trim() || it.text;
      it.quantity = document.getElementById('es-qty').value.trim();
      it.category = document.getElementById('es-cat').value;
      closeModal();
      await persist(false);
      renderApp();
    });
  }

  /* ---------- MARCHA BLANCA: Cuadro de Comentarios y Sugerencias + Modal Global ---------- */
  function formatBetaWaText(item) {
    return [
      `🧪 *Casa Ritter — Comentario Marcha Blanca*`,
      `👤 *De:* ${item.authorName}`,
      `🏷️ *Tipo:* ${item.categoryLabel}`,
      `📱 *Pantalla:* ${item.screen}`,
      item.rating ? `⭐ *Sensación:* ${item.rating}` : '',
      `💬 *Comentario:* ${item.text}`
    ].filter(Boolean).join('\n');
  }

  function renderBetaFeedbackCard(user) {
    const cats = window.t('betaCats');
    const items = (state.betaFeedback || []).slice().reverse();
    const adminFlag = isAdmin(user);
    return `
      <section class="card beta-card span-12" id="sec-marcha-blanca">
        <div class="section-head">
          <div>
            <h3 class="section-title">${window.t('betaBoxTitle')}</h3>
            <p class="section-sub">${window.t('betaBoxSub')}</p>
          </div>
          ${(adminFlag && items.length) ? `<button type="button" id="btn-copy-all-beta" class="btn-secondary">${window.t('betaCopyAllBtn')} (${items.length})</button>` : ''}
        </div>

        <form id="beta-inline-form">
          <div class="beta-cat-row" id="beta-inline-cats">
            ${cats.map((c, idx) => `<button type="button" class="beta-cat-chip ${idx === 0 ? 'active' : ''}" data-bcat="${c.id}" data-blabel="${esc(c.label)}">${esc(c.label)}</button>`).join('')}
            <select id="beta-inline-rating" class="select-field" style="width:auto;padding:4px 10px;font-size:12px;border-radius:999px;">
              <option value="😍 Me encanta">😍 ${window.APP_LANG === 'en' ? 'Love it' : 'Me encanta'}</option>
              <option value="🙂 Bien">🙂 ${window.APP_LANG === 'en' ? 'Good' : 'Bien'}</option>
              <option value="🤔 Mejorable">🤔 ${window.APP_LANG === 'en' ? 'Can improve' : 'Mejorable'}</option>
            </select>
          </div>
          <textarea id="beta-inline-text" class="textarea-field" rows="2" placeholder="${esc(window.t('betaPlaceholder'))}" required style="margin-bottom:10px;"></textarea>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <button type="submit" class="btn-primary">${window.t('betaSendBtn')}</button>
            <button type="button" id="beta-inline-wa" class="btn-wa">${window.t('betaSendWaBtn')}</button>
          </div>
        </form>

        ${items.length ? `
          <div style="margin-top:14px;padding-top:12px;border-top:1px solid #D4E6F4;display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:12.5px;color:var(--info);">📋 ${window.APP_LANG === 'en' ? 'Submitted Beta Feedback' : 'Comentarios recibidos en Marcha Blanca'} (${items.length})</strong>
            ${items.slice(0, 6).map((b) => {
              const author = getUser(b.authorId);
              const helmutPhone = getUser('helmut')?.phone || '';
              const waLink = window.CASA_WA.buildWaUrl(helmutPhone, formatBetaWaText(b));
              return `
                <div class="beta-item">
                  ${renderAvatarHtml(author, 'avatar-xs')}
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;">${esc(b.authorName)} <span class="tag-pill" style="background:var(--info-soft);color:var(--info);">${esc(b.categoryLabel || b.category)}</span> <span class="tag-pill">${esc(b.rating || '')}</span></div>
                    <div style="margin-top:3px;">${esc(b.text)}</div>
                    <small style="color:var(--ink-muted);">${(b.createdAt || '').slice(0, 16).replace('T', ' ')} · ${esc(b.screen)}</small>
                  </div>
                  <a class="btn-ghost-sm" href="${waLink}" target="_blank" rel="noopener" title="Enviar por WhatsApp" style="text-decoration:none;">💬</a>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </section>
    `;
  }

  function bindBetaFeedbackCard(container, user) {
    const form = container.querySelector('#beta-inline-form');
    if (!form) return;
    let selectedCat = (window.t('betaCats')[0] || { id: 'idea', label: '✨ Idea / Mejora' });

    form.querySelectorAll('[data-bcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        form.querySelectorAll('[data-bcat]').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        selectedCat = { id: btn.dataset.bcat, label: btn.dataset.blabel };
      });
    });

    async function saveEntry(openWa) {
      const text = document.getElementById('beta-inline-text').value.trim();
      if (!text) return;
      const item = {
        id: 'beta-' + Date.now(),
        authorId: user.id,
        authorName: user.name,
        category: selectedCat.id,
        categoryLabel: selectedCat.label,
        rating: document.getElementById('beta-inline-rating').value,
        screen: currentView,
        text,
        createdAt: new Date().toISOString()
      };
      state.betaFeedback = state.betaFeedback || [];
      state.betaFeedback.push(item);
      await persist(true);
      showToast(window.APP_LANG === 'en' ? '🧪 Thank you! Feedback saved.' : '🧪 ¡Gracias! Comentario de Marcha Blanca guardado.');
      if (openWa) {
        const helmutPhone = getUser('helmut')?.phone || '';
        window.open(window.CASA_WA.buildWaUrl(helmutPhone, formatBetaWaText(item)), '_blank', 'noopener');
      }
      renderApp();
    }

    form.addEventListener('submit', (e) => { e.preventDefault(); saveEntry(false); });
    document.getElementById('beta-inline-wa')?.addEventListener('click', () => saveEntry(true));

    document.getElementById('btn-copy-all-beta')?.addEventListener('click', () => {
      const lines = (state.betaFeedback || []).map((b, i) => `${i + 1}. [${b.categoryLabel}] (${b.authorName} · ${b.screen} · ${b.rating}): ${b.text}`);
      copyText(`🧪 Feedback Marcha Blanca — Casa Ritter:\n` + lines.join('\n'));
    });
  }

  function openBetaFeedbackModal() {
    const user = getUser(currentUserId);
    if (!user) return;
    const cats = window.t('betaCats');
    let selectedCat = cats[0];
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 class="section-title">${window.t('betaBoxTitle')}</h3>
        <button type="button" id="m-close" class="btn-ghost-sm">✕</button>
      </div>
      <p class="section-sub" style="margin-bottom:12px;">
        ${window.t('betaBoxSub')}<br/>
        <span class="tag-pill" style="margin-top:4px;">📱 ${window.APP_LANG === 'en' ? 'Current screen:' : 'Pantalla actual:'} <strong>${esc(currentView)}</strong></span>
      </p>
      <form id="beta-modal-form" style="display:flex;flex-direction:column;gap:10px;">
        <div class="beta-cat-row" id="beta-modal-cats">
          ${cats.map((c, idx) => `<button type="button" class="beta-cat-chip ${idx === 0 ? 'active' : ''}" data-mcat="${c.id}" data-mlabel="${esc(c.label)}">${esc(c.label)}</button>`).join('')}
        </div>
        <select id="beta-modal-rating" class="select-field">
          <option value="😍 Me encanta">😍 ${window.APP_LANG === 'en' ? 'Love it' : 'Me encanta'}</option>
          <option value="🙂 Bien">🙂 ${window.APP_LANG === 'en' ? 'Good' : 'Bien'}</option>
          <option value="🤔 Mejorable">🤔 ${window.APP_LANG === 'en' ? 'Can improve' : 'Mejorable'}</option>
        </select>
        <textarea id="beta-modal-text" class="textarea-field" rows="3" placeholder="${esc(window.t('betaPlaceholder'))}" required></textarea>
        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;">
          <button type="button" id="beta-modal-wa" class="btn-wa">${window.t('betaSendWaBtn')}</button>
          <button type="submit" class="btn-primary">${window.t('betaSendBtn')}</button>
        </div>
      </form>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    document.getElementById('m-close').addEventListener('click', closeModal);

    card.querySelectorAll('[data-mcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        card.querySelectorAll('[data-mcat]').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        selectedCat = { id: btn.dataset.mcat, label: btn.dataset.mlabel };
      });
    });

    async function submitModal(openWa) {
      const text = document.getElementById('beta-modal-text').value.trim();
      if (!text) return;
      const item = {
        id: 'beta-' + Date.now(),
        authorId: user.id,
        authorName: user.name,
        category: selectedCat.id,
        categoryLabel: selectedCat.label,
        rating: document.getElementById('beta-modal-rating').value,
        screen: currentView,
        text,
        createdAt: new Date().toISOString()
      };
      state.betaFeedback = state.betaFeedback || [];
      state.betaFeedback.push(item);
      closeModal();
      await persist(true);
      showToast(window.APP_LANG === 'en' ? '🧪 Thank you! Feedback saved.' : '🧪 ¡Gracias! Comentario de Marcha Blanca guardado.');
      if (openWa) {
        const helmutPhone = getUser('helmut')?.phone || '';
        window.open(window.CASA_WA.buildWaUrl(helmutPhone, formatBetaWaText(item)), '_blank', 'noopener');
      }
      renderApp();
    }

    document.getElementById('beta-modal-form').addEventListener('submit', (e) => { e.preventDefault(); submitModal(false); });
    document.getElementById('beta-modal-wa').addEventListener('click', () => submitModal(true));
  }

  /* ---------- Modal Nota de Arenero + Auto-registro en Lista de Compras ---------- */
  function openLitterNoteModal(taskId, dateKey) {
    const user = getUser(currentUserId);
    const task = window.CASA_DATA.getTasksForDate(state, dateKey).find((x) => x.id === taskId);
    if (!task) return;
    const boxLabel = window.APP_LANG === 'en' ? task.titleEn : task.titleEs;
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 class="section-title">${window.t('litterNoteModalTitle')}</h3>
        <button type="button" id="m-close" class="btn-ghost-sm">✕</button>
      </div>
      <p class="section-sub" style="margin-bottom:12px;">
        <strong>🧼 ${esc(boxLabel)}</strong> (${dateKey})<br/>
        ${window.APP_LANG === 'en'
          ? 'If you mention missing supplies (e.g. "out of bags", "need litter"), it is automatically added to the Shopping List!'
          : 'Si anotas que falta algún insumo (ej. "se terminaron las bolsas", "falta arena"), ¡se agrega automáticamente a la Lista de Compras!'}
      </p>
      <form id="litter-note-form" style="display:flex;flex-direction:column;gap:10px;">
        <textarea id="ln-text" class="textarea-field" rows="3" placeholder="${esc(window.t('litterNotePlaceholder'))}" required></textarea>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;padding:8px 10px;border-radius:12px;background:var(--bg);border:1px solid var(--border);cursor:pointer;">
          <input type="checkbox" id="ln-autoshop" checked />
          <span>${window.t('autoShopCheckbox')}</span>
        </label>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="m-cancel" class="btn-secondary">${window.APP_LANG === 'en' ? 'Cancel' : 'Cancelar'}</button>
          <button type="submit" class="btn-primary">💾 ${window.APP_LANG === 'en' ? 'Save Note' : 'Guardar Nota'}</button>
        </div>
      </form>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    document.getElementById('m-close').addEventListener('click', closeModal);
    document.getElementById('m-cancel').addEventListener('click', closeModal);

    const textEl = document.getElementById('ln-text');
    const chkEl = document.getElementById('ln-autoshop');
    textEl.addEventListener('input', () => {
      if (window.CASA_DATA.isShoppingNote(textEl.value)) {
        chkEl.checked = true;
      }
    });

    document.getElementById('litter-note-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const noteText = textEl.value.trim();
      if (!noteText) return;
      const shouldShop = chkEl.checked || window.CASA_DATA.isShoppingNote(noteText);
      state.petNotes = state.petNotes || [];
      state.petNotes.push({
        id: 'pn-' + Date.now(),
        dateKey,
        taskId,
        boxLabel: task.titleEs,
        note: noteText,
        authorId: user.id,
        addedToShopping: shouldShop,
        createdAt: new Date().toISOString()
      });

      if (shouldShop) {
        const adminFlag = isAdmin(user);
        state.shopping.unshift({
          id: 'sh-' + Date.now(),
          text: `${noteText} (${task.sector})`,
          category: 'Mascotas',
          addedBy: user.id,
          status: adminFlag ? 'aprobado' : 'propuesto',
          approvedBy: adminFlag ? user.id : '',
          createdAt: dateKey
        });
      }

      closeModal();
      await persist(true);
      showToast(shouldShop
        ? (window.APP_LANG === 'en' ? '📝 Note saved & 🛒 automatically added to Shopping List!' : '📝 Nota guardada y 🛒 agregada automáticamente a Lista de Compras!')
        : window.t('savedOk'));
      renderApp();
    });
  }

  function openCatAlertModal() {
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 class="section-title">🐱🚨 ${window.APP_LANG === 'es' ? 'Reportar Incidente de Gatos (#18)' : 'Report Cat Incident (#18)'}</h3>
        <button type="button" id="m-close" class="btn-ghost-sm">✕</button>
      </div>
      <form id="cat-alert-form" style="display:flex;flex-direction:column;gap:10px;">
        <select id="cat-sector" class="select-field">
          <option value="Living (cortinas/sillón)">Living (cortinas / sillón)</option>
          <option value="Pasillo / Entrada">Pasillo / Entrada</option>
          <option value="Comedor / Cocina">Comedor / Cocina</option>
          <option value="Dormitorio">Dormitorio</option>
          <option value="Otro textil">Otro textil</option>
        </select>
        <input id="cat-detail" class="input-field" placeholder="${window.APP_LANG === 'es' ? 'Ej: cortina ventana derecha' : 'e.g., right window curtain'}" required />
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" id="cat-cancel" class="btn-secondary">${window.APP_LANG === 'es' ? 'Cancelar' : 'Cancel'}</button>
          <button type="submit" class="btn-danger">🚨 ${window.APP_LANG === 'es' ? 'Enviar Alerta a Carolina' : 'Alert Carolina'}</button>
        </div>
      </form>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    document.getElementById('m-close').addEventListener('click', closeModal);
    document.getElementById('cat-cancel').addEventListener('click', closeModal);
    document.getElementById('cat-alert-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      state.incidents.push({
        id: 'cat-' + Date.now(),
        type: 'orina_gato',
        title: `Orina de gato: ${document.getElementById('cat-detail').value.trim()}`,
        sector: document.getElementById('cat-sector').value,
        reportedBy: currentUserId || 'familia',
        resolved: false,
        points: state.points.cat_incident || 30,
        createdAt: new Date().toISOString()
      });
      closeModal();
      await persist(true);
      showToast('🐱🚨 Alerta registrada para Carolina (+30 pts al resolver)');
      renderApp();
    });
  }

  /* ---------- Global Bindings & Boot ---------- */
  function bindGlobalEvents() {
    document.getElementById('topbar-theme-select')?.addEventListener('change', async (e) => {
      const themeId = e.target.value;
      applyUserTheme(themeId);
      const u = getUser(currentUserId);
      if (u) {
        u.theme = themeId;
        await persist(true);
      }
    });

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        window.APP_LANG = btn.dataset.lang;
        localStorage.setItem('casa_ritter_lang', window.APP_LANG);
        localStorage.setItem('casa_ritter_lang_manual', '1');
        const u = getUser(currentUserId);
        if (u) { u.lang = window.APP_LANG; await persist(true); }
        if (currentUserId) renderApp();
        else renderLogin();
      });
    });

    document.getElementById('pin-submit').addEventListener('click', tryLogin);
    document.getElementById('pin-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryLogin(); });
    document.getElementById('pin-cancel').addEventListener('click', () => {
      pendingLoginUser = null;
      document.getElementById('pin-panel').classList.add('hidden');
    });

    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('sidebar-profile-btn').addEventListener('click', openProfileModal);
    document.getElementById('mobile-profile-btn').addEventListener('click', openProfileModal);
    document.getElementById('btn-beta-quick').addEventListener('click', openBetaFeedbackModal);
    document.getElementById('btn-cat-alert-quick').addEventListener('click', openCatAlertModal);
    document.getElementById('btn-notif-bell').addEventListener('click', openNotificationsModal);
    document.getElementById('btn-wa-quick').addEventListener('click', () => switchView('whatsapp'));

    document.getElementById('btn-sync-now').addEventListener('click', async () => {
      const remote = await window.CASA_SYNC.pullRemote(state);
      if (remote) {
        state = remote;
        if (currentUserId) renderApp();
        showToast('🔄 ' + (window.APP_LANG === 'es' ? 'Sincronizado con Google Sheets' : 'Synced with Google Sheets'));
      } else if (!window.CASA_SYNC.getApiUrl(state)) {
        showToast(window.APP_LANG === 'es' ? 'Modo local activo. Configura Google Sheets en Admin.' : 'Local mode active. Set Google Sheets in Admin.');
      }
    });

    window.CASA_SYNC.onStatusChange(updateSyncBadges);

    clearInterval(syncTimer);
    syncTimer = setInterval(async () => {
      if (!window.CASA_SYNC.getApiUrl(state)) return;
      const remote = await window.CASA_SYNC.pullRemote(state);
      if (remote && remote.updatedAt !== state.updatedAt) {
        state = remote;
        if (currentUserId) renderApp();
      }
    }, 25000);
  }

  async function boot() {
    bindGlobalEvents();
    const remote = await window.CASA_SYNC.pullRemote(state);
    if (remote) state = remote;
    if (currentUserId && getUser(currentUserId)) enterApp();
    else renderLogin();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
