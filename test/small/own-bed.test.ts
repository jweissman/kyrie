import { describe, expect, it } from 'bun:test';
import { TallyTown as T } from '../support/tally-town';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import type { Tiny } from '../support/tiny';

// One's own bed is a row of the room it is in, at any hour but those just after waking in it, whatever else it holds
// (OR-11312: the owner on 25 December, "even how to sleep in your own loft"): in the loft bought outright, and in the
// one the first town's Company has for its own (data/generation/town/room.kyrt). There the keeper had said "The loft is
// up the ladder" of a ladder shut to them, and their bed had stood among the rows of the taproom under it.
const rows = (t: Tiny): string[] => {
  const place = MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame) as Frame,
    { kind: 'place' }).place!;
  expect(place.rows.length).toBeLessThanOrEqual(4);
  return place.rows.map(r => place.depths?.[r.id]?.title ?? r.label);
};
const bed = 'Sleep in your own room';
describe('one\'s own bed', () => {
  it('is among the four of a loft bought outright, by day, with a chest, a shelf and finds to look at', async () => {
    const t = await T.start(T.quiet, 60, ['Initially Assert oak_rented(party).', 'Initially Assert keepsRoom(party, oak_room).',
      'Initially Assert ownsHome(party, oak_house).', 'Initially Set oak_rent_until(party) to 1000000.',
      ...['a brass key', 'a cracked bell', 'a blue bowl', 'a folded map'].map((n, i) =>
        `Thing oak_find${i} "${n}" at oak_room { State kept "It has a mark cut in it.". }`)]);
    await t.play('^Up to the loft|^To the loft');
    expect(rows(t)).toContain(bed);
  });
  it('is up the ladder in the loft the Company has for its own, the ladder open to it once it has joined', async () => {
    // Been below once: the Company takes nobody alone who has not (DR-510).
    const t = await T.start(undefined, undefined, ['Initially Set oak_deepest(party) to 1.']);
    await t.play('?^Ask Finnan how things are', '^Ask Finnan what work there is$', '^Ask Finnan about');
    expect(T.told(t)).toContain('Members get the loft and the better work.');
    const loft = () => t.screen.exits.find(e => /oak_room$/.test(e.destination.id));
    expect(loft()?.blocked).toBe('The stair is for those who have a room here.');
    await t.play('^Pay Finnan 10 coin to join');
    expect(T.told(t)).toContain('The loft is up the ladder.');
    expect(loft()?.blocked).toBeUndefined();
    await t.play('?^Take your leave');
    expect(rows(t)).not.toContain(bed);
    await t.play('^Up to the loft|^To the loft');
    expect(rows(t)).toContain(bed);
    await t.play(bed);
    expect(T.told(t)).toContain('You sleep in your own bed');
    // Just woken in it, the company is not led back to it (test/page-follower: thirteen nights one after another).
    expect(rows(t)).not.toContain(bed);
  });
});
