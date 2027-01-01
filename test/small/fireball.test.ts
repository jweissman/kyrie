import { describe, expect, test } from 'bun:test';
import { Fireball, type Thrown } from '../../web/effects/spells/fireball';
import type { Shown } from '../../web/effects/spells/fire-parts';

const one: Thrown = { key: 'a ball', from: [0, 0], up: 1, to: [9, 2], far: 4 }, lands = Fireball.lands(one);
// Every sixtieth of a second until all but its embers is gone.
const times = Array.from({ length: 230 }, (_, i) => i / 60);
const bright = ({ lights }: Shown): number => lights.reduce((n, l) => n + (l.bright ?? 1) * (l.reach ?? 1), 0);
const whole = (s: Shown): unknown[] => [...s.under, ...s.among, ...s.over, ...s.lights];

// A spell made by hand (OR-14319, DR-717) is a function of its name and the time, and nothing in it flickers.
describe('a ball of fire', () => {
  test('is the same whenever it is asked for, in plain numbers, and is gone at last', () => {
    for (const t of [0.3, 0.9, lands + 0.3, lands + 2]) {
      expect(Fireball.at(one, t)).toEqual(Fireball.at(one, t));
      expect(whole(Fireball.at(one, t)).flatMap(p => Object.values(p as object).flat())
        .filter(n => typeof n === 'number' && !Number.isFinite(n))).toEqual([]);
    }
    expect(Fireball.at(one, lands + 2)).not.toEqual(Fireball.at({ ...one, key: 'another' }, lands + 2));
    expect(bright(Fireball.at(one, lands + 7))).toBe(0);
  });
  test('throws a light that comes up once over more than one frame, and goes down', () => {
    const seen = times.map(t => bright(Fireball.at(one, t))), most = Math.max.apply(null, seen);
    const top = seen.indexOf(most), from = seen.findIndex((_, i) => times[i]! >= lands);
    expect(top - from).toBeGreaterThan(2);
    // What it wavers by, as any fire does, is a small part of it.
    for (let i = top + 1; i < seen.length; i++) { expect(seen[i]! - seen[i - 1]!).toBeLessThan(most * 0.03); }
  });
  test('has people in it: some of its fire is behind a place within it, and some before', () => {
    const rows = Fireball.at(one, lands + 0.3).among.filter(p => p.stood).map(p => p.row!);
    expect(rows.some(r => r < one.to[1] + 1) && rows.some(r => r > one.to[1] + 1)).toBe(true);
    expect(rows).toEqual([...rows].sort((a, b) => a - b));
  });
  test('stands still for whoever would have that, and never leaps', () => {
    const seen = times.map(t => bright(Fireball.still(one, t))), most = Math.max.apply(null, seen);
    for (let i = 1; i < seen.length; i++) { expect(Math.abs(seen[i]! - seen[i - 1]!)).toBeLessThan(most * 0.15); }
    const [a, b] = [0.3, 0.45].map(s => Fireball.still(one, lands + s).among.map(p => p.form));
    expect(a).toEqual(b!);
  });
});
