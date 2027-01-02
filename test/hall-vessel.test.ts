import { describe, expect, test } from 'bun:test';
import type { SlotName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallFilm } from '../src/survival/hall-film';
import { HallKept } from '../src/survival/hall-kept';
import { HallPlaces } from '../src/survival/hall-places';
import { HallRun } from '../src/survival/hall-run';
import { HallSelf } from '../src/survival/hall-self';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';
import { HallVessel } from '../src/survival/hall-vessel';

const open: Ground = { stood: at => at, clear: () => true }, oil = 'oil_flask';
let many = 0;
const rat = (at: Place, pace = 0): Body => {
  const foe = HallCast.foe(many++, at);
  return { ...foe, pace, lane: [0, 0], fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const begun = (slot: SlotName, foes: readonly Body[], beside?: string): HallFight => {
  const you = HallCast.you([0, 0]), fight = new HallFight('oil', open, you, { foes, slots: [] });
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  fight.slots.holds([oil, beside], {}, { [oil]: slot });
  return fight;
};
const played = (fight: HallFight, seconds: number): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, () => fight.on([0, 0], { sees: [14, 10] })).flat();
type Of<K> = Extract<Happening, { kind: K }>;
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): Of<K>[] =>
  all.filter(r => r.kind === kind) as unknown as Of<K>[];
const wet = ({ fighter }: Body): boolean => fighter.statuses.some(s => s.id === 'oiled');
const harm = (all: readonly Receipt[], who?: string): number =>
  of(all, 'harms').filter(h => h.who !== 'you' && (!who || h.who === who)).reduce((n, h) => n + h.harm, 0);

