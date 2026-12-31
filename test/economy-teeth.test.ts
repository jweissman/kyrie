import { describe, expect, it } from 'bun:test';
import { EconomyLoop, type Ledger, type Return, type Stand } from '../scripts/economy-loop';
import { QuantityStaging } from '../scripts/quantity/staging';

// The economy given teeth (OR-5442; doc/design/economy-1201.md (archived: docs-prune-2026-12-28)): below is hungry
// work, a ration within the hour of each descent. The reference life on s0, set out with no ration, its first
// expedition and, from where that left it, its second played twice by the quantity gate's careful player: once
// spending what the first brought home on rations, once not. The second differs by what was spent: the provisioned
// company eats below and is never hungry there, the other goes hungry in the dark and fights weary.
// Since 28 December (DR-510) the first goes down through the crypt under the village's church into the barrow, by the
// page's gold, which leads it by the store for food once it has sold what lay in the crypt (OR-13283): it eats below
// and is never hungry there. So what is left of that food is taken from both as the second is set about, and the second
// is held to what was bought for it. About a minute and a half: CI's suite and the night's.
// The ways gone hungry between the rooms below.
const below = (ledger: Ledger[]): number => ledger.filter(l => l.hungry && /^go\(region__s1_ud_/.test(l.act)).length;
const expeditions = async (from?: Stand) => {
  const kept: Ledger[][] = [];
  const { returns, stands } = await EconomyLoop.trips('s0', 2, 0,
    { record: (_, ledger) => { kept.push(ledger); }, from });
  return { returns, hungry: kept.map(below), stands };
};
describe('an expedition changed by what the last earned and spent', () => {
  it('goes down fed when rations were bought with the last one\'s coin, and hungry when not', async () => {
    const fed = await expeditions();
    QuantityStaging.provision = 0;
    const lean = await expeditions(fed.stands[1]!).finally(() => { QuantityStaging.provision = 2; });
    expect(fed.returns.length).toBe(2);
    expect(lean.returns.length).toBe(1);
    const [first, a] = fed.returns as [Return, Return], [b] = lean.returns as [Return];
    // No hunger on the first, of a ration bought with its first sale.
    expect([first.rooms > 0, first.coin > 0, first.eaten > 0, fed.hungry[0]]).toEqual([true, true, true, 0]);
    // The second: rations bought with the first's coin, eaten below, never hungry there; or none bought beforehand,
    // and hungry until one is had. What each eats in the whole of a trip may be the same: one ration each on 27
    // December, the one before the hunger and the other after seventeen acts of it.
    expect(a.spent.gear! - b.spent.gear!).toBeGreaterThan(0);
    expect(a.eaten).toBeGreaterThan(0);
    expect(a.eaten).toBeGreaterThanOrEqual(b.eaten);
    expect(fed.hungry[1]).toBe(0);
    expect(lean.hungry[0]).toBeGreaterThan(0);
    expect(a.hungry).toBeLessThan(b.hungry);
  }, 400_000);
});
