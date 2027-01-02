import { describe, expect, test } from 'bun:test';
import { Charms, slotNames } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallDraws } from '../src/survival/hall-draws';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallOffers } from '../src/survival/hall-offers';
import { HallPlaces } from '../src/survival/hall-places';
import { HallSelf } from '../src/survival/hall-self';
import { Films } from './support/hall-films';

describe('a build goes on growing from the fifteenth level (DR-777)', () => {
  test('every spell has room for a third charm from then on, and for a fourth by a mastery', () => {
    expect([1, 14, 15, 20].map(level => Charms.room({}, level))).toEqual([2, 2, 3, 3]);
    expect(Charms.room({ masteries: ['third'] }, 20)).toBe(4);
    const three = { grafts: { fireball: ['fork' as const, 'chain' as const, 'widen' as const] } };
    expect([14, 15].map(level => Charms.valid(three, level))).toEqual([false, true]);
  });
  test('with two charms on each spell, a level offers spells alone at the fourteenth, and two charms from the fifteenth', () => {
    const self = new HallSelf(HallCast.you([0, 0]));
    for (let level = 2; level <= 14; level++) { self.rises(); }
    for (const spell of ['fireball', 'flaming_sphere', 'burning_hands'] as const) { self.learns(spell); }
    for (const { slot, spell } of self.standing) {
      for (const charm of ['widen', 'linger', 'chain', 'fork'] as const) {
        const had = self.charms.grafts?.[spell] ?? [];
        if (had.length < 2 && HallPlaces.takes(spell, slot, charm, { had })) { self.charmed(charm, { slot, spell }); }
      }
    }
    const offers = (level: number): number => new Set(new HallOffers(new HallDraws('third')).at(level, self)!.slots?.map(s => s.charm)).size;
    expect(offers(14)).toBe(0);
    self.rises();
    expect(offers(15)).toBe(2);
  });
  test('what each charm does is said in eight words or fewer, of every spell in every place', () => {
    const all = Object.keys(HallLessons.all).flatMap(id => slotNames.flatMap(slot => (['fork', 'chain', 'linger', 'widen'] as const)
      .map(charm => HallPlaces.charm(id, slot, charm) ?? '')));
    expect(all.filter(says => says.split(' ').length > 8)).toEqual([]);
  });
});
for (const charm of ['fork', 'chain'] as const) {
  test(`the third charm shows in its film where it is ${charm}, after every two others, on every spell in every place`, () => {
    expect(Films.same(Films.thirds.filter(([, offers]) => offers.charm === charm))).toEqual([]);
  });
}
