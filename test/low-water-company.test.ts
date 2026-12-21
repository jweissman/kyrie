import { describe, expect, it } from 'bun:test';
import { Bowl, L } from './support/low-water';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a support's own waits, arguments and claims (OR-5873: 3 tests).

// Low Water, what the company is for (doc/imbar/adventures/low-water.md (archived: docs-prune-2026-12-28)): the shipped
// warrior, bard and cleric (Edda,
// Corin, Thale), played by the labels a player sees. Nothing here is given, put or asserted.
const toWard = [...Bowl.arrive, '^To Measures Square', "^To the Dyers' Walk", '^To the lock stair', '^To the Ward landing'];

describe('Low Water, the cleric\'s office', () => {
  it('is not offered to a company that has no cleric, which has the hymn and the bell and nothing else', async () => {
    const j = await Journey_start();
    await j.play(...toWard, '=375');
    expect(j.measure(L('approach'), L('bowl'))).toBe(3);
    expect(j.offers('Say the office of the dead')).toBe(false);
  }, 300000);
});

describe('Low Water, what the company hears', () => {
  it('has the warrior count the bailiffs, the bard hear the nave and the Moot Hall, and the cleric the Ward well, once each', async () => {
    const j = await Bowl.start('voices');
    await j.play(...Bowl.arrive, '^To Measures Square');
    await j.play('>nave');
    expect(j.holds(L('heardNave'), 'party')).toBe(true);
    await j.play('>quill_outer');
    expect(j.holds(L('heardBailiffs'), 'party')).toBe(true);
    await j.play('>moot_hall');
    expect(j.holds(L('heardMoot'), 'party')).toBe(true);
    await j.play('>ward_well');
    expect(j.holds(L('heardWardWell'), 'party')).toBe(true);
    expect(Bowl.pages(j).match(/Three chairs face the room/g)?.length).toBe(1);
  }, 300000);
  it('says none of it to a company without the calling', async () => {
    const j = await Journey_start();
    await j.play(...Bowl.arrive, '^To Measures Square', '>nave', '>quill_outer');
    expect(j.holds(L('heardNave'), 'party')).toBe(false);
    expect(j.holds(L('heardBailiffs'), 'party')).toBe(true);
    expect(j.holds(L('heardWardWell'), 'party')).toBe(false);
  }, 300000);
});

// A company of a warrior, a thief and a mage: no bard, no cleric.
async function Journey_start() {
  const { Journey } = await import('../src/session/journey');
  return Journey.start('data/campaigns/low-water.campaign.json', 'no-cleric', {
    party: [{ name: 'Edda', raceId: 'human', classId: 'warrior' }, { name: 'Fenn', raceId: 'human', classId: 'thief' },
      { name: 'Ivo', raceId: 'human', classId: 'mage' }] });
}
