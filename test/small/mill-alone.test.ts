import { describe, expect, it } from 'bun:test';
import { MillAlone } from '../support/mill-alone';

// What the mill tells and holds as it is played, on the mill alone (MillAlone), no country drawn round it.
describe('the mill, played alone', () => {
  it("tells Wenna's ask as the life wakes, and not again at each press of the dark (OR-8903)", async () => {
    const t = await MillAlone.start();
    expect(t.journey.seen()).toContain('Have you a light?');
    for (const [roll, step] of [['fail', 'Strike a match'], ['fail', 'Strike a match'], ['pass', 'Turn your back'],
      ['pass', 'Strike a match'], ['pass', 'Ask Wenna who she is']] as const) {
      t.journey.roll(roll);
      await t.play(step);
      expect(t.journey.latest).not.toMatch(/Have you a light|only dry straw/);
    }
  });
  it('has the toll-silver carried once it is dug up, as what was dug (OR-8841)', async () => {
    const t = await MillAlone.freed();
    await t.play('Lift the wheel-pit flags');
    expect(t.journey.latest).toContain('a sack of black pennies');
    expect(t.screen.items.find(i => i.name === 'the toll-silver')).toMatchObject({ stow: 'carried',
      description: 'A sack of old toll money: mixed coin and hack-silver.' });
  });
  // Their names say who they are; what holds of them (roped, in the wet pen) is told only while it does. And won, the
  // yard says Morrow is beaten before it says what each of them does after (OR-7754).
  it('says Aled roped and Wenna penned while they are, and never once they are free (OR-8842)', async () => {
    const t = await MillAlone.freed();
    const said = () => [t.journey.seen(), ...t.screen.people.map(p => p.name)].join(' ');
    expect(said()).not.toMatch(/roped|bound to|thrown into|behind the grille/);
    await t.play('Cut the bell-rope', 'Up to the mill yard');
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    const won = t.journey.latest;
    expect(won).toMatch(/throws down his axe.*Aled cuts the noose down from the wheel and stays by his mill/s);
    expect(t.screen.people.map(p => p.name)).toEqual(expect.arrayContaining(['Aled Hale, the miller at the ford']));
    expect(said()).not.toMatch(/roped|bound to|thrown into|behind the grille/);
  });
});
