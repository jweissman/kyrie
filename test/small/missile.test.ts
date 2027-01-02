import { describe, expect, test } from 'bun:test';
import { Aura } from '../../web/effects/spells/aura';
import { Force, type Struck } from '../../web/effects/spells/force';
import { HallParts } from '../../src/survival/hall-parts';
import { Bolts, type Flying } from '../../web/effects/spells/bolt';
import { HallBolts } from '../../web/arenas/hall/hall-bolts';

const blow: Struck = { key: 'a blow', at: [3, 4], up: 0.6, way: [1, 0], with: 'magic_missile', hard: 0.4, share: 0.2,
  kills: false, last: false, large: 1, since: 0 };
const frames = Array.from({ length: 90 }, (_, i) => i / 60);

const flying: Flying = { with: 'magic_missile', parts: HallParts.none, way: [1, 0], flown: 3, part: 0.75,
  through: Array.from({ length: 9 }, (_, i) => ({ at: [2 + i / 8, 4], up: 0.6 })) };

// Magic Missile made by hand, and the parts that every blow shares (OR-14319, DR-717).
describe('a missile of magic', () => {
  test('is one ball and nothing else at first, and each part that it has changes its picture (OR-14434)', () => {
    const plain = Bolts.flies(flying), ended = { ...flying, key: 'one', at: [3, 4] as const, up: 0.6, since: 0.05 };
    expect(plain.map(p => p.of)).toEqual(['bolt']);
    for (const part of ['through', 'speed', 'weight', 'parting', 'burst', 'seeking'] as const) {
      const parts = { ...HallParts.none, [part]: 1 };
      expect({ part, same: Bun.deepEquals(Bolts.flies({ ...flying, parts }), plain) }).toEqual({ part, same: false });
    }
    expect(Bolts.bursts({ ...ended, parts: { ...HallParts.none, burst: 1 } })!.box[2])
      .toBeGreaterThan(Bolts.bursts(ended)!.box[2] * 1.4);
    expect(Bolts.left({ key: 'one', at: [3, 4], since: 1, with: 'magic_missile', far: 0.8, lasts: 1 })).toBeUndefined();
  });
  test('that goes at once with others stands with them about whoever let them go, and they leave together (OR-14441)', () => {
    const bolts = new HallBolts(() => [9, 0]), hand = { at: [0.3, 0] as const, up: 1, about: [0, 0] as const };
    for (let bolt = 0; bolt < 5; bolt++) {
      bolts.looses({ kind: 'looses', bolt, ability: 'magic_missile', by: 'you', to: 'a', at: [0, 0], tick: 1, all: true,
        parts: HallParts.none }, hand);
    }
    bolts.on(50, hand);
    expect(new Set(bolts.all.map(b => b.at.map(n => n.toFixed(2)).join())).size).toBe(5);
    expect(bolts.all.every(b => b.flown === 0 && Math.hypot(...b.at) < 1)).toBe(true);
    bolts.on(200, hand);
    expect(bolts.all.every(b => b.flown > 0)).toBe(true);
  });
  test('waits at the hand, goes quicker and quicker, and is there when the rules have it there', () => {
    const law = { long: 9, lands: 0.5 }, went = frames.slice(0, 31).map(t => Bolts.flown(t, law));
    const each = went.slice(1).map((n, i) => n - went[i]!).filter(n => n > 0);
    expect([went[2], Bolts.flown(0.5, law)]).toEqual([0, 9]);
    for (const [i, n] of each.slice(2).entries()) { expect(n).toBeGreaterThan(each[i + 1]! - 1e-9); }
  });
  test('throws whoever it meets the way it went, after it has held them, and lets them come back', () => {
    const on = frames.map(t => Force.push(t, 0.5, true)), dead = frames.map(t => Force.push(t, 0.5, false));
    expect(Math.max(...on.slice(0, 2))).toBeLessThan(0.11);
    expect([Math.max(...on) > 0.9, on.at(-1)!, dead.at(-1)! > 0.99]).toEqual([true, 0, true]);
  });
  test('is the stronger the more it did, and sheds its light on the side that it came from, once up and once down', () => {
    const graze = Force.strong({ ...blow, hard: 0.05, share: 0.02, large: 0.45 });
    expect(Force.strong({ ...blow, hard: 1, share: 1, kills: true, last: true,
      large: 1.95 })).toBeGreaterThan(4 * graze);
    const lights = frames.map(since => Force.light({ ...blow, since })), bright = lights.map(l => l?.bright ?? 0);
    const top = bright.indexOf(Math.max(...bright));
    expect(lights[0]!.at[0]).toBeLessThan(3);
    for (let i = 1; i < bright.length;
      i++) { expect((bright[i]! - bright[i - 1]!) * (i <= top ? 1 : -1)).toBeGreaterThanOrEqual(0); }
  });
  test('hardly shows a fire that waits about one, which goes from them to whoever struck, and is gone (OR-14433)', () => {
    const from = { at: [3, 4], up: 0.7 } as const, to = { at: [5, 4], up: 0.5 } as const;
    const line = (since: number) => Aura.answers({ key: 'one', with: 'fireball', from, to, since }).among[0]?.line?.map(p => p.at[0]);
    expect([line(0.1)![0], line(0.1)!.at(-1), line(Aura.lasts)]).toEqual([3, 5, undefined]);
    const waits = Aura.waits({ with: 'fireball', at: [3, 4], t: 2, went: 9 }, false);
    expect([waits.among.length, waits.lights[0]!.bright! < 0.25]).toEqual([3, true]);
    const cold = Aura.answers({ key: 'one', with: 'shatter', from, to, since: 0.15 }).among.map(p => p.of);
    expect(cold).toEqual(['boltTail', 'boltBurst']);
  });
  test('shares four lights between as many as there are', () => {
    const many = Array.from({ length: 30 }, (_, i) => Force.light({ ...blow, key: `${i}`, since: 0.05 })!);
    expect(Force.shared(many).reduce((n, l) => n + l.bright!, 0)).toBeCloseTo(4);
    expect(Force.shared(many.slice(0, 1))[0]!.bright).toBe(many[0]!.bright);
  });
});
