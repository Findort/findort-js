// Findort JavaScript client. Works in browsers, Node 18+, Deno and Bun. No dependencies.
// @ts-check

export const DEFAULT_BASE_URL = 'https://api.findort.ch';
/** SDK version, the same as in package.json and in /sdk/<version>/ URLs. */
export const VERSION = '1.0.0';

export class FindortError extends Error {
  /** @param {number} status @param {string} code @param {string} message */
  constructor(status, code, message) {
    super(message);
    this.name = 'FindortError';
    this.status = status;
    this.code = code;
  }
}

/** @param {Record<string, unknown>} obj */
function toQuery(obj) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue;
    if (k === 'near' && typeof v === 'object') {
      const n = /** @type {any} */ (v);
      sp.set('near', Array.isArray(n) ? n.join(',') : `${n.lat},${n.lon}`);
    } else if (Array.isArray(v)) {
      sp.set(k, v.join(','));
    } else {
      sp.set(k, String(v));
    }
  }
  return sp.toString();
}

export class Findort {
  /**
   * @param {string | import('./index').FindortOptions} [keyOrOptions]
   * @param {import('./index').FindortOptions} [options]
   */
  constructor(keyOrOptions, options = {}) {
    const opts = typeof keyOrOptions === 'string' ? { ...options, key: keyOrOptions } : { ...(keyOrOptions ?? {}) };
    this.key = opts.key;
    this.baseUrl = (opts.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
    this.lang = opts.lang;
    this.country = opts.country;
    this.timeout = opts.timeout ?? 8000;
    this._fetch = opts.fetch ?? globalThis.fetch.bind(globalThis);
  }

  /**
   * Search places by text. Made for autocomplete.
   * @param {string} q
   * @param {import('./index').SearchOptions} [options]
   * @returns {Promise<import('./index').Place[]>}
   */
  async search(q, options = {}) {
    const { signal, ...rest } = options;
    const res = await this._get('/v1/search', { q, lang: this.lang, country: this.country, ...rest }, signal);
    return res.results;
  }

  /**
   * Find what is at a coordinate.
   * @param {number} lat
   * @param {number} lon
   * @param {import('./index').ReverseOptions} [options]
   * @returns {Promise<import('./index').Place[]>}
   */
  async reverse(lat, lon, options = {}) {
    const { signal, ...rest } = options;
    const res = await this._get('/v1/reverse', { lat, lon, lang: this.lang, ...rest }, signal);
    return res.results;
  }

  /**
   * The single best match for a text, or null.
   * @param {string} q
   * @param {import('./index').SearchOptions} [options]
   */
  async geocode(q, options = {}) {
    return (await this.search(q, { ...options, limit: 1 }))[0] ?? null;
  }

  /**
   * @param {string} path
   * @param {Record<string, unknown>} params
   * @param {AbortSignal} [signal]
   * @returns {Promise<{results: import('./index').Place[], attribution: string}>}
   */
  async _get(path, params, signal) {
    // Own controller instead of AbortSignal.any/timeout: works in older browsers and Node 18 too,
    // and tells a timeout (FindortError "timeout") apart from the caller aborting.
    const ctrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, this.timeout);
    const onAbort = () => ctrl.abort();
    if (signal) {
      if (signal.aborted) ctrl.abort();
      else signal.addEventListener('abort', onAbort, { once: true });
    }
    /** @type {Record<string, string>} */
    const headers = { Accept: 'application/json' };
    if (this.key) headers.Authorization = `Bearer ${this.key}`;
    try {
      // No redirects: the key must never travel to another address.
      const res = await this._fetch(`${this.baseUrl}${path}?${toQuery(params)}`, { headers, signal: ctrl.signal, redirect: 'error' });
      let body;
      try { body = await res.json(); } catch { body = null; }
      if (!res.ok) {
        throw new FindortError(res.status, body?.error?.code ?? 'http_error', body?.error?.message ?? `HTTP ${res.status}`);
      }
      return body;
    } catch (e) {
      if (e instanceof FindortError) throw e;
      if (timedOut) throw new FindortError(0, 'timeout', `No answer within ${this.timeout} ms`);
      if (signal?.aborted) throw e; // the caller's own abort stays an AbortError
      throw new FindortError(0, 'network_error', /** @type {Error} */ (e).message || 'Network error');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }
}

/**
 * Wraps a search so only the latest call resolves; older ones are aborted.
 * Use it for "search as you type": it waits for a typing pause (`wait`, ms) and
 * skips queries shorter than `minLength` characters, which resolve to `[]` without
 * a request. That saves requests and quota and gives better first results.
 * @param {Findort} client
 * @param {number | import('./index').AutocompleteOptions} [opts] options, or just `wait`
 */
export function autocomplete(client, opts = {}) {
  const { wait = 200, minLength = 3 } = typeof opts === 'number' ? { wait: opts } : opts;
  /** @type {AbortController | null} */
  let ctrl = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  /**
   * @param {string} q
   * @param {import('./index').SearchOptions} [options]
   * @returns {Promise<import('./index').Place[]>}
   */
  return (q, options = {}) => {
    ctrl?.abort();
    clearTimeout(timer);
    const mine = (ctrl = new AbortController());
    if (q.trim().length < Math.max(1, minLength)) return Promise.resolve([]);
    return new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        client.search(q, { ...options, signal: mine.signal }).then(resolve, (e) => {
          if (mine.signal.aborted) resolve([]);
          else reject(e);
        });
      }, wait);
      mine.signal.addEventListener('abort', () => resolve([]), { once: true });
    });
  };
}

export default Findort;
