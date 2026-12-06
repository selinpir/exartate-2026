[Türkçe](README.md) | **English**

# eXartate 2026

eXartate turns a local Twitter/X archive into an interactive, bilingual year-in-review. Archive parsing, normalization, analytics, story rendering, and PNG export all run in the browser; there is no application backend, database, account system, Twitter API, or OAuth flow.

## Experience

The `StoryPlayer` presents 12 responsive stories in Turkish or English:

1. Welcome
2. Twitter Report Card
3. Twitter Eras
4. Internet Dictionary
5. Your Obsession
6. Twitter DNA
7. Twitter Aura
8. Twitter Galaxy
9. Twitter Awards
10. Twitter Bingo
11. Internet Passport
12. Extended Wrapped — a compact six-part bonus level

Users can export the current story or an overall summary as a local 1080 × 1920 or 1080 × 1080 PNG. Missing archive data remains unknown; the application does not invent values.

## Technology

- React 19, TypeScript 6, and Vite 8
- i18next and react-i18next
- Web Workers for archive reading and the complete analysis pipeline
- html-to-image for on-device PNG generation
- Vitest, Testing Library, axe-core, ESLint, and Prettier

## Architecture

The browser reads only allowlisted archive files and fields. Untrusted archive JavaScript is parsed as data and never executed. A temporary Worker validates and normalizes records, produces typed `AnalysisReports`, and is terminated after success, cancellation, timeout, or failure. React receives reports rather than the raw archive.

See [Architecture](docs/ARCHITECTURE.md), [Archive format](docs/ARCHIVE_FORMAT.md), Data model, and Metrics.

## Local development

Use a current Node.js LTS release and npm.

```bash
npm ci
npm run dev
```

Vite prints the local application URL. `/dev/preview` is a development-only synthetic preview and is excluded from production builds.

## Validation

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm audit
```

The project includes automated tests for analytics, security, privacy, accessibility, and PNG generation.

The measured synthetic workload processed 50,000 records (8,254,509 bytes) in 213.5 ms with a sampled 0.7 MiB peak heap increase. A 200,000-record Worker task exposed cancellation after 12 ms and returned to the upload screen 389 ms after cancellation. These are local measurements, not real-device benchmarks. See Performance and accessibility.

## Privacy and release status

- Archives and analysis results remain in temporary browser memory.
- User data is not written to LocalStorage, SessionStorage, IndexedDB, Cache Storage, cookies, logs, or telemetry.
- Share cards are generated locally. Users should review images for personal information before sharing.
- Cloudflare Workers Free (Static Assets) is the static host; archive processing is separate from Cloudflare's technical access-data processing.

Previous builds passed local security, privacy, Chromium, keyboard, axe, and PNG checks. The latest export and topic analysis changes require final verification. Cloudflare edge verification, WebKit and physical-device testing, rendered color-contrast verification, and the legal review of technical-log retention and international transfers remain pending. The application is deployed on Cloudflare Workers.


## Notices

eXartate is an independent project and is not developed, sponsored, or endorsed by X Corp., Twitter, or Spotify. Third-party trademarks belong to their respective owners.

No open-source license is granted for the project's own source code. Dependency copyright and license notices are preserved in [THIRD_PARTY_LICENSES.txt](public/THIRD_PARTY_LICENSES.txt).

## Screenshots

<p align="center">
  <img src="images/landing.png" width="30%" alt="Landing Page">
  <img src="images/era.png" width="30%" alt="Twitter Eras">
  <img src="images/bingo.png" width="30%" alt="Twitter Bingo">
</p>

