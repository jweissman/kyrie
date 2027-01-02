import { describe, expect, test } from 'bun:test';
import { Charms, type CharmName, type SlotName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallPlaces } from '../src/survival/hall-places';
import { HallRun } from '../src/survival/hall-run';
import { HallSelf } from '../src/survival/hall-self';
import type { Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';
import { HallRoom } from '../web/arenas/hall/hall-room';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
// A rat that takes more than any fire does.
const rat = (at: Place, pace = 0): Body => {
  const foe = HallCast.foe(many++, at);
  return { ...foe, pace, fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const played = (slot: SlotName, foes: readonly Body[], grafts: CharmName[] = [], seconds = 4): Receipt[] => {
  const you = HallCast.you([0, 0]), fight = new HallFight('places', open, you, { foes, slots: [] });
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  fight.level = 5;
  fight.slots.holds(['fireball'], { grafts: { fireball: grafts } }, { fireball: slot });
  return Array.from({ length: seconds * HallClock.ticks }, () => fight.on([0, 0], { sees: [14, 10] })).flat();
};
type Of<K> = Extract<Happening, { kind: K }>;
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): Of<K>[] =>
  all.filter(r => r.kind === kind) as unknown as Of<K>[];
const met = (all: readonly Receipt[]): Set<string> => new Set(of(all, 'touches').map(r => r.who));

describe('a spell by the place that it stands in (DR-758)', () => {
  test('a ball always about one sets fire to whoever strikes, and is never thrown', () => {
    const biter = rat([0.8, 0], 2), other = rat([4, 0]), all = played('aura', [biter, other]);
    expect([of(all, 'hurls').length, of(all, 'bursts').length]).toEqual([0, 0]);
    expect(met(all)).toEqual(new Set([biter.fighter.id]));
    expect(of(all, 'catches').map(r => r.who)).toContain(biter.fighter.id);
    expect(of(all, 'answers').length).toBeGreaterThan(0);
  });
  test('each charm on it tells there: whoever is beside them, somebody else, and those behind', () => {
    const those = (): Body[] => [rat([0.8, 0], 2), rat([2.4, 0]), rat([5.4, 0])];
    for (const [grafts, n] of [[['widen'], 2], [['fork'], 2], [['chain'], 3]] as [CharmName[], number][]) {
      expect([grafts, met(played('aura', those(), grafts, 2)).size]).toEqual([grafts, n]);
    }
  });
  test('a ball for a blow bursts about one as it is struck, and no oftener than it has rested', () => {
    const near = [rat([0.8, 0], 2), rat([-2, 0]), rat([0, 2.2])], far = rat([6, 0]), all = played('reaction', [...near, far]);
    expect(of(all, 'bursts').map(r => r.at)).toEqual([[0, 0]]);
    expect(met(all)).toEqual(new Set(near.map(f => f.fighter.id)));
    for (const { who, way } of of(all, 'harms').filter(h => h.with === 'fireball')) {
      const [x, y] = near.find(f => f.fighter.id === who)!.at;
      expect(x * way![0] + y * way![1]).toBeGreaterThan(0);
    }
    expect(of(played('reaction', [rat([3, 0])]), 'bursts')).toEqual([]);
    expect(of(played('reaction', [rat([0.8, 0], 2)], ['fork'], 1), 'bursts').length).toBe(2);
  });
  test('moved, it takes its charms with it, and what stood there comes to where it was', () => {
    const self = new HallSelf(HallCast.you([0, 0]));
    for (let n = 1; n < 6; n++) { self.rises(); }
    self.learns('fireball');
    self.charmed('fork', { slot: 'area', spell: 'fireball' });
    self.charmed('fork', { slot: 'aura' });
    self.pack.puts('fireball', 2);
    expect(self.standing).toContainEqual({ slot: 'aura', spell: 'fireball' });
    expect(self.charms).toMatchObject({ grafts: { fireball: ['fork'] }, slots: { area: 'fork' } });
    expect(self.charms.slots?.aura).toBeUndefined();
    expect(self.pack.puts('magic_missile', 3)).toBe('Magic Missile does not go there');
  });
  test('the missile is loosed as one goes only from the first place, and from about one it answers alone', () => {
    const room = HallRoom.floor(HallRoom.room()), ground = HallRoom.ground(room);
    for (const [to, looses] of [[0, true], [2, false]] as const) {
      const run = new HallRun('one', ground, room);
      run.pack.puts('magic_missile', to);
      run.dressed();
      const all = Array.from({ length: 14 * HallClock.ticks }, () => run.over ? [] : run.on([14, 10], {})).flat();
      expect([to, of(all, 'looses').length > 0, of(all, 'answers').length > 0]).toEqual([to, looses, !looses]);
    }
  });
  test('every place that a spell can go to has words of its own, eight at the most', () => {
    for (const id of HallLessons.ids) {
      const all = HallPlaces.all(id).map(slot => HallPlaces.of(id, slot)!);
      expect(all.length).toBeGreaterThan(0);
      expect(new Set(all.map(c => c.says)).size).toBe(all.length);
      for (const { says, on } of all.filter(c => c.goes !== 'itself')) {
        for (const one of [says, ...Object.values(on)]) { expect(one.split(' ').length).toBeLessThan(9); }
      }
    }
  });
  test('a bolt is told by its parts, and a charm on it is one of them', () => {
    const parts = (grafts: CharmName[]) => {
      const { slot } = HallCast.spells(), foe = rat([4, 0]);
      const cast = Charms.cast('missile', grafts), fight = new HallFight('parts', open, HallCast.you([0, 0]),
        { foes: [foe, rat([4.5, 0.8])], slots: [{ ...slot, many: 1, cast }] });
      const all = Array.from({ length: HallClock.ticks }, () => fight.on([0, 0])).flat();
      return { first: of(all, 'looses')[0]!.parts, met: new Set(of(all, 'harms').map(h => h.who)).size,
        stays: of(all, 'stays').length };
    };
    expect(Object.values(parts([]).first)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(parts(['fork']).first.parting).toBe(1);
    expect(parts(['chain']).first.seeking).toBe(3);
    expect(parts(['widen'])).toMatchObject({ met: 2 });
    expect(parts(['widen']).first.burst).toBeGreaterThan(1);
    expect(parts(['linger'])).toMatchObject({ first: { staying: 2 } });
    expect(parts(['linger']).stays).toBeGreaterThan(0);
  });
});
