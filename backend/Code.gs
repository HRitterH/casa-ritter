/**
 * Casa Ritter v2 — Backend API Gratuito (Google Apps Script + Google Sheets)
 * Soporta: Estado maestro chunked (>50k chars), Avatares por usuario en hoja aparte,
 * Mascotas, Delegaciones con aceptación, Tickets 100%, Compras con aprobación Admin y Sugerencias.
 */

const SHEET_STATE = 'Estado_JSON';
const SHEET_AVATARS = 'Avatares';
const SHEET_USERS = 'Usuarios';
const SHEET_LOGS = 'Registro_Tareas';
const SHEET_SHOP = 'Compras_Extras';
const SHEET_TICKETS = 'Tickets_Premios';
const SHEET_SUGGESTIONS = 'Sugerencias';
const SHEET_BETA = 'Marcha_Blanca';

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const defs = [
    { name: SHEET_STATE, headers: ['clave', 'valor_json', 'actualizado_en', 'actualizado_por'] },
    { name: SHEET_AVATARS, headers: ['usuario_id', 'foto_base64', 'actualizado_en'] },
    { name: SHEET_USERS, headers: ['id', 'nombre', 'rol', 'activo', 'dia_lavado', 'idioma', 'whatsapp', 'tickets', 'notas'] },
    { name: SHEET_LOGS, headers: ['fecha', 'semana', 'tarea_id', 'tarea', 'usuario_id', 'usuario', 'estado', 'puntos', 'hora_check'] },
    { name: SHEET_SHOP, headers: ['id', 'tipo', 'titulo', 'cantidad', 'categoria', 'creado_por', 'estado', 'aprobado_por', 'fecha'] },
    { name: SHEET_TICKETS, headers: ['id', 'usuario_id', 'premio', 'estado', 'fecha'] },
    { name: SHEET_SUGGESTIONS, headers: ['id', 'autor', 'sugerencia', 'votos', 'estado', 'fecha'] },
    { name: SHEET_BETA, headers: ['id', 'autor', 'categoria', 'pantalla', 'valoracion', 'comentario', 'fecha'] }
  ];

  defs.forEach(function (def) {
    let sh = ss.getSheetByName(def.name);
    if (!sh) sh = ss.insertSheet(def.name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(def.headers);
      sh.getRange(1, 1, 1, def.headers.length).setFontWeight('bold').setBackground('#154739').setFontColor('#FFFFFF');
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

function readAvatars_(ss) {
  const sh = ss.getSheetByName(SHEET_AVATARS);
  const avatars = {};
  if (!sh || sh.getLastRow() < 2) return avatars;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  rows.forEach(function (r) {
    if (r[0] && r[1]) avatars[String(r[0])] = String(r[1]);
  });
  return avatars;
}

function doGet(e) {
  try {
    const ss = ensureSheets_();
    const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'getState';

    if (action === 'ping') {
      return jsonOut_({ ok: true, service: 'Casa Ritter API v2', timestamp: new Date().toISOString() });
    }

    const sh = ss.getSheetByName(SHEET_STATE);
    const lastRow = sh.getLastRow();
    if (lastRow < 2) {
      return jsonOut_({ ok: true, empty: true, state: null, avatars: {}, updatedAt: null });
    }

    const values = sh.getRange(2, 1, lastRow - 1, 4).getValues();
    let chunks = [];
    let updatedAt = null;
    let updatedBy = null;
    for (let i = 0; i < values.length; i++) {
      const key = String(values[i][0] || '');
      if (key === 'master_state' || key.indexOf('master_chunk_') === 0) {
        chunks.push(String(values[i][1] || ''));
        updatedAt = values[i][2];
        updatedBy = values[i][3];
      }
    }

    if (!chunks.length) {
      return jsonOut_({ ok: true, empty: true, state: null, avatars: {}, updatedAt: null });
    }

    return jsonOut_({
      ok: true,
      empty: false,
      state: JSON.parse(chunks.join('')),
      avatars: readAvatars_(ss),
      updatedAt: updatedAt,
      updatedBy: updatedBy
    });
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

      // Dividir en bloques de 40.000 caracteres para nunca exceder límite de celda Google Sheets (50k)
      if (shState.getLastRow() > 1) {
        shState.getRange(2, 1, shState.getLastRow() - 1, 4).clearContent();
      }
      const CHUNK = 40000;
      const chunkRows = [];
      for (let i = 0; i < serialized.length; i += CHUNK) {
        chunkRows.push(['master_chunk_' + (i / CHUNK), serialized.slice(i, i + CHUNK), now, actor]);
      }
      shState.getRange(2, 1, chunkRows.length, 4).setValues(chunkRows);

      // Guardar avatares en su propia pestaña (1 fila por usuario)
      if (payload.avatars && typeof payload.avatars === 'object') {
        const shAv = ss.getSheetByName(SHEET_AVATARS);
        if (shAv.getLastRow() > 1) shAv.getRange(2, 1, shAv.getLastRow() - 1, 3).clearContent();
        const avRows = Object.keys(payload.avatars).map(function (uid) {
          return [uid, payload.avatars[uid], now];
        });
        if (avRows.length) shAv.getRange(2, 1, avRows.length, 3).setValues(avRows);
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
  const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  if (state.users && state.users.length) {
    const shUsers = ss.getSheetByName(SHEET_USERS);
    if (shUsers.getLastRow() > 1) shUsers.getRange(2, 1, shUsers.getLastRow() - 1, 9).clearContent();
    const uRows = state.users.map(function (u) {
      return [u.id, u.name, u.role, u.active ? 'SI' : 'NO', dayNames[u.laundryDay] || '-', u.lang || 'es', u.phone || '', u.tickets || 0, u.noteEs || ''];
    });
    shUsers.getRange(2, 1, uRows.length, 9).setValues(uRows);
  }

  if (state.completions) {
    const shLogs = ss.getSheetByName(SHEET_LOGS);
    if (shLogs.getLastRow() > 1) shLogs.getRange(2, 1, shLogs.getLastRow() - 1, 9).clearContent();
    const userMap = {};
    (state.users || []).forEach(function (u) { userMap[u.id] = u.name; });
    const rows = [];
    Object.keys(state.completions).sort().reverse().forEach(function (dateKey) {
      const dayBucket = state.completions[dateKey] || {};
      Object.keys(dayBucket).forEach(function (taskKey) {
        const rec = dayBucket[taskKey];
        if (rec && rec.done && rows.length < 350) {
          rows.push([dateKey, rec.weekKey || '', rec.taskId || taskKey, rec.title || taskKey, rec.completedBy || '', userMap[rec.completedBy] || rec.completedBy || '', 'COMPLETADA', rec.points || 0, rec.completedAt || '']);
        }
      });
    });
    if (rows.length) shLogs.getRange(2, 1, rows.length, 9).setValues(rows);
  }

  const shopRows = [];
  (state.shopping || []).forEach(function (item) {
    shopRows.push([item.id, 'compra', item.text, item.quantity || '', item.category || 'Supermercado', item.addedBy || '', item.status || 'propuesto', item.approvedBy || '', item.createdAt || '']);
  });
  (state.incidents || []).forEach(function (inc) {
    shopRows.push([inc.id, inc.type || 'incidencia', inc.title, '', inc.sector || 'Hogar', inc.reportedBy || '', inc.resolved ? 'resuelto' : 'abierto', '', inc.createdAt || '']);
  });
  const shShop = ss.getSheetByName(SHEET_SHOP);
  if (shShop.getLastRow() > 1) shShop.getRange(2, 1, shShop.getLastRow() - 1, 9).clearContent();
  if (shopRows.length) shShop.getRange(2, 1, shopRows.length, 9).setValues(shopRows);

  const shTk = ss.getSheetByName(SHEET_TICKETS);
  if (shTk.getLastRow() > 1) shTk.getRange(2, 1, shTk.getLastRow() - 1, 5).clearContent();
  const tkRows = (state.redemptions || []).map(function (r) {
    return [r.id, r.userId, r.rewardTitle, r.status, r.createdAt || ''];
  });
  if (tkRows.length) shTk.getRange(2, 1, tkRows.length, 5).setValues(tkRows);

  const shSug = ss.getSheetByName(SHEET_SUGGESTIONS);
  if (shSug.getLastRow() > 1) shSug.getRange(2, 1, shSug.getLastRow() - 1, 6).clearContent();
  const sugRows = (state.suggestions || []).map(function (s) {
    return [s.id, s.authorId, s.text, (s.votes || []).length, s.status || 'en_revision', s.createdAt || ''];
  });
  if (sugRows.length) shSug.getRange(2, 1, sugRows.length, 6).setValues(sugRows);

  const shBeta = ss.getSheetByName(SHEET_BETA);
  if (shBeta.getLastRow() > 1) shBeta.getRange(2, 1, shBeta.getLastRow() - 1, 7).clearContent();
  const betaRows = (state.betaFeedback || []).map(function (b) {
    return [b.id, b.authorName || b.authorId, b.category || 'general', b.screen || 'today', b.rating || '', b.text || '', b.createdAt || ''];
  });
  if (betaRows.length) shBeta.getRange(2, 1, betaRows.length, 7).setValues(betaRows);
}
