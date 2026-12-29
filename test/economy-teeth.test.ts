import { describe, expect, it } from 'bun:test';
import { EconomyLoop, type Ledger } from '../scripts/economy-loop';
import { QuantityStaging } from '../scripts/quantity/staging';

// The economy given teeth (OR-5442; doc/design/economy-1201.md (archived: docs-prune-2026-12-28)): below is hungry
// work, a ration within the hour of each descent. The reference life on s0, set out with no ration, its first
// expedition and its second, played twice by the quantity gate's careful player: once spending what the first brought
// home on rations for the second, once not. The first expeditions are the same; the second differs by what was spent:
// the provisioned company eats below and is never hungry there, the other goes hungry in the dark and fights weary.
// Since 28 December (DR-510) the first goes down through the crypt under the village's church into the barrow, by the
// page's gold, which leads it by the store for food once it has sold what lay in the crypt (OR-13283): it eats below
// and is never hungry there. So what is left of that food is taken from both as the second is set about, and the second
// is held to what was bought for it. About two minutes: CI's suite and the night's.
// The ways gone hungry between the rooms below.
const below = (ledger: Ledger[]): number => ledger.filter(l => l.hungry && /^go\(region__s1_ud_/.test(l.act)).length;
const expeditions = async () => {
  const kept: Ledger[][] = [];
  const { returns } = await EconomyLoop.trips('s0', 2, 0, (_, ledger) => { kept.push(ledger); });
  return { returns, hungry: kept.map(below) };
};
describe('an expedition changed by what the last earned and spent', () => {
  it('goes down fed when rations were bought with the last one\'s coin, and hungry when not', async () => {
    const fed = await expeditions();
    QuantityStaging.provision = 0;
    const lean = await expeditions().finally(() => { QuantityStaging.provision = 2; });
    const [a, b] = [fed.returns, lean.returns];
    expect(a.length).toBe(2);
    expect(b.length).toBe(2);
    // The first expedition the same: the same coin home, and no hunger, of a ration bought with its first sale.
    expect([a[0]!.eaten, a[0]!.coin, a[0]!.hungry]).toEqual([b[0]!.eaten, b[0]!.coin, b[0]!.hungry]);
    expect([a[0]!.rooms > 0, a[0]!.coin > 0, a[0]!.eaten > 0, fed.hungry[0]]).toEqual([true, true, true, 0]);
    // The second: rations bought with the first's coin, eaten below, never hungry there; or none bought beforehand,
    // and hungry until one is had. What each eats in the whole of a trip may be the same: one ration each on 27
    // December, the one before the hunger and the other after seventeen acts of it.
    expect(a[1]!.spent.gear! - b[1]!.spent.gear!).toBeGreaterThan(0);
    expect(a[1]!.eaten).toBeGreaterThan(0);
    expect(a[1]!.eaten).toBeGreaterThanOrEqual(b[1]!.eaten);
    expect(fed.hungry[1]).toBe(0);
    expect(lean.hungry[1]).toBeGreaterThan(0);
    expect(a[1]!.hungry).toBeLessThan(b[1]!.hungry);
  }, 400_000);
});
