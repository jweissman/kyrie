import { expect, test } from 'bun:test';
import { Plate } from '../scripts/models/plate';
import { Sitter } from '../scripts/models/sitter';
import { CreaturesTold } from '../src/cli/creatures-told';
import { SiteBuild } from '../src/cli/site-build';
import { BeastList } from '../web/arenas/beasts/beast-list';
import { BeastMade } from '../web/arenas/beasts/beast-made';
import { BeastPlayed } from '../web/arenas/beasts/beast-played';
import { Beasts } from '../web/arenas/beasts/beasts';
import { BirdFrame } from '../web/arenas/beasts/bird-frame';
import { FourFrame } from '../web/arenas/beasts/four-frame';
import type { Beast } from '../web/arenas/beasts/kinds';
import { PeopleMesh } from '../web/arenas/beasts/people-mesh';
import { Peoples } from '../web/arenas/beasts/peoples';
import { Rig } from '../web/arenas/beasts/rig';
import { BeastRule, type Creature } from '../web/arenas/beasts/rule';
import { SnakeFrame } from '../web/arenas/beasts/snake-frame';
import { TwoFrame } from '../web/arenas/beasts/two-frame';
import { FigureMesh } from '../web/arenas/figure/figure-mesh';
import { Looks } from '../web/arenas/figure/inks';
import { Mesh } from '../web/arenas/figure/mesh';
import { PersonPlayed } from '../web/arenas/figure/played';
import { Poses } from '../web/arenas/figure/poses';
import { Tailor } from '../web/arenas/figure/tailor';
import kin from '../web/arenas/beasts/kin.json';
import books from '../data/sources/srd35/monsters.json';

// Beasts in the round, by a kind of body and its measures (DR-714, OR-14320).
const all = Object.entries(Beasts.all), { made, goes } = BeastMade.all(Beasts.all);
const creatures = Object.values(books.monsters).map((m): Creature =>
  ({ name: m.name, type: m.type, attacks: m.attacks.map(a => a.name) }));
const ends = (beast: Beast, row: Float32Array): number[] => {
  if (beast.kind === 'snake') {
    const { line } = new SnakeFrame(beast);
    return [9, 17].map(n => Rig.put([...row.subarray(n * 12, n * 12 + 12)], line[n]!)[2] - line[n]![2]);
  }
  const limbs = beast.kind === 'four' ? new FourFrame(beast).limbs
    : beast.kind === 'bird' ? new BirdFrame(beast).legs : new TwoFrame(beast).legs;
  return limbs.map(({ first, places }) =>
    Rig.put([...row.subarray((first + 2) * 12, (first + 3) * 12)], places[3])[2]);
};

