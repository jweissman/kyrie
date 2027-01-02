import { describe, expect, test } from 'bun:test';
import type { SlotName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallSelf } from '../src/survival/hall-self';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
// A rat that takes more than any throw does.
const rat = (at: Place, pace = 0): Body => {
  const foe = HallCast.foe(many++, at);
  return { ...foe, pace, lane: [0, 0], fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const begun = (slot: SlotName, foes: readonly Body[]): HallFight => {
  const you = HallCast.you([0, 0]), fight = new HallFight('rope', open, you, { foes, slots: [] });
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  fight.slots.holds(['rope'], {}, { rope: slot });
  return fight;
};
const played = (fight: HallFight, seconds: number): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, () => fight.on([0, 0], { sees: [14, 10] })).flat();
type Of<K> = Extract<Happening, { kind: K }>;
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): Of<K>[] =>
  all.filter(r => r.kind === kind) as unknown as Of<K>[];

describe('a rope by the place that it stands in (DR-759)', () => {
  test('as one goes, it catches the nearest and throws them into the others, whom the throw harms', () => {
    const near = rat([2, 0]), others = [rat([5, 0.1]), rat([6, -0.1])], all = played(begun('primary', [...others, near]), 1);
    expect(of(all, 'binds')[0]!.who).toBe(near.fighter.id);
    expect(of(all, 'flies')[0]!.who).toBe(near.fighter.id);
    expect(of(all, 'knocks').map(r => r.who)).toContain(near.fighter.id);
    expect(of(all, 'harms').filter(h => h.with === 'thrown').map(h => h.who)).toContain(others[0]!.fighter.id);
  });
  test('as one goes, it catches one more at a time for every four levels', () => {
    for (const [level, many] of [[1, 1], [4, 2], [8, 3]] as const) {
      const fight = begun('primary', [0, 1, 2, 3, 4].map(n => rat([2, n - 2])));
      fight.level = level;
      expect(of(played(fight, 0.1), 'binds').length).toBe(many);
    }
  });
  test('every few seconds it goes round the thickest of them, draws them in, and hurls them together', () => {
    const thick = [rat([5, 0]), rat([5, 1.4]), rat([6.2, 0.6])], alone = rat([-3, 0]);
    const fight = begun('area', [alone, ...thick]), all = played(fight, 0.5), those = thick.map(f => f.fighter.id);
    expect(new Set(of(all, 'binds').map(r => r.who))).toEqual(new Set(those));
    expect(HallSpace.far(thick[0]!.at, thick[1]!.at)).toBeLessThan(1.4);
    const thrown = of(played(fight, 0.4), 'flies').filter(f => those.includes(f.who));
    expect(thrown.length).toBe(3);
    expect(new Set(thrown.map(f => f.way.join())).size).toBe(1);
  });
  test('when one is struck, it binds whoever struck, who neither goes nor strikes till it lets go', () => {
    const biter = rat([0.8, 0], 2), fight = begun('reaction', [biter]), all = played(fight, 4);
    const [bound] = of(all, 'binds'), frees = all.find(r => r.kind === 'frees');
    expect(bound!.who).toBe(biter.fighter.id);
    const at = all.find(r => r.kind === 'binds')!.tick;
    expect(all.filter(r => r.kind === 'swings' && r.tick > at && r.tick < (frees?.tick ?? Infinity))).toEqual([]);
    expect(frees!.tick - at).toBeGreaterThan(3 * HallClock.ticks);
    expect(of(all, 'harms').filter(h => h.who === biter.fighter.id)).toEqual([]);
  });
  test('a fire on whoever it holds burns it through, and it is gone', () => {
    const biter = rat([0.8, 0], 2), fight = begun('reaction', [biter]);
    while (!of(played(fight, 0.05), 'binds').length) { /* until it has them */ }
    for (let n = 0; !fight.burning.has(biter); n++) { fight.burning.lights(biter, `test-${n}`); }
    const all = played(fight, 5);
    expect(of(all, 'spent')).toEqual([expect.objectContaining({ of: 'rope' })]);
    expect(of(all, 'binds')).toEqual([]);
  });
  test('found, it goes to the last place that nothing has; and used up, it is out of it and out of the pack', () => {
    const self = new HallSelf(HallCast.you([0, 0]));
    expect(self.finds('found-1', 'rope')).toBe('set');
    expect(self.tools).toEqual([{ slot: 'reaction', of: 'rope' }]);
    self.lays('rope', 'area');
    expect(self.tools).toEqual([{ slot: 'area', of: 'rope' }]);
    self.loses('rope');
    expect([self.tools, self.has('rope')]).toEqual([[], false]);
  });
});
