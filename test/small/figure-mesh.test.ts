import { describe, expect, test } from 'bun:test';
import { ArenaGear } from '../../scripts/arenas/arena-gear';
import { Bones, Bone } from '../../web/arenas/figure/bones';
import { Callings } from '../../web/arenas/figure/callings';
import { FigureMesh } from '../../web/arenas/figure/figure-mesh';
import { Joints } from '../../web/arenas/figure/joints';
import { Mesh } from '../../web/arenas/figure/mesh';
import { Moves } from '../../web/arenas/figure/moves';
import { Poses } from '../../web/arenas/figure/poses';
import { RatMesh } from '../../web/arenas/figure/rat-mesh';
import { RatPoses } from '../../web/arenas/figure/rat-poses';
import { Stances } from '../../web/arenas/figure/stances';
import { Wardrobe } from '../../web/arenas/figure/wardrobe';

// The figure as a mesh (DR-697, OR-14197): few enough faces for a hundred to stand together, and on its joints.
const mesh = FigureMesh.mesh(), made = mesh.made();
const stances = Object.entries(Callings.drawn).map(([calling, { wears }]) => Callings.dressed(calling, wears).stance);
const moments = [Stances.plain, ...stances].flatMap(stance => Moves.all.flatMap(move =>
  Array.from({ length: Moves.moments[move] }, (_, i) => ({ stance, move,
    pose: Poses.of(stance, move, i / Moves.moments[move]) }))));

