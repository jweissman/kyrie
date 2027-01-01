import { describe, expect, test } from 'bun:test';
import { HallHand, type Plays } from '../scripts/survival/hall-hand';
import { HallCards, type Kit } from '../src/survival/hall-cards';
import { HallCast } from '../src/survival/hall-cast';
import type { CombatEvent, Fighter } from '../src/model';
import { HallFight } from '../src/survival/hall-fight';
import { HallRules } from '../src/survival/hall-rules';
import { HallClock } from '../src/survival/hall-clock';
import { HallRun } from '../src/survival/hall-run';
import { HallSpace } from '../src/survival/hall-space';
import type { CardId, Receipt } from '../src/survival/hall-types';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallRoom } from '../web/arenas/hall/hall-room';

// A run with no page, from its beginning to its end (OR-14055).
const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
const begun = (key = 'one'): HallRun => new HallRun(key, ground, HallRoom);
const played = (plays: Plays, key: string, until: (run: HallRun) => boolean): { run: HallRun; all: Receipt[] } => {
  const run = begun(key), hand = new HallHand(plays, run, ground, HallRoom.start), all: Receipt[] = [];
  while (!run.over && !until(run)) {
    const { at, hand: does } = hand.next(() => 0);
    all.push(...run.on(at, does));
  }
  return { run, all };
};
const levelled = (): HallRun => played('keeps', 'two', r => !!r.offers).run;

