import { test } from 'node:test';
import assert from 'node:assert/strict';

// Just enough of a browser for the module to load (the element is not rendered here).
globalThis.HTMLElement ??= class {};
globalThis.customElements ??= { get: () => undefined, define: () => {} };
const { __test: { esc, highlight } } = await import('../src/search.js');

test('result labels are escaped before anything is highlighted', () => {
  assert.equal(esc(`<img src=x onerror="alert(1)">'`), '&#60;img src=x onerror=&#34;alert(1)&#34;&#62;&#39;');
  assert.equal(esc(undefined), '');
  assert.equal(esc(42), '42');
  const out = highlight('<b>Bahnhof</b>strasse 1, Bern', 'bern');
  assert.ok(!out.includes('<b>'), 'markup from the API stays text');
  assert.match(out, /<mark>Bern<\/mark>/);
  assert.equal(highlight('Zürich', '"><script>'), 'Zürich', 'the query cannot inject markup either');
});
