const DEFAULT_API_URL = import.meta.env.VITE_OPS_API_URL || 'https://arasa.tail5ad5ce.ts.net';
const URL_KEY = 'arasa_ops_api_url';
const SNAPSHOT_KEY = 'arasa_ops_last_snapshot';

let memoryToken = '';
try {
  sessionStorage.removeItem('arasa_ops_token');
} catch {
  // Ignore storage access errors
}

export function getApiUrl() {
  return (localStorage.getItem(URL_KEY) || DEFAULT_API_URL).replace(/\/$/, '');
}

export function setApiUrl(url) {
  localStorage.setItem(URL_KEY, String(url || DEFAULT_API_URL).trim().replace(/\/$/, ''));
}

export function getToken() {
  return memoryToken;
}

export function setToken(token) {
  memoryToken = token || '';
}

export function clearLegacySnapshot() {
  try {
    localStorage.removeItem(SNAPSHOT_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export async function opsFetch(path, opts = {}) {
  const base = getApiUrl();
  const token = getToken();
  const headers = { ...(opts.headers || {}) };
  if (opts.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers,
    body: opts.body !== undefined && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
    signal: opts.signal || AbortSignal.timeout(8000),
  });

  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function openLogStream(containerId, onLine, onError) {
  const controller = new AbortController();
  const base = getApiUrl();
  const token = getToken();

  (async () => {
    try {
      const res = await fetch(`${base}/api/containers/${encodeURIComponent(containerId)}/logs/stream?tail=120`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        throw new Error(`Stream HTTP ${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const evt of events) {
          const dataLine = evt.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          try {
            onLine(JSON.parse(dataLine.slice(6)));
          } catch {
            // Skip malformed frame
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        onError?.(err.message);
      }
    }
  })();

  return () => controller.abort();
}
