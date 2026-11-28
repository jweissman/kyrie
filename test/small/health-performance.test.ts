import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PerformanceSynthesis, type Kept } from '../../scripts/health/performance';

// The health meter's performance synthesis (the owner, 28 November: "maybe you could take a cycle through
// synthesizing our performance numbers too"): every measure held, its target, its reading and whence it came.
describe('the health meter\'s performance synthesis', () => {
  it('says a reading against its target, or its ratchet where there is none', () => {
    expect(PerformanceSynthesis.status(4900, 1000)).toBe('4.9× the target');
    expect(PerformanceSynthesis.status(53, 5)).toBe('11× the target');
    expect(PerformanceSynthesis.status(12, 15)).toBe('met');
    expect(PerformanceSynthesis.status(null, 15)).toBe('no reading');
    expect(PerformanceSynthesis.status(117, null, { m: 'leg95', base: 117, tonight: false })).toBe('no target; its ratchet');
    expect(PerformanceSynthesis.status(300, null, { m: 'leg95', base: 117, tonight: true }))
      .toBe('no target; ratchet broken');
    expect(PerformanceSynthesis.amount(5361, 'ms')).toBe('5.36 s');
    expect(PerformanceSynthesis.amount(28, 'ms')).toBe('28 ms');
  });
  it('reads the gate tonight, else its kept CI baseline, and the instruments\' kept readings', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-health-performance-'));
    try {
      mkdirSync(join(root, 'scripts/quality'), { recursive: true });
      mkdirSync(join(root, 'scripts/performance'), { recursive: true });
      writeFileSync(join(root, PerformanceSynthesis.quality), JSON.stringify({ ci: { start: 5361, leg: 53 } }));
      writeFileSync(join(root, PerformanceSynthesis.kept), JSON.stringify({ readings: [{ id: 'settled', label: 'Settled',
        unit: 'ms', low: 414, high: 592, target: 300, date: '2026-11-24', source: 'a spec' }] }));
      writeFileSync(join(root, 'q.json'), JSON.stringify({ start: 900 }));
      const kept = PerformanceSynthesis.rows(root, {});
      expect(kept.map(r => [r.id, r.reading, r.status])).toEqual([['start', 5361, '5.4× the target'],
        ['leg', 53, '11× the target'], ['settled', 414, '2.0× the target']]);
      expect(PerformanceSynthesis.said(kept[2]!)).toBe('414 ms to 592 ms');
      const tonight = PerformanceSynthesis.rows(root, { QUALITY_READINGS: join(root, 'q.json') });
      expect([tonight[0]!.status, tonight[0]!.source]).toEqual(['met', 'the experience gate tonight']);
    } finally {
      rmSync(root, { recursive: true });
    }
  });
  it('keeps every reading with its unit, its spread, its date and its run', () => {
    const { readings } = JSON.parse(readFileSync(PerformanceSynthesis.kept, 'utf8')) as { readings: Kept[] };
    expect(readings.length).toBeGreaterThan(0);
    for (const r of readings) {
      expect([r.id, r.label, r.unit, r.source].every(x => typeof x === 'string' && x.length > 0)).toBe(true);
      expect(r.low <= r.high && /^\d{4}-\d{2}-\d{2}$/.test(r.date)).toBe(true);
    }
  });
});
