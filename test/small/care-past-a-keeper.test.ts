import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';

// One of the company down is never carried into a band that would fall on it (OR-10022; the careful reader's second
// run, P94, P104-109): Aled down and bound in the mill's cellar, the way to a healer went up through the yard, past
// Captain Morrow ("A fight: beyond you"), and the gold led up to him, back down, and up again. The way to a bed into
// such a band is no step of the care's: what stands is said.
const mill = (keeper: boolean, more = '', seen = '') => `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place yard "the yard" is room outdoors.
  Place cellar "the cellar" is room underground 1 down.
  Passage road "the ford road" is road between green and yard taking 10 minutes.
  Passage steps "the stone steps" is path between yard and cellar.
  ${keeper ? `Person rook "Captain Rook, a sell-sword" at yard { Role "a sell-sword". Ancestry human. Calling warrior.
    Level 8. Temperament territorial. Lair yard. ${seen} }` : ''}
  ${more}
  Company party "You" of 2 at ${more ? 'stair' : 'cellar'}.
  Initially Set quantity(party, rations) to 0.
  Objective home when not been(party, green) toward green "Go home to the green.".`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const },
  { name: 'Thea', raceId: 'human' as const, classId: 'warrior' as const }];
// The cellar's foot of the stair, come down from, and a drain on from it that nobody has been in.
const deeper = `
  Place drain "the drain" is room underground 1 down.
  Place stair "the stair" is room underground.
  Passage culvert "the culvert" is path between cellar and drain.
  Passage flight "the flight" is path between stair and cellar.`;
// A healer the company was only told of, past the yard, which the head of the stair gives on.
const told = `
  Place town "Hythe" is settlement. Place shrine "the shrine" is room within town.
  Place yard "the yard" is room outdoors. Place stair "the stair" is room underground.
  Place cellar "the cellar" is room underground 1 down.
  Passage road "the ford road" is road between yard and shrine taking 10 minutes.
  Passage steps "the stone steps" is path between yard and stair.
  Passage flight "the flight" is path between stair and cellar.
  Person rook "Captain Rook, a sell-sword" at yard { Role "a sell-sword". Ancestry human. Calling warrior.
    Level 8. Temperament territorial. Lair yard. }
  Person ruth "Ruth Coll" at shrine { Role "priestess". Ancestry human. Peaceable. Pronouns she.
    Offers healing "a dressing, and a prayer said over it" for 2 coin. }
  Initially Assert toldWhere(party, ruth, shrine).
  Company party "You" of 2 at stair. Initially Set quantity(party, rations) to 0.
  Initially Set quantity(party, gold) to 9.
  Objective home when not been(party, shrine) toward shrine "Go to the shrine.".`;
const bound = async (keeper: boolean, more = '', of = mill(keeper, more)): Promise<Tiny> => {
  const t = await Tiny.start(of, { party, seed: 'shock0',
    horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants'] });
  if (more) { await t.perform('go(t__flight,t__cellar)'); }
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...t.campaign.readout.partyIds]);
  try { lease.creatures[1]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
  t.campaign.refreshProjection();
  t.follow('home');
  expect(t.gold.map(a => a.label)).toEqual(['Bind Thea\'s wounds']);
  t.campaign.forced = 'pass';
  await t.play(t.gold[0]!.label);
  t.campaign.forced = undefined;
  return t.look();
};
describe('one of the company down, the way to a healer past a band', () => {
  it('is carried up toward the healer where nothing stands in the way', async () => {
    const t = await bound(false);
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/yard/)]);
  });
  it('is not led into the band, and what stands is said', async () => {
    const t = await bound(true);
    expect(t.gold).toEqual([]);
    expect(t.glance.continuance).toEqual({ kind: 'frontier', need: true,
      said: 'Thea is down, and the way to a healer lies through the yard, past Captain Rook.' });
  });
  // Nor is one the company cannot see said to hold it: the bailiff's men, who stand on Fieldkeep's green unseen until
  // she is challenged, had kept kite's commoner from its priest for fifteen pages (OR-14039).
  it('is carried on where the band is one that the company does not see', async () => {
    const t = await bound(true, '', mill(true, '', 'Seen when not at(rook, yard).'));
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/yard/)]);
  });
  // The band two rooms on, on the way to a healer only told of: only the next room was read, and a commoner on kite was
  // led out of Rosemound by the road to Fieldkeep, whose yard is held, stopped upon it, and led there again (OR-14038).
  it('is not led a step toward it either, where it is further on', async () => {
    const t = await bound(true, 'down', told);
    expect(t.gold).toEqual([]);
    expect(t.glance.continuance?.said).toBe('Thea is down, and the way to a healer lies through the yard, past Captain Rook.');
  });
  // And of the ways on, where nothing else leads, only the one back: never further in, in the dark, with a friend down
  // (OR-8125: s7's thief led on two rooms so from the stair's foot, and dead there).
  it('is led no further in, only back', async () => {
    const t = await bound(true, deeper);
    expect(t.glance.continuance?.said).toContain('past Captain Rook');
    expect(t.glance.acts.map(a => a.label)).toEqual(['To the stair']);
  });
});
