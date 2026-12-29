/**
 * Motor de Persistencia Dual v2 (LocalStorage + Google Sheets Apps Script API)
 * Incluye migración automática v1 -> v2 y respaldo optimizado de avatares
 */
(function () {
  const STORAGE_KEY = 'casa_ritter_state_v2';
  const LEGACY_KEY = 'casa_ritter_state_v1';
  const API_URL_KEY = 'casa_ritter_api_url_v1';

  let syncStatus = 'local';
  let statusListeners = [];

  function setStatus(st) {
    syncStatus = st;
    statusListeners.forEach((fn) => fn(st));
  }

  function onStatusChange(fn) {
    statusListeners.push(fn);
    fn(syncStatus);
  }

  function getApiUrl(state) {
    const fromUrl = new URLSearchParams(window.location.search).get('api');
    if (fromUrl && fromUrl.startsWith('https://script.google.com/')) {
      localStorage.setItem(API_URL_KEY, fromUrl.trim());
      return fromUrl.trim();
    }
    if (state && state.config && state.config.sheetApiUrl) {
      return state.config.sheetApiUrl.trim();
    }
    return (localStorage.getItem(API_URL_KEY) || '').trim();
  }

  function saveApiUrl(url) {
    localStorage.setItem(API_URL_KEY, (url || '').trim());
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (raw) {
        const parsed = window.CASA_DATA.migrateState(JSON.parse(raw));
        const magicUrl = getApiUrl(parsed);
        if (magicUrl) parsed.config.sheetApiUrl = magicUrl;
        saveLocal(parsed);
        return parsed;
      }
    } catch (e) {
      console.warn('Error leyendo localStorage:', e);
    }
    const fresh = window.CASA_DATA.createDefaultState(true);
    const magicUrl = getApiUrl(fresh);
    if (magicUrl) fresh.config.sheetApiUrl = magicUrl;
    saveLocal(fresh);
    return fresh;
  }

  function saveLocal(state) {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  async function pullRemote(state) {
    const url = getApiUrl(state);
    if (!url) {
      setStatus('local');
      return null;
    }
    try {
      setStatus('syncing');
      const res = await fetch(`${url}?action=getState&t=${Date.now()}`, { method: 'GET' });
      const data = await res.json();
      if (data && data.ok) {
        setStatus('live');
        if (!data.empty && data.state) {
          const migrated = window.CASA_DATA.migrateState(data.state);
          migrated.config.sheetApiUrl = url;
          // Rehidratar avatares separados si el backend v2 los envía aparte
          if (data.avatars && typeof data.avatars === 'object') {
            migrated.users.forEach((u) => {
              if (data.avatars[u.id]) u.photo = data.avatars[u.id];
            });
          }
          saveLocal(migrated);
          return migrated;
        }
        return state;
      }
      setStatus('error');
      return null;
    } catch (err) {
      console.warn('Sync GET error:', err);
      setStatus('error');
      return null;
    }
  }

  async function pushRemote(state, actorName) {
    saveLocal(state);
    const url = getApiUrl(state);
    if (!url) {
      setStatus('local');
      return { ok: true, mode: 'local' };
    }
    try {
      setStatus('syncing');
      // Extraer fotos de perfil en mapa aparte para no saturar la celda Estado_JSON en Google Sheets
      const avatars = {};
      const lightState = {
        ...state,
        users: state.users.map((u) => {
          if (u.photo) avatars[u.id] = u.photo;
          return { ...u, photo: '' };
        })
      };
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'saveState',
          actor: actorName || 'familia',
          state: lightState,
          avatars
        })
      });
      const data = await res.json();
      if (data && data.ok) {
        setStatus('live');
        return { ok: true, mode: 'live' };
      }
      setStatus('error');
      return { ok: false, error: data && data.error };
    } catch (err) {
      console.warn('Sync POST error:', err);
      setStatus('error');
      return { ok: false, error: String(err) };
    }
  }

  async function testConnection(url) {
    try {
      const res = await fetch(`${url.trim()}?action=ping&t=${Date.now()}`);
      const data = await res.json();
      return !!(data && data.ok);
    } catch (e) {
      return false;
    }
  }

  function buildMagicLink(url) {
    const base = window.location.origin + window.location.pathname;
    if (!url) return base;
    return `${base}?api=${encodeURIComponent(url.trim())}`;
  }

  window.CASA_SYNC = {
    loadLocal,
    saveLocal,
    getApiUrl,
    saveApiUrl,
    pullRemote,
    pushRemote,
    testConnection,
    buildMagicLink,
    onStatusChange,
    getStatus: () => syncStatus
  };
})();
