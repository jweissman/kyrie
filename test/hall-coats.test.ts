import { describe, expect, test } from 'bun:test';
import type { Charmed } from '../src/rules/charms';
import { Coats } from '../src/rules/coats';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallDraws } from '../src/survival/hall-draws';
import { HallFight } from '../src/survival/hall-fight';
import { HallFilm } from '../src/survival/hall-film';
import { HallJars } from '../src/survival/hall-jars';
import { HallJoins } from '../src/survival/hall-joins';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallOffers } from '../src/survival/hall-offers';
import { HallSelf } from '../src/survival/hall-self';
import type { Body, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';

// What lies on a foe, and waits there for something else of one's own (DR-737, OR-14341, OR-14368).
const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const lasts = (foe: Body): Body => ({ ...foe, fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } });
// One that goes nowhere by itself.
const straw = (at: Place): Body => ({ ...lasts(HallCast.foe(many++, at)), pace: 0, to: 'stays' });
const begun = (foes: readonly Body[], spells: readonly SpellId[] = [], charms: Charmed = {}): HallFight => {
  const you = HallCast.you([0, 0]), { slot } = HallCast.spells();
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  const fight = new HallFight('coats', open, you, { foes, slots: spells.includes('magic_missile') ? [slot] : [] });
  Object.assign(fight, { level: 12 });
  fight.slots.holds(spells, charms);
  return fight;
};
const played = (fight: HallFight, seconds: number): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, () => fight.on([0, 0])).flat();
const of = <K extends Receipt['kind']>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] =>
  all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
const heap = (at: Place, n = 5): Body[] => Array.from({ length: n }, (_, i) => straw([at[0] + i * 0.6, at[1]]));

