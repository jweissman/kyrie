import { describe, expect, test } from 'bun:test';
import { Soak } from '../scripts/soak/soak';
import { SoakWatch } from '../scripts/soak/watch';
import type { PlaySession } from '../src/session/play-session';

// The long-horizon runner (OR-7364), one short life: a mage of the reference game begun vanilla on s0 and played by
// the careful expedition policy until its cap of two expeditions (or its death, were it to fall first), every turn
// read against the autoplay laboratory's invariants. The soak workflow (.github/workflows/soak.yml) plays every
// calling to sixty expeditions; this proves only that the runner records what it should and stops where it should.
describe('The long-horizon soak', () => {
  test('plays one life to its cap or its death and records it', async () => {
    const life = await Soak.life('mage', 's0', { days: 60, trips: 2, ms: 600_000 });
    expect(['trips', 'died']).toContain(life.end);
    expect(life.expeditions).toBeGreaterThan(0);
    expect(life.expeditions).toBeLessThanOrEqual(2);
    if (life.end === 'died') { expect(life.cause).toBeTruthy(); } else { expect(life.expeditions).toBe(2); }
    expect(life.curve.map(x => x.n)).toEqual(Array.from({ length: life.expeditions }, (_, i) => i + 1));
    expect(life.curve.every(x => x.level >= 1 && x.gear > 0)).toBe(true);
    expect(life.days).toBeGreaterThan(0);
    expect(life.turns).toBeGreaterThan(20);
    expect(life.broken).toBe(life.breaches.length);
    expect(life.replay).toBe('bun scripts/soak/soak.ts --callings mage --seed s0');
    // Rotated by the run's key: each calling on a seed of the stable list, the next run on the next.
    expect(Soak.seed(0, 0)).toBe('s0');
    expect(Soak.seed(1, 0)).toBe('s4');
    expect(Soak.seed(1, 2)).toBe('s0');
  }, 60_000);
  test('stops a life stuck, out of days or of budget; names what killed it; keeps a throw with its turn', async () => {
    const cap = { days: 60, trips: 60, ms: 1000 };
    expect(SoakWatch.halt({ still: 0, days: 2, ms: 10 }, cap)).toBeUndefined();
    expect(SoakWatch.halt({ still: 3, days: 2, ms: 10 }, cap)).toBe('stuck');
    expect(SoakWatch.halt({ still: 0, days: 60, ms: 10 }, cap)).toBe('days');
    expect(SoakWatch.halt({ still: 0, days: 2, ms: 1000 }, cap)).toBe('budget');
    // The last blow that brought one of the company to nothing, by whom and in what act.
    const fallen = { campaign: { running: false, history: [
      { action: 'go(a,b)', combat: [] },
      { action: 'attack(region__gnoll_1)', combat: [{ type: 'damage', actor: 'region__gnoll_1', target: 'me', hp: 0 }] }],
    readout: { partyIds: ['me'], creatures: [{ id: 'region__gnoll_1', name: 'the gnoll' },
      { id: 'me', state: { hp: 0, conditions: [] } }] } } } as unknown as PlaySession;
    expect(Soak.standing(fallen)).toBe(false);
    expect(Soak.cause(fallen)).toBe('the gnoll (attack)');
    const s = { perform: (_: string) => Promise.reject(new Error('no such act')), campaign: { readout: { elapsed: 0 } } };
    const watch = new SoakWatch(cap);
    watch.start(s as unknown as PlaySession);
    watch.trip = 3;
    await expect(s.perform('wait')).rejects.toThrow('no such act');
    expect(watch.breaches).toEqual([{ kind: 'throw', message: 'no such act', turn: 1, trip: 3, command: 'wait' }]);
  });
});
