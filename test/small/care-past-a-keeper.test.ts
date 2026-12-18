import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';

// One of the company down is never carried into a band that would fall on it (OR-10022; the careful reader's second
// run, P94, P104-109): Aled down and bound in the mill's cellar, the way to a healer went up through the yard, past
// Captain Morrow ("A fight: beyond you"), and the gold led up to him, back down, and up again. The way to a bed into
// such a band is no step of the care's: what stands is said.
const mill = (keeper: boolean) => `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place yard "the yard" is room at 1, 0 outdoors.
  Place cellar "the cellar" is room at 2, 0 underground 1 down.
  Passage road "the ford road" is road between green and yard taking 10 minutes.
  Passage steps "the stone steps" is path between yard and cellar.
  ${keeper ? `Person rook "Captain Rook, a sell-sword" at yard { Role "a sell-sword". Ancestry human. Calling warrior.
    Level 8. Temperament territorial. Lair yard. }` : ''}
  Company party "You" of 2 at cellar.
  Initially Set quantity(party, rations) to 0.
  Objective home when not been(party, green) toward green "Go home to the green.".`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const },
  { name: 'Thea', raceId: 'human' as const, classId: 'warrior' as const }];
const bound = async (keeper: boolean): Promise<Tiny> => {
  const t = await Tiny.start(mill(keeper), { party, seed: 'shock0',
    horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants'] });
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...t.campaign.readout.partyIds]);
  try { lease.creatures[1]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
  t.campaign.refreshProjection();
  t.follow('home');
  expect(t.gold.map(a => a.label)).toEqual(['Tend Thea: bind the wounds']);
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
});