describe('what lies on a foe', () => {
  test('is counted to a bound, is worked in by any other blow, and goes off by how much was laid, and once', () => {
    const { fighter } = straw([0, 0]), { most } = Coats.kinds.oiled;
    Coats.lays(fighter, { of: 'oiled', laid: 1, from: 'grease' });
    const one = Coats.meets(structuredClone(fighter), 'fire', 'torch')[0]!;
    for (let n = 0; n < 9; n++) { Coats.meets(fighter, 'force', 'magic_missile'); }
    expect(Coats.all(fighter)).toEqual([{ of: 'oiled', laid: most, from: 'grease' }]);
    const more = Coats.meets(fighter, 'fire', 'torch')[0]!;
    expect([one.blast!.dice, more.blast!.dice]).toEqual(['1d6', `${most}d6`]);
    expect(more.blast!.far).toBeGreaterThan(one.blast!.far);
    expect(Coats.meets(fighter, 'fire', 'torch')).toEqual([]);
  });
  test('a wound works nothing in; fire takes rime away, and nothing comes of it', () => {
    const { fighter } = straw([0, 0]);
    Coats.lays(fighter, { of: 'oiled', laid: 1, from: 'grease' });
    expect(Coats.meets(fighter, 'bleed', 'bleed', { blow: false })).toEqual([]);
    Coats.wipes(fighter, 'oiled');
    Coats.meets(fighter, 'cold', 'frost');
    expect(Coats.meets(fighter, 'fire', 'torch').map(c => [c.does, c.blast])).toEqual([['lifts', undefined]]);
  });
});
describe('oil, and fire', () => {
  // Each half is had of more than one thing, and any of one goes with any of the other.
  for (const lays of ['grease', 'web'] as const) {
    for (const lights of ['burning_hands', 'flaming_sphere', 'scorching_ray', 'fireball'] as const) {
      test(`what ${HallLessons.all[lays].name} laid is set off by ${HallLessons.all[lights].name}`, () => {
        const near = lights === 'fireball' ? 6 : 2.6, fight = begun([...heap([near, 0]), ...heap([near, 0.6])], [lights]);
        for (const foe of fight.foes) {
          fight.coats.lays(foe, { of: HallLessons.all[lays].lays!, laid: 2, from: lays });
        }
        const [first] = of(played(fight, 6), 'blasts');
        expect(first).toMatchObject({ from: lays, laid: 2 });
        expect([lights, 'burning']).toContain(first!.by);
      });
    }
  }
  test('whoever stands in Grease has oil on them, and the whole of it burns off where fire comes', () => {
    const fight = begun(heap([4, 0]), ['grease']), all = played(fight, 2);
    expect([of(all, 'casts').length, of(all, 'coats').length > 2]).toEqual([1, true]);
    fight.slots.burns([4, 0], 0.5, 'torch');
    const then = played(fight, 1);
    expect(of(then, 'blasts').filter(b => b.by === 'torch').length).toBeGreaterThan(2);
  });
  test('oil that is spilt by no spell lies there as well, slows whoever goes through it, and burns', () => {
    const fight = begun(heap([4, 0]));
    fight.coats.pours({ at: [4, 0], far: 2, lasts: 6, coat: { of: 'oiled', laid: 1, from: 'flask' } });
    played(fight, 1);
    expect(fight.foes.some(f => (f.stiff ?? 1) < 1)).toBe(true);
    fight.coats.burns([4, 0], 0.5, 'torch');
    const then = played(fight, 1);
    expect([of(then, 'blasts')[0]?.from, fight.coats.pools.length]).toEqual(['flask', 0]);
    played(fight, 1);
    expect(fight.foes.every(f => f.stiff === undefined)).toBe(true);
  });
  test('a jar of oil that one of them is thrown against spills under them, for any fire', () => {
    const jars = new HallJars('walls', { ...open, size: [30, 30],
      stood: ([x, y]) => [Math.max(0.2, Math.min(29.8, x)), Math.max(0.2, Math.min(29.8, y))] }, [15, 15]);
    const all: Receipt[] = [];
    const fight = new HallFight('coats', open, HallCast.you([15, 15]), { foes: [straw([15, 18])], slots: [], jars });
    jars.tells(what => { all.push({ ...what, tick: 0 }); });
    const one = of(all, 'jars')[0]!.all.find(j => j.oil)!;
    fight.foes[0]!.at = one.at;
    all.push(...played(fight, 0.1));
    (fight as unknown as { throws(on: Body, way: Place, far: number, how: { by: string }): void })
      .throws(fight.foes[0]!, [1, 0], 3, { by: 'gust_of_wind' });
    all.push(...played(fight, 2));
    expect(of(all, 'shatters')[0]).toMatchObject({ jar: one.jar, oil: true });
    expect(fight.coats.pools[0]!.coat).toMatchObject({ of: 'oiled', from: 'jar' });
  });
  test('one that goes off sets off whoever stands by, each of them once, and so it ends', () => {
    const line = Array.from({ length: 12 }, (_, i) => straw([20 + i, 0])), fight = begun(line);
    for (const foe of line) { fight.coats.lays(foe, { of: 'oiled', laid: 1, from: 'grease' }); }
    fight.coats.meets(line[0]!, 'fire', 'torch');
    const who = of(played(fight, 5), 'blasts').map(b => b.who);
    expect([who.length, new Set(who).size]).toEqual([12, 12]);
  });
  test('it is carried on by a missile that springs from one to the next', () => {
    const fight = begun([straw([4, 0]), straw([6, 0.5]), straw([7.5, -0.5])], ['magic_missile']);
    fight.coats.lays(fight.foes[0]!, { of: 'oiled', laid: 4, from: 'grease' });
    (fight as unknown as { shots: { slots: { cast?: unknown }[] } }).shots.slots[0]!.cast
      = { many: 1, on: [{ does: 'springs', many: 2 }], force: 1 };
    const all = of(played(fight, 2), 'coats').filter(c => c.by === 'magic_missile');
    expect(new Set(all.map(c => c.who)).size).toBe(2);
    expect(all.every(c => c.from === 'grease')).toBe(true);
  });
});
describe('cold, and a heavy blow', () => {
  for (const cold of ['ray_of_frost', 'cone_of_cold'] as const) {
    test(`${HallLessons.all[cold].name} lays cold that deepens, slows, and is broken by a ringing note`, () => {
      const fight = begun(heap([2.5, 0]), [cold]), all: Receipt[] = [];
      for (let n = 0; n < 200 && !of(all, 'chills').some(c => c.deep > 1); n++) { all.push(...fight.on([0, 0])); }
      expect(fight.foes.some(f => (f.cold ?? 1) < 0.5)).toBe(true);
      fight.slots.holds(['shatter']);
      expect(of(played(fight, 2), 'blasts')[0]).toMatchObject({ of: 'rimed', from: cold, by: 'shatter' });
    });
  }
  test('whoever is thrown is broken, by whatever threw them', () => {
    const fight = begun([straw([2, 0])]);
    fight.coats.lays(fight.foes[0]!, { of: 'rimed', laid: 3, from: 'ray_of_frost' });
    fight.flings(4, 3);
    expect(of(played(fight, 1), 'blasts')[0]).toMatchObject({ of: 'rimed', laid: 3, by: 'flings' });
  });
});
describe('driven together, and one stroke', () => {
  test('a wind heaps them, and lightning then tells on more of them than where they stood', () => {
    const about = (): Body[] => Array.from({ length: 9 }, (_, i) => straw([3 + i % 3, (i - 4) * 0.8]));
    const struck = (first: readonly SpellId[]): Receipt[] => {
      const fight = begun(about(), first);
      if (first.length) { played(fight, 1); }
      fight.slots.holds(['lightning_bolt']);
      const all: Receipt[] = [];
      for (let n = 0; !of(all, 'harms').length && n < 60; n++) { all.push(...fight.on([0, 0])); }
      return all;
    };
    const apart = of(struck([]), 'harms'), heaped = of(struck(['gust_of_wind']), 'harms');
    expect(new Set(heaped.map(h => h.who)).size).toBeGreaterThan(new Set(apart.map(h => h.who)).size);
    expect([heaped.some(h => h.after === 'gust_of_wind'), apart.some(h => h.after)]).toEqual([true, false]);
  });
});
describe('the film of a thing that works with another', () => {
  const pairs = HallLessons.ids.flatMap(one => HallLessons.ids.flatMap(other => HallJoins.of(one, [other])?.makes
    ? [[one, HallJoins.of(one, [other])!] as const] : []));
  test('shows one of them using what the other made, for every pair that there is', () => {
    expect(pairs.length).toBeGreaterThan(15);
    for (const [one, works] of pairs) {
      const film = HallFilm.of({ spells: [one], works: [works] }, { level: 12, start: [0, 0] }, 0)!;
      const all = Array.from({ length: film.lasts }, () => film.on()).flat();
      const shown = works.of === 'heap' ? of(all, 'harms').some(h => h.after)
        : of(all, 'blasts').some(b => b.of === works.of);
      expect([one, works.with, shown]).toEqual([one, works.with, true]);
    }
  });
});
describe('the page of a level', () => {
  test('says of a thing which of one’s own it works with, in eight words at the most, by what each is made of', () => {
    const says = (spell: SpellId, own: readonly SpellId[]): string | undefined =>
      HallLessons.told({ spells: [spell], ...HallJoins.offered({ spells: [spell] }, own) })[0]!.works;
    expect(says('grease', ['magic_missile', 'flaming_sphere'])).toBe('Your Flaming Sphere sets it alight.');
    expect(says('fireball', ['web'])).toBe('Sets your Web alight.');
    expect(says('shatter', ['ray_of_frost'])).toBe('Breaks the ice of your Ray of Frost.');
    expect(says('gust_of_wind', ['lightning_bolt'])).toBe('Your Lightning Bolt then strikes them all together.');
    expect(says('fireball', ['magic_missile'])).toBeUndefined();
    for (const one of HallLessons.ids) {
      for (const other of HallLessons.ids) { expect((says(one, [other]) ?? '').split(' ').length).toBeLessThan(9); }
    }
  });
  test('says of each spell where it goes, in one way for them all, and whose place it takes', () => {
    const self = new HallSelf(HallCast.you([0, 0]));
    const slot = (spell: SpellId, goes = self.goes(spell)): string =>
      HallLessons.told({ spells: [spell], goes: [goes] })[0]!.slot!;
    expect(new Set(HallLessons.ids.map(id => slot(id)))).toEqual(new Set(['Area', 'Aura', 'Reaction']));
    expect([slot('force_shield'), slot('protection_from_arrows'), slot('fireball', { slot: 'area', instead: 'web' })])
      .toEqual(['Reaction', 'Aura', 'Area, for Web']);
    // And a run tells it with whatever it offers.
    self.rises();
    self.rises();
    const offers = new HallOffers(new HallDraws('goes')).at(3, self)!;
    expect(offers.goes).toHaveLength(offers.spells.length);
  });
  test('each thing that makes something is used by three others at the least', () => {
    const ids: readonly SpellId[] = HallLessons.ids;
    for (const one of ['grease', 'web', 'ray_of_frost', 'cone_of_cold'] as const) {
      expect(ids.filter(o => HallJoins.of(one, [o])?.makes).length).toBeGreaterThan(2);
    }
  });
});