test('every beast is made of fewer than five hundred faces, and its wings of no more than a hundred', () => {
  for (const [name, { wing }] of all) {
    expect([name, made.parts[name]![1] <= (wing ? 600 : 499)]).toEqual([name, true]);
  }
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
  const floor = all.filter(([, b]) => !(b.kind === 'bird' && b.hovers) && !(b.kind === 'snake' && b.aloft));
  for (const [name, beast] of floor) {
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
  expect(ruled.every(r => r.how === 'not' || r.beast || r.body === 'person')).toBe(true);
  // A body that is drawn for more of them may only raise these.
  expect([many('well') >= 172, many('well') + many('passably') >= 269]).toEqual([true, true]);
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
test('the two human builds share clothes, grips, poses and the body budget', () => {
  const mesh = FigureMesh.mesh();
  new PeopleMesh(mesh, new Tailor(mesh));
  const people = mesh.made();
  for (const member of [{}, { robe: true }, { soldier: true, arms: 'blade' }] as const) {
    const woman = Peoples.dressed('human', { ...member, build: 'woman' });
    const man = Peoples.dressed('human', { ...member, build: 'man' });
    expect(woman.stance).toBe(man.stance);
    expect(woman.look.parts).toEqual(man.look.parts);
    expect(FigureMesh.many(people, woman.look.parts)).toBeLessThanOrEqual(950);
    expect(Looks.row(woman.look)[Looks.colours * 4 + Looks.build]).toBe(255);
    expect(Looks.row(man.look)[Looks.colours * 4 + Looks.build]).toBe(128);
  }
  for (const name of ['trunk', 'tunic', 'belt', 'robe', 'jerkin', 'mail', 'hair']) {
    expect(mesh.faced(name).flat().some(n => mesh.told(n).traits?.some(([i]) => i === Looks.build)), name).toBe(true);
  }
  expect(mesh.faced('hands').flat().every(n => !mesh.told(n).traits)).toBe(true);
  expect(Peoples.crowd('villager').map(d => d.look.build)).toContain('woman');
  expect(Peoples.crowd('herring-wife').every(d => d.look.build === 'woman')).toBe(true);
});

test('the study draws every body in the same six poses, including both rat rigs', () => {
  const ids = Object.values(Sitter.groups).flat();
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of [...Object.keys(Beasts.all), ...Peoples.names, 'woman', 'hall_rat']) {
    expect(ids).toContain(id);
    const sitter = new Sitter(id);
    for (const pose of ['stand', 'walk', 'run', 'strike', 'hurt', 'fall'] as const) {
      const study = sitter.study(pose, 0.32);
      expect(study.faces.length, id).toBeLessThanOrEqual(sitter.limit);
      expect(study.points.some(p => p.bone === study.head), id).toBe(true);
      expect(study.points.every(p => p.at.every(Number.isFinite)), id).toBe(true);
      const plate = new Plate(48, 48).draw(study, { focus: 'whole', yaw: 1, pitch: 0.2, mode: 'Silhouette', zoom: 1 });
      expect(plate.pixels.includes(255), id).toBe(true);
    }
  }
});

test('a person is of their people: as tall and as broad, and with what they are known by', () => {
  const ruled = (name: string): [string, string, string | undefined] => {
    const { body, as, arms } = BeastRule.of(creatures.find(c => c.name === name)!);
    return [body, as, arms];
  };
  expect(ruled('Dwarf, 1st-Level Warrior')).toEqual(['person', 'dwarf', 'axe']);
  expect(ruled('Frost Giant')).toEqual(['person', 'frost_giant', 'axe']);
  const mesh = FigureMesh.mesh();
  new PeopleMesh(mesh, new Tailor(mesh));
  const { parts } = mesh.made();
  for (const name of Peoples.names) {
    for (const arms of ['blade', 'club', 'axe', 'hammer', 'spear', undefined] as const) {
      const { look } = Peoples.dressed(name, { arms, soldier: !!arms });
      expect([name, look.parts.filter(p => !parts[p])]).toEqual([name, []]);
    }
  }
  const row = Looks.row(Peoples.dressed('dwarf').look), size = Peoples.of('dwarf').size;
  expect([...row.slice(Looks.beast * 4, Looks.beast * 4 + 3)]).toEqual([0, ...size.map(n => Math.round(n * 64))]);
});
test('a person is of no more than 950 faces, whatever they have on', () => {
  const mesh = FigureMesh.mesh();
  new PeopleMesh(mesh, new Tailor(mesh));
  const people = mesh.made(), armed = Peoples.names.flatMap(name => (['blade', 'axe', 'hammer', 'spear'] as const)
    .flatMap(arms => [0, 1, 2, 3, 4, 5].map(n => Peoples.dressed(name, { arms, soldier: true, n }))));
  const met = Object.keys(Peoples.met).flatMap(name => Peoples.crowd(name));
  const most = Math.max(...[...armed, ...met].map(({ look }) => FigureMesh.many(people, look.parts)));
  expect(most).toBeLessThanOrEqual(950);
});
test('a person who is hurt goes from what they were at, and comes back to it', () => {
  const poses = new Poses(), one = new PersonPlayed(poses, Peoples.crowd('guard')[0]!.stance);
  const at = { of: 'guard', facing: 0, gone: 0, pace: 0 }, stands = one.pose(at, 0);
  const [from, to, by] = one.pose({ ...at, hurt: 0.22 }, 0);
  expect([from, by]).toEqual([stands[0], 1]);
  expect(poses.rows.slice(to * 324, to * 324 + 324)).not.toEqual(poses.rows.slice(from * 324, from * 324 + 324));
  expect(one.pose({ ...at, hurt: 1 }, 0)).toEqual(stands);
});
test('a crowd of one name stand alike and are not dressed alike', () => {
  for (const name of Object.keys(Peoples.met)) {
    const all = Peoples.crowd(name);
    expect([name, new Set(all.map(d => d.stance)).size]).toEqual([name, 1]);
    expect([name, new Set(all.map(d => JSON.stringify(d.look))).size]).toEqual([name, Peoples.many]);
  }
});
test('the page has every creature once, under the body it is made as or with those that have none yet', async () => {
  const told = await CreaturesTold.all(SiteBuild.root), list = new BeastList(told);
  const shown = list.forms.flatMap(f => f.made), wanting = list.wanting.flatMap(([, names]) => names);
  expect(shown.length + wanting.length).toBe(told.length);
  expect(list.count(false)[0] + list.count(true)[0]).toBe(shown.length);
  expect(list.count(false)[1]).toBe(creatures.length);
  expect(new Set(list.forms.map(f => f.id)).size).toBe(list.forms.length);
  // All of them stand in one mesh there, whose corners are told by a short number.
  const mesh = FigureMesh.mesh();
  new PeopleMesh(mesh, new Tailor(mesh));
  for (const { id, beast } of list.forms) { if (beast) { BeastMade.into(mesh, id, beast); } }
  const whole = mesh.made();
  expect(whole.corners.length / Mesh.wide).toBeLessThan(65536);
  expect(shown.map(m => BeastList.model(m)).every(m => m.beast ?? m.people)).toBe(true);
});
