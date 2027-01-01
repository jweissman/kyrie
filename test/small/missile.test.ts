import { describe, expect, test } from 'bun:test';
import { Force, type Struck } from '../../web/effects/spells/force';
import { MagicMissile } from '../../web/effects/spells/missile';

const blow: Struck = { key: 'a blow', at: [3, 4], up: 0.6, way: [1, 0], with: 'magic_missile', hard: 0.4, share: 0.2,
  kills: false, last: false, large: 1, since: 0 };
const frames = Array.from({ length: 90 }, (_, i) => i / 60);

// Magic Missile made by hand, and the parts that every blow shares (OR-14319, DR-717).
describe('a missile of magic', () => {
  test('waits at the hand, goes quicker and quicker, and is there when the rules have it there', () => {
    const law = { long: 9, lands: 0.5 }, went = frames.slice(0, 31).map(t => MagicMissile.flown(t, law));
    const each = went.slice(1).map((n, i) => n - went[i]!).filter(n => n > 0);
    expect([went[2], MagicMissile.flown(0.5, law)]).toEqual([0, 9]);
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
  test('shares four lights between as many as there are', () => {
    const many = Array.from({ length: 30 }, (_, i) => Force.light({ ...blow, key: `${i}`, since: 0.05 })!);
    expect(Force.shared(many).reduce((n, l) => n + l.bright!, 0)).toBeCloseTo(4);
    expect(Force.shared(many.slice(0, 1))[0]!.bright).toBe(many[0]!.bright);
  });
});
