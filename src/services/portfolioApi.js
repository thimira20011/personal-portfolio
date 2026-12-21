const DEFAULT_API_BASE = 'https://api.thimira.tech';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/+$/, '');
export const API_DOCS_URL = `${API_BASE_URL}/docs`;

function isTestRuntime() {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
}

async function requestJson(path, options = {}) {
  if (isTestRuntime() && !options.allowInTest) {
    return { ok: false, offline: true, status: 0, data: null };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = setTimeout(() => controller?.abort(), options.timeoutMs || 6500);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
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
  }
}

export const fetchHealth = (opts) => requestJson('/api/health', opts);
export const fetchCoffee = (opts) => requestJson('/api/desk/coffee', opts);
export const brewCoffeeRemote = (opts) => requestJson('/api/desk/coffee', { method: 'POST', ...opts });
export const fetchActivity = (opts) => requestJson('/api/activity', opts);
export const fetchPings = (opts) => requestJson('/api/pings', opts);
export const sendVisitorPing = (opts) => requestJson('/api/pings', { method: 'POST', ...opts });
export const askPortfolioAI = (question, opts) =>
  requestJson('/api/ask', { method: 'POST', body: { question }, timeoutMs: 15000, ...opts });
export const submitContactMessage = (payload, opts) =>
  requestJson('/api/contact', {
    method: 'POST',
    body: payload,
    timeoutMs: 10000,
    allowInTest: true,
    ...opts,
  });
