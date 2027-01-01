import { describe, expect, test } from 'bun:test';
import { ArenaGear } from '../../scripts/arenas/arena-gear';
import { Bones, Bone } from '../../web/arenas/figure/bones';
import { Callings } from '../../web/arenas/figure/callings';
import { FigureMesh } from '../../web/arenas/figure/figure-mesh';
import { Looks } from '../../web/arenas/figure/inks';
import { Joints } from '../../web/arenas/figure/joints';
import { Mesh } from '../../web/arenas/figure/mesh';
import { Moves } from '../../web/arenas/figure/moves';
import { Poses } from '../../web/arenas/figure/poses';
import { Stances } from '../../web/arenas/figure/stances';
import { Wardrobe } from '../../web/arenas/figure/wardrobe';

// The figure as a mesh (DR-697, OR-14197): few enough faces for a hundred to stand together, and on its joints.
const made = FigureMesh.made();
const stances = Object.entries(Callings.drawn).map(([calling, { wears }]) => Callings.dressed(calling, wears).stance);
const moments = [Stances.plain, ...stances].flatMap(stance => Moves.all.flatMap(move =>
  Array.from({ length: Moves.moments[move] }, (_, i) => ({ stance, move,
    pose: Poses.of(stance, move, i / Moves.moments[move]) }))));

describe('the figure as a mesh', () => {
  test('a bare body with its head and hair has fewer than five hundred faces, about a third of them the head and hair', () => {
    const all = FigureMesh.many(made, Looks.bare), head = FigureMesh.many(made, ['head', 'hair']);
    expect(all).toBeLessThan(500);
    expect(head / all).toBeWithin(0.25, 0.4);
  });
  test('whoever is dressed as their calling is, in a cloak too, has fewer than fifteen hundred', () => {
    for (const [calling, { wears }] of Object.entries(Callings.drawn)) {
      const { look: { parts } } = Callings.dressed(calling, { ...wears, cloak: 'cloak' });
      for (const part of parts) { expect(Object.keys(made.parts), calling).toContain(part); }
      expect(FigureMesh.many(made, parts), calling).toBeLessThan(1500);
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
  test('a staff stands on the floor while whoever holds it does', () => {
    for (let i = 0; i < 8; i++) {
      const rows = Bones.of(Poses.of('learned skirt staff empty', 'stand', i / 8)),
        held = new Joints(0, Bones.rest).arms[1];
      const foot = Bones.moved(rows, Bone.right, [held.hand[0], held.hand[1], held.hand[2] - 58]);
      expect(foot[2]).toBeWithin(-3, 6);
    }
  });
});
