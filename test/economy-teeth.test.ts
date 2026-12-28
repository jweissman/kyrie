import { describe, expect, it } from 'bun:test';
import { EconomyLoop } from '../scripts/economy-loop';
import { QuantityStaging } from '../scripts/quantity/staging';

// The economy given teeth (OR-5442; doc/design/economy-1201.md (archived: docs-prune-2026-12-28)): below is hungry
// work, a ration within the hour of each descent. The reference life on s0, set out with no ration, its first
// expedition and its second, played twice by the quantity gate's careful player: once spending what the first brought
// home on rations for the second, once not. The first expeditions are the same; the second differs by what was spent:
// the provisioned company eats below and is never hungry, the other goes hungry in the dark and fights weary. The first
// is the crypt under the village's church since 28 December (DR-510), a few rooms up beside the dead, and no hungry
// work: until then it was the barrow, and a ration was set out with for it. About two minutes: CI's suite and the
// night's.
describe('an expedition changed by what the last earned and spent', () => {
  it('goes down fed when rations were bought with the last one\'s coin, and hungry when not', async () => {
    const fed = await EconomyLoop.trips('s0', 2, 0);
    QuantityStaging.provision = 0;
    const lean = await EconomyLoop.trips('s0', 2, 0).finally(() => { QuantityStaging.provision = 2; });
    const [a, b] = [fed.returns, lean.returns];
    expect(a.length).toBe(2);
    expect(b.length).toBe(2);
    // The first expedition the same: none eaten in it nor bought before it, the same coin home, and nobody hungry.
    expect([a[0]!.eaten, a[0]!.coin, a[0]!.hungry]).toEqual([b[0]!.eaten, b[0]!.coin, b[0]!.hungry]);
    expect([a[0]!.rooms > 0, a[0]!.coin > 0, a[0]!.eaten === 0, a[0]!.hungry]).toEqual([true, true, true, 0]);
    // The second: rations bought with the first's coin, eaten below, never hungry; or none bought beforehand, and
    // hungry until one is had. What each eats in the whole of a trip may be the same: one ration each on 27 December,
    // the one before the hunger and the other after seventeen acts of it.
    expect(a[1]!.spent.gear! - b[1]!.spent.gear!).toBeGreaterThan(0);
    expect(a[1]!.eaten).toBeGreaterThan(0);
    expect(a[1]!.eaten).toBeGreaterThanOrEqual(b[1]!.eaten);
    expect(a[1]!.hungry).toBe(0);
    expect(b[1]!.hungry).toBeGreaterThan(0);
  }, 400_000);
});
