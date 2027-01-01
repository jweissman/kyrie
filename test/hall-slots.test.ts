import { describe, expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';
import { HallFires } from '../web/arenas/hall/hall-fires';
import { HallRats } from '../web/arenas/hall/hall-rats';
import { HallSpells } from '../web/arenas/hall/hall-spells';
import { Blocks } from '../web/effects/blocks';
import { LitFigure } from '../web/effects/lit-figure';

// What stands in the slots of whoever plays, with no page: three spells that differ in where one has to stand.
const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
// A rat that takes all and goes nowhere, unless it is told to.
const straw = (at: Place, more: Partial<Body> = {}): Body => {
  const rat = HallCast.foe(many++, at);
  return { ...rat, pace: 0, ...more, fighter: { ...rat.fighter, hp: 9000, maxHp: 9000 } };
};
const begun = (spells: readonly SpellId[], foes: readonly Body[], ground = open): HallFight => {
  const fight = new HallFight('one', ground, HallCast.you([0, 0]), { foes, slots: [] });
  fight.level = 3;
  fight.slots.holds(spells);
  return fight;
};
const played = (fight: HallFight, seconds: number, hand: (tick: number) => Place = () => [0, 0]): Receipt[] =>
  Array.from({ length: seconds * HallClock.ticks }, (_, i) => fight.on(hand(i))).flat();
const touched = (all: readonly Receipt[], ability: string): string[] =>
  all.flatMap(r => r.kind === 'touches' && r.ability === ability ? [r.who] : []);
const id = (body: Body): string => body.fighter.id;
const held = (body: Body): boolean => body.fighter.statuses.some(s => s.id === 'entangled');

describe('what stands in the slots', () => {
  test('flames go out at whoever is near, on all within reach that way, and wait until there is somebody', () => {
    const near = straw([2, 0.5]), behind = straw([-2.3, 0]), far = straw([5, 0]), fight = begun(['burning_hands'],
      [near, behind, far]);
    const all = played(fight, 1), fans = all.filter(r => r.kind === 'fans');
    expect(touched(all, 'burning_hands')).toEqual([id(near)]);
    expect(fans).toHaveLength(1);
    expect(all.some(r => r.kind === 'rules' && r.event.type === 'damage' && r.event.damageType === 'fire')).toBe(true);
    const then = played(fight, 2).filter(r => r.kind === 'fans');
    expect(then[0]!.tick - fans[0]!.tick).toBe(1.5 * HallClock.ticks);
    expect(touched(played(begun(['burning_hands'], [straw([5, 0])]), 5), 'burning_hands')).toEqual([]);
  });
  test('a sphere rolls the way one goes, and burns whoever it comes to', () => {
    const ahead = straw([4, 0]), behind = straw([-3, 0]), fight = begun(['flaming_sphere'], [ahead, behind]);
    const all = played(fight, 2, tick => [(tick + 1) * 0.02, 0]);
    expect(new Set(touched(all, 'flaming_sphere'))).toEqual(new Set([id(ahead)]));
  });
  test('a web is spun behind whoever goes, and stays where it was laid; it holds some and slows the rest',
    () => {
      const chasing = Array.from({ length: 8 }, (_, i) => straw([-7, i - 3.5])), fight = begun(['web'], chasing);
      const all = played(fight, 2, tick => [tick * 0.1, 0]), { webs } = fight.slots;
      expect(all.filter(r => r.kind === 'spins')).toHaveLength(1);
      expect(webs[0]![0]).toBeLessThan(-5);
      const caught = chasing.filter(f => f.slow !== undefined);
      expect(caught.length).toBeGreaterThan(4);
      for (const foe of caught) { expect(foe.slow).toBe(held(foe) ? 0 : 0.5); }
      expect([caught.some(held), fight.player.slow]).toEqual([true, undefined]);
      played(fight, 1, () => webs[0]!);
      expect([fight.slots.webs[0], fight.player.slow]).toEqual([webs[0], 0.5]);
      // It is gone in its time, and nobody is held by it then.
      const gone = played(fight, 24, () => [60, 0]);
      expect(gone.filter(r => r.kind === 'frays')).toMatchObject([{ burnt: false }]);
      expect(chasing.filter(f => held(f) || f.slow !== undefined)).toEqual([]);
    });
  test('fire burns a web, and whoever is in it', () => {
    const caught = Array.from({ length: 5 }, (_, i) => straw([7, i - 2])), fight = begun(['web'], caught);
    played(fight, 1);
    expect(fight.slots.webs).toHaveLength(1);
    fight.slots.holds(['web', 'flaming_sphere']);
    const all = played(fight, 8, () => [3.5, 0]), frayed = all.find(r => r.kind === 'frays');
    expect(frayed).toMatchObject({ burnt: true });
    const then = all.filter(r => r.tick === frayed!.tick);
    expect(new Set(touched(then, 'web'))).toEqual(new Set(caught.map(id)));
    expect(then.filter(r => r.kind === 'rules' && r.event.type === 'damage' && r.event.damageType === 'fire').length)
      .toBeGreaterThanOrEqual(5);
  });
  test('a shield stands up at a blow, on that side, takes it and those that follow it there, and rests', () => {
    const fight = begun(['force_shield'], []), { slots } = fight;
    played(fight, 1);
    expect(slots.panes).toEqual([]);
    expect([slots.turns(straw([2, 0])), slots.panes.length, slots.turns(straw([2, 0.5])), slots.turns(straw([-2, 0]))])
      .toEqual([true, 1, true, false]);
    played(fight, 2);
    expect([slots.panes, slots.turns(straw([2, 0]))]).toEqual([[], false]);
    played(fight, 6);
    expect(slots.turns(straw([-2, 0]))).toBe(true);
    slots.holds([]);
    expect(slots.standing.size).toBe(0);
  });
});

describe('the spells on the page', () => {
  test('a ball rolls on by itself between two words of the rules, and never leaps', () => {
    const spells = new HallSpells();
    let was: Place | undefined;
    for (let i = 0; i < 90; i++) {
      // Told of every third frame only.
      spells.on(17, [{ id: 1, at: [Math.floor(i / 3) * 0.3, 0] }]);
      const now = spells.balls.get(1)!.at;
      if (was && i > 10) { expect(HallSpace.far(now, was)).toBeWithin(0.02, 0.25); }
      was = now;
    }
    spells.on(17);
    expect(spells.balls.size).toBe(0);
  });
  test('a web comes, and goes when it is told to, and one that burns has flames for a painter of effects', () => {
    const spells = new HallSpells();
    spells.told({ kind: 'spins', web: 1, at: [5, 5], far: 4, lasts: 24 });
    spells.on(1000);
    expect([HallSpells.part(spells.webs.get(1)!), HallFires.marks(spells, [0, 0])]).toEqual([1, []]);
    spells.told({ kind: 'frays', web: 1, burnt: true });
    spells.on(100);
    expect(HallFires.marks(spells, [0, 0]).every(m => m.substance === 'fire')).toBe(true);
    expect(HallFires.marks(spells, [0, 0]).length).toBeGreaterThan(5);
    for (let i = 0; i < 200; i++) { spells.on(17); }
    expect(spells.webs.size).toBe(0);
  });
  test('whoever lets flames go straight across or down the floor is lit by them, and never black', () => {
    for (const way of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const spells = new HallSpells(), lit = new LitFigure(new Blocks([]));
      spells.told({ kind: 'fans', at: [5, 5], way, far: 3 });
      spells.on(100);
      const { dim, warm } = lit.lit({ at: [5, 5], seconds: 3, tall: 1.4 }, HallFires.marks(spells, [5, 5]));
      expect([dim, ...warm.map(w => w.strong)].every(Number.isFinite)).toBe(true);
    }
  });
  test('flames are over in a third of a second, and go with whoever they go out from', () => {
    const spells = new HallSpells();
    spells.told({ kind: 'fans', at: [5, 5], way: [1, 0], far: 3 });
    const [near] = HallFires.marks(spells, [5, 5]), [on] = HallFires.marks(spells, [6, 5]);
    expect(on!.at[0] - near!.at[0]).toBeCloseTo(1);
    spells.on(334);
    expect(spells.fans).toEqual([]);
  });
  test('the page is told which of them a web holds', () => {
    const rats = new HallRats(), caught = Array.from({ length: 8 }, (_, i) => straw([7, i - 3.5]));
    const fight = begun(['web'], caught);
    played(fight, 1);
    rats.told(Float32Array.from(fight.foes.flatMap(HallRats.telling)));
    expect([...rats.all.values()].map(r => r.held)).toEqual(caught.map(held));
    expect(caught.some(held)).toBe(true);
  });
});
