import { describe, expect, it } from 'bun:test';
import { EconomyLoop } from '../scripts/economy-loop';
import { QuantityStaging } from '../scripts/quantity/staging';

// Something worth saving for (OR-5443; doc/design/economy-1201.md (archived: docs-prune-2026-12-28)): the Company's old
// hand, at the board's fire from
// the first return, says her price (300 coin, TownReturn.fee), and is taken on only once the purse holds it.
// The careful player makes five expeditions twice, with and without the hire, on a life whose purse comes to her price.
// The property: the trips are the same until the purse first holds her price; she is taken on at the next, which then
// spends more than a third of what it brought home; and she is worth it: with her the trips after bring home more, and
// the company falls on no more of them. On s15 (28 December: the third return holds 339, and she is taken on at the
// fourth). On s4, the life read before, the fourth return holds 293 since foes' blows land as the SRD says and
// toughness is no armour (OR-11016, OR-11018; it held 308); on s5, before that, a second way round the second level
// (OR-10610) brings 583 coin from one trip, which is no saving up. About seventy seconds: CI's suite and the night's.
// Keep the town's actual asking price pinned independently of the buyer's budget.
const price = 300, seed = 's15';
let played: Promise<[Awaited<ReturnType<typeof EconomyLoop.trips>>, Awaited<ReturnType<typeof EconomyLoop.trips>>]>;
const runs = () => played ??= (async () => {
  const flows: string[] = [];
  const hired = await EconomyLoop.trips(seed, 5, undefined, (n, entries) => {
    for (const e of entries.filter(x => x.coin)) { flows.push(`trip ${n} ${e.act} ${e.coin}`); }
  });
  const k = hired.returns.findIndex(r => r.coin >= price);
  if (hired.returns.slice(0, k + 1).some(r => EconomyLoop.total(r.earned) >= price)) {
    console.log(JSON.stringify(hired.returns), flows.join('\n'));
  }
  QuantityStaging.enlists = false;
  const alone = await EconomyLoop.trips(seed, 5).finally(() => { QuantityStaging.enlists = true; });
  return [hired, alone];
})();
describe('something in the first town worth saving for', () => {
  it('is saved for, bought, and changes the expedition after', async () => {
    const [hired, alone] = await runs(), [a, b] = [hired.returns, alone.returns];
    // Alone, the life may end before its fifth return: that is part of what she is worth.
    expect(a.length).toBe(5);
    // Saved for: the same trips until the purse first holds her price, within four returns. (Read of the
    // life that hires her: on s15 the trip that brings her price brings 339 there, and 299 alone.)
    const k = a.findIndex(r => r.coin >= price);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(k).toBeLessThanOrEqual(3);
    // Up to the trip that brings her price, which goes to ask it first and so meets another hour's dice.
    expect(a.slice(0, k).map(r => r.coin)).toEqual(b.slice(0, k).map(r => r.coin));
    expect(a[k]!.coin).toBeGreaterThanOrEqual(price);
    // Bought at the next: her hire paid, a price no trip before it brought home (so it is saved for, not earned in
    // one). Not read against the trip she is bought on: a third of a rich trip says nothing of whether she was worth
    // saving for.
    expect(a[k + 1]!.spent.hand).toBe(price);
    expect(b[k + 1]!.spent.hand ?? 0).toBe(0);
    expect(Math.max(...a.slice(0, k + 1).map(r => EconomyLoop.total(r.earned)))).toBeLessThan(price);
    // And worth it: with her, the trips from her hire on bring home more than they do alone, and the company falls on
    // no more of them.
    const after = (l: typeof a) => l.slice(k + 1), earned = (l: typeof a) =>
      after(l).reduce((n, r) => n + EconomyLoop.total(r.earned), 0);
    expect(earned(a)).toBeGreaterThan(earned(b));
    expect(after(a).filter(r => r.fell).length).toBeLessThanOrEqual(after(b).filter(r => r.fell).length);
  }, 400_000);
  // Its flatness read against the hire (OR-6800): with something to want, the purse is spent, where without it
  // the coin piles up (on s15, 117 coin at the fifth return against 396, and more spent than was earned against 24 in
  // a hundred). A count held for one life moved with its dice alone; when each rung of the town's wares comes within
  // reach, and that no trip buys one out, the world gate reads over eleven lives (scripts/quantity/ladder.ts).
  it('spends what would otherwise pile up (OR-6800)', async () => {
    const [hired, alone] = (await runs()).map(l => EconomyLoop.flat(l.returns));
    expect(hired!.piled).toBeLessThan(alone!.piled);
    expect(hired!.spent).toBeGreaterThan(alone!.spent);
  }, 400_000);
});
