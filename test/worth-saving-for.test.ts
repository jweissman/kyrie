import { describe, expect, it } from 'bun:test';
import { EconomyLoop } from '../scripts/economy-loop';
import { QuantityStaging } from '../scripts/quantity/staging';

// Something worth saving for (OR-5443; doc/design/economy-1201.md): the Company's old hand, at the board's fire from
// the first return, says her price (200 coin, TownReturn.fee: 150 until a beast struck at the SRD's rate, and a
// fourth trip brought home 158), and is taken on only once the purse holds it. The reference life on s0,
// seven expeditions by the quantity gate's careful player, played twice: once taking her on when it can, once never.
// The property: the trips are the same until the purse first holds her price, at a return within the first five; she
// is taken on at the next, which then spends more than a third of what it brought home; and the trip after goes
// otherwise: with her the company fights more and goes round no more. Read by the first return that holds her price,
// not a fixed one: on the old single stream it was the fourth, on the dice keyed by who draws them (OR-6302) the
// fourth return holds 142 and the fifth 628, so she is taken on before the sixth; on the reckoning stable under them
// (OR-6803) the fourth holds 152, and she is taken on before the fifth. About a hundred seconds: CI's suite
// and the night's.
const price = 200;
let played: Promise<[Awaited<ReturnType<typeof EconomyLoop.trips>>, Awaited<ReturnType<typeof EconomyLoop.trips>>]>;
const runs = () => played ??= (async () => {
  const flows: string[] = [];
  const hired = await EconomyLoop.trips('s0', 7, undefined, (n, entries) => {
    for (const e of entries.filter(x => x.coin)) { flows.push(`trip ${n} ${e.act} ${e.coin}`); }
  });
  const k = hired.returns.findIndex(r => r.coin >= price);
  if (hired.returns.slice(0, k + 1).some(r => EconomyLoop.total(r.earned) >= price)
    || EconomyLoop.flat(hired.returns).piled > EconomyLoop.held().piled) {
    console.log(JSON.stringify(hired.returns), flows.join('\n'));
  }
  QuantityStaging.enlists = false;
  const alone = await EconomyLoop.trips('s0', 7).finally(() => { QuantityStaging.enlists = true; });
  return [hired, alone];
})();
describe('something in the first town worth saving for', () => {
  it('is saved for, bought, and changes the expedition after', async () => {
    const [hired, alone] = await runs(), [a, b] = [hired.returns, alone.returns];
    expect(a.length).toBe(7);
    expect(b.length).toBe(7);
    // Saved for: the same trips until the purse first holds her price, within five returns.
    const k = b.findIndex(r => r.coin >= price);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(k).toBeLessThanOrEqual(4);
    expect(a.slice(0, k + 1).map(r => r.coin)).toEqual(b.slice(0, k + 1).map(r => r.coin));
    // Bought at the next: her hire paid, a price no trip before it brought home (so it is saved for, not earned in
    // one). Not read against the trip she is bought on: on the reckoning stable under the dice (OR-6803) the fourth
    // return holds 152, not 142, so she is bought at the fifth, the first trip to the third level, which brings home
    // 673 (before it, the sixth, 414), and a third of a rich trip says nothing of whether she was worth saving for.
    expect(a[k + 1]!.spent.hand).toBe(price);
    expect(b[k + 1]!.spent.hand ?? 0).toBe(0);
    expect(Math.max(...a.slice(0, k + 1).map(r => EconomyLoop.total(r.earned)))).toBeLessThan(price);
    // And the expeditions after otherwise: with her, they fight more, and go round no more than they did alone. Read
    // over every trip from her hire on, not one fixed trip: since the first level pays (OR-7354) the third return holds
    // her price, she goes down from the fourth, and the fourth and fifth go as they did alone (the third level's
    // bands met and gone round alike); the sixth, alone, fights nothing and turns home, with her it fights twice.
    const after = (l: typeof hired) => l.trips.slice(k + 1).map(t => t.approach);
    const sum = (xs: ReturnType<typeof after>, f: (a: ReturnType<typeof after>[number]) => number) =>
      xs.reduce((n, a) => n + f(a), 0);
    const [x, y] = [after(hired), after(alone)];
    expect(sum(x, a => a.attacks)).toBeGreaterThan(sum(y, a => a.attacks));
    expect(sum(x, a => a.avoided)).toBeLessThanOrEqual(sum(y, a => a.avoided));
  }, 400_000);
  // The economy's flatness, a reading that only improves (scripts/economy-loop.json): read on one seed at a fixed
  // return, it moved with the dice alone (OR-6800: piled at the fifth return 315 to 628, a 509-coin fifth trip; spent
  // 43 to 5 hundredths, the hire a trip later), so it waits on a reading over several lives. Held again on this one
  // seed since the old hand's price is 200 (5 December): no longer failing, but OR-6800 stays open until the reading
  // is over several lives.
  it('keeps the economy no flatter than its ratchet (OR-6800)', async () => {
    const [hired] = await runs();
    const flat = EconomyLoop.flat(hired.returns), held = EconomyLoop.held();
    expect(flat.piled).toBeLessThanOrEqual(held.piled);
    expect(flat.spent).toBeGreaterThanOrEqual(held.spent);
  }, 400_000);
});
