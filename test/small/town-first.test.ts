import { describe, expect, it } from 'bun:test';
import { HomeTown } from '../support/home-town';
import type { Tiny } from '../support/tiny';

// What the company needs of a town is had before its aim takes it out of there again (TownFirst, OR-13283): what it is
// owed, the sale of what it found, then a bed, and the road after them; only what this town can meet now, by whoever
// here pays, buys or lets a bed. Of the lives led home by the page three in six had gone out again with a bounty
// unclaimed, a friend at five of eight and a bed kept for them for nothing.
const four = (t: Tiny) => t.glance.acts.map(a => `${a.continues ? '*' : ''}${a.label}`);
// The first row taken until the company is on the road: each, in its words.
const walked = async (t: Tiny): Promise<string[]> => {
  const out: string[] = [];
  while (t.where() !== 't__mill' && out.length < 12) {
    const [first] = t.glance.acts;
    out.push(first!.label);
    await t.perform(first!.command!);
  }
  return out;
};
describe('a town come home to', () => {
  it('is left whole, paid and rested in seven presses, hurt, laden and owed as the company came', async () => {
    const t = await HomeTown.come(0.7, HomeTown.owed);
    expect(await walked(t)).toEqual(['To the gate, to sell the aquamarine', 'Claim from Osk the bounty on the rats',
      'Sell Osk the 2 things you found · 155 coin', 'To the long house, for a bed', 'Take a bed by the fire · 1 coin',
      'To the green', 'To the old mill']);
    expect(t.screen.party.every(m => m.hp === m.maxHp)).toBe(true);
    expect(t.screen.purse.coin).toBe(169);
  });
  it('has the aim\'s gold after what is needed, among four rows at most', async () => {
    const t = await HomeTown.come(0.7, HomeTown.owed);
    expect(four(t)).toEqual(['To the gate, to sell the aquamarine', 'To the long house, for a bed', '*To the old mill']);
    await t.play('^To the gate');
    expect(four(t).length).toBeLessThanOrEqual(4);
    expect(four(t).at(-1)).toBe('*To the green');
  });
  it('is gone through by the aim at once where nothing is needed, or nothing this town could meet', async () => {
    const whole = ['Initially Assert wontBuy(osk, gem).', 'Initially Assert wontBuy(osk, ring).'];
    expect(four(await HomeTown.come(1, ...whole))[0]).toBe('*To the old mill');
    // Hurt, with no coin for the bed and nobody to sell to.
    const poor = await HomeTown.come(0.7, ...whole, 'Initially Set quantity(party, gold) to 0.');
    expect(four(poor)[0]).toBe('*To the old mill');
  });
  it('waits on an aim that the day would take', async () => {
    const now = (await HomeTown.come(0.7)).journey.measure('watch', 'clock');
    const t = await HomeTown.come(0.7, `Relation drowned(entity). Relation raised(group). Entity boy: entity "the boy".
      Rule tide when watch(clock) >= ${now + 12} and not drowned(boy) { Assert drowned(boy). }
      Topic sent with ruth "Send Ruth for the boy" when not raised(party) once { Says "'I'll go,' says Ruth.".
        On discuss { Assert raised(party). } }
      Objective save when not drowned(boy) and not raised(party) toward mill "The boy is at {mill}, and the tide due.".`);
    expect(four(t.follow('save'))[0]).toBe('*To the old mill');
  });
  it('leads no longer to a need left standing there, once its row has stood as long as any may', async () => {
    const t = await HomeTown.come(0.7);
    for (let i = 0; i < 24 && !t.glance.acts[0]!.continues; i++) { await t.play('^Wait a while'); }
    expect(t.glance.acts[0]!.continues).toBe(true);
  });
});
