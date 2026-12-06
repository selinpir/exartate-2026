import { fail } from '../../features/archive/archiveErrors';
import type { AnalysisPeriod, PeriodOptions } from './types';

// Locate the first UTC millisecond of a local Gregorian date using the zone's
// actual rules, including transitions at midnight and non-hour offsets.
function startOfDate(
  civilDate: number,
  calendar: ReturnType<typeof localCalendar>,
) {
  let lo = civilDate - 2 * 86400000,
    hi = civilDate + 2 * 86400000;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const { year, month, day } = calendar.partsAt(mid);
    if (Date.UTC(year, month - 1, day) < civilDate) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
export function localCalendar(timezone?: string) {
  if (
    timezone !== undefined &&
    (typeof timezone !== 'string' || /^[+-]/u.test(timezone))
  )
    fail('INVALID_TIMEZONE');
  let calendar: Intl.DateTimeFormat;
  try {
    calendar = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: timezone,
    });
  } catch {
    fail('INVALID_TIMEZONE');
  }
  return {
    timezone: calendar.resolvedOptions().timeZone,
    partsAt(timestamp: number) {
      if (!Number.isSafeInteger(timestamp) || Math.abs(timestamp) > 8.64e15)
        fail('INVALID_NORMALIZATION_INPUT');
      const fields = { year: 0, month: 0, day: 0, hour: 0 };
      for (const { type, value } of calendar.formatToParts(timestamp)) {
        if (
          type === 'year' ||
          type === 'month' ||
          type === 'day' ||
          type === 'hour'
        )
          fields[type] = Number(value);
      }
      return fields;
    },
  };
}
export function analysisPeriod(options: PeriodOptions = {}): AnalysisPeriod {
  const { year = 2026, timezone, referenceTimestamp } = options;
  if (!Number.isInteger(year) || year < 1000 || year > 9998)
    fail('INVALID_ANALYSIS_YEAR');
  if (
    referenceTimestamp !== undefined &&
    (!Number.isSafeInteger(referenceTimestamp) ||
      Math.abs(referenceTimestamp) > 8.64e15)
  )
    fail('INVALID_NORMALIZATION_INPUT');
  const calendar = localCalendar(timezone);
  const startInclusive = startOfDate(Date.UTC(year, 0, 1), calendar);
  const endExclusive = startOfDate(
    year === 2026 ? Date.UTC(2026, 11, 2) : Date.UTC(year + 1, 0, 1),
    calendar,
  );
  return {
    year,
    timezone: calendar.timezone,
    startInclusive,
    endExclusive,
    cutoffExclusive: null,
    coverageStatus: 'unknown',
    calendarStatus:
      referenceTimestamp === undefined
        ? 'unknown'
        : referenceTimestamp < startInclusive
          ? 'upcoming'
          : referenceTimestamp < endExclusive
            ? 'inProgress'
            : 'ended',
  };
}
