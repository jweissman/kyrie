import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Where the rest of a site is gone to, led as one walk (SiteRest.way and AimStride, OR-11318): for a place in it
// no way known goes to, and round a known way that is shut. For the bottom of s0's barrow the forecourt had led
// nothing, two rooms past the long passage unseen, and a company went in and out of it three times (OR-11175).
const works = `
  Place yard "the yard" is room outdoors.
  Place works "the old workings" is site.
  Place stair "the stair foot" is room within works underground.
  Place hall "the hall" is room within works underground.
  Place store "the store" is room within works underground.
  Place cell "the cell" is room within works underground.
  Place nook "the nook" is room within works underground.
  Place pit "the pit" is room within works underground.
  Passage steps "the steps" is stair between yard and stair.
  Passage gallery "the gallery" is path between stair and hall.
  Passage arch "the arch" is path between hall and store.
  Passage door "the low door" is doorway between store and cell.
  Passage crack "the crack" is path between hall and nook.
  Passage drop "the drop" is path between nook and pit.
  Objective bottom when not been(party, pit) toward pit "Find the bottom of the old workings.".
  Company party "You" of 1 at yard.
  Goal at(party, pit).`;
const down = ['steps,t__stair', 'gallery,t__hall', 'arch,t__store', 'door,t__cell'];
const led = async (world: string) => {
  const t = await Tiny.start(world, { horizon: ['inhabitants', 'probing', 'belongings'] });
  for (const s of down) { await t.perform(`go(t__${s})`); }
  return t.follow('bottom');
};
describe('the rest of a site', () => {
  it('is led to in one walk where what the aim waits on is by no way known', async () => {
    const t = await led(works);
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__hall', 'To the hall']]);
    await t.perform(t.gold[0]!.command!);
    expect([t.where(), t.gold.map(a => a.exit)]).toEqual(['t__hall', ['exit:t__nook']]);
  });
  it('is led to round a shorter way that is shut, in the same one walk', async () => {
    const flue = '  Passage flue "the flue" is path between cell and hall opening when at(party, nook) "Stones have come down in the flue.".\n';
    const t = await led(works.replace('  Objective bottom', `${flue}  Objective bottom`));
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__hall', 'To the hall']]);
  });
  // The nearest of it down a drop the page leads nobody down: at the head of the ore pass, a dead end but for it,
  // nothing was gold for three presses, and the rest of the old workings the other way (OR-11778, s4's cleric).
  it('is led to the other way from a dead end but for a drop there is no coming back by', async () => {
    const t = await led(works.replace('  Passage drop "the drop" is path between nook and pit.',
      '  Passage drop "the ore pass" is shaft between cell and pit one way. Relation rung(group).')
      .replace('been(party, pit) toward pit', 'rung(party) toward works'));
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__hall', 'To the hall']]);
  });
  // Every other room of it seen, that drop is no way on: a thief was led to the head of a pipe for "Not yet seen: the
  // pipe gallery", where no row led down it, and out again, till the page led nowhere (OR-12380, fowigono's thief).
  it('is never led back to the head of a drop there is no coming back by', async () => {
    const t = await led(works.replace('  Passage drop "the drop" is path between nook and pit.',
      '  Passage drop "the great pipe" is shaft between nook and pit one way. Relation rung(group).')
      .replace('been(party, pit) toward pit', 'rung(party) toward works'));
    for (const s of ['door,t__store', 'arch,t__hall', 'crack,t__nook', 'crack,t__hall', 'arch,t__store']) {
      await t.perform(`go(t__${s})`);
    }
    expect([t.where(), t.gold.map(a => a.label)]).toEqual(['t__store', []]);
    expect(t.glance.continuance?.said).not.toMatch(/Not yet seen|everywhere/);
  });
});
