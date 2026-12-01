# Changelog

All notable changes to this package. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.2] - 2026-12-01

### Fixed
- The default address of the API is `https://api.findort.ch` (was `https://api.findort.com`, a
  domain Findort does not use). Links in the docs and package metadata point to findort.ch.

## [1.0.1] - 2026-12-01

### Changed
- Timeouts are reported as `FindortError` with code `timeout`, network failures as `network_error`.
  Your own `AbortSignal` still rejects with an `AbortError`.
- The client never follows redirects, so the key cannot travel to another address.
- `<findort-search>` warns in the console when it gets a secret key (`sk_…`).

## [1.0.0] - 2026-11-30

### Added
- `Findort` client with `search`, `geocode` and `reverse`, and `autocomplete` for search as you type.
- `<findort-search>` Web Component (form-associated, themeable with CSS custom properties).

[Unreleased]: https://github.com/Findort/findort-js/compare/v1.0.2...HEAD
[1.0.2]: https://github.com/Findort/findort-js/releases/tag/v1.0.2
[1.0.1]: https://github.com/Findort/findort-js/releases/tag/v1.0.1
[1.0.0]: https://github.com/Findort/findort-js/releases/tag/v1.0.0
