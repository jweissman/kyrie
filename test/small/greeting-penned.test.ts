import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';

// Someone held against their will is not a host (the second blind playtest, BL-10: a shepherd's boy penned among stolen
// sheep, his hands tied, greeted the company "Now then! A new face. What can I do for you?").
describe('a greeting', () => {
  // Bound and troubled both, since OR-10875: nobody held turns away or goes back to anything.
  it('from one penned is a troubled one, and of someone held, whatever their manner', async () => {
    const t = await Tiny.start(`Place pens "the pens" is room indoors.
      Company party "You" of 1 at pens.
      Person boy "the shepherd's boy" at pens { Role "a boy taken off the farms". Ancestry human. Peaceable.
        State penned "A boy sits among the stolen sheep with his hands tied, trying not to cry.".
        State loose "The boy rubs his wrists.". Change untie "Untie the boy" from penned to loose. }`,
    { horizon: [] });
    const e = await Played.leg(t.session, 'talk_to(t__boy)');
    expect((e.voiced ?? []).find(v => v.kind === 'address')?.id).toMatch(/^address\.bound\.troubled$/);
  });
  // Ann's only greeting waits on something: a press of "Talk to Ann" had told nothing at all (OR-12297).
  it('is always given to whoever speaks to them, though none of their own words holds yet', async () => {
    const t = await Tiny.start(`Place yard "the yard" is settlement. Company party "You" of 1 at yard. Relation late().
      Person ann "Ann" at yard { Role "a cooper". Ancestry human. Peaceable. Greets "'Late,' says Ann." when late(). }
      Person cat "Cat" at yard { Role "a cook". Ancestry human. Peaceable. Greets "'You came,' says Cat." when late().
        Greets again "'Again,' says Cat.". }
      Topic wood with ann "Ask about the wood" when true { Says "'Elm,' says Ann.". }
      Topic pie with cat "Ask about the pie" when true { Says "'Pie,' says Cat.". }`, { horizon: ['inhabitants', 'services'] });
    const said: string[] = [];
    for (const who of ['Ann', 'Cat', 'Cat']) {
      await t.play(`Talk to ${who}`);
      said.push(...(t.campaign.history.at(-1)!.voiced ?? []).filter(v => v.kind === 'address').map(v => v.text));
      await t.play('Take your leave');
    }
    expect(said).toEqual(['Ann turns to you.', 'Cat turns to you.', "'Again,' says Cat."]);
  });
  // Hal, under a fallen stone, had said "Now then! A new face!" to whoever found him in the vault (OR-14018).
  it('is none of the tables\' from one the world says has no words for it: they turn to the company, and no more', async () => {
    const t = await Tiny.start(`Place yard "the yard" is settlement. Place vault "the vault" is room.
      Passage steps "the steps" is path between yard and vault. Company party "You" of 1 at yard.
      Person boy "Hal" at vault { Role "a boy under a stone". Ancestry human. Peaceable. }
      Initially Assert noWords(boy).`,
    { horizon: ['bonds'] });
    const told: string[] = [];
    for (const act of ['go(t__steps,t__vault)', 'talk_to(t__boy)', 'wait']) {
      const e = await Played.leg(t.session, act);
      told.push(...(e.voiced ?? []).filter(v => v.actor === 't__boy').map(v => v.text));
    }
    expect(told).toEqual(['Hal turns to you.']);
  });
});
