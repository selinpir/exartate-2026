import { isCounter } from '../schemas/archiveFields';
import type { FieldState } from './types';

export interface NumericField {
  value: number | null;
  state: FieldState;
}
function unavailable(input: unknown): NumericField {
  if (input === undefined) return { value: null, state: 'missing' };
  if (input === null) return { value: null, state: 'null' };
  if (typeof input === 'string' && input.trim() === '')
    return { value: null, state: 'empty' };
  return { value: null, state: 'invalid' };
}
export function normalizeCount(input: unknown): NumericField {
  return isCounter(input)
    ? { value: Number(input), state: 'valid' }
    : unavailable(input);
}

const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const twitterDate =
  /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) ([A-Z][a-z]{2}) (\d{2}) (\d{2}):(\d{2}):(\d{2}) ([+-])(\d{2})(\d{2}) (\d{4})$/u;

export function normalizeDate(input: unknown): NumericField {
  const m = typeof input === 'string' ? twitterDate.exec(input) : null;
  if (!m) return unavailable(input);
  const [
    ,
    weekday,
    monthName,
    day,
    hour,
    minute,
    second,
    sign,
    offsetHour,
    offsetMinute,
    year,
  ] = m;
  const month = months.indexOf(monthName);
  const local = Date.UTC(+year, month, +day, +hour, +minute, +second);
  const date = new Date(local);
  if (
    +year < 1000 ||
    month < 0 ||
    date.getUTCDate() !== +day ||
    date.getUTCMonth() !== month ||
    +hour > 23 ||
    +minute > 59 ||
    +second > 59 ||
    +offsetHour > 23 ||
    +offsetMinute > 59 ||
    weekdays[date.getUTCDay()] !== weekday
  )
    return { value: null, state: 'invalid' };
  const offset = (+offsetHour * 60 + +offsetMinute) * (sign === '-' ? -1 : 1);
  return { value: local - offset * 60000, state: 'valid' };
}
