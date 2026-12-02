import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Findort, FindortError, autocomplete } from '../src/findort.js';

function fake(status, body, seen = []) {
  return async (url, init) => {
    seen.push({ url: new URL(url), init });
    return new Response(JSON.stringify(body), { status });
  };
}

test('search sends key, defaults and options', async () => {
  const seen = [];
  const o = new Findort('sk_x', { baseUrl: 'http://api.test/', lang: 'de', country: ['ch', 'li'], fetch: fake(200, { results: [{ id: 'N1' }] }, seen) });
  const r = await o.search('Bern', { near: { lat: 46.9, lon: 7.4 }, types: ['address', 'poi'], limit: 3 });
  assert.equal(r[0].id, 'N1');
  const u = seen[0].url;
  assert.equal(u.pathname, '/v1/search');
  assert.equal(u.searchParams.get('country'), 'ch,li');
  assert.equal(u.searchParams.get('near'), '46.9,7.4');
  assert.equal(u.searchParams.get('types'), 'address,poi');
  assert.equal(seen[0].init.headers.Authorization, 'Bearer sk_x');
});

test('errors become FindortError', async () => {
  const o = new Findort({ fetch: fake(429, { error: { code: 'rate_limited', message: 'slow down' } }) });
  await assert.rejects(o.search('x'), (e) => e instanceof FindortError && e.status === 429 && e.code === 'rate_limited');
});

test('geocode and reverse', async () => {
  const seen = [];
  const o = new Findort({ baseUrl: 'http://api.test', fetch: fake(200, { results: [] }, seen) });
  assert.equal(await o.geocode('nowhere'), null);
  await o.reverse(46.9, 7.4);
  assert.equal(seen[0].url.searchParams.get('limit'), '1');
  assert.equal(seen[1].url.pathname, '/v1/reverse');
});

test('autocomplete only resolves the latest query', async () => {
  const seen = [];
  const o = new Findort({ baseUrl: 'http://api.test', fetch: fake(200, { results: [{ id: 'N1' }] }, seen) });
  const ac = autocomplete(o, 20);
  const a = ac('Be');
  const b = ac('Bern');
  assert.deepEqual(await a, []);
  assert.equal((await b)[0].id, 'N1');
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url.searchParams.get('q'), 'Bern');
});

test('autocomplete skips queries shorter than minLength and keeps a numeric wait', async () => {
  const seen = [];
  const o = new Findort({ baseUrl: 'http://api.test', fetch: fake(200, { results: [{ id: 'N1' }] }, seen) });
  const ac = autocomplete(o, { wait: 10, minLength: 3 });
  assert.deepEqual(await ac('Be '), []);
  assert.equal(seen.length, 0);
  assert.equal((await ac('Ber'))[0].id, 'N1');
  assert.equal(seen.length, 1);

  const loose = autocomplete(o, { wait: 10, minLength: 1 });
  assert.equal((await loose('B'))[0].id, 'N1');
  const numeric = autocomplete(o, 10); // wait only, minLength stays 3
  assert.deepEqual(await numeric('Be'), []);
  assert.equal(seen.length, 2);
});

test('timeout and network errors become FindortError; no redirects; the caller may still abort', async () => {
  const hang = (url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
  const slow = new Findort({ timeout: 20, fetch: hang });
  await assert.rejects(slow.search('x'), (e) => e instanceof FindortError && e.code === 'timeout' && e.status === 0);

  const down = new Findort({ fetch: async () => { throw new TypeError('fetch failed'); } });
  await assert.rejects(down.search('x'), (e) => e instanceof FindortError && e.code === 'network_error');

  const seen = [];
  await new Findort({ fetch: fake(200, { results: [] }, seen) }).search('x');
  assert.equal(seen[0].init.redirect, 'error', 'the key never follows a redirect');

  const ctrl = new AbortController();
  const p = new Findort({ timeout: 5000, fetch: hang }).search('x', { signal: ctrl.signal });
  ctrl.abort();
  await assert.rejects(p, (e) => e.name === 'AbortError');
});
