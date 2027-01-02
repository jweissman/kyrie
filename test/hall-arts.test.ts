import { describe, expect, test } from 'bun:test';
import { Pace } from '../src/rules/pace';
import { HallArts } from '../src/survival/hall-arts';
import { HallCast } from '../src/survival/hall-cast';
import { HallFight } from '../src/survival/hall-fight';
import { HallSelf } from '../src/survival/hall-self';
import type { ArmId, Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';
import { HandWalk } from '../web/arenas/hall/hand-walk';
import type { ArenaGround } from '../web/arenas/arena-ground';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const straw = (at: Place, kind: Body['kind'] = 'rat'): Body => {
  const foe = kind === 'rat' ? HallCast.foe(many++, at) : HallCast.comes(kind, many++, at);
  return { ...foe, pace: 0, fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const begun = (foes: readonly Body[], ...arms: ArmId[]): HallFight => {
  const you = HallCast.you([0, 0], 'warrior');
  const fight = new HallFight('one', open, you, { foes, slots: [], armed: true });
  new HallSelf(you, 'warrior').reads();
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  fight.arms!.holds(arms);
  return fight;
};
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): (Extract<Happening, { kind: K }>
  & { tick: number })[] => all.filter(r => r.kind === kind) as (Extract<Happening, { kind: K }> & { tick: number })[];
// So many ticks, each at the place that it says; keeps: whoever is put back where they were after every one.
const goes = (fight: HallFight, ticks: number, at: (tick: number) => Place, keeps?: Body): Receipt[] => {
  const was = keeps?.at;
  return Array.from({ length: ticks }, (_, n) => {
    if (keeps) { keeps.at = was!; }
    return fight.on(at(n), {});
  }).flat();
};
const pace = Pace.foot / 30;

// The three ways to win with arms, each worth nothing to whoever does not do it, and what goes with them (DR-737,
// OR-14369).
describe('an art of arms', () => {
  test('planted, is quicker the longer they have stood, and is gone at the first step', () => {
    const foe = straw([1.4, 0], 'ogre'), fight = begun([foe], 'planted'), still = goes(fight, 150, () => [0, 0], foe);
    const gaps = of(still, 'strokes').map(s => s.tick), at = (n: number): number => gaps[n + 1]! - gaps[n]!;
    expect(at(gaps.length - 2)).toBeLessThan(at(0));
    expect(of(still, 'braces').map(b => b.set)).toEqual([true]);
    const stepped = goes(fight, 1, () => [0.2, 0], foe);
    expect(of(stepped, 'braces').map(b => b.set)).toEqual([false]);
    expect(fight.arms!.harm).toBe(1);
  });
  test('headlong, makes a charge of a stroke after a long run, and not of one by whoever stands or turns back', () => {
    const run = (at: (n: number) => Place, foe: Body): number =>
      Math.max(...of(goes(begun([foe], 'headlong'), 70, at), 'strokes').map(s => s.hard));
    expect(run(n => [n * pace, 0], straw([13, 0], 'ogre'))).toBeGreaterThan(0.9);
    expect(run(() => [0, 0], straw([1.4, 0], 'ogre'))).toBe(0);
    expect(run(n => [(n % 12 < 6 ? n % 12 : 12 - n % 12) * pace, 0], straw([2, 0], 'ogre'))).toBe(0);
  });
  test('the sweep waits for three, and then goes all round and throws them back', () => {
    expect(of(goes(begun([straw([1.4, 0]), straw([-1.4, 0])], 'sweep'), 60, () => [0, 0]), 'circles')).toEqual([]);
    const foes = [straw([1.4, 0]), straw([-1.4, 0]), straw([0, 1.4])], all = goes(begun(foes, 'sweep'), 12, () => [0, 0]);
    expect(of(all, 'circled').map(c => c.met)).toEqual([3]);
    for (const { at } of foes) { expect(Math.hypot(...at)).toBeGreaterThan(1.8); }
  });
  test('the parry turns a blow and answers it, and no shot until it is learned again', () => {
    const ogre = (...arms: ArmId[]): Receipt[] => goes(begun([HallCast.comes('goblin', many++, [1, 0])], ...arms), 90,
      () => [0, 0]);
    const all = ogre('parry'), [turned] = of(all, 'parries');
    expect(of(all, 'strokes').some(s => s.tick > turned!.tick && s.tick < turned!.tick + 8 && s.beat === 2)).toBe(true);
    const shoots = (...arms: ArmId[]): boolean[] => {
      const far = HallCast.comes('slinger', many++, [6, 0]);
      far.pace = 0;
      return of(goes(begun([far], ...arms), 400, () => [0, 0]), 'parries').map(p => p.shot);
    };
    expect(shoots('parry')).not.toContain(true);
    expect(shoots('parry', 'parry')).toContain(true);
  });
  test('the leap goes where the most of them stand that way, and nothing touches them on it', () => {
    const fight = begun([straw([5, 0]), straw([5.5, 0.5]), straw([5.4, -0.4]), straw([2, 2])]);
    fight.arms!.signed([1, 0], 0);
    expect(fight.arms!.turns(straw([1, 0]))).toBe(true);
    const all = goes(fight, 30, () => [0, 0]), [treads] = of(all, 'treads');
    expect([treads!.met, treads!.at[0] > 4]).toEqual([3, true]);
    expect(fight.arms!.turns(straw([1, 0]))).toBe(false);
  });
  test('of the three ways one is taken, and each art can be learned twice', () => {
    expect(HallArts.lessons([])).toEqual(['planted', 'headlong', 'seize']);
    expect(HallArts.lessons(['planted'])).toEqual(['planted', 'sweep', 'parry']);
    expect(HallArts.lessons(['planted', 'parry', 'parry'])).toEqual(['planted', 'sweep']);
    for (const id of HallArts.ids) {
      for (const had of [[], [id]]) { expect(HallArts.told(id, had).says.split(' ').length).toBeLessThanOrEqual(9); }
    }
  });
  test('whoever leaps is off the floor, goes where they said, and walks on from there', () => {
    const walk = new HandWalk({ stood: (at: Place) => at } as unknown as ArenaGround, [0, 0]);
    walk.leaps([6, 0], 0.5);
    for (let n = 0; n < 15; n++) { walk.on(1000 / 60, [0, 1]); }
    expect([walk.up > 0.9, walk.at[1]]).toEqual([true, 0]);
    for (let n = 0; n < 17; n++) { walk.on(1000 / 60); }
    expect([walk.up, walk.at[0]]).toEqual([0, 6]);
  });
});
