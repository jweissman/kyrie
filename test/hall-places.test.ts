import { describe, expect, test } from 'bun:test';
import { Charms, type CharmName, type SlotName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallPlaces } from '../src/survival/hall-places';
import { HallRun } from '../src/survival/hall-run';
import { HallSelf } from '../src/survival/hall-self';
import type { Body, Ground, Happening, Place, Receipt, SpellId } from '../src/survival/hall-types';
import { HallRoom } from '../web/arenas/hall/hall-room';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
// A rat that takes more than any fire does.
const rat = (at: Place, pace = 0): Body => {
  const foe = HallCast.foe(many++, at);
  return { ...foe, pace, fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const played = (slot: SlotName, foes: readonly Body[], grafts: CharmName[] = [],
  { seconds = 4, spell = 'fireball' }: { seconds?: number; spell?: SpellId } = {}): Receipt[] => {
  const you = HallCast.you([0, 0]), fight = new HallFight('places', open, you, { foes, slots: [] });
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  fight.level = 5;
  fight.slots.holds([spell], { grafts: { [spell]: grafts } }, { [spell]: slot });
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
      expect([grafts, met(played('aura', those(), grafts, { seconds: 2 })).size]).toEqual([grafts, n]);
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
    expect(of(played('reaction', [rat([0.8, 0], 2)], ['fork'], { seconds: 1 }), 'bursts').length).toBe(2);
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
    expect(self.pack.puts('force_shield', 2)).toBe('Shield does not go there');
  });
  test('every spell that is offered has a way of its own about one and at a blow, whatever else has the other places', () => {
    const none = HallLessons.ids.flatMap(id => (['aura', 'reaction'] as const).filter(slot => !HallPlaces.of(id, slot))
      .map(slot => `${id}, ${slot}`));
    // A pane that stood always would leave nothing to the other wards, and has no place there.
    expect(none).toEqual(['force_shield, aura']);
  });
  test('at a blow each goes off at whoever struck, and at nobody before it', () => {
    const goes = ['casts', 'fans', 'spins', 'bursts', 'globes', 'trails'] as const;
    for (const spell of HallLessons.ids.filter(id => HallPlaces.goes(id, 'reaction') === 'answers')) {
      const biter = rat([0.8, 0], 2), struck = played('reaction', [biter, rat([4, 2])], [], { seconds: 3, spell });
      const still = played('reaction', [rat([3, 0]), rat([4, 2]), rat([3, -2])], [], { seconds: 3, spell });
      expect([spell, goes.some(k => of(still, k).length > 0)]).toEqual([spell, false]);
      const first = struck.find(r => r.kind === 'swings')!.tick, [went] = struck.filter(r =>
        (goes as readonly string[]).includes(r.kind));
      if (spell !== 'protection_from_arrows') { expect([spell, went!.tick - first < HallClock.ticks]).toEqual([spell, true]); }
    }
  });
  test('a field that is left along the way lies where one went, and not where nobody comes after', () => {
    for (const [spell, kind] of [['grease', 'casts'], ['ice_storm', 'casts'], ['web', 'spins']] as const) {
      expect(of(played('aura', [rat([2, 0])], [], { seconds: 2, spell }), kind).length).toBe(1);
      expect(of(played('aura', [rat([20, 0])], [], { seconds: 2, spell }), kind)).toEqual([]);
    }
  });
  test('a web goes where the most of them are on this side of a wall, and is never spun past one', () => {
    const wall = (x: number): Ground => ({ stood: at => at, clear: ([a], [b]) => a < x === b < x });
    const spun = (ground: Ground): Place[] => {
      const all = [[3.5, 0], [4, 1], [4.5, -1], [5, 0], [7, 0], [7, 2], [8, 0], [9, 0], [9, 1]] as const;
      const fight = new HallFight('walled', ground, HallCast.you([0, 0]), { foes: all.map(at => rat([...at])), slots: [] });
      fight.slots.holds(['web'], {}, { web: 'area' });
      return of(Array.from({ length: 2 * HallClock.ticks }, () => fight.on([0, 0])).flat(), 'spins').map(r => r.at);
    };
    expect(spun(open).map(([x]) => x)).toEqual([expect.closeTo(7.2)]);
    expect(spun(wall(6)).map(([x]) => x)).toEqual([expect.closeTo(5.9)]);
    expect(spun(wall(3))).toEqual([]);
  });
  test('a field for a blow is laid only then: grease they slide away in, hail about one, a web on whoever struck', () => {
    for (const spell of ['grease', 'ice_storm'] as const) {
      const near = [rat([0.8, 0], 2), rat([-2, 0])], all = played('reaction', near, [], { seconds: 4, spell });
      expect(of(played('reaction', [rat([3, 0])], [], { seconds: 2, spell }), 'casts')).toEqual([]);
      expect(of(all, 'casts').map(r => r.at)).toEqual([[0, 0]]);
      expect(met(all)).toEqual(new Set(near.map(f => f.fighter.id)));
      expect(of(played('reaction', [rat([0.8, 0], 2)], ['fork'], { seconds: 2, spell }), 'casts').length).toBe(2);
    }
    const biter = rat([0.8, 0], 2), [web] = of(played('reaction', [biter], [], { seconds: 2, spell: 'web' }), 'spins');
    expect(Math.hypot(...web!.at)).toBeGreaterThan(web!.far);
    expect(Math.hypot(web!.at[0] - 0.8, web!.at[1])).toBeLessThan(web!.far);
    expect(of(played('reaction', [rat([3, 0])], [], { seconds: 2, spell: 'web' }), 'spins')).toEqual([]);
  });
  test('the missile is loosed as one goes from the first place, and from about one in threes', () => {
    const room = HallRoom.floor(HallRoom.room()), ground = HallRoom.ground(room);
    for (const [to, circles] of [[0, false], [2, true]] as const) {
      const run = new HallRun('one', ground, room);
      run.pack.puts('magic_missile', to);
      run.dressed();
      const all = Array.from({ length: 14 * HallClock.ticks }, () => run.over ? [] : run.on([14, 10], {})).flat();
      const hand = of(all, 'looses').filter(l => l.from === undefined).length;
      expect([to, hand > 0, of(all, 'absorbs').length > 0]).toEqual([to, !circles, circles]);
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
