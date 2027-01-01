import { describe, expect, test } from 'bun:test';
import { HallArcher } from '../src/survival/hall-archer';
import { HallArts } from '../src/survival/hall-arts';
import { HallCast } from '../src/survival/hall-cast';
import { HallFight } from '../src/survival/hall-fight';
import { HallSelf } from '../src/survival/hall-self';
import type { ArmId, Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const straw = (at: Place, kind: Body['kind'] = 'rat'): Body => {
  const foe = kind === 'rat' ? HallCast.foe(many++, at) : HallCast.comes(kind, many++, at);
  return { ...foe, pace: 0, fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const begun = (foes: readonly Body[], arms: ArmId[] = [], ground = open): HallFight => {
  const you = HallCast.you([0, 0], 'ranger');
  const fight = new HallFight('one', ground, you, { foes, slots: [], armed: 'ranger' });
  new HallSelf(you, 'ranger').reads();
  fight.arms!.holds(arms);
  return fight;
};
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): (Extract<Happening, { kind: K }>
  & { tick: number })[] => all.filter(r => r.kind === kind) as (Extract<Happening, { kind: K }> & { tick: number })[];
const goes = (fight: HallFight, ticks: number, at: (tick: number) => Place = () => [0, 0]): Receipt[] =>
  Array.from({ length: ticks }, (_, i) => fight.on(at(i))).flat();

// Whoever goes down with a bow (DR-739, OR-14375): the draw is long and the arrow is quick.
describe('a ranger in the hall', () => {
  test('lays an arrow on the string, draws it and lets it go as the rules said, and it stays where it stuck', () => {
    const foe = straw([6, 0]), all = goes(begun([foe]), 90), [nocks] = of(all, 'nocks'), [shoots] = of(all, 'shoots');
    expect(shoots!.tick - nocks!.tick).toBe(Math.round(nocks!.up * 30));
    expect(nocks!.up).toBeGreaterThan(0.3);
    const sticks = of(all, 'sticks');
    expect(sticks[0]!.tick - shoots!.tick).toBeLessThanOrEqual(6);
    expect(sticks.some(s => s.in === 'body' && s.who === foe.fighter.id)).toBe(true);
    expect(of(all, 'harms').some(h => h.with === 'arrow')).toBe(true);
    expect(sticks.length).toBeGreaterThanOrEqual(of(all, 'shoots').length - 1);
  });
  test('on the run they shoot before them and to either side, and never straight behind', () => {
    const runs = (x: number): Place[] => of(goes(begun([straw([x, 0])]), 40, i => [i * 0.12, 0]), 'shoots')
      .map(s => s.way);
    expect(runs(8).length).toBeGreaterThan(0);
    for (const way of runs(-4)) { expect(way[0]).toBeGreaterThan(0.9); }
    expect(of(goes(begun([straw([-4, 0])]), 40), 'shoots').length).toBeGreaterThan(0);
  });
  test('a wall stops an arrow, and it is in the wall', () => {
    const ground: Ground = { stood: at => at, clear: (_, [x]) => x < 5 };
    const fight = begun([straw([4, 0])], [], ground);
    const wall = of(goes(fight, 200), 'sticks').filter(s => s.in === 'wall');
    expect(wall.length).toBeGreaterThan(0);
    for (const { at } of wall) { expect(Math.abs(at[0] - 5)).toBeLessThan(0.1); }
  });
  test('a bodkin goes through one more, and learned again through two', () => {
    const met = (...arms: ArmId[]): number => {
      const all = goes(begun([3, 3.8, 4.6, 5.4, 6.2, 7].map(x => straw([x, 0])), arms), 600);
      return of(all, 'harms').filter(h => h.with === 'arrow').length / of(all, 'shoots').length;
    };
    expect(met('bodkin')).toBeGreaterThan(met() * 1.5);
    expect(met('bodkin', 'bodkin')).toBeGreaterThan(met('bodkin') * 1.2);
  });
  test('a volley goes up as three, five, nine and fifteen, and falls on the thickest of them', () => {
    for (const [i, count] of HallArcher.volleys.entries()) {
      const crowd = [straw([6, 0]), straw([6.5, 0.5]), straw([6.5, -0.5]), straw([7, 0]), straw([-3, 0])];
      const all = goes(begun(crowd, Array<ArmId>(i + 1).fill('volley')), 90), [arcs] = of(all, 'arcs');
      expect(arcs!.all.length).toBe(count);
      for (const { to } of arcs!.all) { expect(Math.hypot(to[0] - 6.5, to[1])).toBeLessThan(2.8); }
      const falls = of(all, 'sticks').filter(s => arcs!.all.some(a => a.shaft === s.shaft));
      expect(falls.length).toBe(count);
      // One upon another, and not all at once.
      expect(new Set(falls.map(s => s.tick)).size).toBeGreaterThan(1);
    }
  });
  test('by the hand a volley goes where it is sent, and no more than three at the first level', () => {
    const fight = begun([]);
    fight.arms!.signed([4, 4], 0);
    const [arcs] = of(goes(fight, 60), 'arcs');
    expect(arcs!.all.length).toBe(3);
    expect(Math.hypot(arcs!.all[0]!.to[0] - 4, arcs!.all[0]!.to[1] - 4)).toBeLessThan(0.5);
  });
  test('each art of the bow can be learned for as long as it then does something more', () => {
    expect(HallArts.lessons([], 'ranger')).toEqual(expect.arrayContaining(['volley', 'bodkin']));
    const next = HallArts.lessons(['volley', 'volley', 'volley', 'volley'], 'ranger');
    expect([next.includes('volley'), next.includes('bodkin')]).toEqual([false, true]);
  });
});
