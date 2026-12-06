import { it, expect } from 'vitest';
import {
  normalizeCount,
  normalizeDate,
} from '../../../src/core/normalization/values';
import {
  analysisPeriod,
  localCalendar,
} from '../../../src/core/normalization/analysisPeriod';
import { jan1 } from '../../fixtures/synthetic/normalization';

it.each([
  ['128', 128],
  [128, 128],
  [0, 0],
  ['0', 0],
  [String(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER],
] as const)('converts %j without losing integer precision', (input, n) =>
  expect(normalizeCount(input)).toEqual({ value: n, state: 'valid' }),
);
it.each([
  [null, 'null'],
  [undefined, 'missing'],
  ['', 'empty'],
  [' ', 'empty'],
  [NaN, 'invalid'],
  [Infinity, 'invalid'],
  [-1, 'invalid'],
  ['-2', 'invalid'],
  [12.9, 'invalid'],
  ['12.9', 'invalid'],
  ['128abc', 'invalid'],
  [{}, 'invalid'],
  ['9007199254740992', 'invalid'],
  [Number.MAX_SAFE_INTEGER + 1, 'invalid'],
  ['1e4', 'invalid'],
] as const)('classifies unavailable count %#', (input, state) =>
  expect(normalizeCount(input)).toEqual({ value: null, state }),
);
it.each([
  [jan1, '2026-01-01T00:00:00.000Z'],
  ['Thu Jan 01 00:15:23 +0530 2026', '2025-12-31T18:45:23.000Z'],
  ['Thu Dec 31 23:15:00 -0345 2026', '2027-01-01T03:00:00.000Z'],
  ['Thu Feb 29 12:00:00 +0000 2024', '2024-02-29T12:00:00.000Z'],
  ['Sun Mar 08 01:59:59 -0500 2026', '2026-03-08T06:59:59.000Z'],
  ['Sun Mar 08 03:00:00 -0400 2026', '2026-03-08T07:00:00.000Z'],
  ['Sun Nov 01 01:30:00 -0400 2026', '2026-11-01T05:30:00.000Z'],
  ['Sun Nov 01 01:30:00 -0500 2026', '2026-11-01T06:30:00.000Z'],
])('parses %s with an explicit offset', (input, iso) =>
  expect(normalizeDate(input).value).toBe(Date.parse(iso)),
);
it.each([
  ['Tue Feb 29 01:00:00 +0000 2025', 'invalid'],
  ['Sat Feb 31 00:00:00 +0000 2024', 'invalid'],
  ['Fri Jan 01 00:00:00 +0000 2026', 'invalid'],
  ['Thu Jan 01 00:00:00 +2461 2026', 'invalid'],
  ['Thu Jan 01 24:00:00 +0000 2026', 'invalid'],
  ['01/02/26', 'invalid'],
  [undefined, 'missing'],
  [null, 'null'],
  ['', 'empty'],
  [0, 'invalid'],
] as const)(
  'rejects ambiguous, missing or impossible dates %#',
  (input, state) =>
    expect(normalizeDate(input)).toEqual({ value: null, state }),
);
it.each([
  ['Europe/Istanbul', '2025-12-31T21:00:00Z', '2026-12-01T21:00:00Z'],
  ['America/New_York', '2026-01-01T05:00:00Z', '2026-12-02T05:00:00Z'],
  ['Europe/London', '2026-01-01T00:00:00Z', '2026-12-02T00:00:00Z'],
  ['Asia/Kathmandu', '2025-12-31T18:15:00Z', '2026-12-01T18:15:00Z'],
])('uses local period boundaries for %s', (timezone, start, end) => {
  const p = analysisPeriod({ timezone });
  expect([p.startInclusive, p.endExclusive]).toEqual([
    Date.parse(start),
    Date.parse(end),
  ]);
});
it('uses actual zone rules separately at each year boundary', () => {
  const p = analysisPeriod({ timezone: 'Europe/Istanbul', year: 2016 });
  expect(p.startInclusive).toBe(Date.UTC(2015, 11, 31, 22));
  expect(p.endExclusive).toBe(Date.UTC(2016, 11, 31, 21));
});
it('maps UTC instants to skipped and repeated local hours with the selected zone', () => {
  const ny = localCalendar('America/New_York');
  expect(ny.partsAt(Date.UTC(2026, 2, 8, 6, 59))).toEqual({
    year: 2026,
    month: 3,
    day: 8,
    hour: 1,
  });
  expect(ny.partsAt(Date.UTC(2026, 2, 8, 7))).toEqual({
    year: 2026,
    month: 3,
    day: 8,
    hour: 3,
  });
  expect(ny.partsAt(Date.UTC(2026, 10, 1, 5, 30))).toEqual(
    ny.partsAt(Date.UTC(2026, 10, 1, 6, 30)),
  );
});
it.each([
  [2025, 'upcoming'],
  [2026, 'inProgress'],
  [2027, 'ended'],
] as const)(
  'keeps calendar status separate from evidence at %i',
  (y, status) => {
    expect(
      analysisPeriod({
        timezone: 'UTC',
        referenceTimestamp: Date.UTC(y, 3, 1),
      }),
    ).toMatchObject({
      calendarStatus: status,
      coverageStatus: 'unknown',
      cutoffExclusive: null,
    });
  },
);
