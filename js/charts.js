/**
 * Gráficos de Competencia y Cumplimiento — Casa Ritter
 * Usa Chart.js con respaldo SVG limpio si no hay conexión a CDN
 */
(function () {
  const instances = {};

  function destroyChart(id) {
    if (instances[id]) {
      instances[id].destroy();
      delete instances[id];
    }
  }

  function renderFallbackBars(container, items, suffix) {
    const max = Math.max(...items.map((i) => i.value), 1);
    container.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px;padding-top:6px;">
      ${items.map((it) => `
        <div>
          <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-bottom:4px;">
            <span>${it.label}</span>
            <span>${it.value}${suffix || ''}</span>
          </div>
          <div class="progress-track light">
            <div class="progress-fill brand" style="width:${Math.round((it.value / max) * 100)}%;background:${it.color || '#154739'}"></div>
          </div>
        </div>
      `).join('')}
    </div>`;
  }

  function renderRankingCharts(stats) {
    const ranked = stats.ranked || [];
    const trend = stats.dailyTrend || [];
    const lang = window.APP_LANG || 'es';

    // 1. Puntos Semanales
    const elPts = document.getElementById('chart-weekly-points');
    if (elPts) {
      destroyChart('pts');
      if (window.Chart) {
        instances.pts = new Chart(elPts, {
          type: 'bar',
          data: {
            labels: ranked.map((r) => `${r.user.avatar} ${r.user.name}`),
            datasets: [{
              label: lang === 'es' ? 'Puntos Semana' : 'Weekly Points',
              data: ranked.map((r) => r.weekPoints),
              backgroundColor: ranked.map((r, i) => (i === 0 ? '#D97736' : r.user.color)),
              borderRadius: 10,
              maxBarThickness: 34
            }]
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { beginAtZero: true, grid: { color: '#EFEAE0' } },
              y: { grid: { display: false }, ticks: { font: { weight: '700' } } }
            }
          }
        });
      } else {
        renderFallbackBars(elPts.parentElement, ranked.map((r) => ({
          label: `${r.user.avatar} ${r.user.name}`,
          value: r.weekPoints,
          color: r.user.color
        })), ' pts');
      }
    }

    // 2. % Cumplimiento Semanal vs Mensual
    const elComp = document.getElementById('chart-compliance');
    if (elComp) {
      destroyChart('comp');
      if (window.Chart) {
        instances.comp = new Chart(elComp, {
          type: 'bar',
          data: {
            labels: ranked.map((r) => r.user.name),
            datasets: [
              {
                label: lang === 'es' ? '% Semanal' : 'Weekly %',
                data: ranked.map((r) => r.weekPct),
                backgroundColor: '#154739',
                borderRadius: 8
              },
              {
                label: lang === 'es' ? '% Mensual' : 'Monthly %',
                data: ranked.map((r) => r.monthPct),
                backgroundColor: '#E0A86F',
                borderRadius: 8
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8 } }
            },
            scales: {
              y: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%` }, grid: { color: '#EFEAE0' } },
              x: { grid: { display: false } }
            }
          }
        });
      } else {
        renderFallbackBars(elComp.parentElement, ranked.map((r) => ({
          label: r.user.name,
          value: r.weekPct,
          color: '#154739'
        })), '%');
      }
    }

    // 3. Tendencia Grupal 7 días
    const elTrend = document.getElementById('chart-trend');
    if (elTrend) {
      destroyChart('trend');
      const daysShort = window.t('daysShort');
      if (window.Chart) {
        instances.trend = new Chart(elTrend, {
          type: 'line',
          data: {
            labels: trend.map((d) => {
              const dt = window.CASA_DATA.parseDateKey(d.date);
              return `${daysShort[dt.getDay()]} ${dt.getDate()}`;
            }),
            datasets: [{
              label: lang === 'es' ? '% Cumplimiento Casa' : 'Household Completion %',
              data: trend.map((d) => d.pct),
              borderColor: '#154739',
              backgroundColor: 'rgba(21, 71, 57, 0.12)',
              fill: true,
              tension: 0.35,
              pointBackgroundColor: '#D97736',
              pointRadius: 5
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%` }, grid: { color: '#EFEAE0' } },
              x: { grid: { display: false } }
            }
          }
        });
      } else {
        renderFallbackBars(elTrend.parentElement, trend.map((d) => ({
          label: d.date.slice(5),
          value: d.pct,
          color: '#2B7A62'
        })), '%');
      }
    }
  }

  window.CASA_CHARTS = { renderRankingCharts };
})();
