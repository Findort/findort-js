// <findort-search>: an address/place search field. Framework-free Web Component.
//
//   <script type="module" src="https://api.findort.ch/sdk/v1/search.js"></script>
//   <findort-search key="pk_…" country="ch" lang="de" name="address"></findort-search>
//
//   el.addEventListener('findort-select', (e) => console.log(e.detail.place));
//
// Attributes: key, base-url, lang, country, types, limit, near ("lat,lon"),
// placeholder, value, name (form field), min-length, debounce.
// Styling: CSS custom properties --findort-accent, --findort-bg, --findort-fg,
// --findort-muted, --findort-border, --findort-radius, --findort-font, or ::part(input|list|option).

import { Findort, autocomplete } from './findort.js';

const ICONS = {
  address: 'M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z',
  poi: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z',
  street: 'M9 3 7 21M15 3l2 18M12 5v2m0 4v2m0 4v2',
  city: 'M3 21V9l6-3v15M9 21V3l12 4v14M13 9h2m-2 4h2m-2 4h2',
};

const CSS = `
:host { display: block; position: relative; font: var(--findort-font, inherit); color: var(--findort-fg, #14161a); }
input {
  box-sizing: border-box; width: 100%; font: inherit; color: inherit;
  padding: .7em .9em .7em 2.4em; border: 1px solid var(--findort-border, #d6d6cf);
  border-radius: var(--findort-radius, 10px); background: var(--findort-bg, #fff) no-repeat .85em center / 1.1em;
  outline: none; transition: border-color .15s, box-shadow .15s;
}
input:focus { border-color: var(--findort-accent, #ffc531); box-shadow: 0 0 0 3px color-mix(in srgb, var(--findort-accent, #ffc531) 35%, transparent); }
.pin { position: absolute; left: .85em; top: 50%; translate: 0 -50%; width: 1.1em; height: 1.1em; pointer-events: none; color: var(--findort-muted, #8a8a84); }
ul {
  position: absolute; z-index: 1000; left: 0; right: 0; top: calc(100% + 4px); margin: 0; padding: 4px;
  list-style: none; background: var(--findort-bg, #fff); border: 1px solid var(--findort-border, #d6d6cf);
  border-radius: var(--findort-radius, 10px); box-shadow: 0 10px 30px rgb(0 0 0 / .12); max-height: 22em; overflow: auto;
}
ul[hidden] { display: none; }
li[role=option] { display: flex; gap: .7em; align-items: center; padding: .55em .65em; border-radius: calc(var(--findort-radius, 10px) - 4px); cursor: pointer; }
li[aria-selected=true] { background: color-mix(in srgb, var(--findort-accent, #ffc531) 22%, transparent); }
li svg { flex: none; width: 1.1em; height: 1.1em; color: var(--findort-muted, #8a8a84); }
.main { display: block; font-weight: 550; }
.sub { display: block; font-size: .85em; color: var(--findort-muted, #8a8a84); }
mark { background: none; color: inherit; font-weight: 750; }
.foot { padding: .4em .65em .2em; font-size: .72em; color: var(--findort-muted, #8a8a84); text-align: right; }
.foot a { color: inherit; }
.empty { padding: .6em .65em; color: var(--findort-muted, #8a8a84); }
`;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function highlight(text, q) {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  let out = esc(text);
  for (const w of words) {
    out = out.replace(new RegExp(`(^|[\\s,(-])(${esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '$1<mark>$2</mark>');
  }
  return out;
}

function icon(type) {
  const d = ICONS[type] ?? (type === 'poi' ? ICONS.poi : ICONS.city);
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

let uid = 0;

export class FindortSearch extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = ['placeholder', 'value', 'disabled'];

  constructor() {
    super();
    this._id = `findort-${++uid}`;
    this._results = [];
    this._active = -1;
    this._query = '';
    this.selected = null;
    this._internals = 'attachInternals' in this ? this.attachInternals() : null;
    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    root.innerHTML = `
      <style>${CSS}</style>
      <svg class="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input part="input" type="text" role="combobox" autocomplete="off" spellcheck="false"
        aria-autocomplete="list" aria-expanded="false" aria-controls="${this._id}-list">
      <ul part="list" id="${this._id}-list" role="listbox" hidden></ul>`;
    this.input = root.querySelector('input');
    this.list = root.querySelector('ul');

    this.input.addEventListener('input', () => this._onInput());
    this.input.addEventListener('keydown', (e) => this._onKey(e));
    this.input.addEventListener('blur', () => setTimeout(() => this._close(), 120));
    this.input.addEventListener('focus', () => { if (this._results.length) this._open(); });
    this.list.addEventListener('mousedown', (e) => e.preventDefault());
    this.list.addEventListener('click', (e) => {
      const li = /** @type {HTMLElement} */ (e.target).closest('li[data-i]');
      if (li) this._select(Number(li.dataset.i));
    });
  }

  connectedCallback() {
    const en = (this.getAttribute('lang') ?? document.documentElement.lang ?? '').startsWith('en');
    this._empty = en ? 'Nothing found' : 'Nichts gefunden';
    this.input.placeholder = this.getAttribute('placeholder') ?? (en ? 'Search address or place' : 'Adresse oder Ort suchen');
    if (this.hasAttribute('value')) this.input.value = this.getAttribute('value');
    this.input.disabled = this.hasAttribute('disabled');
    const key = this.getAttribute('key') ?? '';
    // A secret key in a web page is public: anyone can copy it from the HTML.
    if (key.startsWith('sk_')) console.warn('<findort-search>: secret keys (sk_) do not belong in a web page. Use a public key (pk_) with your domain as origin.');
    this._client = new Findort({
      key: this.getAttribute('key') ?? undefined,
      baseUrl: this.getAttribute('base-url') ?? undefined,
      lang: this.getAttribute('lang') ?? (document.documentElement.lang.slice(0, 2) || undefined),
      country: this.getAttribute('country') ?? undefined,
    });
    this._search = autocomplete(this._client, {
      wait: Number(this.getAttribute('debounce') ?? 200),
      minLength: Number(this.getAttribute('min-length') ?? 3),
    });
    this._sync();
  }

  attributeChangedCallback(name, _old, val) {
    if (!this.input) return;
    if (name === 'placeholder') this.input.placeholder = val ?? '';
    if (name === 'value') { this.input.value = val ?? ''; this._sync(); }
    if (name === 'disabled') this.input.disabled = val !== null;
  }

  get value() { return this.input.value; }
  set value(v) { this.input.value = v ?? ''; this.selected = null; this._sync(); }

  focus(opts) { this.input.focus(opts); }
  clear() { this.value = ''; this._results = []; this._close(); }

  _sync() {
    this._internals?.setFormValue(this.input.value);
  }

  async _onInput() {
    const q = this.input.value;
    this._query = q;
    this.selected = null;
    this._sync();
    if (q.trim().length < Number(this.getAttribute('min-length') ?? 3)) { this._results = []; this._close(); return; }
    const near = this.getAttribute('near');
    try {
      const results = await this._search(q, {
        limit: Number(this.getAttribute('limit') ?? 6),
        types: this.getAttribute('types') ?? undefined,
        near: near ?? undefined,
      });
      if (q !== this._query) return;
      this._results = results;
      this._active = results.length ? 0 : -1;
      this._render();
    } catch (err) {
      this.dispatchEvent(new CustomEvent('findort-error', { detail: { error: err }, bubbles: true, composed: true }));
    }
  }

  _render() {
    const q = this._query;
    if (!this._results.length) {
      this.list.innerHTML = `<li class="empty" role="presentation">${esc(this._empty ?? 'Nichts gefunden')}</li>`;
    } else {
      this.list.innerHTML = this._results.map((p, i) => {
        const [main, ...rest] = p.label.split(', ');
        return `<li part="option" role="option" id="${this._id}-${i}" data-i="${i}" aria-selected="${i === this._active}">
          ${icon(p.type)}<span><span class="main">${highlight(main, q)}</span><span class="sub">${esc(rest.join(', ') || p.address?.country || '')}</span></span></li>`;
      }).join('') + `<li class="foot" role="presentation">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>${
        this._results.some((p) => /^(CH|LI)A/.test(p.id)) ? ' · <a href="https://www.swisstopo.admin.ch" target="_blank" rel="noopener">swisstopo</a>' : ''} · findort</li>`;
    }
    this.input.setAttribute('aria-activedescendant', this._active >= 0 ? `${this._id}-${this._active}` : '');
    this._open();
  }

  _open() { this.list.hidden = false; this.input.setAttribute('aria-expanded', 'true'); }
  _close() { this.list.hidden = true; this.input.setAttribute('aria-expanded', 'false'); }

  _move(delta) {
    if (!this._results.length) return;
    this._active = (this._active + delta + this._results.length) % this._results.length;
    for (const li of this.list.querySelectorAll('li[data-i]')) {
      li.setAttribute('aria-selected', String(Number(li.dataset.i) === this._active));
    }
    this.input.setAttribute('aria-activedescendant', `${this._id}-${this._active}`);
    this.list.querySelector(`[data-i="${this._active}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  _onKey(e) {
    const open = !this.list.hidden;
    if (e.key === 'ArrowDown') { e.preventDefault(); open ? this._move(1) : this._results.length && this._open(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this._move(-1); }
    else if (e.key === 'Enter' && open && this._active >= 0) { e.preventDefault(); this._select(this._active); }
    else if (e.key === 'Escape') { this._close(); }
  }

  _select(i) {
    const place = this._results[i];
    if (!place) return;
    this.selected = place;
    this.input.value = place.label;
    this._sync();
    this._close();
    this.dispatchEvent(new CustomEvent('findort-select', { detail: { place }, bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

if (!customElements.get('findort-search')) customElements.define('findort-search', FindortSearch);

export { Findort };
/** Internal helpers, exported for the tests only. */
export const __test = { esc, highlight };
