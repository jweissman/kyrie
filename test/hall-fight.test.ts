import { describe, expect, test } from 'bun:test';
import { CombatProjection } from '../src/combat-projection';
import { Content, type CreatureGenerationContext } from '../src/content';
import { ItemCatalog } from '../src/item-catalog';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallCast } from '../src/survival/hall-cast';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Place, Receipt } from '../src/survival/hall-types';

// A fight in a hall with no page (OR-14202): by even ticks, and the rules' own code.
type Box = readonly [left: number, top: number, right: number, foot: number];
class Hall implements Ground {
  constructor(private readonly walls: readonly Box[] = []) {}
  // Put out of a wall by its nearest side.
  stood([x, y]: Place, round: number): Place {
    for (const [l, t, r, b] of this.walls) {
      const outs: readonly Place[] = [[l - round, y], [r + round, y], [x, t - round], [x, b + round]];
      if (x <= l - round || x >= r + round || y <= t - round || y >= b + round) { continue; }
      return outs.reduce((a, o) => HallSpace.far(o, [x, y]) < HallSpace.far(a, [x, y]) ? o : a);
    }
    return [x, y];
  }
  clear(from: Place, to: Place): boolean {
    const [[x, y], [tx, ty]] = [from, to], along = Array.from({ length: 101 }, (_, i) => i / 100);
    return along.map(n => [x + (tx - x) * n, y + (ty - y) * n] as const)
      .every(([px, py]) => !this.walls.some(([l, t, r, b]) => px > l && px < r && py > t && py < b));
  }
}
const content = new Content('hall');
const body = (id: string, kind: CreatureGenerationContext, at: Place, more: Partial<Body> = {}): Body => {
  const creature = content.createCreature(ItemCatalog.canon, id, kind), side = id === 'you' ? 'fighters' : 'goblins';
  return { at, round: 0.42, pace: 4, ...more, fighter: CombatProjection.fighter(ItemCatalog.canon, creature, side) };
};
const opened = (foes: readonly Body[], ground = new Hall(), key = 'one'): HallFight => {
  const you = body('you', { classId: 'mage', raceId: 'human' }, [0, 0]);
  return new HallFight(key, ground, you, { foes,
    slots: [HallCast.slot('magic_missile', you.fighter.level)] });
};
// The same hand each time: where it has walked to at each tick.
const played = (fight: HallFight, seconds: number, hand: (tick: number) => Place = () => [0, 0]): Receipt[] =>
  Array.from({ length: seconds * HallFight.ticks }, (_, i) => fight.on(hand(i))).flat();
const kinds = (all: readonly Receipt[], kind: Receipt['kind']): Receipt[] => all.filter(r => r.kind === kind);
const circle = (tick: number): Place => [4 * Math.cos(tick / 40) - 4, 4 * Math.sin(tick / 40)];
// One that takes every blow and never falls.
const dummy = (at: Place): Body => {
  const straw = body('straw', { raceId: 'golem' }, at, { pace: 0 });
  return { ...straw, fighter: { ...straw.fighter, hp: 9000, maxHp: 9000 } };
};

