/**
 * Motor de Datos, 20 Reglas Oficiales y Rotaciones Determinísticas — Casa Ritter
 */
(function () {
  const OFFICIAL_RULES_20 = [
    { num: 1, es: 'Calendario general de aseo por sectores con check semanal/diario.', en: 'General cleaning schedule by area with daily/weekly check-off.' },
    { num: 2, es: 'Mesa diaria: rotar quién pone la mesa y quién retira y ordena.', en: 'Daily table: rotate who sets the table and who clears & tidies up.' },
    { num: 3, es: 'Preparación de comidas diarias a cargo de Carolina (chef del hogar).', en: 'Daily meal preparation by Carolina (home chef).' },
    { num: 4, es: 'Compras y pagos: Helmut provee/paga, Carolina selecciona; lista colaborativa.', en: 'Groceries & payments: Helmut funds, Carolina selects; shared shopping list.' },
    { num: 5, es: 'Aseo del piso de la casa cada 2 días (rotativo entre integrantes).', en: 'Floor cleaning every 2 days (rotated among household members).' },
    { num: 6, es: 'Modo Vacaciones Ene–Mar (Namon/Maxi flexibles); marzo horario escolar + Mabel.', en: 'Summer Break Jan–Mar (flexible Namon/Maxi); March school/uni + Mabel.' },
    { num: 7, es: 'Sacar la basura: Helmut (delegable automáticamente en modo "Helmut en Turno").', en: 'Take out trash: Helmut (auto-delegated in "Helmut on Shift" mode).' },
    { num: 8, es: 'Orden y aseo de cada habitación a cargo de su ocupante.', en: 'Each person keeps their own bedroom tidy and clean.' },
    { num: 9, es: 'Aseo Baño de Pasillo semanal: exclusivo Josefa y Maxi (+ Mabel desde marzo).', en: 'Weekly Hallway Bathroom cleaning: Josefa & Maxi (+ Mabel from March).' },
    { num: 10, es: 'Living: cuidado compartido + 1 responsable diario de revisión y orden al cierre.', en: 'Living room: shared care + 1 daily assigned lead for evening tidy-up.' },
    { num: 11, es: 'Control remoto de la TV debe quedar en la mesa de centro todos los días.', en: 'TV remote must stay on the coffee table every single day.' },
    { num: 12, es: 'Cerrar todas las ventanas al atardecer para evitar mosquitos.', en: 'Close all windows at sunset to keep mosquitoes out.' },
    { num: 13, es: 'Comida y agua de Matte (6) y Kal-El (2): Helmut (delegable en Turno).', en: 'Food & water for Matte (6) & Kal-El (2): Helmut (delegated on Shift).' },
    { num: 14, es: 'Taller Cocina 20 m² (Dulcería Caroliz): carga extra reconocida de Carolina.', en: '20 m² Kitchen Studio (Dulcería Caroliz): recognized extra workload for Carolina.' },
    { num: 15, es: 'Limpieza patio (desechos de perros) cada 2 días: Helmut (delegable en Turno).', en: 'Yard dog cleanup every 2 days: Helmut (delegated on Shift).' },
    { num: 16, es: 'Limpieza de veredas (barrer / maleza) semanal: Helmut.', en: 'Weekly sidewalk sweeping & weeds: Helmut.' },
    { num: 17, es: 'Areneros del CATIO (6 gatos) día por medio: alternancia estricta Josefa ↔ Carolina.', en: 'CATIO litter boxes (6 cats) every other day: strict Josefa ↔ Carolina alternation.' },
    { num: 18, es: 'Incidentes de orina de gatos: reporte rápido → Carolina lava (+30 pts).', en: 'Cat urine incidents: quick alert → Carolina washes immediately (+30 pts).' },
    { num: 19, es: 'Lavado de ropa: 1 día fijo semanal por usuario + día libre/comodín.', en: 'Laundry: 1 fixed weekday per person + wildcard day for linens/emergencies.' },
    { num: 20, es: 'Extras, incidencias, lista de compras y reglas adicionales desde Admin.', en: 'Extras, incidents, shopping list, and custom rules managed by Admins.' }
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
    dogs_food: 15,
    workshop: 30,
    dogs_yard: 25,
    sidewalk: 30,
    catio: 25,
    cat_incident: 30,
    laundry: 15,
    shopping_run: 25,
    shift_bonus: 15
  };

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
    const dow = d.getDay(); // 0=Sun..6=Sat
    const diff = dow === 0 ? -6 : 1 - dow; // Monday start
    d.setDate(d.getDate() + diff);
    return toDateKey(d);
  }

  function getWeekDates(refDateKey) {
    const start = getWeekStartKey(refDateKey);
    const arr = [];
    for (let i = 0; i < 7; i++) arr.push(addDays(start, i));
    return arr;
  }

  function createDefaultState(seedDemo) {
    const today = toDateKey(new Date());
    const state = {
      version: '1.0.0',
      updatedAt: new Date().toISOString(),
      config: {
        helmutEnTurno: false,
        mabelActiva: false,
        modoVacaciones: true,
        sheetApiUrl: '',
        trashDays: [1, 3, 5], // Lun, Mié, Vie
        bathDay: 6, // Sábado
        sidewalkDay: 6, // Sábado
        shiftDelegates: {
          dogs_food: 'maxi',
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
          laundryDay: 5, // Viernes
          lang: 'es',
          phone: '',
          avatar: '🧭',
          color: '#154739',
          roomEs: 'Dormitorio Principal + Suite',
          roomEn: 'Master Bedroom + En-suite',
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
          laundryDay: 1, // Lunes
          lang: 'es',
          phone: '',
          avatar: '🧁',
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
          laundryDay: 2, // Martes
          lang: 'es',
          phone: '',
          avatar: '🌿',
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
          laundryDay: 3, // Miércoles
          lang: 'en',
          phone: '',
          avatar: '🐘',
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
          laundryDay: 4, // Jueves
          lang: 'en',
          phone: '',
          avatar: '⚽',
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
          active: false, // Se activa 1.ª semana de marzo
          laundryDay: 6, // Sábado
          lang: 'es',
          phone: '',
          avatar: '📚',
          color: '#8D5B4C',
          roomEs: 'Dormitorio 3 (Baño de Pasillo)',
          roomEn: 'Bedroom 3 (Hallway Bathroom)',
          noteEs: 'Compañera U. de Josefa · Activa 1.ª sem. marzo',
          noteEn: 'Josefa’s uni classmate · Active 1st wk March'
        }
      ],
      customTasks: [],
      completions: {},
      shopping: [
        { id: 'sh-1', text: 'Arena sanitaria para los 6 gatos (CATIO)', category: 'Mascotas', addedBy: 'josefa', status: 'pendiente', createdAt: today },
        { id: 'sh-2', text: 'Frutas y verduras de la semana (Vega)', category: 'Vega / Verduras', addedBy: 'carolina', status: 'seleccionado', createdAt: today },
        { id: 'sh-3', text: 'Alimento Matte (6) y Kal-El (2)', category: 'Mascotas', addedBy: 'helmut', status: 'pendiente', createdAt: today }
      ],
      incidents: []
    };

    if (seedDemo !== false) {
      seedInitialHistory(state, today);
    }
    return state;
  }

  /**
   * Genera las tareas exactas de un día según las 20 reglas y modos activos
   */
  function getTasksForDate(state, dateKey) {
    const d = parseDateKey(dateKey);
    const dow = d.getDay(); // 0=Dom..6=Sáb
    const dayNum = dayNumberEpoch(dateKey);
    const activeUsers = state.users.filter((u) => u.active);
    const activeIds = activeUsers.map((u) => u.id);
    const pts = state.points;
    const shift = !!state.config.helmutEnTurno;
    const delegates = state.config.shiftDelegates || {};
    const tasks = [];

    // Pool para mesa (todos excepto Carolina que cocina, o todos si hay pocos)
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

    // #2b Retirar y ordenar mesa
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

    // #5 Aseo piso casa cada 2 días
    if (dayNum % 2 === 0) {
      const floorPool = activeIds;
      const floorIdx = Math.floor(dayNum / 2) % floorPool.length;
      tasks.push({
        id: 'floor',
        ruleNum: 5,
        assignee: floorPool[floorIdx],
        sector: 'Casa completa',
        titleEs: 'Aseo del piso de la casa (barrer / trapear)',
        titleEn: 'Clean house floors (sweep & mop)',
        points: pts.floor,
        icon: '🧹'
      });
    }

    // #7 Sacar la basura (días de retiro)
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

    // #8 Orden y aseo de habitación propia (todos los activos)
    activeUsers.forEach((u) => {
      tasks.push({
        id: `room_${u.id}`,
        ruleNum: 8,
        assignee: u.id,
        sector: u.roomEs,
        titleEs: `Orden y aseo de mi habitación (${u.name})`,
        titleEn: `Tidy & clean my bedroom (${u.name})`,
        points: pts.room,
        icon: '🛏️'
      });
    });

    // #9 Aseo Baño de Pasillo (semanal · solo Josefa, Maxi y Mabel si activa)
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

    // #10 Living diario + #11 Control remoto TV + #12 Cierre ventanas atardecer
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

    // #13 Comida y agua de Matte (6) y Kal-El (2)
    const dogsAssignee = shift ? (delegates.dogs_food || 'maxi') : 'helmut';
    tasks.push({
      id: 'dogs_food',
      ruleNum: 13,
      assignee: activeIds.includes(dogsAssignee) ? dogsAssignee : activeIds[0],
      sector: 'Mascotas',
      titleEs: 'Comida y agua fresca para Matte y Kal-El',
      titleEn: 'Food & fresh water for Matte & Kal-El',
      points: pts.dogs_food + (shift ? pts.shift_bonus : 0),
      delegated: shift,
      icon: '🐕'
    });

    // #15 Limpieza patio desechos perros (cada 2 días)
    if (dayNum % 2 === 1) {
      const yardAssignee = shift ? (delegates.dogs_yard || 'josefa') : 'helmut';
      tasks.push({
        id: 'dogs_yard',
        ruleNum: 15,
        assignee: activeIds.includes(yardAssignee) ? yardAssignee : activeIds[0],
        sector: 'Patio',
        titleEs: 'Limpieza patio (desechos de Matte y Kal-El)',
        titleEn: 'Yard cleanup (Matte & Kal-El waste)',
        points: pts.dogs_yard + (shift ? pts.shift_bonus : 0),
        delegated: shift,
        icon: '🌱'
      });
    }

    // #16 Limpieza veredas semanal (Helmut)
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

    // #17 Areneros CATIO (6 gatos) — alternancia estricta día por medio Josefa ↔ Carolina
    const catioUser = dayNum % 2 === 0 ? 'carolina' : 'josefa';
    tasks.push({
      id: 'catio',
      ruleNum: 17,
      assignee: catioUser,
      sector: 'CATIO (6 gatos)',
      titleEs: 'Limpieza areneros del CATIO (6 gatos)',
      titleEn: 'Clean CATIO litter boxes (6 cats)',
      points: pts.catio,
      icon: '🐱'
    });

    // #19 Día fijo de lavado de ropa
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
          assignee: activeIds.includes(ct.assignee) ? ct.assignee : activeIds[0],
          sector: ct.sector || 'Extras',
          titleEs: ct.titleEs,
          titleEn: ct.titleEn || ct.titleEs,
          points: Number(ct.points) || 15,
          icon: '⭐'
        });
      }
    });

    return tasks;
  }

  /**
   * Historial inicial realista de últimos 12 días para que gráficos y rankings cobren vida desde el primer segundo
   * (El admin puede presionar "Iniciar Semana Limpia" cuando comiencen oficialmente)
   */
  function seedInitialHistory(state, todayKey) {
    const rates = { helmut: 0.88, carolina: 0.94, josefa: 0.85, namon: 0.82, maxi: 0.78, mabel: 0.85 };
    for (let offset = 12; offset >= 1; offset--) {
      const dk = addDays(todayKey, -offset);
      const tasks = getTasksForDate(state, dk);
      state.completions[dk] = {};
      tasks.forEach((task, idx) => {
        const threshold = rates[task.assignee] || 0.8;
        const hash = ((dayNumberEpoch(dk) * 31 + idx * 17 + task.assignee.charCodeAt(0) * 13) % 100) / 100;
        if (hash < threshold) {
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
    // Un par de checks de hoy para dinamismo inicial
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

  /**
   * Calcula métricas semanales, mensuales, rachas y medallas por usuario
   */
  function computeStats(state, refDateKey) {
    const today = refDateKey || toDateKey(new Date());
    const weekDates = getWeekDates(today);
    const activeUsers = state.users.filter((u) => u.active);
    const statsByUser = {};

    activeUsers.forEach((u) => {
      statsByUser[u.id] = {
        user: u,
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

    // Ventana últimos 30 días para % mensual y racha
    const dailyTrend = [];
    for (let offset = 29; offset >= 0; offset--) {
      const dk = addDays(today, -offset);
      const isFuture = dk > today;
      if (isFuture) continue;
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
          if (task.id === 'catio') st.catioCount++;
          if (task.delegated) st.relevoCount++;
          if (inWeek) {
            st.weekDone++;
            st.weekPoints += Number(rec.points || task.points);
            st.weekDoneTasks.push({ date: dk, task });
          }
        } else if (inWeek && dk <= today) {
          st.weekPendingTasks.push({ date: dk, task });
        }
      });

      // Bonus especiales del día (taller cocina, incidentes gatos)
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

    // Calcular racha actual por usuario
    activeUsers.forEach((u) => {
      const st = statsByUser[u.id];
      let streak = 0;
      for (let offset = 0; offset < 14; offset++) {
        const dk = addDays(today, -offset);
        const myTasks = getTasksForDate(state, dk).filter((t) => t.assignee === u.id);
        if (!myTasks.length) continue;
        const bucket = state.completions[dk] || {};
        const doneCount = myTasks.filter((t) => bucket[t.id] && bucket[t.id].done).length;
        if (offset === 0 && doneCount === 0) continue; // hoy recién comienza
        if (doneCount >= Math.ceil(myTasks.length * 0.7)) streak++;
        else break;
      }
      st.streak = streak;
      st.weekPct = st.weekTotal ? Math.round((st.weekDone / st.weekTotal) * 100) : 100;
      st.monthPct = st.monthTotal ? Math.round((st.monthDone / st.monthTotal) * 100) : 100;

      // Bonificación racha / semana estrella
      if (st.streak >= 3) st.weekPoints += 10;
      if (st.weekPct >= 90 && st.weekDone >= 3) st.weekPoints += 25;
    });

    // Ordenar ranking
    const ranked = Object.values(statsByUser).sort((a, b) => b.weekPoints - a.weekPoints || b.weekPct - a.weekPct);
    ranked.forEach((st, idx) => {
      st.rank = idx + 1;
      if (idx === 0 && st.weekPoints > 0) st.badges.push({ icon: '🏆', es: 'Líder Semanal', en: 'Weekly Leader' });
      if (st.streak >= 3) st.badges.push({ icon: '🔥', es: `Racha ${st.streak} días`, en: `${st.streak}-Day Streak` });
      if (st.weekPct >= 85) st.badges.push({ icon: '✨', es: 'Casa Brillante', en: 'Sparkling Home' });
      if (st.relevoCount > 0) st.badges.push({ icon: '🤝', es: 'Relevo Estrella', en: 'Shift Hero' });
      if (st.catioCount >= 2 || st.catRescues > 0) st.badges.push({ icon: '🐱', es: 'Heroína del Catio', en: 'Catio Hero' });
      if (st.user.id === 'carolina') st.badges.push({ icon: '🧁', es: 'Chef & Taller Pro', en: 'Chef & Studio Pro' });
      if (st.user.id === 'helmut') st.badges.push({ icon: '🐾', es: 'Guardián Matte & Kal-El', en: 'Matte & Kal-El Guardian' });
    });

    return { ranked, byUser: statsByUser, dailyTrend, weekDates };
  }

  window.CASA_DATA = {
    OFFICIAL_RULES_20,
    DEFAULT_POINTS,
    toDateKey,
    parseDateKey,
    addDays,
    dayNumberEpoch,
    getWeekStartKey,
    getWeekDates,
    createDefaultState,
    getTasksForDate,
    computeStats
  };
})();
