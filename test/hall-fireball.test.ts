import { describe, expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallFireball } from '../src/survival/hall-fireball';
import { HallSelf } from '../src/survival/hall-self';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
// A rat that goes nowhere, and takes more than any fire does unless it is told to fall.
const straw = (at: Place, hp = 9000): Body => {
  const rat = HallCast.foe(many++, at);
  return { ...rat, pace: 0, fighter: { ...rat.fighter, hp, maxHp: hp } };
};
const begun = (foes: readonly Body[], ground = open): HallFight => {
  const fight = new HallFight('one', ground, HallCast.you([0, 0]), { foes, slots: [] });
  fight.level = 5;
  fight.slots.holds(['fireball']);
  return fight;
};
const played = (fight: HallFight, seconds: number): Receipt[] =>
  Array.from({ length: seconds * HallClock.ticks }, () => fight.on([0, 0], { sees: [14, 10] })).flat();
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): (Extract<Happening, { kind: K }> & { tick: number })[] =>
  all.filter(r => r.kind === kind) as (Extract<Happening, { kind: K }> & { tick: number })[];
const crowd = (): Body[] => [[7, 0], [8, 1], [8, -1], [9, 0]].map(at => straw(at as unknown as Place));

describe('a ball of fire in the hall', () => {
  test('is gathered, thrown into the thickest of them and bursts on all who are near, once in nine seconds', () => {
    const near = crowd(), alone = straw([-8, 0]), all = played(begun([...near, alone]), 8);
    const [gathers, hurls, bursts] = [of(all, 'gathers'), of(all, 'hurls'), of(all, 'bursts')];
    expect([gathers.length, hurls.length, bursts.length]).toEqual([1, 1, 1]);
    expect(hurls[0]!.tick - gathers[0]!.tick).toBe(Math.round(HallFireball.gathers * HallClock.ticks));
    expect(bursts[0]!.tick - hurls[0]!.tick).toBe(Math.round(hurls[0]!.lasts * HallClock.ticks));
    // By the burst itself: some of them burn on after it (OR-14410).
    const burnt = of(all, 'harms').filter(h => h.with !== 'burning');
    expect(new Set(burnt.map(h => h.who))).toEqual(new Set(near.map(b => b.fighter.id)));
    for (const { with: what, way, who } of burnt) {
      // Each is struck outward from the middle of it, and not from whoever threw it.
      const one = near.find(b => b.fighter.id === who)!, [x, y] = bursts[0]!.at;
      expect([what, (one.at[0] - x) * way![0] + (one.at[1] - y) * way![1] >= 0]).toEqual(['fireball', true]);
    }
    // They are thrown apart by the first, and there must be many for the next to find three together.
    const more = Array.from({ length: 24 }, (_, i) => straw([6 + i % 4 * 0.8, (i >> 2) - 2.5]));
    expect(of(played(begun(more), 10), 'hurls').length).toBe(2);
  });
  test('waits for three, and stays in the hand rather than burst where it would reach whoever holds it', () => {
    expect(played(begun([straw([7, 0]), straw([8, 0])]), 3).some(r => r.kind === 'gathers')).toBe(false);
    const all = played(begun([straw([2, 0]), straw([2, 1]), straw([0, 3]), straw([-3, 0])]), 4);
    expect([of(all, 'gathers').length, of(all, 'hurls').length]).toEqual([1, 0]);
    for (const { at, to, far } of of(played(begun(crowd()), 10), 'hurls')) {
      expect(HallSpace.far(at, to)).toBeGreaterThan(far);
    }
  });
  test('throws whoever lives through it, and is not seen through a wall', () => {
    const foes = crowd().map(f => ({ ...f, pace: 0.01 })), were = foes.map(f => f.at);
    played(begun(foes), 2);
    expect(foes.some((f, i) => HallSpace.far(f.at, were[i]!) > 1)).toBe(true);
    expect(played(begun(crowd(), { ...open, clear: () => false }), 3).some(r => r.kind === 'gathers')).toBe(false);
  });
  test('is offered at the fifth level though every slot is full, and takes the place it is made for where no charm is upon any', () => {
    const self = new HallSelf(HallCast.you([0, 0]));
    for (const spell of ['burning_hands', 'web', 'force_shield'] as const) { self.rises(); if (spell === 'web') { self.learns(spell); } }
    for (const spell of ['burning_hands', 'force_shield'] as const) { self.learns(spell); }
    expect(self.lessons).toEqual([]);
    self.rises();
    expect(self.lessons).toEqual(['fireball', 'lightning_bolt']);
    self.learns('fireball');
    expect(self.pack.sockets.map(s => s.spell)).toEqual(['magic_missile', 'fireball', 'burning_hands', 'force_shield']);
    expect(self.lessons).toEqual([]);
  });
});
