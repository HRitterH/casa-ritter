/**
 * Motor de Datos v2 — Casa Ritter (20 Reglas + Mascotas + Delegación con Aceptación + Tickets + Sugerencias + Fotos)
 */
(function () {
  const OFFICIAL_RULES_20 = [
    { num: 1, es: 'Calendario general de aseo por sectores con check semanal/diario.', en: 'General cleaning schedule by area with daily/weekly check-off.' },
    { num: 2, es: 'Mesa diaria: rotar quién pone la mesa y quién retira y ordena.', en: 'Daily table: rotate who sets the table and who clears & tidies up.' },
    { num: 3, es: 'Preparación de comidas diarias a cargo de Carolina (chef del hogar).', en: 'Daily meal preparation by Carolina (home chef).' },
    { num: 4, es: 'Compras: cualquiera propone faltantes; solo Admins aprueban para pasar a comprar.', en: 'Shopping: anyone suggests items; only Admins approve them to buy.' },
    { num: 5, es: 'Aseo del piso de la casa cada 2 días (rotativo entre integrantes).', en: 'Floor cleaning every 2 days (rotated among household members).' },
    { num: 6, es: 'Modo Vacaciones Ene–Mar (Namon/Maxi flexibles); marzo horario escolar + Mabel.', en: 'Summer Break Jan–Mar (flexible Namon/Maxi); March school/uni + Mabel.' },
    { num: 7, es: 'Sacar la basura: Helmut (delegable automáticamente en modo "Helmut en Turno").', en: 'Take out trash: Helmut (auto-delegated in "Helmut on Shift" mode).' },
    { num: 8, es: 'Habitaciones: cada ocupante ordena la suya; Helmut y Carolina comparten dormitorio (dejar ropa ordenada).', en: 'Bedrooms: each tidies their own; Helmut & Carolina share master bedroom (keep clothes tidy).' },
    { num: 9, es: 'Aseo Baño de Pasillo semanal: exclusivo Josefa y Maxi (+ Mabel desde marzo).', en: 'Weekly Hallway Bathroom cleaning: Josefa & Maxi (+ Mabel from March).' },
    { num: 10, es: 'Living: cuidado compartido + 1 responsable diario de revisión y orden al cierre.', en: 'Living room: shared care + 1 daily assigned lead for evening tidy-up.' },
    { num: 11, es: 'Control remoto de la TV debe quedar en la mesa de centro todos los días.', en: 'TV remote must stay on the coffee table every single day.' },
    { num: 12, es: 'Cerrar todas las ventanas al atardecer para evitar mosquitos.', en: 'Close all windows at sunset to keep mosquitoes out.' },
    { num: 13, es: 'Perros Matte y Kal-El: comida Mañana/Mediodía/Tarde (1 a 1) y paseos diarios (delegable en Turno).', en: 'Dogs Matte & Kal-El: Morning/Noon/Evening meals (one by one) & daily walks (delegated on Shift).' },
    { num: 14, es: 'Taller Cocina 20 m² (Dulcería Caroliz): carga extra reconocida de Carolina.', en: '20 m² Kitchen Studio (Dulcería Caroliz): recognized extra workload for Carolina.' },
    { num: 15, es: 'Limpieza patio (desechos de perros) cada 2 días: Helmut (delegable en Turno).', en: 'Yard dog cleanup every 2 days: Helmut (delegated on Shift).' },
    { num: 16, es: 'Limpieza de veredas (barrer / maleza) semanal: Helmut.', en: 'Weekly sidewalk sweeping & weeds: Helmut.' },
    { num: 17, es: '3 Areneros (2 CATIO + 1 Interior) día por medio por separado (Josefa ↔ Carolina) + nota auto-compras.', en: '3 Litter Boxes (2 CATIO + 1 Indoor) separately every other day (Josefa ↔ Carolina) + auto-shopping note.' },
    { num: 18, es: 'Incidentes de orina de gatos: reporte rápido → Carolina lava (+30 pts).', en: 'Cat urine incidents: quick alert → Carolina washes immediately (+30 pts).' },
    { num: 19, es: 'Lavado de ropa: 1 día fijo semanal por usuario + día libre/comodín.', en: 'Laundry: 1 fixed weekday per person + wildcard day for linens/emergencies.' },
    { num: 20, es: 'Extras, premios por 100% semanal (Tickets), sugerencias y delegaciones con aceptación.', en: 'Extras, 100% weekly Ticket rewards, suggestions & accepted delegations.' }
  ];

  const DEFAULT_POINTS = {
    table_set: 15,
    table_clear: 15,
    meals: 30,
    floor: 25,
    trash: 15,
    room: 5,
    hall_bath: 25,
    living: 15,
    tv_remote: 5,
    windows: 5,
    dogs_food: 5,
    dogs_walk: 15,
    cats_food: 5,
    workshop: 30,
    dogs_yard: 25,
    sidewalk: 30,
    catio: 10,
    cat_incident: 30,
    laundry: 15,
    shopping_run: 25,
    shift_bonus: 15
  };

  const DEFAULT_REWARD_CATALOG = [
    { id: 'rw-park', icon: '🌳', titleEs: 'Pase al parque / salida especial', titleEn: 'Park outing / special trip', cost: 1, active: true },
    { id: 'rw-icecream', icon: '🍦', titleEs: 'Regaloneo de helado artesanal', titleEn: 'Artisan ice cream treat', cost: 1, active: true },
    { id: 'rw-cinema', icon: '🎬', titleEs: 'Salida al cine', titleEn: 'Movie theater outing', cost: 1, active: true },
    { id: 'rw-meal', icon: '🍽️', titleEs: 'Comida rica favorita a elección', titleEn: 'Favorite delicious meal of choice', cost: 1, active: true },
    { id: 'rw-cafe', icon: '🧁', titleEs: 'Postre o café especial de regaloneo', titleEn: 'Special dessert or coffee treat', cost: 1, active: true }
  ];

  function toDateKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(dateKey, delta) {
    const d = parseDateKey(dateKey);
    d.setDate(d.getDate() + delta);
    return toDateKey(d);
  }

  function dayNumberEpoch(dateKey) {
    const d = parseDateKey(dateKey);
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  function getWeekStartKey(dateKey) {
    const d = parseDateKey(dateKey);
    const dow = d.getDay();
    const diff = dow === 0 ? -6 : 1 - dow;
    d.setDate(d.getDate() + diff);
    return toDateKey(d);
  }

  function getWeekDates(refDateKey) {
    const start = getWeekStartKey(refDateKey);
    const arr = [];
    for (let i = 0; i < 7; i++) arr.push(addDays(start, i));
    return arr;
  }

  function migrateState(st) {
    if (!st) return createDefaultState(true);
    st.version = '2.0.0';
    st.points = { ...DEFAULT_POINTS, ...(st.points || {}) };
    st.config = st.config || {};
    if (st.config.marchaBlancaActiva === undefined) st.config.marchaBlancaActiva = true;
    st.config.shiftDelegates = {
      dogs_food: 'maxi',
      dogs_walk: 'maxi',
      trash: 'namon',
      dogs_yard: 'josefa',
      ...(st.config.shiftDelegates || {})
    };
    st.users = (st.users || []).map((u) => ({
      photo: '',
      tickets: u.tickets != null ? Number(u.tickets) : 0,
      claimedWeeks: Array.isArray(u.claimedWeeks) ? u.claimedWeeks : [],
      ...u
    }));
    st.delegations = Array.isArray(st.delegations) ? st.delegations : [];
    st.rewardsCatalog = Array.isArray(st.rewardsCatalog) && st.rewardsCatalog.length
      ? st.rewardsCatalog
      : DEFAULT_REWARD_CATALOG.map((r) => ({ ...r }));
    st.redemptions = Array.isArray(st.redemptions) ? st.redemptions : [];
    st.suggestions = Array.isArray(st.suggestions) ? st.suggestions : [];
    st.petNotes = Array.isArray(st.petNotes) ? st.petNotes : [];
    st.betaFeedback = Array.isArray(st.betaFeedback) ? st.betaFeedback : [];
    st.shopping = (st.shopping || []).map((it) => ({
      ...it,
      status: it.status === 'pendiente' ? 'propuesto' : (it.status === 'seleccionado' ? 'aprobado' : it.status)
    }));
    return st;
  }

  function createDefaultState(seedDemo) {
    const today = toDateKey(new Date());
    const state = {
      version: '2.0.0',
      updatedAt: new Date().toISOString(),
      config: {
        helmutEnTurno: false,
        mabelActiva: false,
        modoVacaciones: true,
        marchaBlancaActiva: true,
        sheetApiUrl: '',
        trashDays: [1, 3, 5],
        bathDay: 6,
        sidewalkDay: 6,
        shiftDelegates: {
          dogs_food: 'maxi',
          dogs_walk: 'maxi',
          trash: 'namon',
          dogs_yard: 'josefa'
        }
      },
      points: { ...DEFAULT_POINTS },
      users: [
        {
          id: 'helmut',
          name: 'Helmut',
          fullName: 'Helmut Ritter',
          role: 'superadmin',
          pin: '1234',
          active: true,
          laundryDay: 5,
          lang: 'es',
          phone: '',
          avatar: '🧭',
          photo: '',
          tickets: 1,
          claimedWeeks: [],
          color: '#154739',
          roomEs: 'Dormitorio Principal (compartido)',
          roomEn: 'Master Bedroom (shared)',
          noteEs: 'Papá · Super-Admin · Trabaja por turnos',
          noteEn: 'Dad · Super-Admin · Shift schedule'
        },
        {
          id: 'carolina',
          name: 'Carolina',
          fullName: 'Carolina Lizondo',
          role: 'admin',
          pin: '2222',
          active: true,
          laundryDay: 1,
          lang: 'es',
          phone: '',
          avatar: '🧁',
          photo: '',
          tickets: 1,
          claimedWeeks: [],
          color: '#B85C38',
          roomEs: 'Dormitorio Principal + Taller 20 m²',
          roomEn: 'Master Bedroom + 20 m² Studio',
          noteEs: 'Mamá · Chef del hogar + Dulcería Caroliz',
          noteEn: 'Mom · Home Chef + Dulcería Caroliz'
        },
        {
          id: 'josefa',
          name: 'Josefa',
          fullName: 'Josefa Ritter',
          role: 'admin',
          pin: '3333',
          active: true,
          laundryDay: 2,
          lang: 'es',
          phone: '',
          avatar: '🌿',
          photo: '',
          tickets: 0,
          claimedWeeks: [],
          color: '#2A6F68',
          roomEs: 'Dormitorio 2 (Baño de Pasillo)',
          roomEn: 'Bedroom 2 (Hallway Bathroom)',
          noteEs: 'Hija · Admin · Universitaria Concepción',
          noteEn: 'Daughter · Admin · University Student'
        },
        {
          id: 'namon',
          name: 'Namon',
          fullName: 'Namon (YFU)',
          role: 'member',
          pin: '4444',
          active: true,
          laundryDay: 3,
          lang: 'en',
          phone: '',
          avatar: '🐘',
          photo: '',
          tickets: 0,
          claimedWeeks: [],
          color: '#3A6EA5',
          roomEs: 'Dormitorio Independiente (baño propio)',
          roomEn: 'Independent Bedroom (private bath)',
          noteEs: 'Intercambio Tailandia · YFU',
          noteEn: 'Exchange Student (Thailand · YFU)'
        },
        {
          id: 'maxi',
          name: 'Maxi',
          fullName: 'Maximiliano (YFU)',
          role: 'member',
          pin: '5555',
          active: true,
          laundryDay: 4,
          lang: 'en',
          phone: '',
          avatar: '⚽',
          photo: '',
          tickets: 0,
          claimedWeeks: [],
          color: '#6C5B7B',
          roomEs: 'Espacio Habilitado (Baño de Pasillo)',
          roomEn: 'Private Space (Hallway Bathroom)',
          noteEs: 'Intercambio Alemania · YFU',
          noteEn: 'Exchange Student (Germany · YFU)'
        },
        {
          id: 'mabel',
          name: 'Mabel',
          fullName: 'Mabel (Marzo)',
          role: 'member',
          pin: '6666',
          active: false,
          laundryDay: 6,
          lang: 'es',
          phone: '',
          avatar: '📚',
          photo: '',
          tickets: 0,
          claimedWeeks: [],
          color: '#8D5B4C',
          roomEs: 'Dormitorio 3 (Baño de Pasillo)',
          roomEn: 'Bedroom 3 (Hallway Bathroom)',
          noteEs: 'Compañera U. de Josefa · Activa 1.ª sem. marzo',
          noteEn: 'Josefa’s uni classmate · Active 1st wk March'
        }
      ],
      customTasks: [],
      completions: {},
      delegations: [], // { id, dateKey, taskId, fromUser, toUser, status: 'pending'|'accepted'|'rejected', note, createdAt }
      rewardsCatalog: DEFAULT_REWARD_CATALOG.map((r) => ({ ...r })),
      redemptions: [], // { id, userId, rewardId, rewardTitle, icon, status: 'solicitado'|'entregado', createdAt }
      suggestions: [
        { id: 'sug-1', authorId: 'josefa', text: 'Poner un canasto de ropa ordenada junto al clóset del pasillo para los días de lavado.', votes: ['carolina', 'helmut'], status: 'en_revision', createdAt: today }
      ],
      petNotes: [],
      betaFeedback: [],
      shopping: [
        { id: 'sh-1', text: 'Arena sanitaria para los 6 gatos (CATIO)', category: 'Mascotas', addedBy: 'josefa', status: 'aprobado', approvedBy: 'carolina', createdAt: today },
        { id: 'sh-2', text: 'Frutas y verduras de la semana (Vega)', category: 'Vega / Verduras', addedBy: 'carolina', status: 'aprobado', approvedBy: 'carolina', createdAt: today },
        { id: 'sh-3', text: 'Alimento Matte (6) y Kal-El (2)', category: 'Mascotas', addedBy: 'maxi', status: 'propuesto', approvedBy: '', createdAt: today }
      ],
      incidents: []
    };

    if (seedDemo !== false) {
      seedInitialHistory(state, today);
    }
    return state;
  }

  /**
   * Busca si una tarea de fecha específica tiene delegación aceptada o pendiente
   */
  function findDelegation(state, dateKey, taskId) {
    const list = (state.delegations || []).filter((d) => d.dateKey === dateKey && d.taskId === taskId);
    const accepted = list.find((d) => d.status === 'accepted');
    if (accepted) return accepted;
    const pending = list.find((d) => d.status === 'pending');
    return pending || null;
  }

  /**
   * Genera las tareas exactas de un día según las 20 reglas, modos activos, mascotas y delegaciones aceptadas
   */
  function getTasksForDate(state, dateKey) {
    const d = parseDateKey(dateKey);
    const dow = d.getDay();
    const dayNum = dayNumberEpoch(dateKey);
    const activeUsers = state.users.filter((u) => u.active);
    const activeIds = activeUsers.map((u) => u.id);
    const pts = state.points;
    const shift = !!state.config.helmutEnTurno;
    const delegates = state.config.shiftDelegates || {};
    const tasks = [];

    // Pool mesa
    const tablePool = activeIds.filter((id) => id !== 'carolina');
    const safePool = tablePool.length >= 2 ? tablePool : activeIds;
    const setIdx = ((dayNum % safePool.length) + safePool.length) % safePool.length;
    const clearIdx = (setIdx + 1) % safePool.length;

    // #2a Poner la mesa
    tasks.push({
      id: 'table_set',
      ruleNum: 2,
      assignee: safePool[setIdx],
      sector: 'Comedor',
      titleEs: 'Poner la mesa (loza, alimentos, servilletas)',
      titleEn: 'Set the table (dishes, food, napkins)',
      points: pts.table_set,
      icon: '🍽️'
    });

    // #2b Retirar la mesa
    tasks.push({
      id: 'table_clear',
      ruleNum: 2,
      assignee: safePool[clearIdx],
      sector: 'Comedor',
      titleEs: 'Retirar la mesa y ordenar de regreso',
      titleEn: 'Clear the table and put everything away',
      points: pts.table_clear,
      icon: '🧽'
    });

    // #3 Preparación comidas (Carolina)
    tasks.push({
      id: 'meals',
      ruleNum: 3,
      assignee: 'carolina',
      sector: 'Cocina',
      titleEs: 'Preparación de comidas del hogar',
      titleEn: 'Daily household meal preparation',
      points: pts.meals,
      icon: '🍲'
    });

    // #5 Aseo piso cada 2 días
    if (dayNum % 2 === 0) {
      const floorIdx = Math.floor(dayNum / 2) % activeIds.length;
      tasks.push({
        id: 'floor',
        ruleNum: 5,
        assignee: activeIds[floorIdx],
        sector: 'Casa completa',
        titleEs: 'Aseo del piso de la casa (barrer / trapear)',
        titleEn: 'Clean house floors (sweep & mop)',
        points: pts.floor,
        icon: '🧹'
      });
    }

    // #7 Sacar basura
    if ((state.config.trashDays || [1, 3, 5]).includes(dow)) {
      const assignee = shift ? (delegates.trash || 'namon') : 'helmut';
      tasks.push({
        id: 'trash',
        ruleNum: 7,
        assignee: activeIds.includes(assignee) ? assignee : activeIds[0],
        sector: 'Exterior',
        titleEs: 'Sacar la basura a retiro municipal',
        titleEn: 'Take out household trash for pickup',
        points: pts.trash + (shift ? pts.shift_bonus : 0),
        delegated: shift,
        icon: '🗑️'
      });
    }

    // #8 Habitaciones (Observación #2: Helmut y Carolina comparten dormitorio -> "Dejar la ropa ordenada")
    activeUsers.forEach((u) => {
      const isMasterPair = u.id === 'helmut' || u.id === 'carolina';
      tasks.push({
        id: `room_${u.id}`,
        ruleNum: 8,
        assignee: u.id,
        sector: u.roomEs,
        titleEs: isMasterPair
          ? `Dejar la ropa ordenada (Dormitorio Principal · ${u.name})`
          : `Orden y aseo de mi habitación (${u.name})`,
        titleEn: isMasterPair
          ? `Keep clothes tidy (Master Bedroom · ${u.name})`
          : `Tidy & clean my bedroom (${u.name})`,
        points: pts.room,
        icon: isMasterPair ? '👕' : '🛏️'
      });
    });

    // #9 Baño de Pasillo (semanal · Josefa, Maxi y Mabel si activa)
    if (dow === (state.config.bathDay ?? 6)) {
      const bathPool = ['josefa', 'maxi', ...(state.config.mabelActiva ? ['mabel'] : [])].filter((id) => activeIds.includes(id));
      const weekIndex = Math.floor(dayNum / 7);
      const bathUser = bathPool[weekIndex % bathPool.length] || 'josefa';
      tasks.push({
        id: 'hall_bath',
        ruleNum: 9,
        assignee: bathUser,
        sector: 'Baño de Pasillo',
        titleEs: 'Aseo profundo Baño de Pasillo',
        titleEn: 'Deep clean Hallway Bathroom',
        points: pts.hall_bath,
        icon: '🚿'
      });
    }

    // #10 Living + #11 TV remote + #12 Ventanas atardecer
    const livingIdx = ((dayNum + 2) % activeIds.length + activeIds.length) % activeIds.length;
    const livingLead = activeIds[livingIdx];
    tasks.push({
      id: 'living',
      ruleNum: 10,
      assignee: livingLead,
      sector: 'Living',
      titleEs: 'Revisión y orden del Living al cierre del día',
      titleEn: 'Evening Living Room tidy-up & check',
      points: pts.living,
      icon: '🛋️'
    });
    tasks.push({
      id: 'tv_remote',
      ruleNum: 11,
      assignee: livingLead,
      sector: 'Living',
      titleEs: 'Control remoto TV dejado en mesa de centro',
      titleEn: 'TV remote placed on coffee table',
      points: pts.tv_remote,
      icon: '📺'
    });
    tasks.push({
      id: 'windows',
      ruleNum: 12,
      assignee: livingLead,
      sector: 'Casa completa',
      titleEs: 'Cerrar todas las ventanas al atardecer (anti mosquitos)',
      titleEn: 'Close all windows at sunset (anti-mosquito)',
      points: pts.windows,
      icon: '🪟'
    });

    // #13a Comida y agua Matte & Kal-El separada en Mañana, Mediodía y Tarde (1 a 1 · CRÍTICA)
    const dogsAssignee = shift ? (delegates.dogs_food || 'maxi') : 'helmut';
    const dogsFoodOwner = activeIds.includes(dogsAssignee) ? dogsAssignee : activeIds[0];
    const dogMealPts = Math.max(5, Math.round((pts.dogs_food || 5)));
    [
      { slot: 'am', icon: '🌅', es: 'Mañana', en: 'Morning' },
      { slot: 'noon', icon: '☀️', es: 'Mediodía', en: 'Midday' },
      { slot: 'pm', icon: '🌇', es: 'Tarde', en: 'Evening' }
    ].forEach((m) => {
      tasks.push({
        id: `dogs_food_${m.slot}`,
        ruleNum: 13,
        petType: 'dogs',
        mealSlot: m.slot,
        critical: true,
        assignee: dogsFoodOwner,
        sector: 'Mascotas · Perros',
        titleEs: `Comida Matte y Kal-El — ${m.es}`,
        titleEn: `Matte & Kal-El Meal — ${m.en}`,
        points: dogMealPts + (shift ? 5 : 0),
        delegated: shift,
        icon: m.icon
      });
    });

    // #13b Paseo diario de Matte y Kal-El
    const walkPool = activeIds.filter((id) => id !== 'carolina');
    const walkBase = shift ? (delegates.dogs_walk || walkPool[dayNum % walkPool.length]) : walkPool[(dayNum + 1) % walkPool.length];
    tasks.push({
      id: 'dogs_walk',
      ruleNum: 13,
      petType: 'dogs',
      assignee: activeIds.includes(walkBase) ? walkBase : activeIds[0],
      sector: 'Mascotas · Perros',
      titleEs: 'Paseo diario de Matte y Kal-El',
      titleEn: 'Daily walk for Matte & Kal-El',
      points: pts.dogs_walk || 15,
      icon: '🦮'
    });

    // #15 Limpieza patio desechos perros (cada 2 días · Mascotas · CRÍTICA)
    if (dayNum % 2 === 1) {
      const yardAssignee = shift ? (delegates.dogs_yard || 'josefa') : 'helmut';
      tasks.push({
        id: 'dogs_yard',
        ruleNum: 15,
        petType: 'dogs',
        critical: true,
        assignee: activeIds.includes(yardAssignee) ? yardAssignee : activeIds[0],
        sector: 'Mascotas · Patio',
        titleEs: 'Limpieza patio (desechos de Matte y Kal-El)',
        titleEn: 'Yard cleanup (Matte & Kal-El waste)',
        points: pts.dogs_yard + (shift ? pts.shift_bonus : 0),
        delegated: shift,
        icon: '🌱'
      });
    }

    // #16 Veredas semanal (Helmut)
    if (dow === (state.config.sidewalkDay ?? 6) && !shift) {
      tasks.push({
        id: 'sidewalk',
        ruleNum: 16,
        assignee: 'helmut',
        sector: 'Veredas',
        titleEs: 'Limpieza de veredas (barrer y sacar maleza)',
        titleEn: 'Sidewalk cleaning (sweep & weeds)',
        points: pts.sidewalk,
        icon: '🧹'
      });
    }

    // #17 3 Areneros separados (2 CATIO + 1 Interior) — alternancia estricta día por medio Josefa ↔ Carolina (CRÍTICA + Nota auto-compras)
    const catioUser = dayNum % 2 === 0 ? 'carolina' : 'josefa';
    const boxPts = Math.max(5, Math.round(pts.catio || 10));
    [
      { id: 'catio_box_1', es: 'Arenero CATIO #1 (limpieza)', en: 'CATIO Litter Box #1 (clean)', sector: 'CATIO · Exterior' },
      { id: 'catio_box_2', es: 'Arenero CATIO #2 (limpieza)', en: 'CATIO Litter Box #2 (clean)', sector: 'CATIO · Exterior' },
      { id: 'cat_box_indoor', es: 'Arenero Interior Casa (limpieza)', en: 'Indoor Litter Box (clean)', sector: 'Interior Casa' }
    ].forEach((bx) => {
      tasks.push({
        id: bx.id,
        ruleNum: 17,
        petType: 'cats',
        isLitterBox: true,
        allowNote: true,
        critical: true,
        assignee: catioUser,
        sector: bx.sector,
        titleEs: bx.es,
        titleEn: bx.en,
        points: boxPts,
        icon: '🧼'
      });
    });

    // #17b Comida 6 gatos separada en Mañana, Mediodía y Tarde (1 a 1 · CRÍTICA)
    const catFoodUser = dayNum % 2 === 0 ? 'josefa' : 'carolina';
    const catMealPts = Math.max(5, Math.round(pts.cats_food || 5));
    [
      { slot: 'am', icon: '🌅', es: 'Mañana', en: 'Morning' },
      { slot: 'noon', icon: '☀️', es: 'Mediodía', en: 'Midday' },
      { slot: 'pm', icon: '🌇', es: 'Tarde', en: 'Evening' }
    ].forEach((m) => {
      tasks.push({
        id: `cats_food_${m.slot}`,
        ruleNum: 17,
        petType: 'cats',
        mealSlot: m.slot,
        critical: true,
        assignee: catFoodUser,
        sector: 'Mascotas · 6 Gatos',
        titleEs: `Comida 6 Gatos — ${m.es}`,
        titleEn: `6 Cats Meal — ${m.en}`,
        points: catMealPts,
        icon: m.icon
      });
    });

    // #19 Día fijo lavado de ropa
    const laundryOwner = activeUsers.find((u) => Number(u.laundryDay) === dow);
    if (laundryOwner && !(laundryOwner.id === 'helmut' && shift)) {
      tasks.push({
        id: `laundry_${laundryOwner.id}`,
        ruleNum: 19,
        assignee: laundryOwner.id,
        sector: 'Lavandería',
        titleEs: `Turno de lavadora (${laundryOwner.name})`,
        titleEn: `Laundry day turn (${laundryOwner.name})`,
        points: pts.laundry,
        icon: '🧺'
      });
    }

    // #20 Tareas extra creadas por administradores
    (state.customTasks || []).forEach((ct) => {
      if (!ct.active) return;
      if (ct.frequency === 'daily' || Number(ct.dayOfWeek) === dow) {
        tasks.push({
          id: ct.id,
          ruleNum: 20,
          petType: ct.petType || null,
          critical: !!ct.critical,
          assignee: activeIds.includes(ct.assignee) ? ct.assignee : activeIds[0],
          sector: ct.sector || 'Extras',
          titleEs: ct.titleEs,
          titleEn: ct.titleEn || ct.titleEs,
          points: Number(ct.points) || 15,
          icon: '⭐'
        });
      }
    });

    // Aplicar delegaciones entre usuarios (Observación #11: SOLO cambia responsable si status === 'accepted')
    return tasks.map((task) => {
      const del = findDelegation(state, dateKey, task.id);
      if (del && del.status === 'accepted') {
        return {
          ...task,
          originalAssignee: task.assignee,
          assignee: del.toUser,
          acceptedDelegation: del,
          points: task.points + 15
        };
      }
      if (del && del.status === 'pending') {
        return {
          ...task,
          pendingDelegation: del
        };
      }
      return task;
    });
  }

  /**
   * Devuelve alertas críticas pendientes (hoy y ayer) + incidentes de orina de gatos abiertos
   */
  function getCriticalAlerts(state, refDateKey) {
    const today = refDateKey || toDateKey(new Date());
    const yesterday = addDays(today, -1);
    const alerts = [];

    [yesterday, today].forEach((dk) => {
      const tasks = getTasksForDate(state, dk).filter((t) => t.critical);
      const bucket = state.completions[dk] || {};
      tasks.forEach((task) => {
        if (!(bucket[task.id] && bucket[task.id].done)) {
          alerts.push({
            kind: 'task',
            dateKey: dk,
            isYesterday: dk === yesterday,
            task
          });
        }
      });
    });

    (state.incidents || []).filter((i) => i.type === 'orina_gato' && !i.resolved).forEach((inc) => {
      alerts.push({ kind: 'cat_incident', incident: inc });
    });

    return alerts;
  }

  /**
   * Obtiene tareas atrasadas no completadas de un usuario en los últimos 7 días
   */
  function getOverdueTasksForUser(state, userId, refDateKey) {
    const today = refDateKey || toDateKey(new Date());
    const list = [];
    for (let offset = 1; offset <= 7; offset++) {
      const dk = addDays(today, -offset);
      const bucket = state.completions[dk] || {};
      const tasks = getTasksForDate(state, dk).filter((t) => t.assignee === userId);
      tasks.forEach((task) => {
        if (!(bucket[task.id] && bucket[task.id].done)) {
          list.push({ dateKey: dk, task });
        }
      });
    }
    return list;
  }

  function seedInitialHistory(state, todayKey) {
    const rates = { helmut: 0.90, carolina: 0.95, josefa: 0.86, namon: 0.84, maxi: 0.80, mabel: 0.85 };
    for (let offset = 12; offset >= 1; offset--) {
      const dk = addDays(todayKey, -offset);
      const tasks = getTasksForDate(state, dk);
      state.completions[dk] = {};
      tasks.forEach((task, idx) => {
        const threshold = rates[task.assignee] || 0.82;
        const hash = ((dayNumberEpoch(dk) * 31 + idx * 17 + task.assignee.charCodeAt(0) * 13) % 100) / 100;
        if (hash < threshold || (offset === 1 && task.critical)) {
          state.completions[dk][task.id] = {
            done: true,
            taskId: task.id,
            title: task.titleEs,
            completedBy: task.assignee,
            points: task.points,
            weekKey: getWeekStartKey(dk),
            completedAt: `${dk}T19:${String(10 + (idx % 45)).padStart(2, '0')}:00`
          };
        }
      });
    }
    const todayTasks = getTasksForDate(state, todayKey);
    state.completions[todayKey] = {};
    todayTasks.slice(0, 2).forEach((task) => {
      state.completions[todayKey][task.id] = {
        done: true,
        taskId: task.id,
        title: task.titleEs,
        completedBy: task.assignee,
        points: task.points,
        weekKey: getWeekStartKey(todayKey),
        completedAt: new Date().toISOString()
      };
    });
  }

  function computeStats(state, refDateKey) {
    const today = refDateKey || toDateKey(new Date());
    const weekDates = getWeekDates(today);
    const weekKey = weekDates[0];
    const activeUsers = state.users.filter((u) => u.active);
    const statsByUser = {};

    activeUsers.forEach((u) => {
      statsByUser[u.id] = {
        user: u,
        weekKey,
        weekDone: 0,
        weekTotal: 0,
        weekPoints: 0,
        weekPendingTasks: [],
        weekDoneTasks: [],
        monthDone: 0,
        monthTotal: 0,
        monthPoints: 0,
        streak: 0,
        relevoCount: 0,
        catioCount: 0,
        workshopCount: 0,
        catRescues: 0,
        badges: []
      };
    });

    const dailyTrend = [];
    for (let offset = 29; offset >= 0; offset--) {
      const dk = addDays(today, -offset);
      if (dk > today) continue;
      const tasks = getTasksForDate(state, dk);
      const dayBucket = state.completions[dk] || {};
      const inWeek = weekDates.includes(dk);

      let dayTotal = 0;
      let dayDone = 0;

      tasks.forEach((task) => {
        const st = statsByUser[task.assignee];
        if (!st) return;
        dayTotal++;
        st.monthTotal++;
        if (inWeek) st.weekTotal++;

        const rec = dayBucket[task.id];
        if (rec && rec.done) {
          dayDone++;
          st.monthDone++;
          st.monthPoints += Number(rec.points || task.points);
          if (task.id.startsWith('catio_box') || task.id === 'cat_box_indoor') st.catioCount++;
          if (task.delegated || task.acceptedDelegation) st.relevoCount++;
          if (inWeek) {
            st.weekDone++;
            st.weekPoints += Number(rec.points || task.points);
            st.weekDoneTasks.push({ date: dk, task });
          }
        } else if (inWeek && dk <= today) {
          st.weekPendingTasks.push({ date: dk, task });
        }
      });

      Object.keys(dayBucket).forEach((k) => {
        if (k.startsWith('bonus_')) {
          const rec = dayBucket[k];
          const st = statsByUser[rec.completedBy];
          if (st && rec.done) {
            st.monthPoints += Number(rec.points || 0);
            if (inWeek) {
              st.weekPoints += Number(rec.points || 0);
              st.weekDoneTasks.push({ date: dk, task: { titleEs: rec.title, titleEn: rec.titleEn || rec.title, points: rec.points } });
            }
            if (k.includes('workshop')) st.workshopCount++;
            if (k.includes('cat_incident')) st.catRescues++;
          }
        }
      });

      if (offset < 7) {
        dailyTrend.push({
          date: dk,
          pct: dayTotal ? Math.round((dayDone / dayTotal) * 100) : 100,
          done: dayDone,
          total: dayTotal
        });
      }
    }

    activeUsers.forEach((u) => {
      const st = statsByUser[u.id];
      let streak = 0;
      for (let offset = 0; offset < 14; offset++) {
        const dk = addDays(today, -offset);
        const myTasks = getTasksForDate(state, dk).filter((t) => t.assignee === u.id);
        if (!myTasks.length) continue;
        const bucket = state.completions[dk] || {};
        const doneCount = myTasks.filter((t) => bucket[t.id] && bucket[t.id].done).length;
        if (offset === 0 && doneCount === 0) continue;
        if (doneCount >= Math.ceil(myTasks.length * 0.7)) streak++;
        else break;
      }
      st.streak = streak;
      st.weekPct = st.weekTotal ? Math.round((st.weekDone / st.weekTotal) * 100) : 100;
      st.monthPct = st.monthTotal ? Math.round((st.monthDone / st.monthTotal) * 100) : 100;
      st.canClaimWeeklyTicket = st.weekTotal > 0 && st.weekPct === 100 && !(u.claimedWeeks || []).includes(weekKey);

      if (st.streak >= 3) st.weekPoints += 10;
      if (st.weekPct >= 90 && st.weekDone >= 3) st.weekPoints += 25;
    });

    const ranked = Object.values(statsByUser).sort((a, b) => b.weekPoints - a.weekPoints || b.weekPct - a.weekPct);
    ranked.forEach((st, idx) => {
      st.rank = idx + 1;
      if (idx === 0 && st.weekPoints > 0) st.badges.push({ icon: '🏆', es: 'Líder Semanal', en: 'Weekly Leader' });
      if (st.weekPct === 100 && st.weekTotal > 0) st.badges.push({ icon: '🎟️', es: 'Semana 100% Ticket', en: '100% Ticket Week' });
      if (st.streak >= 3) st.badges.push({ icon: '🔥', es: `Racha ${st.streak}d`, en: `${st.streak}d Streak` });
      if (st.relevoCount > 0) st.badges.push({ icon: '🤝', es: 'Relevo Estrella', en: 'Shift Hero' });
      if (st.catioCount >= 2 || st.catRescues > 0) st.badges.push({ icon: '🐱', es: 'Heroína Catio', en: 'Catio Hero' });
      if (st.user.id === 'carolina') st.badges.push({ icon: '🧁', es: 'Chef & Taller', en: 'Chef & Studio' });
      if (st.user.id === 'helmut') st.badges.push({ icon: '🐾', es: 'Guardián Perros', en: 'Dog Guardian' });
    });

    return { ranked, byUser: statsByUser, dailyTrend, weekDates, weekKey };
  }

  /**
   * Índice de paseos de perros (semana actual hasta hoy) para animar el estado emocional de Matte & Kal-El:
   * < 50% tristes | < 75% inquietos | 75-99% jugando felices | 100% durmiendo con corazones flotando
   */
  function computeDogWalkIndex(state, refDateKey) {
    const today = refDateKey || toDateKey(new Date());
    const weekDates = getWeekDates(today).filter((dk) => dk <= today);
    let done = 0;
    weekDates.forEach((dk) => {
      if (state.completions[dk] && state.completions[dk].dogs_walk && state.completions[dk].dogs_walk.done) {
        done++;
      }
    });
    const total = weekDates.length || 1;
    return { done, total, pct: Math.round((done / total) * 100) };
  }

  /**
   * Detecta si una nota de arenero/mascota implica un requerimiento de compra (ej. "se terminaron las bolsas")
   */
  function isShoppingNote(text) {
    const s = String(text || '').toLowerCase();
    const keywords = [
      'termin', 'acab', 'falta', 'faltan', 'poco', 'pocas', 'sin ', 'comprar', 'necesita',
      'bolsa', 'bolsas', 'arena', 'pala', 'cloro', 'desinfect', 'alimento', 'comida',
      'out of', 'no more', 'need', 'buy', 'bag', 'bags', 'litter', 'food'
    ];
    return keywords.some((kw) => s.includes(kw));
  }

  window.CASA_DATA = {
    OFFICIAL_RULES_20,
    DEFAULT_POINTS,
    DEFAULT_REWARD_CATALOG,
    toDateKey,
    parseDateKey,
    addDays,
    dayNumberEpoch,
    getWeekStartKey,
    getWeekDates,
    migrateState,
    createDefaultState,
    getTasksForDate,
    getCriticalAlerts,
    getOverdueTasksForUser,
    computeDogWalkIndex,
    isShoppingNote,
    computeStats
  };
})();
