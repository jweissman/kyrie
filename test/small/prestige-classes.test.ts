import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { Effects } from '../../src/effects';
import { Canon } from '../../src/canon/canon';

// Prestige classes for players and for enemies alike (the owner, 1 December: "prestige classes, but also prestige
// classes for enemies — bandit, beaststalker, scavenger — and even some paragon classes, scavengermaster"): each one
// trait of the catalog's prestige category, which a foe carries in its kit (`Trait bandit.`) and a life may earn. A
// bandit feints and is quicker to the fight; a beaststalker holds a beast and takes the high ground; a scavenger runs
// rather than die for salvage; the scavengermaster, a paragon, commands its band and no lock keeps it out.
const room = 'Place p "the toll" is room at 0, 0.\nCompany party "You" of 1 at p.\nGoal false.';
const fighter = async (calling: string, traits: string[], level = 6) => {
  const party = [{ name: 'Mawr', raceId: 'human', classId: calling, level, traits }];
  const t = await Tiny.start(room, { horizon: [], party: party as never });
  const c = t.campaign.readout.creatures.find(x => x.id === t.campaign.readout.partyIds[0])!;
  return CombatProjection.fighter(ItemCatalog.canon, c, 'fighters');
};
describe('the prestige classes', () => {
  it('are traits of the prestige category, each built on its callings', () => {
    for (const id of ['bandit', 'beaststalker', 'scavenger', 'scavengermaster']) {
      expect(Canon.traits[id]?.category).toBe('prestige');
      expect(Canon.traits[id]?.requires?.classes?.length).toBeGreaterThan(0);
    }
  });
  it('make a bandit feint and come first to the fight; a plain warrior does neither', async () => {
    const bandit = await fighter('warrior', ['bandit']), plain = await fighter('warrior', []);
    expect(bandit.abilities).toContain('feint');
    expect(plain.abilities).not.toContain('feint');
    expect((Effects.modifiers(bandit).initiative ?? 0) - (Effects.modifiers(plain).initiative ?? 0)).toBe(2);
  });
  it('are earned at their level: a bandit from the third, the paragon from the sixth', async () => {
    await expect(fighter('warrior', ['bandit'], 2)).rejects.toThrow(/requires level 3/);
    await expect(fighter('thief', ['scavengermaster'], 5)).rejects.toThrow(/requires level 6/);
  });
  it('give the beaststalker, the scavenger and the paragon their own moves', async () => {
    expect((await fighter('ranger', ['beaststalker'])).abilities).toEqual(expect.arrayContaining(['hold_animal',
      'take_high_ground']));
    expect((await fighter('thief', ['scavenger'])).abilities).toContain('flee');
    expect((await fighter('thief', ['scavengermaster'])).abilities).toEqual(expect.arrayContaining(['command', 'knock',
      'guard']));
  });
});
