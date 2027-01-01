import { describe, expect, test } from 'bun:test';
import type { Charmed } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import type { Body, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';

// What makes three ways of a mage unlike one another (OR-14348, DR-733), each by two things that are good for each
// other, and each with somebody who is hard for it.
const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const lasts = (foe: Body): Body => ({ ...foe, fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } });
// One that goes nowhere, and does nothing but what it is told to do.
const straw = (at: Place): Body => ({ ...lasts(HallCast.foe(many++, at)), pace: 0, to: 'stays' });
const begun = (foes: readonly Body[], spells: readonly SpellId[], charms: Charmed = {},
  primary?: SpellId): HallFight => {
  const you = HallCast.you([0, 0]);
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  const fight = new HallFight('builds', open, you, { foes, slots: [] });
  Object.assign(fight, { level: 15 });
  fight.slots.primary = primary;
  fight.slots.holds(spells, charms);
  return fight;
};
const played = (fight: HallFight, seconds: number): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, () => fight.on([0, 0])).flat();
const of = <K extends Receipt['kind']>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] =>
  all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);

describe('fire that is fed', () => {
  test('is held for as long as there is somebody in it, burns them again and again, and is let go after the last', () => {
    const one = straw([2, 0]), fight = begun([one], ['burning_hands'], {}, 'burning_hands');
    const all = played(fight, 4), touched = of(all, 'touches').filter(t => t.ability === 'burning_hands');
    expect([of(all, 'fans').length, of(all, 'ebbs').length]).toEqual([1, 0]);
    expect(touched.length).toBeGreaterThan(5);
    fight.foes = [];
    expect(of(played(fight, 1), 'ebbs')).toHaveLength(1);
  });
  test('a ball with a chain goes off again upon each who burned already, and upon nobody else', () => {
    const lit = [0, 1, 2].map(n => straw([8, n - 1])), fight = begun(lit, ['fireball'], { grafts: { fireball: ['chain'] } });
    for (let n = 0; lit.some(f => !fight.burning.has(f)) && n < 60; n++) {
      for (const foe of lit) { fight.burning.lights(foe, `spark:${n}`); }
      fight.burning.on(0);
    }
    const ends = of(played(fight, 3), 'bursts');
    expect(ends.length).toBeGreaterThan(1);
    expect(ends.slice(1).every(e => lit.some(f => f.at[0] === e.at[0] || e.far < ends[0]!.far))).toBe(true);
  });
});
describe('a shield that gives back', () => {
  const grafts = { force_shield: ['return', 'echo'] } as Charmed['grafts'];
  test('turns each blow on whoever struck it, closes about one as it is fed, and lets go at last of all it took', () => {
    const rats = [0, 1, 2, 3].map(n => lasts(HallCast.foe(many++, [1.5 + n * 0.3, n - 1.5])));
    const all = played(begun(rats, ['force_shield'], { grafts }, 'force_shield'), 9), turned = of(all, 'turned');
    expect(of(all, 'returns').length).toBe(turned.length);
    expect(of(all, 'harms').some(h => h.with === 'given' && h.who !== 'you')).toBe(true);
    expect(Math.max(...turned.map(t => t.covers))).toBeGreaterThan(turned[0]!.covers);
    expect(of(all, 'gives')[0]!.blows).toBeGreaterThan(2);
  });
  test('throws whoever struck off with their own blow, and clears a ring about one as it goes', () => {
    const rats = Array.from({ length: 24 }, (_, n) => lasts(HallCast.foe(many++,
      [2 * Math.cos(n) * (1 + n / 24), 2 * Math.sin(n) * (1 + n / 24)])));
    const fight = begun(rats, ['force_shield'], { grafts }, 'force_shield'), near = (): number =>
      fight.foes.filter(f => Math.hypot(...f.at) < 3).length;
    let all: readonly Receipt[] = [], most = 0;
    const threw = new Set<string>();
    for (let n = 0; !of(all, 'gives').length && n < 12 * HallClock.ticks; n++) {
      all = fight.on([0, 0]);
      most = Math.max(most, near());
      for (const { who } of of(all, 'returns')) { if (of(all, 'flies').some(f => f.who === who)) { threw.add(who); } }
    }
    expect([of(all, 'gives').length, threw.size > 3]).toEqual([1, true]);
    played(fight, 0.4);
    expect(near()).toBeLessThan(most / 2);
  });
  test('is broken by a club, and is long in coming again', () => {
    const all = played(begun([lasts(HallCast.comes('ogre', many++, [1.5, 0]))], ['force_shield'], { grafts }), 8);
    const [broken] = of(all, 'cracks'), then = of(all, 'turned').filter(t => t.tick > broken!.tick);
    expect(then).toEqual([]);
  });
});
describe('many of oneself', () => {
  const slots = { area: 'fork', aura: 'fork' } as const;
  test('an image that is struck steps out as a likeness, and one that nobody has caught comes home', () => {
    const rats = [0, 1, 2, 3].map(n => lasts(HallCast.foe(many++, [1, n - 1.5]))), fight = begun(rats, [], { slots });
    let out = 0;
    for (let n = 0; !out && n < 20 * HallClock.ticks; n++) { out = of(fight.on([0, 0]), 'steps').length; }
    expect([out > 0, fight.slots.likenesses.length > 0]).toEqual([true, true]);
    fight.foes = [];
    expect(of(played(fight, 5), 'joins').length).toBeGreaterThan(0);
  });
  test('they stand off on every side and look outward, and the crowd parts to go at them', () => {
    const rats = [0, 1, 2, 3, 4, 5].map(n => lasts(HallCast.foe(many++, [6 * Math.cos(n), 6 * Math.sin(n)])));
    const fight = begun(rats, [], { slots });
    fight.on([0, 0]);
    const likenesses = fight.slots.likenesses.filter(l => l.id.startsWith('image'));
    expect(likenesses.length).toBeGreaterThan(1);
    for (const { at: [x, y], faces } of likenesses) {
      expect([Math.hypot(x, y) > 2, Math.abs(Math.cos(faces!) * Math.hypot(x, y) - x) < 0.01]).toEqual([true, true]);
    }
    played(fight, 0.2);
    expect(new Set(fight.foes.map(f => String(f.to))).size).toBeGreaterThan(1);
  });
  test('a wolf goes by the nose: no image takes its blow, and it runs after no likeness', () => {
    const fight = begun([lasts(HallCast.comes('wolf', many++, [1.2, 0]))], [], { slots });
    const all = played(fight, 5);
    expect(of(all, 'swings').length).toBeGreaterThan(2);
    expect([of(all, 'steps'), fight.slots.likenesses.length > 0]).toEqual([[], true]);
  });
});
