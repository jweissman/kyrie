import { expect, test } from 'bun:test';
import { Anatomy } from '../scripts/models/anatomy';
import { Plate } from '../scripts/models/plate';
import { Sitter, type Study } from '../scripts/models/sitter';
import { CreaturesTold } from '../src/cli/creatures-told';
import { SiteBuild } from '../src/cli/site-build';
import { BeastList } from '../web/arenas/beasts/beast-list';
import { BeastMade } from '../web/arenas/beasts/beast-made';
import { BeastPlayed } from '../web/arenas/beasts/beast-played';
import { Beasts } from '../web/arenas/beasts/beasts';
import { BirdFrame } from '../web/arenas/beasts/bird-frame';
import { FourFrame } from '../web/arenas/beasts/four-frame';
import type { Beast } from '../web/arenas/beasts/kinds';
import { Likenesses } from '../web/arenas/beasts/likenesses';
import { PeopleMesh } from '../web/arenas/beasts/people-mesh';
import { Peoples } from '../web/arenas/beasts/peoples';
import { Rig } from '../web/arenas/beasts/rig';
import { BeastRule, type Creature } from '../web/arenas/beasts/rule';
import { SnakeFrame } from '../web/arenas/beasts/snake-frame';
import { TwoFrame } from '../web/arenas/beasts/two-frame';
import { Bone } from '../web/arenas/figure/bones';
import { Callings } from '../web/arenas/figure/callings';
import { FigureMesh } from '../web/arenas/figure/figure-mesh';
import { Ink, Looks, Trait } from '../web/arenas/figure/inks';
import { Mesh } from '../web/arenas/figure/mesh';
import { PersonPlayed } from '../web/arenas/figure/played';
import { Poses } from '../web/arenas/figure/poses';
import { Space, type V } from '../web/arenas/figure/space';
import { Stature } from '../web/arenas/figure/stature';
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
    expect(FigureMesh.many(people, woman.look.parts)).toBeLessThanOrEqual(1200);
    expect(Looks.row(woman.look)[Looks.colours * 4 + Looks.build]).toBe(255);
    expect(Looks.row(man.look)[Looks.colours * 4 + Looks.build]).toBe(128);
  }
  for (const name of ['trunk', 'tunic', 'belt', 'robe', 'jerkin', 'mail', 'hair']) {
    expect(mesh.faced(name).flat().some(n => mesh.told(n).traits?.some(([i]) => i === Looks.build)), name).toBe(true);
  }
  expect(mesh.faced('hands').flat().every(n => !mesh.told(n).traits)).toBe(true);
  expect(Peoples.crowd('villager').map(d => d.look.build)).toContain('woman');
  for (const id of ['herring-wife', 'goodwife', 'dame']) {
    expect(Peoples.crowd(id).every(d => d.look.build === 'woman'), id).toBe(true);
  }
  for (const { look } of Peoples.crowd('herring-wife')) {
    expect(look.parts).toContain('gown');
    expect(look.parts).toContain('fitted jerkin.under');
    expect(look.parts).not.toContain('fitted robe');
  }
});

