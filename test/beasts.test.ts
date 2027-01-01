import { expect, test } from 'bun:test';
import { BeastMade } from '../web/arenas/beasts/beast-made';
import { BeastPlayed } from '../web/arenas/beasts/beast-played';
import { Beasts } from '../web/arenas/beasts/beasts';
import { FourFrame } from '../web/arenas/beasts/four-frame';
import type { Beast } from '../web/arenas/beasts/kinds';
import { Rig } from '../web/arenas/beasts/rig';
import { BeastRule, type Creature } from '../web/arenas/beasts/rule';
import { TwoFrame } from '../web/arenas/beasts/two-frame';
import { Mesh } from '../web/arenas/figure/mesh';
import { Poses } from '../web/arenas/figure/poses';
import kin from '../web/arenas/beasts/kin.json';
import books from '../data/sources/srd35/monsters.json';

// Beasts in the round, by a kind of body and its measures (DR-714, OR-14320).
const all = Object.entries(Beasts.all), { made, goes } = BeastMade.all(Beasts.all);
const creatures = Object.values(books.monsters).map((m): Creature =>
  ({ name: m.name, type: m.type, attacks: m.attacks.map(a => a.name) }));
const ends = (beast: Beast, row: Float32Array): number[] => {
  const limbs = beast.kind === 'four' ? new FourFrame(beast).limbs : new TwoFrame(beast).legs;
  return limbs.map(({ first, places }) =>
    Rig.put([...row.subarray((first + 2) * 12, (first + 3) * 12)], places[3])[2]);
};

test('every beast is made of fewer than five hundred faces, so that a hundred of them cost little', () => {
  for (const [name] of all) { expect([name, made.parts[name]![1] < 500]).toEqual([name, true]); }
});
test('each has a whole row of numbers for every moment of whatever it does', () => {
  for (const [name] of all) {
    for (const does of ['still', 'walk', 'run', 'strike', 'falls'] as const) {
      const rows = [0, 0.2, 0.45, 0.7, 1].map(part => goes[name]![does](part));
      expect([name, does, rows.every(row => row.every(Number.isFinite))]).toEqual([name, does, true]);
    }
  }
});
test('whoever stands has every foot on the floor, and whoever walks has one there at each moment', () => {
  for (const [name, beast] of all) {
    const stands = ends(beast, goes[name]!.still(0)).map(z => Math.abs(z) < beast.high * 0.02);
    const walks = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map(part => Math.min(...ends(beast, goes[name]!.walk(part))));
    expect([name, stands.every(Boolean), walks.every(z => Math.abs(z) < beast.high * 0.03)]).toEqual([name, true,
      true]);
  }
});
test('a blow is told by how far through it is, and somebody who falls by how far down', () => {
  const poses = new Poses(), ogre = new BeastPlayed(poses, 'ogre', goes.ogre!), at = { of: 'ogre', facing: 0, gone: 0 };
  const stands = ogre.pose({ ...at, pace: 0 }, 0),
    struck = ogre.pose({ ...at, pace: 0, swing: BeastPlayed.blow.home }, 0);
  expect(struck[0]).not.toBe(stands[0]);
  expect(ogre.pose({ ...at, pace: 1, swing: 0.5, lies: 1 }, 0)[1]).not.toBe(struck[1]);
  expect(ogre.pose({ ...at, pace: 0.4, gone: goes.ogre!.strides[0] }, 0)).toEqual(ogre.pose({ ...at, pace: 0.4 }, 0));
});
test('the rule gives every creature of the books a body, and says how well it is drawn', () => {
  const ruled = creatures.map(c => BeastRule.of(c)),
    many = (how: string): number => ruled.filter(r => r.how === how).length;
  expect(ruled.every(r => r.how === 'not' || r.beast)).toBe(true);
  // A body that is drawn for more of them may only raise these.
  expect([many('well') >= 84, many('well') + many('passably') >= 188]).toEqual([true, true]);
});
test('none is drawn well by its name alone: it has a part that it is known by, and that is made', () => {
  const well = creatures.filter(c => BeastRule.of(c).how === 'well').map(c => c.name);
  for (const name of ['Wolf', 'Ogre', 'Bear, Brown', 'Kobold, 1st-Level Warrior']) { expect(well).toContain(name); }
  for (const name of ['Elephant', 'Camel', 'Ettin', 'Drider', 'Lion', 'Tiger',
    'Badger']) { expect(well).not.toContain(name); }
  expect(kin.marks.filter(m => !m.names.length || !m.part)).toEqual([]);
});
test('a creature is as large as its size says, and holds what it strikes with', () => {
  const beast = (name: string): Beast => BeastRule.of(creatures.find(c => c.name === name)!).beast!;
  expect(beast('Dire Wolf').high).toBeGreaterThan(beast('Wolf').high * 1.3);
  expect([beast('Ogre'), beast('Lizardfolk'), beast('Kobold, 1st-Level Warrior')].map(b => b.kind === 'two' && b.holds))
    .toEqual(['club', undefined, 'spear']);
});
test('a beast that is told like another has that one’s measures where it says none', () => {
  expect([Beasts.all.slinger.high, Beasts.all.slinger.stoop]).toEqual([Beasts.all.kobold.high,
    Beasts.all.kobold.stoop]);
  const mesh = new Mesh();
  expect(BeastMade.into(mesh, 'slinger', Beasts.all.slinger).whirl).toBeDefined();
  expect(goes.kobold!.whirl).toBeUndefined();
});
