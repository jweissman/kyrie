import { describe, expect, it } from 'bun:test';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// The walks inside a site (SiteWalks, OR-11318). A led life had gone back through a dungeon's cleared rooms one press
// at a time, half the ground it walked twice: a site had no walks of its own, as a town has, and the gold on into what
// is left of it named only the next room.
const works = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place works "the old workings" is site at 1, 0.
  Place stair "the stair foot" is room within works at 1, 0 underground.
  Place hall "the hall" is room within works at 2, 0 underground.
  Place store "the store" is room within works at 3, 0 underground.
  Place cell "the cell" is room within works at 4, 0 underground.
  Place nook "the nook" is room within works at 2, 1 underground.
  Passage steps "the steps" is stair between yard and stair.
  Passage gallery "the gallery" is path between stair and hall.
  Passage arch "the arch" is path between hall and store.
  Passage door "the low door" is doorway between store and cell.
  Passage crack "the crack" is path between hall and nook.
  Relation found(group).
  Action take(actor: group, site: place) "Take up the silver cup" {
    Requires able(actor) and at(actor, site) and at(actor, nook).
    Time 1 minute.
    On success { Assert found(actor). }
    Result "It is light, and old.".
  }
  Objective find when not found(party) toward works "Find the cup, somewhere in the old workings.".
  Company party "You" of 1 at yard.
  Goal found(party).`;
const down = ['steps,t__stair', 'gallery,t__hall', 'arch,t__store', 'door,t__cell'];
const led = async (steps: string[]) => {
  const t = await Tiny.start(works, { horizon: ['inhabitants', 'probing', 'belongings'] });
  for (const s of steps) { await t.perform(`go(t__${s})`); }
  return t.follow('find');
};
describe('the walks inside a site', () => {
  it('go to its rooms still open and out of it whole, never to one with nothing left to go to from it', async () => {
    const t = await led(down);
    // Not the store: every way from it has been taken.
    expect((t.screen.around ?? []).map(d => d.name)).toEqual(['the hall', 'the yard']);
  });
  it('take the gold to what is left of it in one walk, and then on into it', async () => {
    const t = await led(down);
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__hall', 'To the hall']]);
    await t.perform(t.gold[0]!.command!);
    expect([t.where(), t.gold.map(a => a.exit)]).toEqual(['t__hall', ['exit:t__nook']]);
  });
  // A journey to a place is over as soon as the company stands anywhere within it: a walk out to the hill that holds
  // the workings had been led, taken, and gone nowhere (test/small/way-led-once).
  it('have no walk out to a hill that holds the site, which no journey could make', async () => {
    const hill = works.replace('Place yard "the yard" is room at 0, 0 outdoors.', 'Place yard "the hill" is wilderness at 0, 0.')
      .replace('is site at 1, 0', 'is site within yard at 1, 0');
    const t = await Tiny.start(hill, { horizon: ['inhabitants', 'probing', 'belongings'] });
    for (const s of down) { await t.perform(`go(t__${s})`); }
    expect((t.screen.around ?? []).map(d => d.name)).toEqual(['the hall']);
  });
  it('are none a step from here, and never before a way on from here not yet taken', async () => {
    const t = await led(down.slice(0, 3));
    expect((t.screen.around ?? []).map(d => d.name)).toEqual(['the yard']);
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__cell']);
  });
  // A drop the company can only go down: a journey stops before it (Travel), so a walk begun by it would be led and
  // refused, over and over (OR-11321: a commoner above an ore pass, led past it four times).
  it('go by no way there is no coming back by', async () => {
    const pass = works.replace('is doorway between store and cell.', `is doorway between store and cell one way.
  Passage pass "the ore pass, feet first" is path between cell and stair one way.`);
    const t = await Tiny.start(pass, { horizon: ['inhabitants', 'probing', 'belongings'] });
    for (const s of down) { await t.perform(`go(t__${s})`); }
    expect([t.where(), t.screen.exits.map(e => e.id), (t.screen.around ?? []).map(d => d.name)])
      .toEqual(['t__cell', ['exit:t__stair'], []]);
  });
  // And the journey goes the way the walk was offered by, though the drop is quicker.
  it('are gone round a drop there is no coming back by, where a way round is known', async () => {
    const round = works.replace('is path between hall and store.', `is path between hall and store taking 20 minutes.
  Passage pass "the ore pass, feet first" is path between cell and stair one way.`);
    const t = await Tiny.start(round, { horizon: ['inhabitants', 'probing', 'belongings'] });
    for (const s of down) { await t.perform(`go(t__${s})`); }
    expect((t.screen.around ?? []).map(d => [d.name, d.stops])).toEqual([['the hall', ['t__store', 't__hall']],
      ['the yard', ['t__store', 't__hall', 't__stair', 't__yard']]]);
    await Played.leg(t.session, 'travel:t__hall');
    expect(t.where()).toBe('t__hall');
  });
});