describe('a run in the hall', () => {
  test('begins with five, each out of sight, and more come in each half minute than in the last', () => {
    const run = begun(), { start } = HallRoom, came: number[] = [];
    run.on(start, { sees: [14, 10] });
    expect(run.fight.foes).toHaveLength(5);
    for (const { at: [x, y] } of run.fight.foes) {
      expect(Math.abs(x - start[0]) > 14 || Math.abs(y - start[1]) > 10).toBe(true);
      expect(HallSpace.far(ground.stood([x, y], HallCast.rat.round), [x, y])).toBeLessThan(0.15);
    }
    run.fight.player.wards = 1e6;
    const rats = new Set(run.fight.foes.map(f => f.fighter.id));
    for (let i = 1; i < 2700; i += run.offers ? 0 : 1) {
      const were = rats.size;
      run.on(start, run.offers && { takes: 0 });
      for (const { kind, fighter: { id } } of run.fight.foes) { if (kind === undefined || kind === 'rat') { rats.add(id); } }
      came[Math.floor(i / 900)] = (came[Math.floor(i / 900)] ?? 0) + rats.size - were;
    }
    expect(came).toEqual([25, 29, 34]);
  });
  test('nothing at the start is as quick as whoever plays, and a rat is half as quick as the books have a human', () => {
    expect(HallCast.rat.pace / HallCast.mage.pace).toBeCloseTo(15 / 30, 1);
  });
  test('a spark lies a little aside of where a rat fell, and comes from two squares off and no further', () => {
    const { run, all: before } = played('stands', 'one', r => r.fell === 3);
    const fell = before.flatMap(r => r.kind === 'falls' ? [r.at] : []), 
      left = before.flatMap(r => r.kind === 'leaves' ? [r.at] : []);
    for (const [i, at] of left.entries()) { expect(HallSpace.far(at, fell[i]!)).toBeCloseTo(0.65, 1); }
    const { sparks, fight: { player: { at } } } = run;
    for (const s of sparks.lying) { if (!s.comes) { expect(HallSpace.far(s.at, at)).toBeGreaterThan(2); } }
    const spark = sparks.lying.find(s => !s.comes)!, got = run.got;
    const all = Array.from({ length: 10 }, () => run.on(spark.at)).flat();
    expect(all.some(r => r.kind === 'comes' && r.spark === spark.id)).toBe(true);
    expect(run.got).toBeGreaterThan(got);
  });
  test('a level has the hit points of the books, and all stands still until one of three cards is taken', () => {
    const run = levelled(), { fight, offers } = run, { tick, foes } = fight, were = foes.map(f => f.at);
    expect([run.level, fight.player.fighter.maxHp]).toEqual([2, HallCast.hp(2)]);
    expect(new Set(offers).size).toBe(3);
    for (let i = 0; i < 60; i++) { expect(run.on([5, 5])).toEqual([]); }
    expect([fight.tick, fight.foes.map(f => f.at)]).toEqual([tick, were]);
    expect(run.on([5, 5], { takes: 3 })).toEqual([]);
    expect(run.on([5, 5], { takes: 1 })).toEqual([{ kind: 'takes', card: offers![1]!, tick }]);
    expect([run.taken, run.offers]).toEqual([[offers![1]!], undefined]);
    run.on([5, 5]);
    expect(fight.tick).toBe(tick + 1);
  });
  test('each level has whoever plays a hundredth of their first pace quicker, and no card does', () => {
    const run = levelled(), { fight: { player }, kit } = run as unknown as { fight: HallFight; kit: Kit };
    expect(player.pace).toBeCloseTo(6.75 * 1.01, 9);
    expect(HallCast.pace(11, player.fighter)).toBeCloseTo(6.75 * 1.1, 9);
    for (const card of Object.keys(HallCards.all) as CardId[]) { HallCards.takes(card, kit); }
    expect(player.pace).toBeCloseTo(6.75 * 1.01, 9);
  });
  test('each card does what it says, and one that has gone as far as it goes is not offered', () => {
    const you = HallCast.you([0, 0]), { signature, slot } = HallCast.spells();
    const { slots } = new HallFight('one', ground, you, { foes: [], slots: [slot] });
    const kit = { missile: slot, signature, you, sparks: { reach: 5 }, slots }, first = signature.many;
    you.fighter.hp = 1;
    for (const card of Object.keys(HallCards.all) as CardId[]) {
      expect(HallCards.open(card, kit, 3)).toBe(true);
      HallCards.takes(card, kit);
    }
    expect([[...slots.standing.keys()], signature.many - first]).toEqual([['hands', 'sphere', 'web'], 2]);
    expect([slot.many, you.wards, kit.sparks.reach, you.fighter.hp]).toEqual([3, 3, 7, you.fighter.maxHp]);
    for (const id of ['hands', 'sphere', 'web', 'whole'] as const) { expect(HallCards.open(id, kit, 9)).toBe(false); }
    for (const id of ['reach', 'fan'] as const) {
      for (let i = 0; i < 12 && HallCards.open(id, kit, 3); i++) { HallCards.takes(id, kit); }
      expect(HallCards.open(id, kit, 3), id).toBe(false);
    }
  });
  test('a common rat does a single point and leaves no wound, and what bites harder may', () => {
    const bitten = (more?: { damage: string; damageBonus: number }): { you: Fighter; said: CombatEvent[] } => {
      const you = HallCast.you([0, 0]).fighter, rat = HallCast.foe(1, [0, 0]).fighter;
      Object.assign(you, { hp: 900, maxHp: 900 });
      const bite = { ...rat.equipment!.weapon!, ...more };
      Object.assign(rat.equipment!, { weapon: bite, routine: [bite] });
      const rules = new HallRules('one', [you, rat]);
      for (let i = 0; i < 200; i++) { rules.does(rat, 'melee', 'you', i); }
      return { you, said: rules.taken() };
    };
    const light = bitten(), deep = bitten({ damage: '1d4', damageBonus: 2 }), told = ({ said }: { said: CombatEvent[] }): number =>
      said.filter(e => e.type === 'status' && e.detail === HallRules.wound).length;
    const single = light.said.filter(e => e.type === 'damage').every(e => e.type === 'damage' && e.amount === 1);
    expect([single, HallRules.bleeds(light.you), told(light)]).toEqual([true, false, 0]);
    expect([HallRules.bleeds(deep.you), told(deep) > 0]).toEqual([true, true]);
  });
  test('most who stand are dead inside a minute and a half and none at once; none is made whole, and the run is then over', () => {
    const all = Array.from({ length: 12 }, (_, i) => played('stands', `run-${i}`, () => false));
    const long = all.map(({ run }) => run.fight.tick / HallClock.ticks);
    expect(long.filter(s => s < 90).length).toBeGreaterThan(6);
    expect(long.filter(s => s < 20)).toEqual([]);
    for (const { run, all: receipts } of all) {
      expect(receipts.filter(r => r.kind === 'ends')).toMatchObject([{ by: 'blow', who: expect.stringMatching(/^(rat|slinger|ogre)-/) }]);
      expect(run.standing).toMatchObject({ hp: 0, tick: run.fight.tick });
      expect(run.on([1, 1])).toEqual([]);
    }
  });
  test('the same key and the same hand make the same run, and another key another', () => {
    const told = (key: string): string => JSON.stringify(played('keeps', key, r => r.fight.tick >= 900).all);
    expect(told('a')).toBe(told('a'));
    expect(told('b')).not.toBe(told('a'));
  });
});
