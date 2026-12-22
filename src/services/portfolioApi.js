const DEFAULT_API_BASE = 'https://api.thimira.tech';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/+$/, '');
export const API_DOCS_URL = `${API_BASE_URL}/docs`;
export const API_HOST = (() => {
  try {
    return new URL(API_BASE_URL).host;
  } catch {
    return 'api.thimira.tech';
  }
})();

async function requestJson(path, options = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = setTimeout(() => controller?.abort(), options.timeoutMs || 6500);

  const externalSignal = options.signal;
  const onExternalAbort = () => controller?.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeout);
      return { ok: false, offline: true, aborted: true, status: 0, data: null };
    }
    externalSignal.addEventListener?.('abort', onExternalAbort, { once: true });
  }

  try {
    const hasBody = options.body !== undefined;
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: controller?.signal,
    });
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    return { ok: response.ok, offline: false, status: response.status, data };
  } catch {
    return { ok: false, offline: true, status: 0, data: null };
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener?.('abort', onExternalAbort);
  }
}

export const fetchHealth = (opts) => requestJson('/api/health', opts);
export const fetchCoffee = (opts) => requestJson('/api/desk/coffee', opts);
export const brewCoffeeRemote = (opts) => requestJson('/api/desk/coffee', { method: 'POST', body: {}, ...opts });
export const fetchActivity = (opts) => requestJson('/api/activity', opts);
export const fetchPings = (opts) => requestJson('/api/pings', opts);
export const sendVisitorPing = (opts) => requestJson('/api/pings', { method: 'POST', body: {}, ...opts });
export const askPortfolioAI = (question, opts) =>
  requestJson('/api/ask', { method: 'POST', body: { question }, timeoutMs: 15000, ...opts });
export const submitContactMessage = (payload, opts) =>
  requestJson('/api/contact', {
    method: 'POST',
    body: payload,
    timeoutMs: 10000,
    ...opts,
  });