describe('a fight in a hall with no page', () => {
  test('a bolt goes off by itself each second at whoever is nearest, and the rules say what it does', () => {
    const fight = opened([dummy([9, 0])]), all = played(fight, 4);
    const loosed = kinds(all, 'looses');
    expect(loosed.map(r => r.tick)).toEqual([1, 31, 61, 91]);
    expect(kinds(all, 'lands')).toHaveLength(4);
    const harm = all.flatMap(r => r.kind === 'rules' && r.event.type === 'damage' ? [r.event] : []);
    expect(harm).toHaveLength(4);
    for (const { amount, damageType } of harm) { expect(amount).toBeWithin(1, 6); expect(damageType).toBe('force'); }
  });
  test('it goes off at nobody who is past its reach, and at the nearer of two', () => {
    const far = opened([dummy([22.5, 0])]);
    expect(played(far, 2)).toEqual([]);
    expect(kinds(played(far, 1, () => [1, 0]), 'looses')).toHaveLength(1);
    const two = opened([dummy([9, 0]), body('rat', { raceId: 'golem' }, [0, 6], { pace: 0 })]);
    expect(kinds(played(two, 1), 'looses')).toMatchObject([{ to: 'rat' }]);
  });
  test('it waits while a wall is between, and is stopped by a wall it was loosed past', () => {
    const wall = new Hall([[4, -3, 5, 3]]), fight = opened([dummy([9, 0])], wall);
    expect(kinds(played(fight, 2), 'looses')).toEqual([]);
    const seen = opened([dummy([9, 6])], wall);
    expect(kinds(played(seen, 1, () => [0, 6]), 'lands')).toHaveLength(1);
    // The foe goes behind it while the bolt is in the air.
    const goes = opened([dummy([9, 6])], wall);
    goes.on([0, 6]);
    goes.foes[0]!.at = [9, 0];
    expect(kinds(played(goes, 1, () => [0, 6]), 'stopped')).toMatchObject([{ by: 'wall' }]);
  });
  test('it waits until whoever it would go off at is seen on the page', () => {
    const fight = opened([dummy([9, 0])]);
    fight.on([0, 0], { sees: [8, 5] });
    expect(kinds(played(fight, 2), 'looses')).toEqual([]);
    expect(kinds(played(fight, 1, () => [1, 0]), 'looses')).toHaveLength(1);
  });
  test('at more than one at once, each bolt goes to another foe, and first to those that none is on its way to', () => {
    const you = body('you', { classId: 'mage', raceId: 'human' }, [0, 0]), at: readonly Place[] = [[9, 0], [0, 10], [-11, 0]];
    const foes = at.map((a, i) => ({ ...dummy(a), fighter: { ...dummy(a).fighter, id: `straw-${i}` } }));
    const fight = new HallFight('one', new Hall(), you, { foes, slots: [{ ...HallCast.slot('magic_missile', 1), many: 2,
      every: 0.2 }] });
    expect(played(fight, 0.3).flatMap(r => r.kind === 'looses' ? [r.to] : [])).toEqual(['straw-0', 'straw-1', 'straw-2',
      'straw-0']);
  });
  // Foes of straw, who stand so far off and do not fall.
  const signed = (places: Place[], many = 7): Receipt[] => {
    const you = HallCast.you([0, 0]), signature = { ...HallCast.spells().signature, many };
    const foes = places.map((at, i) => {
      const one = dummy(at);
      return { ...one, pace: 1e-3, fighter: { ...one.fighter, id: `straw-${i}` } };
    });
    const fight = new HallFight('one', new Hall(), you, { foes, slots: [], signature });
    return Array.from({ length: 30 }, (_, i) => fight.on([0, 0], i ? {} : { signs: [3, 0] })).flat();
  };
  test('the ring of the signature comes to each in their turn, the nearest first, and throws them back', () => {
    const all = signed([[5, 0], [7, 0], [-6, 0], [2, 0], [0, 7]]);
    const met = all.flatMap(r => r.kind === 'passes' ? [[r.on, r.tick] as const] : []);
    expect(met.map(([who]) => who)).toEqual(['straw-3', 'straw-0', 'straw-2', 'straw-1']);
    expect(met.at(-1)![1] - met[0]![1]).toBeGreaterThan(4);
    expect(new Set(all.flatMap(r => r.kind === 'flies' ? [r.who] : [])).size).toBeGreaterThanOrEqual(4);
  });
  test('its missiles go up together, as many as there are foes in reach and no more, and each comes down on one', () => {
    const places: Place[] = [[5, 0], [7, 0], [-6, 0], [0, 7], [0, 20]], all = signed(places);
    const up = kinds(all, 'soars').flatMap(r => r.kind === 'soars' ? r.bolts : []);
    const down = all.flatMap(r => r.kind === 'lands' ? [r] : []);
    expect([up.length, down.length]).toEqual([4, 4]);
    expect(new Set(down.map(r => r.on)).size).toBe(4);
    expect(Math.max(...down.map(r => r.tick)) - Math.min(...down.map(r => r.tick))).toBeLessThan(6);
    expect(kinds(signed(places, 2), 'lands')).toHaveLength(2);
    expect(kinds(signed([[0, 20]]), 'soars')).toEqual([]);
  });
  test('a hundred come on round the walls, and none stands in another or for ever behind a wall', () => {
    const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size }), { doors } = HallRoom;
    const at: Place = [18, 13], fight = new HallFight('one', ground, { ...HallCast.you(at), wards: 1e6 },
      { foes: [], slots: [] });
    for (let i = 0; i < 25 * HallFight.ticks; i++) {
      if (i % 3 === 0 && i < 300) { fight.enters(HallCast.foe(i / 3, doors[i / 3 % doors.length]!)); }
      fight.on(at);
    }
    const rats = fight.foes, near = rats.filter(f => HallSpace.far(f.at, at) < 5);
    expect(rats).toHaveLength(100);
    expect(near.length).toBeGreaterThan(80);
    for (const a of rats) {
      expect(HallSpace.far(ground.stood(a.at, a.round), a.at)).toBeLessThan(0.02);
      for (const b of rats) { if (a !== b) { expect(HallSpace.far(a.at, b.at)).toBeGreaterThan(0.25); } }
    }
  });
  test('a foe comes on, strikes once a second when it is near, and somebody falls', () => {
    const fight = opened([body('ogre', { raceId: 'ogre' }, [4, 0])]), all = played(fight, 60);
    const swings = kinds(all, 'swings').map(r => r.tick), fallen = kinds(all, 'falls');
    expect(swings.length).toBeGreaterThan(0);
    for (const [i, tick] of swings.entries()) { expect(i ? tick - swings[i - 1]! : 30).toBeGreaterThanOrEqual(30); }
    expect(fallen).toHaveLength(1);
    expect(fight.over).toBe(fallen[0]!.kind === 'falls' && fallen[0]!.who === 'you');
  });
  test('a blow of the hand meets whoever is near enough, once a round, and nobody further off', () => {
    const hand = (at: Place): Receipt[] => {
      const fight = new HallFight('one', new Hall(), HallCast.you(at), { foes: [dummy([3, 0])], slots: [] });
      return Array.from({ length: 45 }, () => fight.on(at, { strikes: true })).flat();
    };
    expect(kinds(hand([1.8, 0]), 'swings').map(r => r.tick)).toEqual([1, 31]);
    expect(kinds(hand([0, 0]), 'swings')).toEqual([]);
  });
  test('a shield stops so many blows, and the next is felt', () => {
    const fight = new HallFight('one', new Hall(), { ...HallCast.you([0, 0]), wards: 2 },
      { foes: [HallCast.foe(1, [0.9, 0])], slots: [] });
    const all = played(fight, 2);
    expect(all.flatMap(r => r.kind === 'wards' ? [r.left] : [])).toEqual([1, 0]);
    expect(kinds(all, 'rules')).toEqual([]);
    expect(kinds(played(fight, 5), 'rules').length).toBeGreaterThan(0);
  });
  test('the same key and the same hand make the same fight, and another key another', () => {
    const foes = (): Body[] => [dummy([5, 0]), body('ogre', { raceId: 'ogre' }, [14, 3]),
      body('goblin', { raceId: 'goblin' }, [-9, 2])];
    const fought = (key: string): string =>
      JSON.stringify(played(opened(foes(), new Hall([[3, 3, 4, 8]]), key), 20, circle));
    expect(fought('one')).toBe(fought('one'));
    expect(fought('two')).not.toBe(fought('one'));
  });
  test('a minute with one foe is resolved in under a second', () => {
    const fight = opened([dummy([5, 0])]), from = performance.now();
    played(fight, 60, circle);
    expect(performance.now() - from).toBeLessThan(1000);
  });
});
