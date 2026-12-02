# Changelog

All notable changes to this package. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.1.0] - 2026-12-02

### Added
- `autocomplete(client, { wait, minLength })`: queries shorter than `minLength` resolve to `[]`
  without a request. A number as second argument still sets `wait`.

### Changed
- Fewer requests while typing: `autocomplete` and `<findort-search>` now wait 200 ms (was 150)
  and search from 3 characters (was 1 for `autocomplete`, 2 for `<findort-search>`).
  Set `debounce` and `min-length` (or `wait` and `minLength`) to keep the old behaviour.

## [1.0.0] - 2026-12-02

First release.

### Added
- `Findort` client with `search`, `geocode` and `reverse`, and `autocomplete` for search as you type.
- `<findort-search>` Web Component (form-associated, themeable with CSS custom properties).
- Default address of the API: `https://api.findort.ch`.
- Timeouts are reported as `FindortError` with code `timeout`, network failures as `network_error`.
  Your own `AbortSignal` still rejects with an `AbortError`.
- The client never follows redirects, so the key cannot travel to another address.
- `<findort-search>` warns in the console when it gets a secret key (`sk_…`).

[Unreleased]: https://github.com/Findort/findort-js/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/Findort/findort-js/releases/tag/v1.1.0
[1.0.0]: https://github.com/Findort/findort-js/releases/tag/v1.0.0
