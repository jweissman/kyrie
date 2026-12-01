import { describe, expect, it } from 'bun:test';
import { EconomyLoop } from '../scripts/economy-loop';
import { QuantityStaging } from '../scripts/quantity/staging';

// Something worth saving for (OR-5443; doc/design/economy-1201.md): the Company's old hand, at the board's fire from
// the first return, says her price (150 coin), and is taken on only once the purse holds it. The reference life on s0,
// six expeditions by the quantity gate's careful player, played twice: once taking her on when it can, once never.
// The first four are the same; the life saves to her price by the fourth return and takes her on before the fifth,
// which then spends more than a third of what it brought home; and the sixth goes otherwise: with her the company
// fights what it had gone round without her. About ninety seconds: CI's suite and the night's.
describe('something in the first town worth saving for', () => {
  it('is saved for, bought, and changes the expedition after', async () => {
    const hired = await EconomyLoop.trips('s0', 6);
    QuantityStaging.enlists = false;
    const alone = await EconomyLoop.trips('s0', 6).finally(() => { QuantityStaging.enlists = true; });
    const [a, b] = [hired.returns, alone.returns];
    expect(a.length).toBe(6);
    expect(b.length).toBe(6);
    // Saved for: the same four trips, and the purse past her price at the fourth return.
    expect(a.slice(0, 4).map(r => r.coin)).toEqual(b.slice(0, 4).map(r => r.coin));
    expect(a[3]!.coin).toBeGreaterThanOrEqual(150);
    // Bought before the fifth: her hire paid, and more than a third of what the fifth brought home spent.
    expect(a[4]!.spent.hand).toBe(150);
    expect(b[4]!.spent.hand ?? 0).toBe(0);
    const [earned, spent] = [EconomyLoop.total(a[4]!.earned), EconomyLoop.total(a[4]!.spent)];
    expect(spent * 3).toBeGreaterThan(earned);
    // The economy's flatness, a reading that only improves (scripts/economy-loop.json).
    const flat = EconomyLoop.flat(a), held = EconomyLoop.held();
    expect(flat.piled).toBeLessThanOrEqual(held.piled);
    expect(flat.spent).toBeGreaterThanOrEqual(held.spent);
    // And the sixth otherwise: with her, what it had gone round it fights.
    const [x, y] = [hired.trips[5]!.approach, alone.trips[5]!.approach];
    expect(x.attacks).toBeGreaterThan(y.attacks);
    expect(x.avoided).toBeLessThan(y.avoided);
  }, 400_000);
});
