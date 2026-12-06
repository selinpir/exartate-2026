export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
export function isTwitterId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9]{1,20}$/u.test(value);
}
export function isCounter(value: unknown): value is number | string {
  return (
    (typeof value === 'number' ||
      (typeof value === 'string' && /^\d{1,16}$/u.test(value))) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) >= 0
  );
}
