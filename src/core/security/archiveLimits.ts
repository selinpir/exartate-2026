const MiB = 1024 * 1024;

export const archiveLimits = Object.freeze({
  archiveBytes: 1024 * MiB,
  totalBytes: 256 * MiB,
  entryBytes: 128 * MiB,
  directoryBytes: 2 * MiB,
  entries: 20_000,
  ratio: 200,
  records: 500_000,
  timeMs: 180_000,
  recordChars: 256 * 1024,
});
export type ArchiveLimits = Record<keyof typeof archiveLimits, number>;

export function restrictLimits(
  overrides?: Partial<ArchiveLimits>,
): ArchiveLimits {
  if (!overrides) return archiveLimits;
  const limits: ArchiveLimits = { ...archiveLimits };
  for (const key of Object.keys(limits) as (keyof ArchiveLimits)[]) {
    const value = overrides[key];
    if (value !== undefined && Number.isSafeInteger(value) && value >= 0)
      limits[key] = Math.min(value, limits[key]);
  }
  return limits;
}
