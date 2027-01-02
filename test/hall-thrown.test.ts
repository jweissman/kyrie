import { describe, expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const straw = (at: Place, hp = 9000, kind?: Body['kind']): Body => {
  const foe = kind ? HallCast.comes(kind, many++, at) : HallCast.foe(many++, at);
  return { ...foe, pace: 0, fighter: { ...foe.fighter, hp, maxHp: hp } };
};
const begun = (foes: readonly Body[], ground = open): HallFight => {
  const { signature } = HallCast.spells();
  const fight = new HallFight('one', ground, HallCast.you([0, 0]), { foes, slots: [], signature });
  fight.slots.holds([], { signs: 'fireball' });
  return fight;
};
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): (Extract<Happening, { kind: K }>
  & { tick: number })[] => all.filter(r => r.kind === kind) as (Extract<Happening, { kind: K }> & { tick: number })[];
// The signature let go at once, and so many ticks after it.
const signed = (fight: HallFight, ticks = 90): Receipt[] => Array.from({ length: ticks }, (_, i) =>
  fight.on([0, 0], i ? {} : { signs: [1, 0] })).flat();

// A blow throws whoever it strikes as far as it was hard (DR-729, OR-14347).
describe('the thrown', () => {
  test('go with the blow, come to rest, and if they live are up again within a second', () => {
    const foe = straw([2, 0]), fight = begun([foe]), all = signed(fight), [flies] = of(all, 'flies');
    expect(flies!.who).toBe(foe.fighter.id);
    const far = HallSpace.far(foe.at, [2, 0]);
    expect(far).toBeWithin(flies!.far * 0.85, flies!.far * 1.15);
    expect(foe.at[0]).toBeGreaterThan(3);
    const [[drops], [rises]] = [of(all, 'drops'), of(all, 'rises')];
    expect(rises!.tick - drops!.tick).toBeWithin(5, 31);
    expect(rises!.tick - flies!.tick).toBeLessThan(45);
  });
  test('the harder the blow, the further; and one that is heavy less far', () => {
    const far = (body: Body): number => of(signed(begun([body])), 'flies')[0]?.far ?? 0;
    const [whole, dying, ogre] = [far(straw([4.5, 0])), far(straw([4.5, 0], 1)),
      far(straw([4.5, 0], 1, 'ogre'))];
    expect(dying).toBeGreaterThan(whole);
    expect(ogre).toBeLessThan(dying / 2);
  });
  // A floor as far as a row of squares, and past that water.
  const quay: Ground = { stood: ([x, y], round) => [Math.min(x, 3 - round), y], clear: () => true,
    deep: ([x]) => x >= 3 ? 2.5 : undefined };
  for (const [how, hp] of [['living', 9000], ['dead', 1]] as const) {
    test(`over the edge of a quay are gone, ${how} or not, and what they had is left where they went over it`, () => {
      const foe = straw([2, 0], hp), fight = begun([foe], quay), all = signed(fight), [sinks] = of(all, 'sinks');
      expect(sinks).toMatchObject({ who: foe.fighter.id, deep: 2.5 });
      expect(sinks!.at[0]).toBeGreaterThan(3);
      expect(of(all, 'falls').map(f => f.who)).toEqual([foe.fighter.id]);
      expect(of(all, 'falls')[0]!.at[0]).toBeLessThan(3);
      expect(fight.foes).toEqual([]);
      expect([...of(all, 'slams'), ...of(all, 'rises')]).toEqual([]);
    });
  }
  test('stop at a wall, and are hurt by it', () => {
    const wall: Ground = { stood: ([x, y], round) => [Math.min(x, 3.5 - round), y],
      clear: (a, b) => (a[0] < 3.5) === (b[0] < 3.5) };
    const foe = straw([2, 0]), all = signed(begun([foe], wall));
    expect(of(all, 'slams')).toHaveLength(1);
    expect(foe.at[0]).toBeWithin(2.4, 3.5);
    expect(of(all, 'harms').filter(h => h.with === 'thrown').map(h => h.who)).toEqual([foe.fighter.id]);
  });
  test('strike whoever they come against, who goes on less far; and it comes to an end', () => {
    const [one, next] = [straw([0.9, 0], 1), straw([2.3, 0.1])], fight = begun([one, next]);
    const all = Array.from({ length: 200 }, () => fight.on([0, 0], { strikes: true })).flat();
    expect(of(all, 'falls').map(f => f.who)).toContain(one.fighter.id);
    const knocks = of(all, 'knocks').filter(k => k.who === one.fighter.id);
    expect(knocks.map(k => k.on)).toEqual([next.fighter.id]);
    expect(of(all, 'harms').some(h => h.with === 'thrown' && h.who === next.fighter.id)).toBe(true);
    // A press of a hundred who all die of a touch.
    const press = Array.from({ length: 100 }, (_, i) => straw([1.5 + i % 10 * 0.8, (Math.floor(i / 10) - 5) * 0.8], 1));
    const pressed = begun(press), heard = signed(pressed, 150);
    expect(pressed.corpses).toEqual([]);
    expect(Math.max(0, ...of(heard, 'flies').map(f => f.tick))).toBeLessThan(90);
  });
  test('the same fight throws them the same way', () => {
    const run = (): string => {
      many = 500;
      return JSON.stringify(signed(begun(Array.from({ length: 30 }, (_, i) => straw([2 + i % 6, i / 6 - 2], 3)))));
    };
    expect(run()).toBe(run());
  });
});
