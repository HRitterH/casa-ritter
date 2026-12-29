/**
 * Casa Ritter — Backend API Gratuito (Google Apps Script + Google Sheets)
 * Pilar 13: Organización de Casa (Familia Ritter-Lizondo)
 *
 * INSTRUCCIONES (60 segundos):
 * 1. Abre tu Google Sheet "Casa Ritter - Base de Datos Hogar (Pilar 13)".
 * 2. Menú: Extensiones -> Apps Script.
 * 3. Pega este archivo completo y guarda (Ctrl + S).
 * 4. Implementar -> Nueva implementación -> Aplicación web:
 *    - Ejecutar como: Yo
 *    - Quién tiene acceso: Cualquier persona
 * 5. Copia la URL /exec y pégala en Admin -> Sincronización dentro de la Web App.
 */

const SHEET_STATE = 'Estado_JSON';
const SHEET_USERS = 'Usuarios';
const SHEET_LOGS = 'Registro_Tareas';
const SHEET_SHOP = 'Compras_Extras';
const SHEET_SUMMARY = 'Historial_Semanal';

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const defs = [
    { name: SHEET_STATE, headers: ['clave', 'valor_json', 'actualizado_en', 'actualizado_por'] },
    { name: SHEET_USERS, headers: ['id', 'nombre', 'rol', 'activo', 'dia_lavado', 'idioma', 'whatsapp', 'notas'] },
    { name: SHEET_LOGS, headers: ['fecha', 'semana', 'tarea_id', 'tarea', 'usuario_id', 'usuario', 'estado', 'puntos', 'hora_check'] },
    { name: SHEET_SHOP, headers: ['id', 'tipo', 'titulo', 'categoria', 'creado_por', 'estado', 'fecha', 'puntos_extra'] },
    { name: SHEET_SUMMARY, headers: ['semana', 'usuario_id', 'usuario', 'completadas', 'pendientes', 'puntos', 'cumplimiento_pct', 'ranking'] }
  ];

  defs.forEach(function (def) {
    let sh = ss.getSheetByName(def.name);
    if (!sh) {
      sh = ss.insertSheet(def.name);
    }
    if (sh.getLastRow() === 0) {
      sh.appendRow(def.headers);
      sh.getRange(1, 1, 1, def.headers.length).setFontWeight('bold').setBackground('#1B5E4B').setFontColor('#FFFFFF');
      sh.setFrozenRows(1);
    }
  });
  return ss;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const ss = ensureSheets_();
    const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'getState';

    if (action === 'ping') {
      return jsonOut_({ ok: true, service: 'Casa Ritter API', timestamp: new Date().toISOString() });
    }

    const sh = ss.getSheetByName(SHEET_STATE);
    const lastRow = sh.getLastRow();
    if (lastRow < 2) {
      return jsonOut_({ ok: true, empty: true, state: null, updatedAt: null });
    }

    const values = sh.getRange(2, 1, lastRow - 1, 4).getValues();
    for (let i = 0; i < values.length; i++) {
      if (values[i][0] === 'master_state' && values[i][1]) {
        return jsonOut_({
          ok: true,
          empty: false,
          state: JSON.parse(values[i][1]),
          updatedAt: values[i][2],
          updatedBy: values[i][3]
        });
      }
    }

    return jsonOut_({ ok: true, empty: true, state: null, updatedAt: null });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const ss = ensureSheets_();
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);

    if (payload.action === 'saveState' && payload.state) {
      const now = new Date().toISOString();
      const actor = payload.actor || 'familia';
      const shState = ss.getSheetByName(SHEET_STATE);
      const serialized = JSON.stringify(payload.state);

      if (shState.getLastRow() < 2) {
        shState.appendRow(['master_state', serialized, now, actor]);
      } else {
        shState.getRange(2, 1, 1, 4).setValues([['master_state', serialized, now, actor]]);
      }

      syncReadableTabs_(ss, payload.state);
      return jsonOut_({ ok: true, updatedAt: now, updatedBy: actor });
    }

    return jsonOut_({ ok: false, error: 'Acción no reconocida' });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function syncReadableTabs_(ss, state) {
  // 1. Usuarios
  if (state.users && state.users.length) {
    const shUsers = ss.getSheetByName(SHEET_USERS);
    if (shUsers.getLastRow() > 1) {
      shUsers.getRange(2, 1, shUsers.getLastRow() - 1, 8).clearContent();
    }
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const uRows = state.users.map(function (u) {
      return [
        u.id,
        u.name,
        u.role,
        u.active ? 'SI' : 'NO',
        dayNames[u.laundryDay] || '-',
        u.lang || 'es',
        u.phone || '',
        u.noteEs || ''
      ];
    });
    shUsers.getRange(2, 1, uRows.length, 8).setValues(uRows);
  }

  // 2. Registro de tareas recientes (últimos 300 checks)
  if (state.completions) {
    const shLogs = ss.getSheetByName(SHEET_LOGS);
    if (shLogs.getLastRow() > 1) {
      shLogs.getRange(2, 1, shLogs.getLastRow() - 1, 9).clearContent();
    }
    const userMap = {};
    (state.users || []).forEach(function (u) { userMap[u.id] = u.name; });
    const rows = [];
    Object.keys(state.completions).sort().reverse().forEach(function (dateKey) {
      const dayBucket = state.completions[dateKey] || {};
      Object.keys(dayBucket).forEach(function (taskKey) {
        const rec = dayBucket[taskKey];
        if (rec && rec.done && rows.length < 300) {
          rows.push([
            dateKey,
            rec.weekKey || '',
            rec.taskId || taskKey,
            rec.title || taskKey,
            rec.completedBy || '',
            userMap[rec.completedBy] || rec.completedBy || '',
            'COMPLETADA',
            rec.points || 0,
            rec.completedAt || ''
          ]);
        }
      });
    });
    if (rows.length) {
      shLogs.getRange(2, 1, rows.length, 9).setValues(rows);
    }
  }

  // 3. Compras e incidencias
  const shopRows = [];
  (state.shopping || []).forEach(function (item) {
    shopRows.push([item.id, 'compra', item.text, item.category || 'Supermercado', item.addedBy || '', item.status || 'pendiente', item.createdAt || '', 0]);
  });
  (state.incidents || []).forEach(function (inc) {
    shopRows.push([inc.id, inc.type || 'incidencia', inc.title, inc.sector || 'Hogar', inc.reportedBy || '', inc.resolved ? 'resuelto' : 'abierto', inc.createdAt || '', inc.points || 0]);
  });
  const shShop = ss.getSheetByName(SHEET_SHOP);
  if (shShop.getLastRow() > 1) {
    shShop.getRange(2, 1, shShop.getLastRow() - 1, 8).clearContent();
  }
  if (shopRows.length) {
    shShop.getRange(2, 1, shopRows.length, 8).setValues(shopRows);
  }
}
