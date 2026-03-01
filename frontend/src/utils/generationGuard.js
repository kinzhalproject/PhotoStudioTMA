// filepath: c:/Users/max/Desktop/tg-miniapp/frontend/src/utils/generationGuard.js
/**
 * Utility to prevent different users from overwriting each other's active generation
 * - Provides per-service, per-user localStorage keys with owner checks
 * - Patches apiService axios instance to include client user id header automatically
 * - Exposes safeStart wrappers for fluxKontext and klingElements that enforce ownership checks
 *
 * Usage:
 *  import generationGuard from '../utils/generationGuard';
 *  import apiService from '../services/api.service';
 *
 *  // At app startup
 *  generationGuard.patchApiService(apiService);
 *
 *  // When starting generation from components, prefer:
 *  const res = await generationGuard.safeStartGeneration(apiService, 'flux-kontext', files, prompt, options);
 */

const SERVICE_KEY_MAP = {
  'flux-kontext': 'flux_kontext_active_gen_v1',
  'kling-elements': 'kling_elements_active_gen_v1',
};

function getClientUserId() {
  try {
    const tgUserId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
    if (tgUserId) return String(tgUserId);
  } catch {}
  const stored = localStorage.getItem('app_user_id');
  return stored ? String(stored) : null;
}

function makeActivePayload(requestId) {
  return JSON.stringify({
    id: String(requestId),
    userId: getClientUserId(),
    ts: Date.now(),
  });
}

function parseActivePayload(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getActiveGeneration(service) {
  const key = SERVICE_KEY_MAP[service];
  if (!key) return null;
  return parseActivePayload(localStorage.getItem(key));
}

/**
 * Try to acquire ownership of an active generation slot for given service.
 * If another user already owns it, returns false.
 * If empty or already owned by current user, sets payload and returns true.
 */
function acquireActiveGeneration(service, requestId) {
  const key = SERVICE_KEY_MAP[service];
  if (!key) throw new Error('Unknown service for acquisition');
  const current = parseActivePayload(localStorage.getItem(key));
  const me = getClientUserId();

  if (current && current.userId && current.userId !== me) {
    // Another user owns the active generation slot — do not overwrite
    return false;
  }

  try {
    // write canonical payload
    localStorage.setItem(key, makeActivePayload(requestId));
    // write legacy / compatibility keys (both variants) to avoid breaking older code
    localStorage.setItem(`${key}_owner`, me || '');
    localStorage.setItem(`${key}_user_id`, me || '');
    return true;
  } catch (e) {
    console.warn('Failed to set active generation in localStorage:', e);
    return false;
  }
}

/**
 * Clear active generation only if owned by current user (unless force=true)
 */
function clearActiveGeneration(service, force = false) {
  const key = SERVICE_KEY_MAP[service];
  if (!key) return false;
  const current = parseActivePayload(localStorage.getItem(key));
  const me = getClientUserId();

  if (!current) {
    localStorage.removeItem(key);
    localStorage.removeItem(`${key}_owner`);
    localStorage.removeItem(`${key}_user_id`);
    return true;
  }

  if (force || !current.userId || current.userId === me) {
    localStorage.removeItem(key);
    localStorage.removeItem(`${key}_owner`);
    localStorage.removeItem(`${key}_user_id`);
    return true;
  }

  // Owned by someone else; do not clear
  return false;
}

/**
 * Patch apiService to include client user id header automatically and keep it up-to-date.
 */
function patchApiService(apiService) {
  if (!apiService || !apiService.api || !apiService.api.interceptors) {
    console.warn('apiService instance not compatible. patchApiService skipped.');
    return;
  }

  apiService.api.interceptors.request.use((config) => {
    try {
      const uid = getClientUserId();
      if (uid) {
        config.headers = config.headers || {};
        config.headers['X-Client-User-Id'] = uid;
      }

      if (config.data instanceof FormData) {
        const uid = getClientUserId();
        if (uid && !config.data.get('clientUserId')) {
          config.data.append('clientUserId', uid);
        }
      }
    } catch (e) {
      // noop
    }
    return config;
  }, (err) => Promise.reject(err));

  window.addEventListener('storage', () => {
    try {
      const uid = getClientUserId();
      if (uid) {
        apiService.api.defaults.headers.common['X-Client-User-Id'] = uid;
      } else {
        delete apiService.api.defaults.headers.common['X-Client-User-Id'];
      }
    } catch {}
  });

  const initialUid = getClientUserId();
  if (initialUid) {
    apiService.api.defaults.headers.common['X-Client-User-Id'] = initialUid;
  }
}

/**
 * safeStartGeneration: normalizes server response to top-level fields so components can rely on:
 * { success, requestId, output, balance, warning, error, raw }
 */
async function safeStartGeneration(apiService, service, startFn) {
  if (!SERVICE_KEY_MAP[service]) {
    throw new Error('Unsupported service for safeStartGeneration');
  }

  const existing = getActiveGeneration(service);
  const me = getClientUserId();

  if (existing && existing.userId && existing.userId !== me) {
    return { success: false, error: 'another_user_active_generation', message: 'Active generation belongs to another user' };
  }

  let serverResp;
  try {
    serverResp = await startFn();
  } catch (e) {
    const errMsg = e?.response?.data?.error || e.message || 'request_failed';
    return { success: false, error: errMsg };
  }

  // normalize fields (support several server shapes)
  const requestId = serverResp?.requestId || serverResp?.request_id || serverResp?.data?.requestId || serverResp?.data?.request_id || null;
  const output = serverResp?.output || serverResp?.result || serverResp?.data?.output || null;
  const balance = serverResp?.balance ?? serverResp?.data?.balance ?? undefined;
  const success = !!serverResp?.success || !!requestId || !!output;

  // Try to acquire local ownership if server returned requestId
  let acquired = false;
  let warning = null;
  if (success && requestId) {
    acquired = acquireActiveGeneration(service, requestId);
    if (!acquired) {
      warning = 'server_started_but_local_slot_owned_by_other';
    } else {
      // legacy compatibility
      try {
        const key = SERVICE_KEY_MAP[service];
        const meId = getClientUserId();
        if (meId) {
          localStorage.setItem(`${key}_user_id`, meId);
          localStorage.setItem(`${key}_owner`, meId);
        }
      } catch {}
    }
  }

  // If immediate output, ensure no stale active slot remains
  if (success && output) {
    clearActiveGeneration(service, true);
  }

  return {
    success,
    requestId,
    output,
    balance,
    acquired,
    warning,
    raw: serverResp,
  };
}

async function safeStartFluxKontext(apiService, files, prompt, options) {
  return safeStartGeneration(apiService, 'flux-kontext', () => apiService.fluxKontext(files, prompt, options));
}

async function safeStartKlingElements(apiService, files, prompt, options) {
  return safeStartGeneration(apiService, 'kling-elements', () => apiService.klingElements(files, prompt, options));
}

const generationGuard = {
  getClientUserId,
  getActiveGeneration,
  acquireActiveGeneration,
  clearActiveGeneration,
  patchApiService,
  safeStartGeneration,
  safeStartFluxKontext,
  safeStartKlingElements,
};

// eslint-disable-next-line import/no-anonymous-default-export
export default generationGuard;