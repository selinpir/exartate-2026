import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDecimal,
  formatDuration,
  formatInteger,
  formatPercentage,
  formatTime,
} from '../../src/i18n/utils/formatters';

describe('localized formatters', () => {
  it('formats integers in Turkish and English', () => {
    expect(formatInteger(12_486, 'tr')).toBe('12.486');
    expect(formatInteger(12_486, 'en')).toBe('12,486');
  });

  it('formats decimal numbers in Turkish and English', () => {
    expect(formatDecimal(14.5, 'tr')).toBe('14,5');
    expect(formatDecimal(14.5, 'en')).toBe('14.5');
  });

  it('defines percentage input as a ratio between zero and one', () => {
    expect(formatPercentage(0.76, 'tr')).toBe('%76');
    expect(formatPercentage(0.76, 'en')).toBe('76%');
    expect(formatPercentage(76, 'en')).toBeNull();
  });

  it('formats dates without deriving a time zone from the language', () => {
    const date = new Date('2026-12-03T20:30:00.000Z');

    expect(formatDate(date, 'tr', 'UTC')).toBe('3 Aralık 2026');
    expect(formatDate(date, 'en', 'UTC')).toBe('December 3, 2026');
  });

  it('formats time independently from interface language', () => {
    const date = new Date('2026-12-03T20:30:00.000Z');

    expect(formatTime(date, 'tr', 'UTC')).toBe('20:30');
    expect(formatTime(date, 'en', 'UTC')).toBe('08:30 PM');
  });

  it('formats durations with locale-aware units', () => {
    expect(formatDuration(3661, 'en')).toContain('1 hr');
    expect(formatDuration(3661, 'tr')).toContain('1 sa.');
  });

  it.each([
    () => formatInteger(undefined, 'en'),
    () => formatDecimal(null, 'tr'),
    () => formatPercentage(Number.NaN, 'en'),
    () => formatDate('not-a-date', 'tr'),
    () => formatTime(undefined, 'en'),
    () => formatDuration(-1, 'tr'),
  ])('returns null instead of a fake value for invalid input', (format) => {
    expect(format()).toBeNull();
  });
});
