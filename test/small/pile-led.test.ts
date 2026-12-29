import { describe, expect, it } from 'bun:test';
import { HonestPlayer } from '../support/honest-player';
import { Tiny } from '../support/tiny';

// What the page puts first is what it leads with (OR-13261): a pile's one act stood first of the four while the lead
// under it was the first find by itself, so that whoever followed the lead took five finds of the founder's vault by
// five presses, each asked for behind More to do here….
const vault = `
  Place vault "the vault" is room.
  Place stair "the stair" is room.
  Passage up "the steps" is path between vault and stair.
  Company party "You" of 1 at vault.
  Item idol "a golden idol" is golden_idol at vault.
  Item crown "a broken crown" is broken_crown at vault.
  Item coil "a coil of rope" is rope at vault.
  Goal false.`;
const lying = (t: Tiny) => t.campaign.offered().filter(o => o.schema === 'take_item').length;
describe('a pile of finds', () => {
  it('is what the page leads with, as it is the first of its rows', async () => {
    const t = await Tiny.start(vault, { horizon: ['belongings'] }), { acts, offer } = t.leaf.glance!;
    expect(lying(t)).toBeGreaterThan(1);
    expect(acts[0]?.command).toMatch(/^take_pile\(/);
    expect(offer!.primary[0]?.choice).toBe(acts[0]!.choice);
    // What it is to the company is what its finds are, and none of them is led beside it.
    expect(acts[0]!.aspects).toContain('payoff');
    expect(acts.filter(a => a.command?.startsWith('take_item('))).toEqual([]);
  });
  it('is taken up in one press by whoever takes the lead', async () => {
    const t = await Tiny.start(vault, { horizon: ['belongings'] }), before = t.campaign.history.length;
    await new HonestPlayer(t.session).step();
    expect(t.campaign.history.length - before).toBe(1);
    expect(lying(t)).toBe(0);
  });
});
