import { describe, expect, test } from 'bun:test';
import { JourneyLedger, type Charge } from '../../scripts/performance/journey-ledger';
import { JourneyParts } from '../../scripts/performance/journey-parts';

// The ledger OR-8443's benchmarks take a journey leg apart by (scripts/performance/journey-parts.ts): each method's own
// time alone, a method called within another charged to itself, so that the parts add up to the leg (its whole, the
// span from its beginning to its end) and none is counted twice; nothing charged while no leg is open; every method
// put back as it was. Each test times methods of its own, so that no other test's wrapping is in its calls.
class Spins {
  static made(): { for(ms: number): void; outer(): number; inner(): void; later(): Promise<void> } {
    const s = {
      for(ms: number): void { const t = performance.now(); while (performance.now() - t < ms) { /* spin */ } },
      outer(): number { s.for(4); s.inner(); s.inner(); return 1; },
      inner(): void { s.for(3); },
      async later(): Promise<void> { await Promise.resolve(); s.for(2); s.inner(); } };
    return s;
  }
  static of(charges: Map<string, Charge>, name: string): Charge {
    return [...charges.values()].find(c => c.name === name)!;
  }
  static sum(charges: Map<string, Charge>): number { return [...charges.values()].reduce((n, c) => n + c.ms, 0); }
}

describe('a journey leg taken apart by the ledger', () => {
  test('charges each method its own time, the leg its glue, and nothing outside a leg', () => {
    const ledger = new JourneyLedger(), s = Spins.made(), { outer, inner, later } = s;
    ledger.wrap([{ on: s, method: 'outer', part: 'one' }, { on: s, method: 'inner', part: 'two' },
      { on: s, method: 'later', part: 'one' }]);
    s.outer();
    ledger.begin();
    expect(s.outer()).toBe(1);
    s.for(2);
    const charges = ledger.end(), of = Spins.of.bind(Spins, charges);
    expect(of('inner').calls).toBe(2);
    expect(of('inner').ms).toBeGreaterThanOrEqual(6);
    expect(of('outer').ms).toBeGreaterThanOrEqual(4);
    expect(of('outer').whole).toBeGreaterThanOrEqual(of('outer').ms + of('inner').ms - 0.01);
    expect(of('leg').part).toBe(JourneyLedger.glue);
    expect(of('leg').ms).toBeGreaterThanOrEqual(2);
    expect(Spins.sum(charges)).toBeCloseTo(of('leg').whole, 6);
    ledger.unwrap();
    expect([s.outer, s.inner, s.later]).toEqual([outer, inner, later]);
  });
  // A method that awaits is charged from its call until what it returned settles, what it calls charged to itself.
  test('charges a method that awaits its own time, and what it calls their own', async () => {
    const ledger = new JourneyLedger(), s = Spins.made();
    ledger.wrap([{ on: s, method: 'inner', part: 'two' }, { on: s, method: 'later', part: 'one' }]);
    try {
      ledger.begin();
      await s.later();
      const charges = ledger.end(), of = Spins.of.bind(Spins, charges);
      expect([of('inner').calls, of('later').calls]).toEqual([1, 1]);
      expect(of('inner').ms).toBeGreaterThanOrEqual(3);
      expect(of('later').ms).toBeGreaterThanOrEqual(2);
      expect(of('later').whole).toBeGreaterThanOrEqual(of('later').ms + of('inner').ms - 0.01);
      expect(Spins.sum(charges)).toBeCloseTo(of('leg').whole, 6);
    } finally { ledger.unwrap(); }
  });
  test('says a method it is asked to time that is not there', () => {
    expect(() => new JourneyLedger().wrap([{ on: Spins.made(), method: 'gone', part: 'one' }])).toThrow('No method gone');
  });
  // The names the quality gate times a leg by are the code's own: one renamed had been found by the nightly alone
  // (ActConsequences.on, become done: 51003655881).
  test('finds every method the quality gate times a leg by', () => {
    const gone = JourneyParts.timed.filter(t => typeof (t.on as Record<string, unknown>)[t.method] !== 'function');
    expect(gone.map(t => `${t.method} (${t.part})`)).toEqual([]);
  });
});
