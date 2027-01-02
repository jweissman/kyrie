import { describe, expect, test } from 'bun:test';
import { BuildTelling } from '../src/presentation/build-told';
import { PackTelling } from '../src/presentation/pack-told';
import { HallCast } from '../src/survival/hall-cast';
import { HallFight } from '../src/survival/hall-fight';
import { HallRun } from '../src/survival/hall-run';
import { HallSelf } from '../src/survival/hall-self';
import { HallStrokes } from '../src/survival/hall-strokes';
import type { Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';
import { HallRoom } from '../web/arenas/hall/hall-room';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const straw = (at: Place, kind: Body['kind'] = 'rat'): Body => {
  const foe = kind === 'rat' ? HallCast.foe(many++, at) : HallCast.comes(kind, many++, at);
  return { ...foe, pace: 0, fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const begun = (foes: readonly Body[], ...arms: 'seize'[]): HallFight => {
  const you = HallCast.you([0, 0], 'warrior');
  const fight = new HallFight('one', open, you, { foes, slots: [], armed: true });
  new HallSelf(you, 'warrior').reads();
  fight.arms!.holds(arms);
  return fight;
};
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): (Extract<Happening, { kind: K }>
  & { tick: number })[] => all.filter(r => r.kind === kind) as (Extract<Happening, { kind: K }> & { tick: number })[];
const stands = (fight: HallFight, ticks: number): Receipt[] =>
  Array.from({ length: ticks }, () => fight.on([0, 0])).flat();

// Whoever goes down with a sword wins by where they stand (DR-737, OR-14369).
describe('a warrior in the hall', () => {
  test('draws back and then strikes all who are before them, and nobody behind', () => {
    const before = [straw([1.6, 0]), straw([1.7, 0.7])], behind = straw([-1.9, 0]), fight = begun([...before, behind]);
    const all = stands(fight, 12), [winds] = of(all, 'winds'), [strokes] = of(all, 'strokes');
    expect(strokes!.tick - winds!.tick).toBe(Math.round(winds!.up * 30));
    expect([strokes!.met, winds!.way[0] > 0.9]).toEqual([2, true]);
    expect(of(all, 'harms').map(h => h.who)).not.toContain(behind.fighter.id);
  });
  test('strikes at nobody where nobody is near; and the third stroke in a row is the widest', () => {
    expect(of(stands(begun([straw([6, 0])]), 60), 'winds')).toEqual([]);
    // One who is put back where it was.
    const foe = straw([1.4, 0], 'ogre'), fight = begun([foe]);
    const all = of(Array.from({ length: 80 }, () => {
      foe.at = [1.4, 0];
      fight.player.fighter.hp = 12;
      return fight.on([0, 0]);
    }).flat(), 'strokes').slice(0, 3);
    expect(all.map(s => s.beat)).toEqual([0, 1, 2]);
    expect(all[2]!.arc).toBeGreaterThan(all[0]!.arc * 1.2);
    expect(all[1]!.side).toBe(all[0]!.side === 1 ? -1 : 1);
  });
  test('has a heavier weapon reach further, go further round and come less often', () => {
    const held = (weight: string, kind = ''): ReturnType<typeof HallStrokes.wields> => HallStrokes.wields({
      fighter: { equipment: { weapon: { weight, kind } } } } as unknown as Body);
    const [knife, sword, great, spear] = [held('light'), held('medium'), held('heavy'), held('light', 'spear')];
    for (const what of ['every', 'up', 'reach', 'arc', 'back'] as const) {
      expect(knife[what]).toBeLessThan(sword[what]);
      expect(sword[what]).toBeLessThan(great[what]);
    }
    expect([spear.reach > knife.reach, spear.arc < knife.arc]).toEqual([true, true]);
  });
  test('takes hold of one, strikes nobody meanwhile, and throws them through the rest', () => {
    const near = straw([1, 0]), rest = [straw([4, 0]), straw([5, 0.3])], fight = begun([near, ...rest], 'seize');
    const all = stands(fight, 45), [[seizes], [heaves]] = [of(all, 'seizes'), of(all, 'heaves')];
    expect([seizes!.who, heaves!.who]).toEqual([near.fighter.id, near.fighter.id]);
    expect(of(all, 'strokes').filter(s => s.tick > seizes!.tick && s.tick < heaves!.tick)).toEqual([]);
    expect(of(all, 'knocks').map(k => k.on).toSorted()).toEqual(rest.map(r => r.fighter.id).toSorted());
    expect(near.at[0]).toBeGreaterThan(3);
  });
  test('cannot lift whoever is too heavy, nor throw one where nobody stands', () => {
    expect(of(stands(begun([straw([1.4, 0], 'ogre'), straw([4, 0])], 'seize'), 60), 'seizes')).toEqual([]);
    expect(of(stands(begun([straw([1, 0])], 'seize'), 60), 'seizes')).toEqual([]);
  });
  test('has no missile and no signature, and is offered arts of arms alone', () => {
    const room = HallRoom.floor(HallRoom.room()), run = new HallRun('one', HallRoom.ground(room), room, 'warrior');
    const all = Array.from({ length: 900 }, () => run.over || run.offers ? [] : run.on(room.start, {})).flat();
    expect([of(all, 'hurls').length, of(all, 'strokes').length > 0]).toEqual([0, true]);
    expect(new HallSelf(HallCast.you([0, 0], 'warrior'), 'warrior').lessons).toEqual(['planted', 'headlong', 'seize']);
  });
  test('is told a stroke where a mage is told a signature, and has no places for spells', () => {
    const { pack } = new HallSelf(HallCast.you([0, 0], 'warrior'), 'warrior'), { told } = new PackTelling(pack);
    expect(new BuildTelling(pack).told.places).toEqual([]);
    const stroke = told.numbers.find(n => n.id === 'harm')!;
    expect([stroke.label, stroke.value, stroke.note]).toEqual(['Stroke', '1d8+2', 'Longsword, slashing']);
  });
});
