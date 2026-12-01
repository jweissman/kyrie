import { describe, expect, it } from 'bun:test';
import { City, Q } from './support/quittance';

// The Annuitant (data/adventures/quittance/q_annuitant.kyr). Every approach is played here by the labels the page
// offers; the checks are rolled on a seed chosen for the outcome the test names, and the build that makes it.
const to = (place: string) => `>quittance__${place}`;
const row = [...City.honest, to('annuity_row')];
const rich = { party: [{ name: 'Vane', raceId: 'human', classId: 'bard' }, { name: 'Ibb', raceId: 'human', classId: 'mage' },
  { name: 'Sorrel', raceId: 'human', classId: 'cleric' }] };
const thieves = { party: [{ name: 'Wick', raceId: 'human', classId: 'thief' }, { name: 'Tam', raceId: 'human', classId: 'warrior' },
  { name: 'Rook', raceId: 'human', classId: 'warrior' }] };
const plain = { party: [{ name: 'Orm', raceId: 'human', classId: 'warrior' }, { name: 'Pike', raceId: 'human', classId: 'warrior' },
  { name: 'Bas', raceId: 'human', classId: 'warrior' }] };

describe('The Annuitant, continued', () => {

  describe('the grate on the catacomb stair', () => {
    const head = [...row, '^To the head of the catacomb stair'];
    it('stays shut to a rite that does not take', async () => {
      const j = await City.start('rite-a2', rich);
      await j.play(...head, 'Say the burial office');
      expect(City.state(j, 'an_grate', 'locked')).toBe(true);
      expect(j.choices().some(c => /^To the foot of the catacomb stair$/.test(c.label))).toBe(false);
    }, 120000);
    it('opens to the burial office said over the worn sun, and nobody sees you go', async () => {
      const j = await City.start('rite-a1', rich);
      await j.play(...head, 'Say the burial office');
      expect(City.state(j, 'an_grate', 'open')).toBe(true);
      await j.play(to('catacomb_foot'));
      expect(j.at('party')).toBe(Q('catacomb_foot'));
      expect(City.has(j, 'an_slighted_sovereign', 'party')).toBe(false);
    }, 120000);
    it('opens on the sexton\'s leave, for a promise to carry his register to the clerk below', async () => {
      const j = await City.start('an-sexton', plain);
      await j.play(...head, 'Ask the sexton about the stair', 'Promise Wragg you will carry');
      expect(j.holds('promiseMade', Q('an_wragg_promise'))).toBe(true);
      expect(City.has(j, 'sextonLeave', 'party')).toBe(true);
      await j.play('Ask Wragg to unlock the grating');
      expect(City.state(j, 'an_grate', 'open')).toBe(true);
      await j.play(to('catacomb_foot'));
      expect(City.has(j, 'an_slighted_sovereign', 'party')).toBe(false);
    }, 120000);
    it('can be wrenched off its staples, and the sexton and the Sovereign mind', async () => {
      const j = await City.start('an-force', plain);
      await j.play(...head, 'Wrench the grating');
      expect(City.state(j, 'an_grate', 'open')).toBe(true);
      await j.play('=+1');
      expect(City.has(j, 'an_grate_forced', 'party')).toBe(true);
      expect(City.has(j, 'an_slighted_sovereign', 'party')).toBe(true);
      expect(City.has(j, 'sextonLeave', 'party')).toBe(false);
      expect(City.has(j, 'an_wragg_cross', 'party')).toBe(true);
    }, 120000);
    it('can be picked by a company with a thin wire, at the same cost', async () => {
      const j = await City.start('an-pick', thieves);
      await j.play(...head, 'Pick the padlock');
      expect(City.state(j, 'an_grate', 'open')).toBe(true);
      await j.play('=+1');
      expect(City.has(j, 'an_slighted_sovereign', 'party')).toBe(true);
    }, 120000);
  });
});
