import { it, expect } from 'vitest';
import { analyzeActivity } from '../../../src/core/analytics/activity';
import { analyzeEngagement } from '../../../src/core/analytics/engagement';
import { analyzeWrapped } from '../../../src/core/analytics/wrapped';
import { activityDataset } from '../../fixtures/synthetic/activity';

function sample() {
  return activityDataset([
    ['1', '2026-01-01T09:00Z', 'original'],
    ['2', '2026-01-02T09:00Z', 'reply'],
    ['3', '2026-01-03T09:00Z', 'original'],
    ['4', '2026-01-04T09:00Z', 'quote'],
  ]);
}

function analyze(archive = sample()) {
  return analyzeWrapped(
    archive,
    analyzeActivity(archive),
    analyzeEngagement(archive),
  );
}

it('produces all wrapped reports', () => {
  const r = analyze();

  expect(r.text).toBeDefined();
  expect(r.aura).toBeDefined();
  expect(r.dna).toBeDefined();
  expect(r.bingo).toBeDefined();
  expect(r.creative).toBeDefined();
});

it('calculates an aura score between 0 and 100', () => {
  const { aura } = analyze();

  expect(aura.score).not.toBeNull();
  expect(aura.score).toBeGreaterThanOrEqual(0);
  expect(aura.score).toBeLessThanOrEqual(100);
});

it('does not invent an aura score for empty data', () => {
  expect(analyze(activityDataset([])).aura.score).toBeNull();
});

it('generates a 4x4 bingo card', () => {
  const { bingo } = analyze();

  expect(bingo.size).toBe(4);
  expect(bingo.cells).toHaveLength(16);
  expect(bingo.lines).toHaveLength(10);
  expect(new Set(bingo.cells.map((c) => c.id)).size).toBe(16);
});

it('produces deterministic results', () => {
  expect(analyze()).toEqual(analyze());
});

it('does not modify the original dataset', () => {
  const archive = sample();
  const before = structuredClone(archive);

  analyze(archive);

  expect(archive).toEqual(before);
});

it('generates a passport with observed statistics', () => {
  const { creative } = analyze();

  expect(creative.passport.year).toBe(2026);
  expect(creative.passport.posts).toBe(4);
  expect(creative.passport.activeDays).toBe(4);
});

it('marks the 2027 prediction as fictional', () => {
  const { creative } = analyze();

  expect(creative.prediction?.year).toBe(2027);
  expect(creative.prediction?.fictional).toBe(true);
});

it('excludes posts outside the wrapped period', () => {
  const archive = activityDataset([
    ['1', '2025-12-31T23:59Z'],
    ['2', '2026-01-01T00:00Z'],
    ['3', '2026-12-01T23:59Z'],
    ['4', '2026-12-02T00:00Z'],
  ]);

  expect(analyze(archive).creative.passport.posts).toBe(2);
});
