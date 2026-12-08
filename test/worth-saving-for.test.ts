import { describe, expect, it } from 'bun:test';
import { EconomyLoop } from '../scripts/economy-loop';
import { TownReturn } from '../src/world/town-return';

// Something worth saving for (OR-5443; doc/design/economy-1201.md): the Company's old hand, at the board's fire from
// the first return, says her price (200 coin, TownReturn.fee), and is taken on only once the purse holds it. Held here
// on the reference life on s0, seven expeditions by the quantity gate's careful player: she is taken on at the trip
// after the first return that holds her price, at that price, and never before. Whether she was worth saving for (the
// trips the same until then, and otherwise after) and how flat the economy is are read over the reference lives by the
// world gate's economy group (scripts/quantity/saving.ts: OR-6800, read on this one seed they moved with the dice;
// here said, not held). About fifty seconds: CI's suite and the night's.
const price = TownReturn.fee;
describe('something in the first town worth saving for', () => {
  it('is saved for and bought: taken on at her price once the purse holds it, never before', async () => {
    const { returns } = await EconomyLoop.trips('s0', 7);
    expect(returns.length).toBeGreaterThan(1);
    const k = returns.findIndex(r => r.coin >= price);
    const flat = EconomyLoop.flat(returns);
    console.log(`  s0: returns ${returns.map(r => r.coin).join(', ')}; her price first held at return ${k + 1}; `
      + `${flat.piled} piled at the fifth, ${flat.spent}% of the third to fifth trips' takings spent`);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(k).toBeLessThan(returns.length - 1);
    expect(returns.slice(0, k + 1).every(r => (r.spent.hand ?? 0) < price)).toBe(true);
    expect(returns[k + 1]!.spent.hand).toBe(price);
  }, 400_000);
});
