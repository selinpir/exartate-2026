# Performance & Accessibility Audit

Final audit date: 2026-12-06

All archive inputs used in this audit were synthetic. No real user archive was used.

## Results

| Check                                  | Status  | Result                                                                                                                                                         |
| -------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Large archive analysis                 | PASS    | 50,000 records / 8,254,509 bytes processed in 213.5 ms; sampled peak heap increase 0.7 MiB.                                                                    |
| Worker responsiveness and cancellation | PASS    | With a 200,000-record / 32,151,273-byte synthetic file, the cancel control was available after 12 ms and the upload screen returned 389 ms after cancellation. |
| Basic Playwright user journey          | PASS    | Production build: home → upload → Worker analysis → story navigation → share panel → PNG download.                                                             |
| Chromium mobile compatibility          | PASS    | Chromium viewport emulation at 390 × 844; document and story canvas had no horizontal overflow and primary controls remained available.                        |
| WebKit mobile compatibility            | PENDING | No local Playwright WebKit runtime was available; no dependency or browser download was added solely for this audit.                                           |
| Real mobile Safari device              | PENDING | No physical iOS device was available.                                                                                                                          |
| Real mobile Chrome device              | PENDING | No physical Android device was available.                                                                                                                      |
| Keyboard navigation                    | PASS    | Arrow-key story navigation moved 01 → 02; interactive controls did not trigger story navigation.                                                               |
| Dialog focus management                | PASS    | Focus enters the close control, background content is inert, Escape closes the dialog, and focus returns to Share.                                             |
| axe accessibility rules                | PASS    | Story player and share dialog passed automated axe rules. Color contrast was excluded because jsdom cannot calculate rendered contrast.                        |
| Rendered color contrast                | PENDING | Not measured with axe in a real browser.                                                                                                                       |
| Story PNG export                       | PASS    | 1080 × 1920, 129,328 bytes; export surface 1080 × 1920 with no overflow.                                                                                       |
| Square PNG export                      | PASS    | 1080 × 1080, 85,538 bytes; export surface 1080 × 1080 with no overflow.                                                                                        |
| PNG personal-data check                | PASS    | Synthetic post text and archive/account/tweet identifiers were absent; only aggregate analysis content and the project brand were rendered.                    |
| Production browser console             | PASS    | No warning or error entries during the tested journey.                                                                                                         |

## Fixes

- Added the missing `progressbar` semantics and value attributes to the story progress indicator.
- Restored focus only after the share dialog unmounts, so the trigger is no longer inert when focused.
- Changed current-story share-card metrics to a two-column grid to prevent 9:16 export clipping.

## Automated verification

- TypeScript: PASS
- ESLint: PASS
- Vitest: PASS — 26 files, 295 tests
- Production build: PASS

## Measurement limits

The analysis duration and heap sample are local Node/Vitest measurements, not a mobile-device memory profile. Chromium results are browser viewport emulation; they are not real-device results. WebKit, physical-device behavior, and real-browser axe color-contrast verification remain pending release checks.
