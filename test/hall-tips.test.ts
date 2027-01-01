import { describe, expect, test } from 'bun:test';
import { HallArts } from '../src/survival/hall-arts';
import { HallCast } from '../src/survival/hall-cast';
import { HallFight } from '../src/survival/hall-fight';
import { HallQuiver } from '../src/survival/hall-quiver';
import { HallSelf } from '../src/survival/hall-self';
import type { ArmId, Body, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';

const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const straw = (at: Place, kind: Body['kind'] = 'rat', hp = 9000): Body => {
  const foe = kind === 'rat' ? HallCast.foe(many++, at) : HallCast.comes(kind, many++, at);
  return { ...foe, pace: 0, fighter: { ...foe.fighter, hp, maxHp: hp } };
};
// A ranger who has learned these, before some who stand still; and what happens in so many seconds.
const shot = (arms: readonly ArmId[], foes: readonly Body[], seconds = 6, ground = open): { fight: HallFight;
  all: Receipt[] } => {
  const you = HallCast.you([0, 0], 'ranger'), self = new HallSelf(you, 'ranger');
  const fight = new HallFight('tips', ground, you, { foes, slots: [], armed: 'ranger' });
  for (const arm of arms) { self.learns(arm); }
  fight.arms!.holds(self.arms);
  return { fight, all: Array.from({ length: seconds * 30 }, () => fight.on([0, 0])).flat() };
};
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): (Extract<Happening, { kind: K }>
  & { tick: number })[] => all.filter(r => r.kind === kind) as (Extract<Happening, { kind: K }> & { tick: number })[];
const told = (all: readonly Receipt[], what: string): Extract<Happening, { kind: 'tells' }>[] =>
  of(all, 'tells').filter(t => t.of === what);
const has = (foe: Body, status: string): boolean => foe.fighter.statuses.some(s => s.id === status);
const laid = (all: readonly Receipt[], status: string): boolean =>
  of(all, 'rules').some(({ event: e }) => e.type === 'status' && e.detail === status);

describe('the head of an arrow', () => {
  test('a broad one leaves a wound that bleeds, and a venomed one poison', () => {
    for (const [head, status] of [['broad', 'bleeding'], ['venomed', 'poisoned']] as const) {
      const foe = straw([5, 0], 'gnoll');
      shot([head], [foe]);
      expect([head, has(foe, status)]).toEqual([head, true]);
    }
  });
  test('a blunt one throws whoever it strikes, and a barbed one has them lame for a while', () => {
    expect(of(shot(['blunt'], [straw([4, 0])]).all, 'flies').length).toBeGreaterThan(0);
    expect(of(shot([], [straw([4, 0])]).all, 'flies').length).toBe(0);
    const foe = straw([5, 0], 'gnoll');
    shot(['barbed'], [foe]);
    expect(foe.lame).toBeLessThan(0.5);
  });
  test('burning pitch sets light to one, and learned again to the floor where it falls', () => {
    expect(of(shot(['pitch'], [straw([5, 0], 'gnoll')], 12).all, 'catches').length).toBeGreaterThan(0);
  });
  test('steel is surer and one harder, gold two and star-iron three, and each is magic', () => {
    const you = HallCast.you([0, 0], 'ranger'), self = new HallSelf(you, 'ranger');
    for (const plus of [1, 2, 3]) {
      self.learns('metal');
      const { weapon } = you.fighter.equipment;
      expect([weapon.enhancement, weapon.tags?.includes('magic')]).toEqual([plus, true]);
    }
    expect(HallQuiver.arrow(self.arms).metal).toBe('star_iron');
  });
});

