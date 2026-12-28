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
    expect(PerformanceSynthesis.status(117, null, { m: 'page95', base: 117 })).toBe('no target; its ratchet');
    expect(PerformanceSynthesis.status(300, null, { m: 'page95', base: 117, tonight: 300 }))
      .toBe('no target; ratchet broken');
    // A turn's milliseconds are held over the reckoning read beside them (OR-12855): by that, whatever they are.
    expect([4.9, 5.1].map(x => PerformanceSynthesis.status(300, null, { m: 'turnSteady', base: 4, tonight: x })))
      .toEqual(['no target; its ratchet holds', 'no target; ratchet broken']);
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
      // A night's numbers kept on the health page are read locally while fresh, before the kept band (OR-9223: the
      // band's start read 4.73 s where the nightly of 16 December had read 3.04 s); stale, the band again.
      mkdirSync(join(root, 'doc/architecture'), { recursive: true });
      writeFileSync(join(root, PerformanceSynthesis.health), JSON.stringify({ readings: { performance: { said: '',
        at: '2026-12-16T08:39:08.913Z', from: 'experience gate, nightly run 1', fresh: 2,
        numbers: { start: 3040 } } } }));
      const night = PerformanceSynthesis.rows(root, {}, Date.parse('2026-12-17T00:00:00Z'));
      expect([night[0]!.reading, night[0]!.source]).toEqual([3040, 'the experience gate on 2026-12-16 (nightly run 1)']);
      expect(night[1]!.source).toBe(`${PerformanceSynthesis.quality}, ci.leg`);
      expect(PerformanceSynthesis.rows(root, {}, Date.parse('2026-12-20T00:00:00Z'))[0]!.reading).toBe(5361);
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
