/**
 * Módulo de Reporte Semanal por WhatsApp v2 — Casa Ritter
 * Incluye balance de cumplimientos, pendientes, puntaje, ranking y Tickets de Recompensa
 */
(function () {
  function sanitizePhone(phone) {
    return String(phone || '').replace(/[^\d]/g, '');
  }

  function formatMemberReport(state, stats, userId, forceLang) {
    const st = stats.byUser[userId];
    if (!st) return '';
    const u = st.user;
    const lang = forceLang || u.lang || 'es';
    const weekStart = stats.weekDates[0];
    const weekEnd = stats.weekDates[6];
    const daysFull = window.I18N[lang].daysFull;
    const laundryDayName = daysFull[Number(u.laundryDay)] || '-';
    const totalActive = stats.ranked.length;
    const medal = st.rank === 1 ? '🥇' : st.rank === 2 ? '🥈' : st.rank === 3 ? '🥉' : '⭐';
    const tickets = Number(u.tickets || 0);

    const doneTop = st.weekDoneTasks.slice(0, 6).map((x) => `  • ${lang === 'en' ? (x.task.titleEn || x.task.titleEs) : x.task.titleEs}`).join('\n');
    const pendTop = st.weekPendingTasks.slice(0, 5).map((x) => `  • ${x.date.slice(5)}: ${lang === 'en' ? (x.task.titleEn || x.task.titleEs) : x.task.titleEs}`).join('\n');

    if (lang === 'en') {
      return [
        `🏠 *Casa Ritter — Weekly Summary* (${weekStart} to ${weekEnd})`,
        `Hi *${u.name}*! ${u.avatar}`,
        '',
        `📊 *Your Weekly Results:*`,
        `✅ Completed tasks: *${st.weekDone} / ${st.weekTotal}* (*${st.weekPct}%*)`,
        `⭐ Weekly points: *${st.weekPoints} pts*`,
        `🔥 Active streak: *${st.streak} days*`,
        `${medal} Household Ranking: *#${st.rank} of ${totalActive}*`,
        `🎟️ Reward Tickets available: *${tickets}* ${st.weekPct === 100 ? '(100% Week achieved! 🎉)' : '(Reach 100% to unlock 1 Ticket!)'}`,
        `🧺 Your fixed laundry day: *${laundryDayName}*`,
        '',
        doneTop ? `✨ *Highlights completed:*\n${doneTop}` : `✨ *Let’s kick off strong this week!*`,
        '',
        pendTop ? `📌 *Pending / missed (${st.weekPendingTasks.length}):*\n${pendTop}` : `🎉 *Zero pending tasks — amazing job!*`,
        '',
        state.config.helmutEnTurno ? `✈️ Note: *Helmut on Work Shift* mode is active (+15 pts for shift cover).` : '',
        `🔗 Open Casa Ritter App: https://hritterh.github.io/casa-ritter/`,
        `Thank you for taking care of our home! 💚`
      ].filter(Boolean).join('\n');
    }

    return [
      `🏠 *Casa Ritter — Reporte Semanal* (${weekStart} al ${weekEnd})`,
      `¡Hola *${u.name}*! ${u.avatar}`,
      '',
      `📊 *Tu balance de la semana:*`,
      `✅ Tareas cumplidas: *${st.weekDone} / ${st.weekTotal}* (*${st.weekPct}%*)`,
      `⭐ Puntaje semanal: *${st.weekPoints} pts*`,
      `🔥 Racha activa: *${st.streak} días*`,
      `${medal} Ranking del hogar: *#${st.rank} de ${totalActive}*`,
      `🎟️ Tickets de premio disponibles: *${tickets}* ${st.weekPct === 100 ? '(¡Semana 100% lograda! 🎉)' : '(¡Cumple 100% para ganar 1 Ticket!)'}`,
      `🧺 Tu día fijo de lavadora: *${laundryDayName}*`,
      '',
      doneTop ? `✨ *Cumplimientos destacados:*\n${doneTop}` : `✨ *¡A sumar puntos esta semana!*`,
      '',
      pendTop ? `📌 *Pendientes / atrasadas (${st.weekPendingTasks.length}):*\n${pendTop}` : `🎉 *¡Cero pendientes esta semana, excelente!*`,
      '',
      state.config.helmutEnTurno ? `✈️ Aviso: Modo *Helmut en Turno* activo (+15 pts extra por relevos).` : '',
      `🔗 Abrir App Casa Ritter: https://hritterh.github.io/casa-ritter/`,
      `¡Gracias por cuidar nuestra casa con cariño y orden! 💚`
    ].filter(Boolean).join('\n');
  }

  function formatGroupReport(state, stats, lang) {
    const l = lang || 'es';
    const weekStart = stats.weekDates[0];
    const weekEnd = stats.weekDates[6];
    const lines = stats.ranked.map((st, idx) => {
      const m = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
      return `${m} *${st.user.name}*: ${st.weekPoints} pts (${st.weekPct}% · 🎟️${st.user.tickets || 0})`;
    }).join('\n');

    if (l === 'en') {
      return [
        `🏠 *Casa Ritter — Family Weekly Ranking* (${weekStart} → ${weekEnd})`,
        '',
        lines,
        '',
        state.config.helmutEnTurno ? `✈️ *Helmut on Work Shift* active.` : `🏡 Whole crew home.`,
        `🔗 https://hritterh.github.io/casa-ritter/`,
        `Great teamwork everyone! 🙌`
      ].join('\n');
    }

    return [
      `🏠 *Casa Ritter — Ranking Semanal Familiar* (${weekStart} → ${weekEnd})`,
      '',
      lines,
      '',
      state.config.helmutEnTurno ? `✈️ Modo *Helmut en Turno* activo.` : `🏡 Familia completa en casa.`,
      `🔗 https://hritterh.github.io/casa-ritter/`,
      `¡Gran trabajo en equipo esta semana! 🙌`
    ].join('\n');
  }

  function buildWaUrl(phone, text) {
    const clean = sanitizePhone(phone);
    const encoded = encodeURIComponent(text);
    return clean ? `https://wa.me/${clean}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  }

  function getSchedulePrompt() {
    return `/schedule Todos los domingos a las 20:00 hrs (hora Chile): lee la Google Sheet "Casa Ritter - Base de Datos Hogar (Pilar 13)" y entrégame el resumen semanal listo para enviar por WhatsApp a Helmut, Carolina, Josefa, Namon, Maxi (y Mabel si está activa) con cumplimientos, pendientes, puntaje, ranking, tickets 100% y enlaces wa.me en 1 clic.`;
  }

  window.CASA_WA = {
    sanitizePhone,
    formatMemberReport,
    formatGroupReport,
    buildWaUrl,
    getSchedulePrompt
  };
})();
