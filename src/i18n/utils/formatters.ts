import type { SupportedLanguage } from '../types';

const locales: Record<SupportedLanguage, string> = {
  tr: 'tr-TR',
  en: 'en-US',
};

type OptionalNumber = number | null | undefined;
type OptionalDate = Date | number | string | null | undefined;

function isValidNumber(value: OptionalNumber): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function toValidDate(value: OptionalDate): Date | null {
  if (value === null || value === undefined) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatInteger(
  value: OptionalNumber,
  language: SupportedLanguage,
): string | null {
  if (!isValidNumber(value)) {
    return null;
  }

  return new Intl.NumberFormat(locales[language], {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDecimal(
  value: OptionalNumber,
  language: SupportedLanguage,
  maximumFractionDigits = 1,
): string | null {
  if (!isValidNumber(value) || maximumFractionDigits < 0) {
    return null;
  }

  return new Intl.NumberFormat(locales[language], {
    maximumFractionDigits,
  }).format(value);
}

/** Formats a ratio in the inclusive 0–1 range, not a 0–100 score. */
export function formatPercentage(
  ratio: OptionalNumber,
  language: SupportedLanguage,
  maximumFractionDigits = 0,
): string | null {
  if (
    !isValidNumber(ratio) ||
    ratio < 0 ||
    ratio > 1 ||
    maximumFractionDigits < 0
  ) {
    return null;
  }

  return new Intl.NumberFormat(locales[language], {
    style: 'percent',
    maximumFractionDigits,
  }).format(ratio);
}

export function formatDate(
  value: OptionalDate,
  language: SupportedLanguage,
  timeZone?: string,
): string | null {
  const date = toValidDate(value);

  if (!date) {
    return null;
  }

  return new Intl.DateTimeFormat(locales[language], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone,
  }).format(date);
}

export function formatTime(
  value: OptionalDate,
  language: SupportedLanguage,
  timeZone?: string,
): string | null {
  const date = toValidDate(value);

  if (!date) {
    return null;
  }

  return new Intl.DateTimeFormat(locales[language], {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(date);
}

export function formatDuration(
  totalSeconds: OptionalNumber,
  language: SupportedLanguage,
): string | null {
  if (!isValidNumber(totalSeconds) || totalSeconds < 0) {
    return null;
  }

  const wholeSeconds = Math.floor(totalSeconds);
  const hours = Math.floor(wholeSeconds / 3600);
  const minutes = Math.floor((wholeSeconds % 3600) / 60);
  const seconds = wholeSeconds % 60;
  const parts: string[] = [];
  const units: ReadonlyArray<[number, 'hour' | 'minute' | 'second']> = [
    [hours, 'hour'],
    [minutes, 'minute'],
    [seconds, 'second'],
  ];

  for (const [value, unit] of units) {
    if (value > 0 || (unit === 'second' && parts.length === 0)) {
      parts.push(
        new Intl.NumberFormat(locales[language], {
          style: 'unit',
          unit,
          unitDisplay: 'short',
        }).format(value),
      );
    }
  }

  return new Intl.ListFormat(locales[language], {
    style: 'short',
    type: 'unit',
  }).format(parts);
}
