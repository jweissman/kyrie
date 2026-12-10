import { describe, expect, test } from 'bun:test';
import { JourneyLedger } from '../../scripts/performance/journey-ledger';

// The ledger OR-8443's benchmarks take a journey leg apart by (scripts/performance/journey-parts.ts): each method's own
// time alone, a method called within another charged to itself, so that the parts add up to the leg and none is
// counted twice; nothing charged while no leg is open; every method put back as it was.
class Spin {
  static for(ms: number): void { const t = performance.now(); while (performance.now() - t < ms) { /* spin */ } }
  static outer(): number { Spin.for(4); Spin.inner(); Spin.inner(); return 1; }
  static inner(): void { Spin.for(3); }
  static async later(): Promise<void> { await Promise.resolve(); Spin.for(2); Spin.inner(); }
}

describe('a journey leg taken apart by the ledger', () => {
  test('charges each method its own time, the leg its glue, and nothing outside a leg', async () => {
    const ledger = new JourneyLedger(), outer = Spin.outer, inner = Spin.inner, later = Spin.later;
    ledger.wrap([{ on: Spin, method: 'outer', part: 'one' }, { on: Spin, method: 'inner', part: 'two' },
      { on: Spin, method: 'later', part: 'one' }]);
    Spin.outer();
    ledger.begin();
    const began = performance.now();
    expect(Spin.outer()).toBe(1);
    await Spin.later();
    Spin.for(2);
    const ms = performance.now() - began, charges = [...ledger.end().values()];
    const of = (name: string) => charges.find(c => c.name === name)!;
    expect(of('inner').calls).toBe(3);
    expect(of('inner').ms).toBeGreaterThanOrEqual(9);
    expect(of('outer').ms).toBeGreaterThanOrEqual(4);
    expect(of('outer').ms).toBeLessThan(of('inner').ms);
    expect(of('later').ms).toBeGreaterThanOrEqual(2);
    expect(of('later').ms).toBeLessThan(of('inner').ms);
    expect(of('leg').part).toBe(JourneyLedger.glue);
    expect(of('leg').ms).toBeGreaterThanOrEqual(2);
    expect(Math.abs(charges.reduce((s, c) => s + c.ms, 0) - ms)).toBeLessThan(1);
    ledger.unwrap();
    expect([Spin.outer, Spin.inner, Spin.later]).toEqual([outer, inner, later]);
  });
  test('says a method it is asked to time that is not there', () => {
    expect(() => new JourneyLedger().wrap([{ on: Spin, method: 'gone', part: 'one' }])).toThrow('No method gone');
  });
});
