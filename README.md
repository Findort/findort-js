# Findort for JavaScript

[![CI](https://github.com/Findort/findort-js/actions/workflows/ci.yml/badge.svg)](https://github.com/Findort/findort-js/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/findort.svg)](https://www.npmjs.com/package/findort)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Geocoding and address autocomplete on OpenStreetMap, with a tiny client and the
`<findort-search>` Web Component. No dependencies. Works in browsers, Node 18+, Deno and Bun.

> **Deutsch:** Offizielle JavaScript-Library für die [Findort](https://findort.ch)-API:
> Adressen und Orte suchen, Koordinaten auflösen und ein fertiges Suchfeld als Web Component.
> Die Dokumentation auf Deutsch steht auf [findort.ch](https://findort.ch).

You need an API key from [findort.ch](https://findort.ch): a public key (`pk_…`) for web pages,
restricted to your domain, or a secret key (`sk_…`) for servers. Never put a secret key in a web page.

## Web Component (no build step)

```html
<script type="module" src="https://api.findort.ch/sdk/v1/search.js"></script>

<findort-search key="pk_…" country="ch" lang="de" name="address"></findort-search>

<script>
  document.querySelector('findort-search')
    .addEventListener('findort-select', (e) => console.log(e.detail.place));
</script>
```

`/sdk/v1/…` always serves the newest 1.x. For a fixed version, use `/sdk/1.0.0/search.js`:
it never changes, so you can cache it forever and pin it with Subresource Integrity.

**Attributes:** `key`, `base-url`, `lang`, `country`, `types`, `limit`, `near` (`"lat,lon"`),
`placeholder`, `value`, `name` (form field), `min-length` (default 3), `debounce` (ms, default 200).

The field searches only after a short typing pause and from three characters on. That keeps
the number of requests (and your quota) low and gives better results than one or two letters.
Lower the values for a snappier feel, for example `min-length="2" debounce="150"`.

**Events:** `findort-select` (`detail.place`), `findort-error` (`detail.error`), `change`.
The element is form-associated: with a `name`, the chosen label is submitted with the form.

**Styling:** CSS custom properties `--findort-accent`, `--findort-bg`, `--findort-fg`,
`--findort-muted`, `--findort-border`, `--findort-radius`, `--findort-font`, or
`::part(input)`, `::part(list)`, `::part(option)`.

## Client

```bash
npm install findort
```

```js
import { Findort, autocomplete } from 'findort';

const findort = new Findort('pk_…', { lang: 'de', country: 'ch' });

const places = await findort.search('Zytglogge');           // list of places
const place = await findort.geocode('Bundesplatz 3, Bern');  // best match or null
const here = await findort.reverse(46.9465, 7.4443);         // what is at this point

// waits for a 200 ms typing pause, needs 3 characters; only the latest call resolves
const suggest = autocomplete(findort, { wait: 200, minLength: 3 });
input.addEventListener('input', async () => render(await suggest(input.value)));
```

With a bundler, the Web Component is `import 'findort/search';`.

### Options

| Option | Default | |
|---|---|---|
| `key` | none | `pk_…` in the browser, `sk_…` on servers |
| `baseUrl` | `https://api.findort.ch` | |
| `lang` | none | language of results: `de`, `fr`, `it`, `en` |
| `country` | none | `"ch"` or `["ch", "li"]` |
| `timeout` | `8000` | ms |
| `fetch` | `globalThis.fetch` | your own fetch, e.g. for tests |

Per call: `limit`, `lang`, `country`, `near`, `bbox`, `types`, `signal` (search) and
`limit`, `lang`, `radius`, `types`, `signal` (reverse). Types are in [`src/index.d.ts`](src/index.d.ts).

### Errors

Everything that goes wrong is a `FindortError` with `status` and `code`, for example
`invalid_key`, `origin_not_allowed`, `rate_limited` or `quota_exceeded`. `timeout` and
`network_error` (status 0) come from the client. Your own `AbortSignal` still rejects with
an `AbortError`. The client never follows redirects, so your key cannot travel to another address.

## Development

```bash
npm ci
npm test        # node --test
npm run lint    # ESLint and TypeScript
```

Issues and pull requests are welcome here. Releases: see [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).