test('the study draws every body in the same six poses, including both rat rigs', () => {
  const ids = Object.values(Sitter.groups).flat();
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of [...Object.keys(Beasts.all), ...Peoples.names, ...Sitter.groups.Sittings, 'woman', 'hall_rat']) {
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

// Trace the outer arm at one-unit intervals down from the clavicle, after the
// build and adult proportions have been applied. A pointed cap turns all at once.
function breadth({ faces, points }: Study, side: number, height: number): number {
  let wide = 0;
  for (const face of faces) {
    for (const [i, n] of face.entries()) {
      const [, y, z] = points[n]!.at, [, other, low] = points[face[(i + 1) % 3]!]!.at;
      if (z >= height && low < height) {
        wide = Math.max(wide, side * (other + (y - other) * (height - low) / (z - low)));
      }
    }
  }
  return wide;
}

test('the shoulder rounds into the upper arm on both builds and under each cut of clothing', () => {
  for (const id of ['human', 'woman']) {
    for (const dress of ['study', 'Tunic', 'Robe', 'Guard']) {
      const study = new Sitter(id, dress).neutral(dress === 'study');
      for (const side of [-1, 1]) {
        const span = Array.from({ length: 9 }, (_, i) => breadth(study, side, 91 - i));
        const angles = span.slice(1).map((w, i) => Math.atan(w - span[i]!));
        expect(angles[0]! - angles.at(-1)!, dress).toBeGreaterThan(Math.PI / 4);
        for (const [i, angle] of angles.slice(1).entries()) {
          expect(Math.abs(angles[i]! - angle), dress).toBeLessThan(Math.PI / 6);
        }
      }
    }
  }
});

test('adult proportions use the bare scalp and feet, independent of the outfit', () => {
  for (const id of ['human', 'woman', ...Sitter.groups.Sittings]) {
    const model = new Sitter(id), body = model.neutral(true), { heads, sole } = Anatomy.measure(body);
    expect(heads, id).toBeWithin(7.5, 8.1);
    expect(sole).toBeWithin(0, 1);
    expect(Looks.row(model.look)[Looks.beast * 4 + 3]).toBe(255);
    expect(Anatomy.measure(model.neutral(true, true)).heads).toBeWithin(4.9, 5.3);
  }
  const plain = Anatomy.measure(new Sitter('woman').neutral(true));
  expect(Anatomy.measure(new Sitter('woman', 'Guard').neutral(true))).toEqual(plain);
  expect(Looks.row(Peoples.dressed('dwarf').look)[Looks.beast * 4 + 3]).toBe(0);
});

// A closed seam can still fold through the palm. Test the interior of each edge against
// the interior of each triangle, excluding contact at a shared edge or vertex.
function pierces(start: V, end: V, triangle: readonly V[]): boolean {
  const a = triangle[0]!, u = Space.from(a, triangle[1]!), v = Space.from(a, triangle[2]!);
  const d = Space.from(start, end), offset = Space.from(a, start), h = Space.cross(d, v);
  const det = Space.dot(u, h), epsilon = 1e-6;
  if (Math.abs(det) < epsilon) { return false; }
  const q = Space.cross(offset, u), along = Space.dot(v, q) / det;
  const x = Space.dot(offset, h) / det, y = Space.dot(d, q) / det;
  return along > epsilon && along < 1 - epsilon && x > epsilon && y > epsilon && x + y < 1 - epsilon;
}

// Test the unretouched mesh, before the arena's depth offset. A raised boot
// can enter through the back of the robe and come out through its side.
function crosses(a: V[], b: V[]): boolean {
  for (let i = 0; i < 3; i++) {
    if (pierces(a[i]!, a[(i + 1) % 3]!, b) || pierces(b[i]!, b[(i + 1) % 3]!, a)) { return true; }
  }
  return false;
}

test('the walking and running hems clear the knees and boots', () => {
  for (const [id, dress] of [['human', 'Tunic'], ['woman', 'Guard'], ['sitting-priest', 'Robe']] as const) {
    const sitter = new Sitter(id, dress);
    for (const pose of ['walk', 'run'] as const) {
      for (let i = 0; i < 24; i++) {
        const { faces, points } = sitter.study(pose, i / 24);
        const between = (low: number, high: number): V[][] => faces.filter(face => face.every(n => {
          const bone = points[n]!.bone;
          return bone >= low && bone < high;
        })).map(face => face.map(n => points[n]!.at));
        const cloth = between(Bone.skirt, Bone.cloak), legs = between(Bone.thigh, Bone.right);
        expect(Math.min(cloth.length, legs.length)).toBeGreaterThan(0);
        const hits = cloth.some(c => {
          const high = Math.max(c[0]![2], c[1]![2], c[2]![2]), low = Math.min(c[0]![2], c[1]![2], c[2]![2]);
          return legs.some(l => !l.every(p => p[2] > high) && !l.every(p => p[2] < low) && crosses(c, l));
        });
        expect(hits, dress + ' ' + pose + ' ' + i).toBe(false);
      }
    }
  }
});

test('the fingers and thumb share one continuous skin with the palm, open only at a sleeve', () => {
  const mesh = FigureMesh.mesh();
  mesh.made();
  for (const name of ['left fingers', 'right fingers', 'left grip', 'right grip']) {
    const faces = mesh.faced(name), vertices = new Set(faces.flat()), edges = new Set<string>();
    const skin = faces.map(face => face.map(n => mesh.told(n).at));
    for (const face of faces) {
      for (const [i, a] of face.entries()) {
        const b = face[(i + 1) % 3]!;
        edges.add(a + '/' + b);
        if (a < b) { expect(skin.some(t => pierces(mesh.told(a).at, mesh.told(b).at, t)), name).toBe(false); }
      }
    }
    expect(edges.size, name).toBe(faces.length * 3);
    const rim = [...edges].filter(e => !edges.has(e.split('/').reverse().join('/'))).length;
    expect(rim, name).toBe(name === 'right grip' ? 0 : 6);
    // A disc up to the wrist, or a closed surface with one hole for a weapon.
    expect(vertices.size - (edges.size + rim) / 2 + faces.length, name).toBe(rim ? 1 : 0);
  }
});

test('each triangle of the grasp clears the shaft and turns with the weapon between pommel and guard', () => {
  const mesh = FigureMesh.mesh(), angles = Array.from({ length: 8 }, (_, i) => i * Math.PI / 4);
  for (const face of mesh.faced('right grip')) {
    const points = face.map(n => {
      const { at, bones } = mesh.told(n);
      expect(bones).toEqual([Bone.right]);
      return Space.from(Stature.weapon, at);
    });
    // All three corners lie outside the same flat of the octagonal channel.
    expect(angles.some(t => points.every(([x, y]) => x * Math.cos(t) + y * Math.sin(t) > 1.5))).toBe(true);
    expect(points.every(([, , z]) => z > -3.8 && z < 3.48)).toBe(true);
  }
});

test('the sword keeps its length and stays in the same grasp between sampled poses', () => {
  const guard = new Sitter('woman', 'Guard');
  const span = (part: number): number[] => {
    const { points } = guard.study('strike', part);
    const held = points.filter(p => p.bone === Bone.right), finger = held.find(p => p.grip)!;
    return held.map(p => Math.hypot(...Space.from(finger.at, p.at)));
  };
  const before = span(0);
  expect(Math.max(...before)).toBeGreaterThan(40);
  for (const part of [0.14, 0.25, 0.42, 0.56, 0.70, 0.86]) {
    const during = span(part);
    for (const [i, d] of before.entries()) { expect(during[i]).toBeCloseTo(d, 4); }
  }
});

test('every carried shaft fits the opening, including the taper of the staff', () => {
  const mesh = FigureMesh.mesh();
  new PeopleMesh(mesh, new Tailor(mesh));
  for (const part of Callings.weapons) {
    const faces = mesh.faced(part);
    expect(faces.length, part).toBeGreaterThan(0);
    for (const face of faces) {
      const points = face.map(n => Space.from(Stature.weapon, mesh.told(n).at));
      // Clip each edge to the span of the hand. Its greatest radius is at one of the ends.
      for (const [i, a] of points.entries()) {
        const b = points[(i + 1) % 3]!;
        for (const z of [-3.1, 3.21, a[2]]) {
          if (z < -3.1 || z > 3.21 || (z - a[2]) * (z - b[2]) > 0) { continue; }
          const [x, y] = z === a[2] ? a : Space.between(a, b, (z - a[2]) / (b[2] - a[2]));
          expect(Math.hypot(x, y), part).toBeLessThan(1.5);
        }
      }
    }
  }
});

test('human hands match the grip and the covered leg ends inside the boot', () => {
  const plain = new Sitter('human'), guard = new Sitter('woman', 'Guard'), robe = new Sitter('woman', 'Robe');
  for (const side of ['left', 'right']) {
    expect(plain.look.parts).toContain(side + ' fingers');
    expect(guard.look.parts).toContain(side + ' grip');
  }
  expect(plain.look.parts).toContain('breeches');
  expect(robe.look.parts).toContain('stockings');
  for (const sitter of [plain, guard, robe]) {
    expect(sitter.look.parts).toContain('boots');
    for (const part of ['hands', 'hose', 'shoes']) { expect(sitter.look.parts).not.toContain(part); }
    expect(sitter.study('run', 0.25).faces.length).toBeLessThanOrEqual(1200);
  }
});

test('the painting follows its model through the workshop and the arena', () => {
  for (const [sitting, portrait] of Object.entries(Likenesses.all)) {
    const model = new Sitter(sitting), { look } = Peoples.dressed('human', { sitting });
    expect(model.look).toEqual(look);
    expect(look.sitting).toBe(sitting);
    expect(look.face).toEqual(portrait.face);
    expect(look.build).toBe(portrait.build);
    expect(look.inks.skin).toEqual(portrait.inks.skin);
    for (const part of portrait.hair) { expect(look.parts).toContain(part); }
    expect(look.parts.filter(p => ['swept', 'hair', 'scalp', 'coif'].includes(p))).toHaveLength(1);
    expect(look.parts).not.toContain('head');
    expect(model.parts.portrait).toBeLessThan(200);
    expect(model.study('stand', 0).faces.length, sitting).toBeLessThanOrEqual(1200);
    const bust = model.bust();
    expect(bust.faces.length).toBe(model.study('walk', 0).faces.length - (model.parts.spear ?? 0));
    for (const yaw of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
      const plate = new Plate(64, 64).draw(bust, { yaw, pitch: 0, zoom: 1, focus: 'head', mode: 'Lit', bust: true });
      expect(plate.pixels[(32 * 64 + 32) * 4 + 3]).toBe(255);
    }
  }
  expect(Peoples.dressed('human').look.sitting).toBeUndefined();
  expect(Peoples.dressed('human', { sitting: 'unknown' })).toEqual(Peoples.dressed('human'));
  expect(Peoples.dressed('dwarf', { sitting: 'sitting-merlin' })).toEqual(Peoples.dressed('dwarf'));
});

// Ink changes at the hairline and iris. Position, bone weights and every displacement
// must still match there, so the two sides coincide at any pose and slider setting.
function headEdges(mesh: Mesh, name: string, ink?: number): Map<string, number> {
  const edges = new Map<string, number>();
  for (const face of mesh.faced(name)) {
    if (ink !== undefined && mesh.told(face[0]).ink !== ink) { continue; }
    const corners = face.map(n => {
      const { at, bones, traits } = mesh.told(n);
      return JSON.stringify([at, bones, traits]);
    });
    for (const [i, a] of corners.entries()) {
      const edge = [a, corners[(i + 1) % 3]!].sort().join('/');
      edges.set(edge, (edges.get(edge) ?? 0) + 1);
    }
  }
  return edges;
}

test('every edge around a beard meets the lip, cheek or jaw, including the underside', () => {
  const mesh = FigureMesh.mesh();
  for (const part of ['trimmed', 'full beard', 'beard', 'great beard']) {
    const close = part === 'trimmed' || part === 'full beard';
    const head = headEdges(mesh, close ? 'portrait' : 'head'), beard = headEdges(mesh, part);
    const rim = [...beard].filter(([, count]) => count === 1);
    expect(rim.length, part).toBeGreaterThan(0);
    for (const [edge] of rim) { expect(head.has(edge), part).toBe(true); }
    if (!close) { continue; }
    for (const [edge, count] of headEdges(mesh, 'moustache')) {
      if (count === 1) { expect(head.has(edge) || beard.has(edge), part).toBe(true); }
    }
  }
  const { look } = Peoples.dressed('human', { n: 1 });
  expect(look.parts).toContain('portrait');
  expect(look.parts).toContain('trimmed');
});

test('at three quarters the far eye reaches the silhouette on both sides', () => {
  const mesh = FigureMesh.mesh(), size = 256;
  for (const id of ['human', 'woman', ...Sitter.groups.Sittings]) {
    const model = new Sitter(id, 'Guard'), study = model.bust(), head = model.parts.portrait ? 'portrait' : 'head';
    // Mark the eyes and lids alone. Leave the rest of the model opaque, including the temple.
    const eyes = new Set(mesh.faced(head).flat().filter(i => {
      const { ink, at } = mesh.told(i);
      return (ink === Ink.eye || ink === Ink.white) && at[2] > Stature.centre[2];
    }));
    study.points.forEach((point, i) => { point.ink = eyes.has(i) ? [255, 0, 0] : [0, 0, 0]; });
    for (const side of [-1, 1]) {
      const { pixels } = new Plate(size, size).draw(study, { yaw: side * Math.PI / 4, pitch: 0,
        zoom: 1.15, focus: 'head', mode: 'Lit', bust: true });
      let exposed = 0;
      for (let row = 0; row < size; row++) {
        let i = 4 * (row * size + (side > 0 ? size - 1 : 0));
        for (let x = 0; x < size / 2; x++, i -= side * 4) {
          if (!pixels[i + 3]) { continue; }
          if (pixels[i]) { exposed++; }
          break;
        }
      }
      expect(exposed, id).toBeGreaterThanOrEqual(3);
    }
  }
});

test('the brows join the skin and the irises meet the whites and lids on both heads', () => {
  const mesh = FigureMesh.mesh();
  for (const name of ['head', 'portrait']) {
    const skin = headEdges(mesh, name, Ink.skin), lips = headEdges(mesh, name, Ink.lip);
    const white = headEdges(mesh, name, Ink.white), eye = headEdges(mesh, name, Ink.eye);
    for (const [edge, count] of headEdges(mesh, name, Ink.hair)) {
      if (count === 1) { expect(skin.has(edge), name).toBe(true); }
    }
    let shared = 0;
    for (const [edge, count] of eye) {
      if (count !== 1) { continue; }
      if (white.has(edge)) { shared++; } else { expect(skin.has(edge) || lips.has(edge), name).toBe(true); }
    }
    expect(shared, name).toBeGreaterThanOrEqual(8);
  }
});

test('the arena can tell the outside of every face of the cap, knot and headcloth', () => {
  const mesh = FigureMesh.mesh();
  new PeopleMesh(mesh, new Tailor(mesh));
  for (const name of ['cap', 'knot', 'kerchief']) {
    const faces = mesh.faced(name);
    expect(faces.length).toBeGreaterThan(0);
    for (const [a, b, c] of faces) {
      const p = mesh.told(a), q = mesh.told(b), r = mesh.told(c);
      const normal = Space.cross(Space.from(p.at, q.at), Space.from(p.at, r.at));
      const out = Space.plus(Space.plus(Space.from(p.on, p.at), Space.from(q.on, q.at)), Space.from(r.on, r.at));
      expect(Math.abs(Space.dot(normal, out)), name).toBeGreaterThan(0.001);
    }
  }
});

test('each head measurement moves the mesh independently in one look row', () => {
  const mesh = FigureMesh.mesh();
  expect(mesh.corners.every(c => (c.traits?.length ?? 0) <= 2)).toBe(true);
  expect(new Set([...Object.values(Trait), Looks.build]).size).toBe(16);
  for (const [key, index] of Object.entries(Trait)) {
    const a = new Sitter('sitting-circe', 'Tunic', { [key]: -1 }), b = new Sitter(a.id, 'Tunic', { [key]: 1 });
    const row = Looks.row(a.look), other = Looks.row(b.look);
    expect(row).toHaveLength(28 * 4);
    expect(row.flatMap((v, i) => v === other[i] ? [] : [i])).toEqual([Looks.colours * 4 + index]);
    const first = a.bust(), last = b.bust();
    expect(first.faces).toEqual(last.faces);
    expect(first.points.some((p, i) => p.bone === first.head && p.at.some((x, k) =>
      x !== last.points[i]!.at[k])), key).toBe(true);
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
test('crowds keep their own limits of 1,200 faces for humans and 950 for other peoples', () => {
  const mesh = FigureMesh.mesh();
  new PeopleMesh(mesh, new Tailor(mesh));
  const people = mesh.made(), armed = Peoples.names.flatMap(name => (['blade', 'axe', 'hammer', 'spear'] as const)
    .flatMap(arms => [0, 1, 2, 3, 4, 5].map(n => Peoples.dressed(name, { arms, soldier: true, n }))));
  const met = Object.keys(Peoples.met).flatMap(name => Peoples.crowd(name));
  for (const { look } of [...armed, ...met]) {
    const count = FigureMesh.many(people, look.parts);
    expect(count).toBeLessThanOrEqual(look.adult ? 1200 : 950);
    expect(look.parts.some(p => p.startsWith('fitted '))).toBe(!!look.adult);
  }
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
