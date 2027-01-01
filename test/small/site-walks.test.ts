import { describe, expect, it } from 'bun:test';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// The walks inside a site (SiteWalks, OR-11318). A led life had gone back through a dungeon's cleared rooms one press
// at a time, half the ground it walked twice: a site had no walks of its own, as a town has, and the gold on into what
// is left of it named only the next room.
const works = `
  Place yard "the yard" is room outdoors.
  Place works "the old workings" is site.
  Place stair "the stair foot" is room within works underground.
  Place hall "the hall" is room within works underground.
  Place store "the store" is room within works underground.
  Place cell "the cell" is room within works underground.
  Place nook "the nook" is room within works underground.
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
// The walks that are rows of a page: the others are gone by the gold alone (round, OR-13449).
const rows = (t: Tiny) => (t.screen.around ?? []).filter(d => !d.round);
const down = ['steps,t__stair', 'gallery,t__hall', 'arch,t__store', 'door,t__cell'];
const led = async (steps: string[]) => {
  const t = await Tiny.start(works, { horizon: ['inhabitants', 'probing', 'belongings'], unread: true });
  await t.through(...steps.map(s => `go(t__${s})`));
  return t.follow('find');
};
describe('the walks inside a site', () => {
  it('go to its rooms still open and out of it whole, never to one with nothing left to go to from it', async () => {
    const t = await led(down.slice(0, 3));
    // None is a step from here, nor before a way on from here not yet taken.
    expect([rows(t).map(d => d.name), t.gold.map(a => a.exit)]).toEqual([['the yard'], ['exit:t__cell']]);
    await t.perform(`go(t__${down[3]!})`);
    // Not the store: every way from it has been taken.
    expect(rows(t).map(d => d.name)).toEqual(['the hall', 'the yard']);
    // The gold goes to what is left of it in one walk, and then on into it.
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__hall', 'To the hall']]);
    await t.perform(t.gold[0]!.command!);
    expect([t.where(), t.gold.map(a => a.exit)]).toEqual(['t__hall', ['exit:t__nook']]);
  });
  // A journey to a place is over as soon as the company stands anywhere within it: a walk out to the hill that holds
  // the workings had been led, taken, and gone nowhere (test/small/way-led-once).
  it('have no walk out to a hill that holds the site, which no journey could make', async () => {
    const hill = works.replace('Place yard "the yard" is room outdoors.', 'Place yard "the hill" is wilderness.')
      .replace('is site', 'is site within yard');
    const t = await Tiny.start(hill, { horizon: ['inhabitants', 'probing', 'belongings'], unread: true });
    await t.through(...down.map(s => `go(t__${s})`));
    expect(rows(t).map(d => d.name)).toEqual(['the hall']);
  });
  // A drop the company can only go down: a journey stops before it (Travel), so a walk begun by it would be led and
  // refused, over and over (OR-11321: a commoner above an ore pass, led past it four times).
  it('go by no way there is no coming back by', async () => {
    const pass = works.replace('is doorway between store and cell.', `is doorway between store and cell one way.
  Passage pass "the ore pass" is path between cell and stair one way.`);
    const t = await Tiny.start(pass, { horizon: ['inhabitants', 'probing', 'belongings'], unread: true });
    await t.through(...down.map(s => `go(t__${s})`));
    expect([t.where(), t.screen.exits.map(e => e.id), rows(t).map(d => d.name)])
      .toEqual(['t__cell', ['exit:t__stair'], []]);
  });
  // And the journey goes the way the walk was offered by, though the drop is quicker.
  it('are gone round a drop there is no coming back by, where a way round is known', async () => {
    const round = works.replace('is path between hall and store.', `is path between hall and store taking 20 minutes.
  Passage pass "the ore pass" is path between cell and stair one way.`);
    const t = await Tiny.start(round, { horizon: ['inhabitants', 'probing', 'belongings'], unread: true });
    await t.through(...down.map(s => `go(t__${s})`));
    expect(rows(t).map(d => [d.name, d.stops])).toEqual([['the hall', ['t__store', 't__hall']],
      ['the yard', ['t__store', 't__hall', 't__stair', 't__yard']]]);
    await Played.leg(t.session, 'travel:t__hall');
    expect(t.where()).toBe('t__hall');
  });
});
// The gold's step and a site's walk are read by one way (Guarded.way, OR-11797). At the ore pass of the workings the
// walk to the shaft bottom went round the drop, by the shaft head; stopped there by a render that would have the
// company gone, the gold led back to the ore pass to go down it, whose walk led round it again, three times over.
const mine = (keeper = '') => `
  Place yard "the yard" is room outdoors.
  Place works "the old workings" is site.
  Place head "the shaft head" is room within works underground.
  Place pass "the ore pass" is room within works underground.
  Place bin "the ore bin" is room within works underground.
  Place stope "the stope" is room within works underground.
  Place foot "the shaft bottom" is room within works underground.
  Place sump "the sump" is room within works underground.
  Passage steps "the steps" is stair between yard and head.
  Passage arch "the arch" is path between head and pass.
  Passage chute "the chute" is shaft between pass and bin one way.
  Passage drift "the drift" is path between bin and foot.
  Passage gut "the gut" is path between head and stope.
  Passage winze "the winze" is path between stope and foot taking 20 minutes.
  Passage crack "the crack" is path between foot and sump.
  ${keeper}
  Relation found(group).
  Action take(actor: group, site: place) "Take up the silver cup" {
    Requires able(actor) and at(actor, site) and at(actor, foot) and been(actor, pass).
    Time 1 minute.
    On success { Assert found(actor). }
    Result "It is light, and old.".
  }
  Objective find when not found(party) toward foot "Find the cup, at the bottom of the shaft.".
  Company party "You" of 1 at yard.
  Goal found(party).`;
const round = ['steps,t__head', 'arch,t__pass', 'chute,t__bin', 'drift,t__foot', 'winze,t__stope', 'gut,t__head'];
const bears = 'Person bears "the bears" at head { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair head. }';
describe('the way led within a site', () => {
  const at = async (keeper: string) => {
    const t = await Tiny.start(mine(keeper), { horizon: ['inhabitants', 'probing', 'belongings'], unread: true });
    await t.through(...round.map(s => `go(t__${s})`));
    return t.follow('find');
  };
  const golds = (t: Tiny) => t.gold.map(a => a.command);
  it('goes round a drop there is no coming back by, in the gold as in the walk', async () => {
    const t = await at('');
    expect(golds(t)).toEqual(['travel:t__foot']);
    await t.perform('go(t__arch,t__pass)');
    expect([golds(t), rows(t).map(d => [d.name, d.stops])]).toEqual([['travel:t__foot'],
      [['the shaft bottom', ['t__head', 't__stope', 't__foot']], ['the yard', ['t__head', 't__yard']]]]);
  });
  it('goes through no room held by someone beyond the company who has warned it off: down the drop, or on from there', async () => {
    const t = await at(bears);
    expect(golds(t)).toEqual(['go(t__gut,t__stope)']);
    await t.perform('go(t__arch,t__pass)');
    expect([golds(t), rows(t).map(d => d.name)]).toEqual([['go(t__chute,t__bin)'], ['the yard']]);
  });
});