describe('a flask of oil by the place that it stands in (DR-759)', () => {
  test('as one goes, it is thrown at the nearest, and breaks on them and whoever is beside them', () => {
    const near = rat([3, 0]), beside = rat([3.8, 0.4]), far = rat([6.5, 0]), all = played(begun('primary', [far, near, beside]), 0.6);
    expect(HallSpace.far(of(all, 'casts')[0]!.at, [3, 0])).toBeLessThan(0.1);
    expect([near, beside, far].map(wet)).toEqual([true, true, false]);
    expect(of(all, 'flies').map(f => f.who)).toEqual([near.fighter.id]);
  });
  test('every few seconds it is a pool in the thickest of them, and whoever is in it slips once', () => {
    const thick = [rat([5, 0]), rat([5.6, 0.8]), rat([5.4, -0.9])], all = played(begun('area', [rat([-5, 0]), ...thick]), 4);
    expect(of(all, 'casts').length).toBe(1);
    expect(of(all, 'casts')[0]!.at[0]).toBeGreaterThan(4);
    expect(of(all, 'flies').map(f => f.who).sort()).toEqual(thick.map(f => f.fighter.id).sort());
  });
  test('at a blow it breaks on whoever struck, and at no other time', () => {
    const biter = rat([0.8, 0], 2), all = played(begun('reaction', [biter]), 2), [first] = of(all, 'casts');
    expect(of(played(begun('reaction', [rat([3, 0])]), 2), 'casts')).toEqual([]);
    expect(HallSpace.far(first!.at, [0, 0])).toBeLessThan(1.5);
    expect(of(all, 'flies').map(f => f.who)).toContain(biter.fighter.id);
  });
  test('by itself it harms nobody; and any fire sets it alight, with whoever stands in it', () => {
    for (const slot of ['primary', 'area'] as const) {
      const [alone, beside] = [undefined, 'burning_hands'].map(fire =>
        played(begun(slot, [rat([2.4, 0]), rat([2.8, 0.5]), rat([3, -0.4])], fire), 4)) as [Receipt[], Receipt[]];
      expect([harm(alone), of(alone, 'ceases').some(c => c.burnt)]).toEqual([0, false]);
      expect([harm(beside) > 20, of(beside, 'ceases').some(c => c.burnt), of(beside, 'catches').length > 0]).toEqual([true, true, true]);
    }
  });
  test('whoever it is on has three times the harm of a fire', () => {
    const told = [false, true].map(oiled => {
      // The same dice for both.
      many = 900;
      const foe = rat([3, 0]), { slots } = begun('primary', [foe]), { hp } = foe.fighter;
      const { around } = slots as unknown as { around: { falls(what: string, on: Body, how: object): void } };
      if (oiled) { around.falls(oil, foe, { when: 'test' }); }
      expect([wet(foe), foe.fighter.hp]).toEqual([oiled, hp]);
      around.falls('fireball', foe, { when: 'test' });
      return hp - foe.fighter.hp;
    });
    expect(told[0]).toBeGreaterThan(0);
    expect(told[1]! / told[0]!).toBe(3);
  });
  test('there is so much of it, in whatever place, and it is said when there is little and when there is none', () => {
    const fight = begun('primary', [rat([3, 0], 3)]), half = played(fight, HallVessel.most * 0.5);
    fight.slots.holds([oil], {}, { [oil]: 'area' });
    fight.slots.holds([oil], {}, { [oil]: 'primary' });
    const all = [...half, ...played(fight, HallVessel.most * 1.2)];
    expect(of(all, 'casts').length).toBe(HallVessel.most);
    expect([of(all, 'wanes').length, of(all, 'spent')]).toEqual([1, [expect.objectContaining({ of: oil })]]);
  });
  test('found, it is kept and not drunk, and goes to a place; and used up, the next like it goes to the same', () => {
    const self = new HallSelf(HallCast.you([0, 0]));
    expect(self.finds('found-1', oil)).toBe('set');
    expect(self.tools).toEqual([{ slot: 'reaction', of: oil }]);
    self.lays(oil, 'primary');
    self.loses(oil);
    expect([self.tools, self.pack.stood(0)]).toEqual([[], 'magic_missile']);
    self.finds('found-2', oil);
    expect(self.tools).toEqual([{ slot: 'primary', of: oil }]);
    const run = new HallRun('oil', open, { start: [0, 0], doors: [[9, 9]] } as never);
    run.things.lays([0, 0], oil);
    expect(of(run.on([0, 0]), 'finds')).toEqual([expect.objectContaining({ of: oil, use: 'set' })]);
  });
  test('a run that is taken up has as much of it left as there was', () => {
    const run = (): HallRun => new HallRun('oil', open, { start: [0, 0], doors: [[9, 9]] } as never), first = run();
    first.resumes({ tick: 600, at: [0, 0], level: 2, got: 0, spells: [], found: [oil], places: { [oil]: 'primary' },
      foes: [1, 2, 3].map(n => ['ogre', false, n, 2 + n, 0, 900] as const), gold: [], things: [], whole: true });
    for (let n = 0; n < 600; n++) { first.on([0, 0], { takes: 0 }); }
    const left = first.fight.slots.left[oil]!, kept = HallKept.of(first), again = run();
    expect([left > 0, left < HallVessel.most]).toEqual([true, true]);
    again.resumes(JSON.parse(JSON.stringify(kept)) as typeof kept);
    expect(again.fight.slots.left).toEqual({ [oil]: left });
    // And one that was kept before this was told has all of it.
    const old = run();
    old.resumes({ ...kept, left: undefined } as unknown as typeof kept);
    expect(old.fight.slots.left).toEqual({ [oil]: HallVessel.most });
  });
  test('in its films the oil lies there for a while, and they slip in it, before any fire comes', () => {
    for (const slot of HallPlaces.all(oil)) {
      const film = HallFilm.thing(oil, slot, { start: [0, 0], level: 8 });
      const all = Array.from({ length: film.lasts }, () => film.on());
      const first = (is: (r: Receipt) => boolean): number => all.findIndex(some => some.some(is));
      const broke = first(r => r.kind === 'casts' && r.ability === oil);
      const burns = first(r => r.kind === 'ceases' && !!r.burnt);
      expect([broke >= 0, burns - broke > HallClock.ticks / 2]).toEqual([true, true]);
      expect(first(r => r.kind === 'flies')).toBeLessThan(burns);
      // And it burns for a while before the film is over.
      expect(film.lasts - burns).toBeGreaterThan(HallClock.ticks);
    }
  });
  test('each tool has a film in each of its places, which is not the same without it', () => {
    for (const tool of ['rope', oil]) {
      for (const slot of HallPlaces.all(tool)) {
        const how = { start: [0, 0], level: 8 } as const, [film, without] = [HallFilm.thing(tool, slot, how),
          HallFilm.thing(tool, slot, { ...how, without: true })], ticks = Array.from({ length: film.lasts });
        const all = ticks.map(() => film.on()), other = ticks.map(() => without.on());
        expect(HallFilm.tells(all, other)).toBeDefined();
        if (tool === oil) { expect(all.flat().some(r => r.kind === 'ceases' && r.ability === oil && r.burnt)).toBe(true); }
      }
    }
  });
});
