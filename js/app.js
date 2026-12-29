/**
 * Controlador Principal — Web App Casa Ritter (Familia Ritter-Lizondo)
 * Fases B & C integradas · Mobile-first Bento UI · ES/EN · Gamificación + WhatsApp
 */
(function () {
  let state = window.CASA_SYNC.loadLocal();
  let currentUserId = sessionStorage.getItem('casa_ritter_uid') || null;
  let currentView = 'today';
  let todayFilter = 'mine'; // mine | all
  let selectedDate = window.CASA_DATA.toDateKey(new Date());
  let pendingLoginUser = null;
  let waLangOverrides = {};
  let syncTimer = null;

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

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2800);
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

  function applyStaticI18n() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = window.t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('.lang-btn').forEach((btn) => {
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
    ['topbar-sync', 'login-sync-badge'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.className = `sync-pill ${info.cls}`;
        el.textContent = info.text;
      }
    });
  }

  async function persist(silent) {
    const actor = getUser(currentUserId)?.name || 'familia';
    await window.CASA_SYNC.pushRemote(state, actor);
    if (!silent) showToast(window.t('savedOk'));
  }

  /* ---------- Login & Profile Switching ---------- */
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
          <span class="avatar-md" style="background:${u.color}">${u.avatar}</span>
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
        document.getElementById('pin-avatar').textContent = u.avatar;
        document.getElementById('pin-avatar').style.background = u.color;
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
      sessionStorage.setItem('casa_ritter_uid', currentUserId);
      if (pendingLoginUser.lang && !localStorage.getItem('casa_ritter_lang_manual')) {
        window.APP_LANG = pendingLoginUser.lang;
      }
      pendingLoginUser = null;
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

    // Update user badges
    ['sidebar-avatar', 'topbar-avatar'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) { el.textContent = user.avatar; el.style.background = user.color; }
    });
    document.getElementById('sidebar-username').textContent = user.name;
    document.getElementById('topbar-username').textContent = user.name;

    // Show/hide admin tabs
    const adminVisible = isAdmin(user);
    document.querySelectorAll('.admin-only').forEach((el) => {
      el.classList.toggle('hidden', !adminVisible);
    });
    if (!adminVisible && (currentView === 'admin' || currentView === 'whatsapp')) {
      currentView = 'today';
    }

    renderApp();
  }

  /* ---------- Status Strip & Topbar ---------- */
  function renderTopAndStrip() {
    applyStaticI18n();
    updateSyncBadges(window.CASA_SYNC.getStatus());

    const now = new Date();
    const locale = window.APP_LANG === 'en' ? 'en-US' : 'es-CL';
    document.getElementById('topbar-date').textContent = now.toLocaleDateString(locale, {
      weekday: 'short', day: 'numeric', month: 'short'
    });

    const todayKey = window.CASA_DATA.toDateKey(now);
    const dow = now.getDay();
    const dayNum = window.CASA_DATA.dayNumberEpoch(todayKey);
    const laundryOwner = state.users.find((u) => u.active && Number(u.laundryDay) === dow && !(u.id === 'helmut' && state.config.helmutEnTurno));
    const catioUser = dayNum % 2 === 0 ? 'Carolina' : 'Josefa';
    const openCatAlerts = (state.incidents || []).filter((i) => i.type === 'orina_gato' && !i.resolved);

    const chips = [];
    if (state.config.helmutEnTurno) {
      chips.push(`<span class="status-chip shift-on">${window.t('shiftModeOn')}</span>`);
    }
    if (state.config.mabelActiva) {
      chips.push(`<span class="status-chip vac-on">${window.t('marchModeOn')}</span>`);
    } else if (state.config.modoVacaciones) {
      chips.push(`<span class="status-chip vac-on">${window.t('vacationModeOn')}</span>`);
    }
    chips.push(`<span class="status-chip">${window.t('laundryToday')} <strong>${laundryOwner ? esc(laundryOwner.name) : window.t('laundryFree')}</strong></span>`);
    chips.push(`<span class="status-chip">${window.t('catioToday')} <strong>${catioUser}</strong></span>`);
    if (openCatAlerts.length) {
      chips.push(`<button type="button" class="status-chip cat-alert" id="strip-cat-btn">${window.t('catAlertActive')} (${openCatAlerts.length})</button>`);
    }

    const strip = document.getElementById('status-strip');
    strip.innerHTML = chips.join('');
    const catBtn = document.getElementById('strip-cat-btn');
    if (catBtn) {
      catBtn.addEventListener('click', () => switchView('home'));
    }

    // Active nav states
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
    renderTopAndStrip();
    const container = document.getElementById('view-container');
    if (currentView === 'today') renderTodayView(container);
    else if (currentView === 'calendar') renderCalendarView(container);
    else if (currentView === 'ranking') renderRankingView(container);
    else if (currentView === 'home') renderHomeHubView(container);
    else if (currentView === 'whatsapp') renderWhatsAppView(container);
    else if (currentView === 'admin') renderAdminView(container);
  }

  /* ---------- VIEW 1: HOY (Today Dashboard) ---------- */
  function renderTodayView(container) {
    const user = getUser(currentUserId);
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const stats = window.CASA_DATA.computeStats(state, todayKey);
    const mySt = stats.byUser[user.id] || { weekPoints: 0, weekPct: 100, streak: 0, rank: '-' };
    const allTasks = window.CASA_DATA.getTasksForDate(state, todayKey);
    const myTasks = allTasks.filter((t) => t.assignee === user.id);
    const bucket = state.completions[todayKey] || {};
    const myDone = myTasks.filter((t) => bucket[t.id] && bucket[t.id].done).length;
    const myTodayPct = myTasks.length ? Math.round((myDone / myTasks.length) * 100) : 100;

    const shownTasks = todayFilter === 'mine' ? myTasks : allTasks;
    const workshopKey = 'bonus_workshop_carolina';
    const workshopDone = !!(bucket[workshopKey] && bucket[workshopKey].done);

    const openCatAlerts = (state.incidents || []).filter((i) => i.type === 'orina_gato' && !i.resolved);

    container.innerHTML = `
      <div class="bento-grid">
        <!-- Hero Greeting -->
        <section class="card hero-card span-12">
          <div class="hero-top">
            <div>
              <h2 class="hero-greeting">${window.t('hello')} ${esc(user.name)} ${user.avatar}</h2>
              <p class="hero-sub">${window.t('todaySummarySub')}</p>
            </div>
            <div class="hero-progress-wrap">
              <div class="hero-progress-label">
                <span>${window.t('dailyProgress')}</span>
                <span class="tabular">${myDone}/${myTasks.length} (${myTodayPct}%)</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${myTodayPct}%"></div>
              </div>
            </div>
          </div>
        </section>

        <!-- 4 KPI Cards -->
        <article class="card kpi-card span-3">
          <div class="kpi-label"><span>${window.t('kpiMyPoints')}</span><span>⭐</span></div>
          <div class="kpi-value tabular">${mySt.weekPoints} <small style="font-size:14px;font-weight:700;color:var(--ink-soft)">pts</small></div>
          <div class="kpi-sub">${window.APP_LANG === 'es' ? 'Esta semana' : 'This week'}</div>
        </article>
        <article class="card kpi-card span-3">
          <div class="kpi-label"><span>${window.t('kpiCompliance')}</span><span>🎯</span></div>
          <div class="kpi-value tabular">${mySt.weekPct}%</div>
          <div class="kpi-sub">${mySt.weekDone || 0}/${mySt.weekTotal || 0} ${window.APP_LANG === 'es' ? 'tareas' : 'tasks'}</div>
        </article>
        <article class="card kpi-card span-3">
          <div class="kpi-label"><span>${window.t('kpiStreak')}</span><span>🔥</span></div>
          <div class="kpi-value tabular">${mySt.streak} <small style="font-size:14px;font-weight:700;color:var(--ink-soft)">${window.t('daysUnit')}</small></div>
          <div class="kpi-sub">+10 pts ≥ 3 ${window.t('daysUnit')}</div>
        </article>
        <article class="card kpi-card span-3">
          <div class="kpi-label"><span>${window.t('kpiRank')}</span><span>🏆</span></div>
          <div class="kpi-value tabular">#${mySt.rank}</div>
          <div class="kpi-sub">${window.t('ofMembers')} ${stats.ranked.length}</div>
        </article>

        <!-- Task Checklist -->
        <section class="card span-8">
          <div class="section-head">
            <div>
              <h3 class="section-title">✅ ${window.t('myTasksTitle')}</h3>
              <p class="section-sub">${todayKey}</p>
            </div>
            <div class="pill-tabs">
              <button type="button" class="pill-tab ${todayFilter === 'mine' ? 'active' : ''}" data-tfilter="mine">${window.t('filterMine')} (${myTasks.length})</button>
              <button type="button" class="pill-tab ${todayFilter === 'all' ? 'active' : ''}" data-tfilter="all">${window.t('filterAll')} (${allTasks.length})</button>
            </div>
          </div>

          <div class="task-list">
            ${shownTasks.length ? shownTasks.map((task) => renderTaskRow(task, todayKey, bucket)).join('') : `<div class="empty-state">${window.t('noTasksToday')}</div>`}
          </div>
        </section>

        <!-- Side Bento: Quick Actions, Shift Quick Toggle, Workshop & Cat Alert -->
        <div class="span-4" style="display:flex;flex-direction:column;gap:16px;">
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

          <!-- Taller Cocina 20 m² (Regla #14) -->
          <section class="card" style="background:linear-gradient(180deg,#FFFBF6,#FFFFFF);">
            <h3 class="section-title" style="font-size:17px;margin-bottom:6px;">🧁 ${window.t('workshopCardTitle')}</h3>
            <p class="section-sub" style="margin-bottom:12px;">${window.t('workshopCardSub')}</p>
            ${workshopDone
              ? `<span class="tag-pill" style="background:var(--ok-soft);color:var(--ok);padding:7px 12px;">${window.t('workshopLogged')}</span>`
              : `<button type="button" id="btn-log-workshop" class="btn-primary" style="width:100%;">${window.t('logWorkshopBtn')}</button>`
            }
          </section>

          <!-- Cat Urine Incident Quick Box (Regla #18) -->
          <section class="card" style="border-color:${openCatAlerts.length ? '#F0A8AE' : 'var(--border)'};">
            <h3 class="section-title" style="font-size:17px;margin-bottom:6px;">🐱 ${window.APP_LANG === 'es' ? 'CATIO & Alertas Gatos' : 'CATIO & Cat Alerts'}</h3>
            <p class="section-sub" style="margin-bottom:12px;">
              ${openCatAlerts.length
                ? `<strong style="color:var(--danger)">${openCatAlerts.length} ${window.APP_LANG === 'es' ? 'incidente(s) pendiente(s) para Carolina.' : 'pending incident(s) for Carolina.'}</strong>`
                : (window.APP_LANG === 'es' ? '6 gatos en CATIO. Reporta de inmediato cualquier incidente en cortinas o textiles.' : '6 cats in CATIO. Report any curtain/fabric incident right away.')}
            </p>
            <div style="display:flex;flex-direction:column;gap:8px;">
              <button type="button" id="btn-today-cat-alert" class="btn-danger" style="width:100%;">${window.t('reportCatBtn')}</button>
              ${openCatAlerts.length ? `<button type="button" id="btn-goto-incidents" class="btn-secondary" style="width:100%;">${window.APP_LANG === 'es' ? 'Ver / resolver alerta' : 'View / resolve alert'}</button>` : ''}
            </div>
          </section>

          <!-- Daily Fixed Rules Reminder (#11 & #12) -->
          <section class="card">
            <h3 class="section-title" style="font-size:16px;margin-bottom:10px;">📌 ${window.t('quickRulesTitle')}</h3>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;color:var(--ink-soft);">
              <div>📺 ${window.t('tvRemoteRule')}</div>
              <div>🪟 ${window.t('windowsRule')}</div>
              <div>🐕 Matte (6) &amp; Kal-El (2) · ${state.config.helmutEnTurno ? (window.APP_LANG === 'es' ? 'En relevo de turno' : 'Shift cover active') : 'Helmut'}</div>
            </div>
          </section>
        </div>
      </div>
    `;

    // Bind filters
    container.querySelectorAll('[data-tfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        todayFilter = btn.dataset.tfilter;
        renderTodayView(container);
      });
    });

    // Bind task checks
    bindTaskCheckboxes(container, todayKey);

    const qShift = document.getElementById('quick-shift-toggle');
    if (qShift) {
      qShift.addEventListener('change', async () => {
        state.config.helmutEnTurno = qShift.checked;
        await persist(false);
        renderApp();
      });
    }

    const btnWk = document.getElementById('btn-log-workshop');
    if (btnWk) {
      btnWk.addEventListener('click', async () => {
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
    }

    const btnCat = document.getElementById('btn-today-cat-alert');
    if (btnCat) btnCat.addEventListener('click', openCatAlertModal);
    const btnGoInc = document.getElementById('btn-goto-incidents');
    if (btnGoInc) btnGoInc.addEventListener('click', () => switchView('home'));
  }

  function renderTaskRow(task, dateKey, bucket) {
    const rec = bucket[task.id];
    const done = !!(rec && rec.done);
    const owner = getUser(task.assignee);
    const title = window.APP_LANG === 'en' ? task.titleEn : task.titleEs;
    return `
      <div class="task-item ${done ? 'done' : ''} ${task.delegated ? 'delegated' : ''}">
        <button type="button" class="task-check" data-check-task="${esc(task.id)}" data-check-date="${dateKey}" aria-label="Completar tarea">
          ${done ? '✓' : ''}
        </button>
        <div class="task-body">
          <div class="task-title-row">
            <span class="task-title">${task.icon || '•'} ${esc(title)}</span>
          </div>
          <div class="task-meta">
            <span class="tag-pill">${owner ? `${owner.avatar} ${esc(owner.name)}` : esc(task.assignee)}</span>
            <span class="tag-pill rule">${window.t('rulePrefix')} #${task.ruleNum}</span>
            ${task.delegated ? `<span class="tag-pill relevo">✈️ ${window.t('delegatedTag')}</span>` : ''}
            <span>${esc(task.sector)}</span>
          </div>
        </div>
        <span class="pts-badge tabular">+${task.points} pts</span>
      </div>
    `;
  }

  function bindTaskCheckboxes(container, dateKey) {
    container.querySelectorAll('[data-check-task]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const taskId = btn.dataset.checkTask;
        const dk = btn.dataset.checkDate || dateKey;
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
          burstConfetti();
          showToast(`✨ +${task.points} ${window.t('pointsEarned')}!`);
        }
        await persist(true);
        renderApp();
      });
    });
  }

  /* ---------- VIEW 2: CALENDARIO, LAVADO Y 20 REGLAS ---------- */
  function renderCalendarView(container) {
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const weekDates = window.CASA_DATA.getWeekDates(selectedDate);
    const daysShort = window.t('daysShort');
    const daysFull = window.t('daysFull');
    const tasks = window.CASA_DATA.getTasksForDate(state, selectedDate);
    const bucket = state.completions[selectedDate] || {};
    const todayDow = new Date().getDay();

    // Construir tabla oficial de lavado Lun(1)..Dom(0)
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
          note = window.APP_LANG === 'es' ? 'Libre por turno' : 'Open (work shift)';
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
              <button type="button" id="cal-prev-wk" class="btn-secondary">◀</button>
              <button type="button" id="cal-today" class="btn-secondary">${window.t('navToday')}</button>
              <button type="button" id="cal-next-wk" class="btn-secondary">▶</button>
            </div>
          </div>

          <div class="week-strip">
            ${weekDates.map((dk) => {
              const dt = window.CASA_DATA.parseDateKey(dk);
              return `
                <button type="button" class="day-btn ${dk === selectedDate ? 'active' : ''} ${dk === todayKey ? 'today-ring' : ''}" data-cal-date="${dk}">
                  <span class="d-name">${daysShort[dt.getDay()]}</span>
                  <span class="d-num tabular">${dt.getDate()}</span>
                  <span class="d-dot"></span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="task-list">
            ${tasks.map((task) => renderTaskRow(task, selectedDate, bucket)).join('')}
          </div>
        </section>

        <section class="card span-12">
          <div class="section-head">
            <div>
              <h3 class="section-title">🧺 ${window.t('laundryTitle')}</h3>
              <p class="section-sub">${window.t('laundrySub')}</p>
            </div>
          </div>
          <div class="laundry-grid">${laundryCards}</div>
        </section>

        <section class="card span-12">
          <div class="section-head">
            <h3 class="section-title">📜 ${window.t('rules20Title')}</h3>
          </div>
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
      btn.addEventListener('click', () => {
        selectedDate = btn.dataset.calDate;
        renderCalendarView(container);
      });
    });
    document.getElementById('cal-prev-wk').addEventListener('click', () => {
      selectedDate = window.CASA_DATA.addDays(selectedDate, -7);
      renderCalendarView(container);
    });
    document.getElementById('cal-next-wk').addEventListener('click', () => {
      selectedDate = window.CASA_DATA.addDays(selectedDate, 7);
      renderCalendarView(container);
    });
    document.getElementById('cal-today').addEventListener('click', () => {
      selectedDate = todayKey;
      renderCalendarView(container);
    });

    bindTaskCheckboxes(container, selectedDate);
  }

  /* ---------- VIEW 3: RANKING Y GRÁFICOS ---------- */
  function renderRankingView(container) {
    const todayKey = window.CASA_DATA.toDateKey(new Date());
    const stats = window.CASA_DATA.computeStats(state, todayKey);
    const ranked = stats.ranked;
    const top3 = [ranked[1], ranked[0], ranked[2]].filter(Boolean); // Silver, Gold, Bronze order

    container.innerHTML = `
      <div class="bento-grid">
        <section class="card span-5">
          <h2 class="section-title">🏆 ${window.t('weeklyPodium')}</h2>
          <p class="section-sub">${stats.weekDates[0]} → ${stats.weekDates[6]}</p>
          <div class="podium-grid">
            ${top3.map((st) => {
              const isFirst = st.rank === 1;
              const medal = st.rank === 1 ? '🥇' : st.rank === 2 ? '🥈' : '🥉';
              return `
                <div class="podium-slot ${isFirst ? 'first' : ''}">
                  <span class="podium-medal">${medal}</span>
                  <span class="avatar-sm" style="background:${st.user.color};margin:0 auto 6px;">${st.user.avatar}</span>
                  <span class="podium-name">${esc(st.user.name)}</span>
                  <span class="podium-pts tabular">${st.weekPoints} pts</span>
                  <span class="podium-pct">${st.weekPct}% · 🔥${st.streak}d</span>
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
                  <th>${window.t('badgesTitle')}</th>
                </tr>
              </thead>
              <tbody>
                ${ranked.map((st) => `
                  <tr>
                    <td class="tabular"><strong>#${st.rank}</strong></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        <span class="avatar-xs" style="background:${st.user.color}">${st.user.avatar}</span>
                        <strong>${esc(st.user.name)}</strong>
                      </div>
                    </td>
                    <td class="tabular">${st.weekDone}</td>
                    <td class="tabular">${st.weekPendingTasks.length}</td>
                    <td class="tabular"><strong>${st.weekPoints}</strong></td>
                    <td class="tabular"><span class="tag-pill" style="background:var(--ok-soft);color:var(--ok)">${st.weekPct}%</span></td>
                    <td class="tabular">${st.monthPct}%</td>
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
      </div>
    `;

    setTimeout(() => window.CASA_CHARTS.renderRankingCharts(stats), 20);
  }

  /* ---------- VIEW 4: HOGAR, COMPRAS E INCIDENCIAS (#4, #18, #20) ---------- */
  function renderHomeHubView(container) {
    const cats = window.t('catOptions');
    const user = getUser(currentUserId);

    container.innerHTML = `
      <div class="bento-grid">
        <!-- Lista de Compras (#4) -->
        <section class="card span-6">
          <h2 class="section-title">🛒 ${window.t('shoppingTitle')}</h2>
          <p class="section-sub" style="margin-bottom:14px;">${window.t('shoppingSub')}</p>

          <form id="shopping-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            <input id="shop-text" class="input-field" placeholder="${esc(window.t('addShoppingPlaceholder'))}" required />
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
              return `
                <div class="task-item ${isBought ? 'done' : ''}">
                  <button type="button" class="task-check" data-toggle-shop="${it.id}">${isBought ? '✓' : ''}</button>
                  <div class="task-body">
                    <div class="task-title">${esc(it.text)}</div>
                    <div class="task-meta">
                      <span class="tag-pill">${esc(it.category)}</span>
                      <span>${adder ? adder.name : ''}</span>
                    </div>
                  </div>
                  <button type="button" class="btn-ghost-sm" data-del-shop="${it.id}" title="Eliminar">✕</button>
                </div>
              `;
            }).join('') : `<div class="empty-state">${window.APP_LANG === 'es' ? 'Sin faltantes anotados.' : 'No items on list.'}</div>`}
          </div>
        </section>

        <!-- Incidencias, Alertas Gatos y Avisos (#18, #20) -->
        <section class="card span-6">
          <div class="section-head">
            <div>
              <h2 class="section-title">🚨 ${window.t('incidentsTitle')}</h2>
            </div>
            <button type="button" id="hub-cat-alert-btn" class="btn-danger">🐱 + ${window.t('catAlertShort')}</button>
          </div>

          <form id="notice-form" style="display:flex;gap:8px;margin-bottom:16px;">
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

    document.getElementById('shopping-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = document.getElementById('shop-text').value.trim();
      const category = document.getElementById('shop-cat').value;
      if (!text) return;
      state.shopping.unshift({
        id: 'sh-' + Date.now(),
        text,
        category,
        addedBy: user.id,
        status: 'pendiente',
        createdAt: window.CASA_DATA.toDateKey(new Date())
      });
      await persist(false);
      renderHomeHubView(container);
    });

    container.querySelectorAll('[data-toggle-shop]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const it = state.shopping.find((x) => x.id === btn.dataset.toggleShop);
        if (!it) return;
        it.status = it.status === 'comprado' ? 'pendiente' : 'comprado';
        await persist(true);
        renderHomeHubView(container);
      });
    });

    container.querySelectorAll('[data-del-shop]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.shopping = state.shopping.filter((x) => x.id !== btn.dataset.delShop);
        await persist(true);
        renderHomeHubView(container);
      });
    });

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
      renderHomeHubView(container);
    });

    container.querySelectorAll('[data-resolve-inc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const inc = state.incidents.find((x) => x.id === btn.dataset.resolveInc);
        if (!inc) return;
        inc.resolved = true;
        inc.resolvedAt = new Date().toISOString();
        const todayKey = window.CASA_DATA.toDateKey(new Date());
        if (inc.type === 'orina_gato') {
          state.completions[todayKey] = state.completions[todayKey] || {};
          state.completions[todayKey][`bonus_cat_incident_${inc.id}`] = {
            done: true,
            taskId: `bonus_cat_incident_${inc.id}`,
            title: `Lavado inmediato incidente gato (${inc.sector})`,
            titleEn: `Immediate cat incident wash (${inc.sector})`,
            completedBy: 'carolina',
            points: state.points.cat_incident || 30,
            weekKey: window.CASA_DATA.getWeekStartKey(todayKey),
            completedAt: new Date().toISOString()
          };
          burstConfetti();
          showToast(`🐱 Heroína del Catio: +${state.points.cat_incident || 30} pts para Carolina!`);
        }
        await persist(true);
        renderApp();
      });
    });
  }

  /* ---------- VIEW 5: REPORTE SEMANAL WHATSAPP (FASE C) ---------- */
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
                      <span class="avatar-sm" style="background:${u.color}">${u.avatar}</span>
                      <div>
                        <strong>${esc(u.name)}</strong>
                        <small style="display:block;color:var(--ink-soft);font-size:12px;">#${st.rank} · ${st.weekPoints} pts · ${st.weekPct}%</small>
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

        <!-- Automatización con /schedule -->
        <section class="card span-12">
          <h3 class="section-title" style="margin-bottom:6px;">⏰ ${window.t('waScheduleTitle')}</h3>
          <p class="section-sub" style="margin-bottom:12px;">${window.t('waScheduleSub')}</p>
          <div class="code-block" id="schedule-prompt-box">${esc(window.CASA_WA.getSchedulePrompt())}</div>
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
        if (u && inp) {
          u.phone = inp.value.trim();
          await persist(false);
          renderWhatsAppView(container);
        }
      });
    });

    container.querySelectorAll('[data-copy-wa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.copyWa;
        const u = getUser(uid);
        const msg = window.CASA_WA.formatMemberReport(state, stats, uid, waLangOverrides[uid] || u.lang || 'es');
        copyText(msg);
      });
    });
  }

  /* ---------- VIEW 6: PANEL ADMIN (Helmut Super-Admin + Carolina & Josefa Admins) ---------- */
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
        <!-- Modos Maestros -->
        <section class="card span-6">
          <h2 class="section-title" style="margin-bottom:12px;">🎛️ ${window.t('masterModesTitle')}</h2>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="switch-row">
              <div>
                <strong>✈️ ${window.t('toggleShiftTitle')}</strong>
                <small>${window.t('toggleShiftDesc')}</small>
              </div>
              <label class="switch"><input type="checkbox" id="adm-shift" ${state.config.helmutEnTurno ? 'checked' : ''} /><span class="slider"></span></label>
            </div>

            <div class="switch-row">
              <div>
                <strong>🎓 ${window.t('toggleMabelTitle')}</strong>
                <small>${window.t('toggleMabelDesc')}</small>
              </div>
              <label class="switch"><input type="checkbox" id="adm-mabel" ${state.config.mabelActiva ? 'checked' : ''} /><span class="slider"></span></label>
            </div>

            <div class="switch-row">
              <div>
                <strong>☀️ ${window.t('toggleVacationTitle')}</strong>
                <small>${window.t('toggleVacationDesc')}</small>
              </div>
              <label class="switch"><input type="checkbox" id="adm-vac" ${state.config.modoVacaciones ? 'checked' : ''} /><span class="slider"></span></label>
            </div>
          </div>

          <h3 style="font-size:14px;margin:16px 0 8px;color:var(--brand);">✈️ ${window.t('shiftDelegatesTitle')}</h3>
          <div class="form-row cols-3">
            ${delegateSelect('dogs_food', '🐕 Matte & Kal-El')}
            ${delegateSelect('trash', window.APP_LANG === 'en' ? '🗑️ Trash' : '🗑️ Basura')}
            ${delegateSelect('dogs_yard', window.APP_LANG === 'en' ? '🌱 Dog Yard' : '🌱 Patio perros')}
          </div>
        </section>

        <!-- Sincronización Google Sheets -->
        <section class="card span-6">
          <h2 class="section-title" style="margin-bottom:8px;">☁️ ${window.t('syncConfigTitle')}</h2>
          <p class="section-sub" style="margin-bottom:12px;">
            ${window.APP_LANG === 'es'
              ? 'Pega la URL /exec de tu Google Apps Script (backend/Code.gs) para sincronizar todos los teléfonos gratis.'
              : 'Paste your Google Apps Script /exec Web App URL to sync all phones for free.'}
          </p>
          <input id="adm-api-url" class="input-field" value="${esc(apiUrl)}" placeholder="https://script.google.com/macros/s/.../exec" style="margin-bottom:10px;" />
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
            <button type="button" id="adm-save-sync" class="btn-primary">🔗 ${window.t('syncSaveBtn')}</button>
            <button type="button" id="adm-copy-magic" class="btn-secondary">✨ ${window.t('copyMagicLinkBtn')}</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:12px;border-top:1px solid var(--border);">
            <button type="button" id="adm-export-json" class="btn-secondary">⬇️ ${window.t('exportJsonBtn')}</button>
            ${superFlag ? `<button type="button" id="adm-reset-clean" class="btn-danger">🧹 ${window.t('resetDemoBtn')}</button>` : ''}
          </div>
        </section>

        <!-- Días de Lavado (#19) -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:12px;">🧺 ${window.t('laundryEditorTitle')}</h3>
          <div class="form-row cols-2">
            ${state.users.map((u) => `
              <div>
                <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;">${u.avatar} ${esc(u.name)}</label>
                <select class="select-field" data-laundry-user="${u.id}">
                  ${[1, 2, 3, 4, 5, 6, 0].map((d) => `<option value="${d}" ${Number(u.laundryDay) === d ? 'selected' : ''}>${daysFull[d]}</option>`).join('')}
                </select>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Puntajes -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:12px;">🎯 ${window.t('scoresEditorTitle')}</h3>
          <div class="form-row cols-3">
            ${(window.APP_LANG === 'en' ? [
              ['table_set', '🍽️ Table'],
              ['floor', '🧹 Floors'],
              ['hall_bath', '🚿 Hall Bath'],
              ['catio', '🐱 CATIO Litter'],
              ['dogs_food', '🐕 Dog Food'],
              ['dogs_yard', '🌱 Dog Yard'],
              ['meals', '🍲 Meals'],
              ['workshop', '🧁 Studio 20m²'],
              ['shift_bonus', '✈️ Shift Bonus']
            ] : [
              ['table_set', '🍽️ Mesa'],
              ['floor', '🧹 Piso'],
              ['hall_bath', '🚿 Baño Pasillo'],
              ['catio', '🐱 Areneros CATIO'],
              ['dogs_food', '🐕 Comida Perros'],
              ['dogs_yard', '🌱 Patio Perros'],
              ['meals', '🍲 Comidas'],
              ['workshop', '🧁 Taller 20m²'],
              ['shift_bonus', '✈️ Bonus Turno']
            ]).map(([k, lbl]) => `
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">${lbl}</label>
                <input type="number" class="input-field" min="5" max="100" step="5" data-pts-key="${k}" value="${state.points[k] || 15}" />
              </div>
            `).join('')}
          </div>
          <button type="button" id="adm-save-pts" class="btn-primary" style="margin-top:12px;">💾 ${window.APP_LANG === 'es' ? 'Guardar puntajes' : 'Save points'}</button>
        </section>

        <!-- Agregar Regla / Tarea Extra (#20) -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:12px;">⭐ ${window.t('customRuleTitle')}</h3>
          <form id="custom-task-form" style="display:flex;flex-direction:column;gap:10px;">
            <input id="ct-title" class="input-field" placeholder="${window.APP_LANG === 'es' ? 'Ej: Regar plantas terraza / Revisar bodega' : 'e.g., Water patio plants'}" required />
            <div class="form-row cols-3">
              <select id="ct-assignee" class="select-field">
                ${activeUsers.map((u) => `<option value="${u.id}">${u.avatar} ${esc(u.name)}</option>`).join('')}
              </select>
              <select id="ct-freq" class="select-field">
                <option value="daily">${window.APP_LANG === 'es' ? 'Diaria' : 'Daily'}</option>
                <option value="weekly">${window.APP_LANG === 'es' ? 'Semanal (Sáb)' : 'Weekly (Sat)'}</option>
              </select>
              <input id="ct-pts" type="number" class="input-field" value="15" min="5" max="50" step="5" />
            </div>
            <button type="submit" class="btn-primary">+ ${window.t('addBtn')}</button>
          </form>
          ${(state.customTasks || []).length ? `
            <div class="task-list" style="margin-top:12px;">
              ${state.customTasks.map((ct) => `
                <div class="task-item">
                  <div class="task-body"><strong>${esc(ct.titleEs)}</strong><div class="task-meta">${esc(getUser(ct.assignee)?.name || ct.assignee)} · +${ct.points} pts</div></div>
                  <button type="button" class="btn-ghost-sm" data-del-ct="${ct.id}">✕</button>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </section>

        <!-- Usuarios y PINs -->
        <section class="card span-6">
          <h3 class="section-title" style="margin-bottom:10px;">👥 ${window.t('usersEditorTitle')}</h3>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.users.map((u) => `
              <div style="display:grid;grid-template-columns:1fr 110px 76px 64px;gap:6px;align-items:center;">
                <strong style="font-size:13px;">${u.avatar} ${esc(u.name)} <small style="color:var(--ink-muted)">(${roleLabel(u.role)})</small></strong>
                <input class="input-field" style="padding:6px 8px;font-size:12px;" data-uphone="${u.id}" value="${esc(u.phone)}" placeholder="+569..." />
                <select class="select-field" style="padding:6px;font-size:12px;" data-ulang="${u.id}">
                  <option value="es" ${u.lang === 'es' ? 'selected' : ''}>ES</option>
                  <option value="en" ${u.lang === 'en' ? 'selected' : ''}>EN</option>
                </select>
                <input class="input-field" style="padding:6px 8px;font-size:12px;text-align:center;" maxlength="4" data-upin="${u.id}" value="${esc(u.pin)}" ${superFlag ? '' : 'disabled'} title="PIN" />
              </div>
            `).join('')}
          </div>
          <button type="button" id="adm-save-users" class="btn-primary" style="margin-top:12px;">💾 ${window.APP_LANG === 'es' ? 'Guardar integrantes' : 'Save members'}</button>
        </section>
      </div>
    `;

    // Master switches
    document.getElementById('adm-shift').addEventListener('change', async (e) => {
      state.config.helmutEnTurno = e.target.checked;
      await persist(false);
      renderApp();
    });
    document.getElementById('adm-mabel').addEventListener('change', async (e) => {
      state.config.mabelActiva = e.target.checked;
      const mabel = getUser('mabel');
      if (mabel) mabel.active = e.target.checked;
      await persist(false);
      renderApp();
    });
    document.getElementById('adm-vac').addEventListener('change', async (e) => {
      state.config.modoVacaciones = e.target.checked;
      await persist(false);
      renderApp();
    });

    // Delegates
    container.querySelectorAll('[data-delegate]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        state.config.shiftDelegates[sel.dataset.delegate] = sel.value;
        await persist(false);
      });
    });

    // Laundry days
    container.querySelectorAll('[data-laundry-user]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const u = getUser(sel.dataset.laundryUser);
        if (u) {
          u.laundryDay = Number(sel.value);
          await persist(false);
          renderTopAndStrip();
        }
      });
    });

    // Points
    document.getElementById('adm-save-pts').addEventListener('click', async () => {
      container.querySelectorAll('[data-pts-key]').forEach((inp) => {
        state.points[inp.dataset.ptsKey] = Number(inp.value) || 15;
      });
      state.points.table_clear = state.points.table_set;
      await persist(false);
    });

    // Custom tasks
    document.getElementById('custom-task-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const titleEs = document.getElementById('ct-title').value.trim();
      if (!titleEs) return;
      state.customTasks.push({
        id: 'ct-' + Date.now(),
        titleEs,
        titleEn: titleEs,
        assignee: document.getElementById('ct-assignee').value,
        frequency: document.getElementById('ct-freq').value,
        dayOfWeek: 6,
        points: Number(document.getElementById('ct-pts').value) || 15,
        sector: 'Extras',
        active: true
      });
      await persist(false);
      renderAdminView(container);
    });

    container.querySelectorAll('[data-del-ct]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.customTasks = state.customTasks.filter((x) => x.id !== btn.dataset.delCt);
        await persist(false);
        renderAdminView(container);
      });
    });

    // Users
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

    // Sync config
    document.getElementById('adm-save-sync').addEventListener('click', async () => {
      const url = document.getElementById('adm-api-url').value.trim();
      state.config.sheetApiUrl = url;
      window.CASA_SYNC.saveApiUrl(url);
      if (!url) {
        await persist(false);
        return;
      }
      const ok = await window.CASA_SYNC.testConnection(url);
      if (ok) {
        await persist(true);
        showToast('✅ Google Sheets conectado en vivo!');
      } else {
        showToast('⚠️ No se pudo conectar. Verifica que el Web App esté publicado como "Cualquier persona".');
      }
    });

    document.getElementById('adm-copy-magic').addEventListener('click', () => {
      const url = document.getElementById('adm-api-url').value.trim();
      copyText(window.CASA_SYNC.buildMagicLink(url));
    });

    document.getElementById('adm-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `casa-ritter-respaldo-${window.CASA_DATA.toDateKey(new Date())}.json`;
      a.click();
    });

    const resetBtn = document.getElementById('adm-reset-clean');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        if (!confirm(window.APP_LANG === 'es' ? '¿Limpiar historial demo y comenzar desde cero hoy?' : 'Clear demo history and start clean today?')) return;
        const keepConfig = { ...state.config };
        const keepUsers = state.users.map((u) => ({ ...u }));
        state = window.CASA_DATA.createDefaultState(false);
        state.config = keepConfig;
        state.users = keepUsers;
        await persist(false);
        renderApp();
      });
    }
  }

  /* ---------- Modal Alerta Orina de Gatos (#18) ---------- */
  function openCatAlertModal() {
    const backdrop = document.getElementById('modal-backdrop');
    const card = document.getElementById('modal-card');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 class="section-title">🐱🚨 ${window.APP_LANG === 'es' ? 'Reportar Incidente de Gatos (#18)' : 'Report Cat Incident (#18)'}</h3>
        <button type="button" id="modal-close" class="btn-ghost-sm">✕</button>
      </div>
      <p class="section-sub" style="margin-bottom:14px;">
        ${window.APP_LANG === 'es'
          ? 'Registra dónde ocurrió (ej. cortina living, sillón, cojín). Carolina recibirá la alerta inmediata y sumará +30 pts al lavarlo.'
          : 'Note where it happened (e.g. living curtain, sofa). Carolina gets alerted right away and earns +30 pts upon washing.'}
      </p>
      <form id="cat-alert-form" style="display:flex;flex-direction:column;gap:10px;">
        <select id="cat-sector" class="select-field">
          <option value="Living (cortinas/sillón)">Living (cortinas / sillón)</option>
          <option value="Pasillo / Entrada">Pasillo / Entrada</option>
          <option value="Comedor / Cocina">Comedor / Cocina</option>
          <option value="Dormitorio">Dormitorio</option>
          <option value="Otro textil">Otro textil</option>
        </select>
        <input id="cat-detail" class="input-field" placeholder="${window.APP_LANG === 'es' ? 'Detalle breve (ej. cortina ventana derecha)' : 'Short detail (e.g. right window curtain)'}" required />
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px;">
          <button type="button" id="cat-cancel" class="btn-secondary">${window.APP_LANG === 'es' ? 'Cancelar' : 'Cancel'}</button>
          <button type="submit" class="btn-danger">🚨 ${window.APP_LANG === 'es' ? 'Enviar Alerta a Carolina' : 'Alert Carolina'}</button>
        </div>
      </form>
    `;
    backdrop.classList.remove('hidden');

    const close = () => backdrop.classList.add('hidden');
    document.getElementById('modal-close').addEventListener('click', close);
    document.getElementById('cat-cancel').addEventListener('click', close);
    document.getElementById('cat-alert-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const sector = document.getElementById('cat-sector').value;
      const detail = document.getElementById('cat-detail').value.trim();
      state.incidents.push({
        id: 'cat-' + Date.now(),
        type: 'orina_gato',
        title: `Orina de gato: ${detail}`,
        sector,
        reportedBy: currentUserId || 'familia',
        resolved: false,
        points: state.points.cat_incident || 30,
        createdAt: new Date().toISOString()
      });
      close();
      await persist(true);
      showToast('🐱🚨 Alerta registrada para Carolina (+30 pts al resolver)');
      renderApp();
    });
  }

  /* ---------- Global Bindings & Boot ---------- */
  function bindGlobalEvents() {
    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.APP_LANG = btn.dataset.lang;
        localStorage.setItem('casa_ritter_lang', window.APP_LANG);
        localStorage.setItem('casa_ritter_lang_manual', '1');
        if (currentUserId) renderApp();
        else renderLogin();
      });
    });

    document.getElementById('pin-submit').addEventListener('click', tryLogin);
    document.getElementById('pin-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') tryLogin();
    });
    document.getElementById('pin-cancel').addEventListener('click', () => {
      pendingLoginUser = null;
      document.getElementById('pin-panel').classList.add('hidden');
    });

    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    const switchFn = () => {
      currentUserId = null;
      sessionStorage.removeItem('casa_ritter_uid');
      renderLogin();
    };
    document.getElementById('sidebar-switch-user').addEventListener('click', switchFn);
    document.getElementById('mobile-user-btn').addEventListener('click', switchFn);
    document.getElementById('btn-cat-alert-quick').addEventListener('click', openCatAlertModal);

    document.getElementById('btn-sync-now').addEventListener('click', async () => {
      const remote = await window.CASA_SYNC.pullRemote(state);
      if (remote) {
        state = remote;
        if (currentUserId) renderApp();
        showToast('🔄 ' + (window.APP_LANG === 'es' ? 'Sincronizado con Google Sheets' : 'Synced with Google Sheets'));
      } else if (!window.CASA_SYNC.getApiUrl(state)) {
        showToast(window.APP_LANG === 'es' ? 'Modo local activo. Configura Google Sheets en Admin.' : 'Local mode active. Set Google Sheets URL in Admin.');
      }
    });

    window.CASA_SYNC.onStatusChange(updateSyncBadges);

    // Auto-sync cada 25 segundos si hay URL de Google Sheets configurada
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
