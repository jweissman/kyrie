import { describe, expect, it } from 'bun:test';
import { Waterside } from '../../support/waterside';

// Fun Friday (the owner, 14 December; doc/design/fun-fridays.md (archived: docs-prune-2026-12-28)): boating (#31),
// fishing (#124), being by the water
// (#12). At every waterside (data/generation/town/pleasures.kyrt's ws_ groups), whoever works there lends a boat while
// they are there to lend it; rowed out, the water is as the hour has it, the evening best; a line over the side once,
// and the fish left on the jetty for the lender. Once lent, the boat is the company's to take out without asking again.
// Nothing paid, and no aim.
const gold = (t: Awaited<ReturnType<typeof Waterside.start>>) =>
  t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
describe('Pleasure › Rowing out', () => {
  it('is a boat lent, rowed out in the mist and at sunset, and a fish brought home', async () => {
    const t = await Waterside.start(), coin = gold(t);
    expect(Waterside.rows(t)).not.toContain('Row out from the jetty');
    await t.play('Ask Wulfrun for the loan of a boat');
    expect(Waterside.said(t)).toContain('She weeps at the third plank');
    await t.play('Row out from the jetty');
    expect(Waterside.said(t)).toContain('Mist lies on the water');
    expect(Waterside.said(t)).toContain('Wulfrun leaves her there for you now');
    await t.play('Row out with a line over the side');
    expect(Waterside.said(t)).toContain('green and silver');
    expect(Waterside.said(t)).toContain("That one's yours,' says Wulfrun");
    expect(Waterside.rows(t)).not.toContain('Row out with a line over the side');
    // The evening on the water: the boat taken out again without asking.
    await t.play('=18:00');
    expect(Waterside.rows(t)).not.toContain('Ask Wulfrun for the loan of a boat');
    await t.play('Row out from the jetty');
    expect(Waterside.said(t)).toContain('The sun goes down behind Lowmouth');
    expect(gold(t)).toBe(coin);
  });
  it('is not lent while the lender is away, nor rowed in the dark', async () => {
    const away = await Waterside.start({ away: true });
    expect(Waterside.rows(away).some(l => /loan of a boat|^Row out/.test(l))).toBe(false);
    const t = await Waterside.start();
    await t.play('Ask Wulfrun for the loan of a boat', '=23:00');
    expect(Waterside.rows(t).some(l => /^Row out/.test(l))).toBe(false);
  });
});