describe('what the shaft of an arrow holds', () => {
  test('fire bursts on all who are near; cold goes deeper until one is frozen, and then is broken', () => {
    const near = [straw([5, 0]), straw([5.6, 0.5]), straw([9, 0])], fire = told(shot(['fire_shaft'], near).all, 'fire');
    expect(fire[0]!.on.length).toBe(2);
    const { all } = shot(['cold_shaft'], [straw([5, 0])], 12);
    expect(of(all, 'chills').slice(0, 3).map(c => c.deep)).toEqual([1, 2, 3]);
    expect(of(all, 'splits').length).toBeGreaterThan(0);
  });
  test('lightning leaps to those who wear iron, past nearer ones who do not', () => {
    const foes = [straw([4, 0]), straw([5, 0.8]), straw([6, 2], 'gnoll'), straw([6, -2], 'goblin')];
    const { all } = shot(['lightning_shaft'], foes), iron = foes.slice(2).map(f => f.fighter.id).sort();
    expect([...told(all, 'lightning')[0]!.on].sort()).toEqual(iron);
    expect(of(all, 'harms').filter(h => h.with === 'lightning').every(h => iron.includes(h.who))).toBe(true);
  });
  test('acid clings, and eats armour; earth holds one where they are', () => {
    const foe = straw([5, 0], 'gnoll'), { armorAc } = foe.fighter.equipment, held = straw([5, 0], 'gnoll');
    expect(laid(shot(['acid_shaft'], [foe]).all, 'acid_clinging')).toBe(true);
    expect(foe.fighter.equipment.armorAc).toBeLessThan(Math.max(1, armorAc));
    shot(['earth_shaft'], [held], 1);
    expect(held.lame).toBe(0);
  });
  test('force throws those who stand by as well, and light has them stray', () => {
    const foes = (): Body[] => [straw([4, 0]), straw([4.4, 0.9]), straw([8, 3])];
    expect(new Set(of(shot(['force_shaft'], foes(), 1).all, 'flies').map(f => f.who)).size).toBe(2);
    const [one, two, far] = foes() as [Body, Body, Body];
    shot(['light_shaft'], [one, two, far], 1);
    expect([one, two, far].map(f => f.to !== undefined)).toEqual([true, true, false]);
  });
  test('the next blow of one in shadow misses, and one who hears the whisper strikes another', () => {
    const foe = { ...straw([1, 0], 'gnoll'), reach: 2 }, { all } = shot(['shadow_shaft'], [foe], 3);
    const swings = of(all, 'swings').filter(s => s.who === foe.fighter.id);
    expect(swings.length).toBeGreaterThan(0);
    expect(foe.dim === undefined).toBe(false);
    const turned = { ...straw([4, 0], 'gnoll'), pace: 3 }, other = straw([6, 0]);
    const harms = of(shot(['mind_shaft'], [turned, other], 12).all, 'harms').filter(h => h.with === 'given');
    expect(harms.some(h => h.who === other.fighter.id)).toBe(true);
  });
  test('whoever falls by death rises for a while and goes for the rest, three at the most', () => {
    const foes = [1, 2, 3, 4, 5].map(n => straw([3 + n * 0.2, n - 3], 'goblin', 1)), last = straw([8, 0], 'gnoll');
    const { fight, all } = shot(['death_shaft'], [...foes, last], 5);
    expect(told(all, 'death').length).toBeGreaterThan(0);
    expect(fight.foes.filter(f => f.side === 'woken').length).toBeLessThanOrEqual(3);
    for (let i = 0; i < 30 * 30; i++) { last.fighter.hp = 9000; fight.on([0, 0]); }
    expect(fight.foes.filter(f => f.side === 'woken')).toEqual([]);
  });
  test('wind turns from a wall toward whoever is there; water puts a fire out; thorns prick and hold', () => {
    const ground: Ground = { stood: at => at, clear: ([a, b], [x, y]) => x < 5 && !(Math.abs(y - b) > 2 && a < 1) };
    const hid = straw([3, 3]), { all } = shot(['air_shaft'], [straw([4.9, 0.1]), hid], 9, ground);
    expect(of(all, 'sticks').length).toBeGreaterThan(0);
    const wet = straw([5, 0], 'gnoll');
    wet.fighter.statuses.push({ id: 'burning', duration: 99 } as never);
    shot(['water_shaft'], [wet], 1);
    expect([has(wet, 'burning'), (wet.lame ?? 1) < 1]).toEqual([false, true]);
    const pricked = of(shot(['growth_shaft'], [straw([5, 0], 'gnoll')]).all, 'harms').filter(h => h.with === 'thorns');
    expect(pricked.length).toBeGreaterThan(2);
  });
});

describe('the feathers of an arrow', () => {
  test('an unheard one strikes twice from far off, and a parting one goes on to two others', () => {
    const hits = (arms: ArmId[], x: number): number => {
      const { all } = shot(arms, [{ ...straw([x, 0], 'gnoll'), fighter: { ...straw([x, 0], 'gnoll').fighter, id: 'gnoll-7' } }], 30);
      return of(all, 'harms').filter(h => h.with === 'arrow').length / of(all, 'shoots').length;
    };
    expect(hits(['owl'], 7)).toBeGreaterThan(hits([], 7) * 1.5);
    expect(hits(['owl'], 3)).toBeCloseTo(hits([], 3), 1);
    const parts = of(shot(['parting'], [straw([4, 0]), straw([5, 2]), straw([5, -2])]).all, 'shoots');
    const two = parts.filter(s => s.from).length;
    expect([two > 0, two % 2]).toEqual([true, 0]);
  });
  test('a seeking one bends to whoever is by its way, and a returning one is in the hand again', () => {
    const foes = [straw([3, 0], 'rat', 1), straw([7, 1.6])], { all } = shot(['seeking', 'bodkin'], foes);
    expect(of(all, 'bends').length).toBeGreaterThan(0);
    const back = shot(['returning'], [straw([5, 0]), straw([3, 0.05], 'gnoll')]).all;
    expect(of(back, 'homes').length).toBeGreaterThan(0);
  });
});

test('there is one of each on an arrow, and what was chosen can be learned again', () => {
  const had: ArmId[] = ['barbed', 'metal', 'fire_shaft'], next = HallArts.lessons(had, 'ranger');
  expect(next).toContain('barbed'); expect(next).toContain('fire_shaft'); expect(next).toContain('owl');
  for (const not of ['broad', 'pitch', 'cold_shaft'] as const) { expect(next).not.toContain(not); }
  expect(HallArts.lessons([], 'ranger').some(id => id.endsWith('_shaft'))).toBe(false);
  for (const id of HallQuiver.all) {
    for (const says of [HallQuiver.arts[id].says, ...HallQuiver.arts[id].again]) {
      expect(says.split(' ').length).toBeLessThanOrEqual(9);
    }
  }
});