describe('the figure as a mesh', () => {
  test('a bare body with its head and hair has fewer than five hundred faces, about a third of them the head and hair',
    () => {
    const { look } = Callings.dressed('commoner', {});
    expect(look.parts).toContain('trunk.under');
    const all = FigureMesh.many(made, look.parts), head = FigureMesh.many(made, ['head', 'hair']);
    expect(all).toBeLessThan(500);
    expect(head / all).toBeWithin(0.25, 0.4);
  });
  test('a calling in its full outfit with a cloak stays within 1,200 triangles', () => {
    for (const [calling, { wears }] of Object.entries(Callings.drawn)) {
      const { look: { parts } } = Callings.dressed(calling, { ...wears, cloak: 'cloak' });
      for (const part of parts) { expect(Object.keys(made.parts), calling).toContain(part); }
      expect(FigureMesh.many(made, parts), calling).toBeLessThanOrEqual(1200);
    }
  });
  test('a human can wear a helm, charm, cloak and shield within the budget, keeping the chosen gear', () => {
    for (const body of ['ring', 'leather', 'cloth']) {
      for (const head of ['iron_helm', 'hood', 'cowl', 'crown_of_insight']) {
        for (const calling of Object.keys(Callings.drawn)) {
          for (const shield of ['round_shield', undefined]) {
            const { look } = Callings.dressed(calling, { body, head, cloak: 'cloak', weapon: 'longsword',
              shield, feet: 'boots', charm: 'aeon_stone' });
            const label = [calling, body, head, shield].join(' ');
            expect(FigureMesh.many(made, look.parts), label).toBeLessThanOrEqual(1200);
            for (const part of ['stones', 'sword', 'right grip']) { expect(look.parts).toContain(part); }
            expect(look.parts.includes('shield')).toBe(!!shield);
            expect(look.parts.some(part => part.startsWith('cloak'))).toBe(true);
          }
        }
      }
    }
  });
  test('whatever is drawn is a thing of the catalogue, and worn where the catalogue has it', async () => {
    const { callings, places } = await ArenaGear.all(), all = places.flatMap(p => p.things.map(t => t.id));
    for (const [thing, { parts }] of Object.entries({ ...Wardrobe.things, ...Wardrobe.own })) {
      expect(all.includes(thing), thing).toBe(!(thing in Wardrobe.own));
      for (const part of parts) { expect(Object.keys(made.parts), thing).toContain(part); }
    }
    for (const [calling, { wears }] of Object.entries(Callings.drawn)) {
      expect(callings.map(c => c.id)).toContain(calling);
      for (const [place, thing] of Object.entries(wears)) {
                expect([...places.find(p => p.id === place)?.things.map(t => t.id) ?? [],
                  ...Object.keys(Wardrobe.own)], calling).toContain(thing);
      }
    }
  });
  test('each part begins where the last ended, and every face is in one', () => {
    let at = 0;
    for (const [from, many] of Object.values(made.parts)) { expect(from).toBe(at); expect(many).toBeGreaterThan(0);
      at += many; }
    expect(at).toBe(made.many);
  });
  test('the shoulder and chest seams close with matching weights, even where the colour changes', () => {
    for (const part of ['trunk', 'fitted tunic', 'fitted robe', 'fitted jerkin', 'fitted mail']) {
      const edges = new Map<string, number>();
      for (const name of [part, part + '.mid', part + '.under']) {
        for (const face of mesh.faced(name)) {
          const row = face.map(n => {
            const { at, bones, traits } = mesh.told(n);
            // The waist, wrist and neck are openings for adjoining garments or skin.
            return at[2] > 65 && at[2] < 91 ? JSON.stringify([at, bones, traits]) : undefined;
          });
          for (const [i, a] of row.entries()) {
            const b = row[(i + 1) % 3];
            if (!a || !b) { continue; }
            const key = a < b ? a + b : b + a;
            edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
          }
        }
      }
      expect(edges.size, part).toBeGreaterThan(50);
      expect([...edges.values()].every(balance => !balance), part).toBe(true);
    }
  });
  test('every corner hangs on a bone there is, and is turned some way', () => {
    for (let n = 0; n < made.corners.length; n += Mesh.wide) {
      const [x, y, z, one, two, part] = made.corners.subarray(n + 6, n + 12);
      expect(Math.hypot(x!, y!, z!)).toBeCloseTo(1, 3);
      expect(Math.max(one!, two!)).toBeLessThanOrEqual(Bone.round);
      expect(part).toBeWithin(0, 1.0001);
    }
  });
  test('at rest no bone has moved', () => {
    const rows = Bones.of(Bones.rest);
    for (let bone = 0; bone < Bones.many; bone++) {
      const at = Bones.moved(rows, bone, [3, 5, 40]);
      for (const [i, n] of [3, 5, 40].entries()) { expect(at[i]).toBeCloseTo(n, 2); }
    }
  });
});
describe('the joints as they go', () => {
  test('no foot goes under the floor, and no hand into the chest, in any moment of any movement', () => {
    for (const { stance, move, pose } of moments) {
      const { arms, legs, chest, hips } = new Joints(0, pose);
      for (const { ankle } of legs) { expect(ankle[2], `${stance} ${move}`).toBeGreaterThan(5); }
      for (const { hand } of arms) {
        // Before it or behind it, or clear of its side.
        const high = hand[2] > hips[2] && hand[2] < chest[2] + 8,
          [x, y] = [(hand[0] - chest[0]) / 10, (hand[1] - chest[1]) / 13];
        expect(!high || Math.hypot(x, y) > 1, `${stance} ${move}`).toBe(true);
      }
    }
  });
  test('whoever runs is off the floor between their feet, and never by a leap, in any stance', () => {
    const leg = Joints.long.thigh + Joints.long.shin + Joints.long.ankle;
    for (const { stance, move, pose } of moments.filter(m => m.move === 'run')) {
      // The sole, by its heel and by its toe, which is turned down as the foot leaves.
      const low = new Joints(0, pose).legs.map(({ ankle, toe }) =>
        Math.min(ankle[2] - Joints.long.ankle, ankle[2] - 5 + 11 * toe[2]));
      expect(Math.min(...low), `${stance} ${move}`).toBeLessThan(leg / 5);
    }
  });
  test('a step goes on under a blow, and the blow is the same as it is for one who stands', () => {
    const poses = new Poses(), { arms: [, { hand }], legs: [{ ankle }] } = new Joints(0, Bones.rest);
    const at = (row: number, bone: number, place: readonly [number, number, number]): number[] =>
      [...Bones.moved(poses.rows.subarray(row * Bones.wide, (row + 1) * Bones.wide), bone, [...place])];
    const feet = [0.1, 0.28, 0.6].map(step =>
      at(poses.going(Stances.plain, 'run', ['strike', 0.5, step], 0)[0], Bone.foot, ankle));
    expect(Math.abs(feet[0]![0]! - feet[1]![0]!)).toBeGreaterThan(15);
    expect(Math.abs(feet[1]![0]! - feet[2]![0]!)).toBeGreaterThan(15);
    const [still] = poses.once('strike', 0.5), [going] = poses.going(Stances.plain, 'run', ['strike', 0.5, 0.3], 0);
    const [one, other] = [still, going].map(row => at(row, Bone.right, hand));
    for (const i of [0, 1, 2]) { expect(Math.abs(one![i]! - other![i]!)).toBeLessThan(9); }
  });
  test('a staff stands on the floor while whoever holds it does', () => {
    for (let i = 0; i < 8; i++) {
      const rows = Bones.of(Poses.of('learned skirt staff empty', 'stand', i / 8)),
        held = new Joints(0, Bones.rest).arms[1];
      const [x, y, z] = Bones.grip(held);
      const foot = Bones.moved(rows, Bone.right, [x, y, z - Bones.shaft]);
      expect(foot[2]).toBeCloseTo(0, 3);
    }
  });
  test('a blow goes round before whoever strikes, from their right to their left, and ends where it began', () => {
    const poses = new Poses(), { hand } = new Joints(0, Bones.rest).arms[1];
    const at = [0, 0.25, 0.5, 0.7, 1].map(part => {
      const [a, b, t] = poses.once('strike', part, Stances.plain);
      const [from, to] = [a, b].map(n => Bones.moved(poses.rows.subarray(n * Bones.wide, (n + 1) * Bones.wide),
        Bone.right, [hand[0], hand[1], hand[2]]));
      return from!.map((n, i) => n + (to![i]! - n) * t);
    });
    for (const p of at) { expect(p[2]).toBeWithin(20, 110); }
    expect(at[1]![1]).toBeGreaterThan(at[2]![1]!);
    expect(at[2]![1]).toBeGreaterThan(at[3]![1]!);
    expect(at[2]![0]).toBeGreaterThan(at[0]![0]! + 10);
    expect(Math.hypot(...at[0]!.map((n, i) => n - at[4]![i]!))).toBeLessThan(6);
  });
  test('whoever falls lies on the floor at the end, and not in it', () => {
    const poses = new Poses(), { chest, hips } = new Joints(0, Bones.rest);
    const high = [0, 1].map(part => {
      const [a, b, t] = poses.once('fall', part, Stances.plain), n = t < 0.5 ? a : b;
      const rows = poses.rows.subarray(n * Bones.wide, (n + 1) * Bones.wide);
      return [[Bone.chest, chest], [Bone.hips, hips]].map(([bone, at]) => Bones.moved(rows, bone as number,
        [...at as readonly [number, number, number]])[2]);
    });
    for (const n of high[0]!) { expect(n).toBeGreaterThan(40); }
    for (const n of high[1]!) { expect(n).toBeWithin(2, 20); }
  });
  test('a rat has fewer than two hundred and fifty faces, and is on the floor as it runs, smells about, is hurt and lies dead', () => {
    expect(FigureMesh.many(made, RatMesh.parts)).toBeLessThan(250);
    const poses = new Poses(), rat = new RatPoses(poses), how = { of: 'rat', facing: 0, gone: 0, pace: 0 };
    const all = [0, 0.3, 0.6, 0.9].flatMap(gone => [{ ...how, gone, pace: 1 },
      { ...how, gone, lies: 1, from: gone * 6 }, how, { ...how, hurt: 0.16, from: gone * 7 },
      { ...how, gathers: 1 }, { ...how, bites: 0.3 }]);
    for (const body of all) {
      const [one, two, by] = rat.pose(body, body.gone), row = by < 0.5 ? one : two;
      const rows = poses.rows.subarray(row * Bones.wide, (row + 1) * Bones.wide);
      const high = RatMesh.parts.flatMap(part => [...new Set(mesh.faced(part).flat())])
        .map(n => mesh.told(n)).map(({ at, bones: [one, two = one, by = 0] }) =>
          Bones.moved(rows, one, at)[2] * (1 - by) + Bones.moved(rows, two, at)[2] * by);
      expect(Math.min(...high)).toBeWithin(-3, 4);
      expect(Math.max(...high)).toBeLessThan(40);
    }
  });
});
