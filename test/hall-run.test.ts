import { describe, expect, test } from 'bun:test';
import { HallHand, type Plays } from '../scripts/survival/hall-hand';
import { Pace } from '../src/rules/pace';
import { HallCast } from '../src/survival/hall-cast';
import type { CombatEvent, Fighter } from '../src/model';
import { HallDraws } from '../src/survival/hall-draws';
import { HallNames } from '../src/survival/hall-names';
import { HallRules } from '../src/survival/hall-rules';
import { HallClock } from '../src/survival/hall-clock';
import { HallRun } from '../src/survival/hall-run';
import { HallSelf } from '../src/survival/hall-self';
import { HallSpace } from '../src/survival/hall-space';
import { HallTide } from '../src/survival/hall-tide';
import type { Receipt } from '../src/survival/hall-types';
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
    // Each is let go as soon as it is counted: a hundred that bite for a minute and a half are no part of it.
    const rats = new Set(run.fight.foes.map(f => f.fighter.id));
    for (let i = 1; i < 2700; i += run.offers ? 0 : 1) {
      const were = rats.size;
      run.on(start, run.offers && { takes: 0 });
      for (const { kind, fighter: { id } } of run.fight.foes) { if ((kind ?? 'rat') === 'rat') { rats.add(id); } }
      run.fight.foes = [];
      came[Math.floor(i / 900)] = (came[Math.floor(i / 900)] ?? 0) + rats.size - were;
    }
    const [first, second, third] = came as [number, number, number];
    expect([first > 90, second > first, third > second]).toEqual([true, true, true]);
  });
  test('the first rats are left behind by whoever plays, for a minute and more, and those who come later are quicker (OR-14451)', () => {
    const part = HallCast.rat.pace / HallCast.mage.pace, at = (s: number) => part * HallTide.quickens(s * HallClock.ticks);
    expect([at(0) < 0.75, at(60) < 0.9, at(180) > 1, HallTide.quickens(0)]).toEqual([true, true, true, 1]);
  });
  test('whoever stands has a rat at their heels in five seconds, and is down in a minute', () => {
    const at = HallRoom.start;
    const heels = played('stands', 'one', r => r.fight.foes.some(f => HallSpace.far(f.at, at) < 4));
    expect(heels.run.fight.tick).toBeLessThan(5 * HallClock.ticks);
    expect(played('stands', 'one', () => false).run.fight.tick).toBeLessThan(60 * HallClock.ticks);
  });
  test('dire rats come only after a while, each with five hit points, and are more of them by and by', () => {
    const tide = new HallTide(new HallDraws('one'), ground, HallRoom), part = (second: number): number => {
      let many = 0;
      for (let i = 0; i < 200; i++) {
        if (tide.dire(second * HallClock.ticks)) { many++; }
        tide.place([20, 20], [14, 10], 0.25);
      }
      return many / 200;
    };
    const [soon, then, late] = [part(80), part(180), part(330)];
    expect([soon, then > 0.1, late > then, late < 0.8]).toEqual([0, true, true, true]);
    expect(HallCast.foe(1, [0, 0], true).fighter.hp).toBe(5);
  });
  test('as many missiles go off at once as the books have at a level, one at the first and five at the ninth', () => {
    expect([1, 2, 3, 5, 7, 9, 12].map(l => HallCast.missiles(l))).toEqual([1, 1, 2, 3, 4, 5, 5]);
  });
  test('a spark lies a little aside of where a rat fell, and comes from five squares off and no further', () => {
    const { run, all: before } = played('stands', 'one', r => r.fell === 3);
    const fell = before.flatMap(r => r.kind === 'falls' ? [r.at] : []), 
      left = before.flatMap(r => r.kind === 'leaves' ? [r.at] : []);
    for (const [i, at] of left.entries()) { expect(HallSpace.far(at, fell[i]!)).toBeCloseTo(0.65, 1); }
    const { sparks, fight: { player: { at } } } = run;
    for (const s of sparks.lying) { if (!s.comes) { expect(HallSpace.far(s.at, at)).toBeGreaterThan(5); } }
    const spark = sparks.lying.find(s => !s.comes)!, got = run.got;
    const all = Array.from({ length: 10 }, () => run.on(spark.at)).flat();
    expect(all.some(r => r.kind === 'comes' && r.spark === spark.id)).toBe(true);
    expect(run.got).toBeGreaterThan(got);
  });
  test('at a level a charm is to be had, and then a spell of the books, and all stands still until one is chosen', () => {
    const run = levelled(), { fight, offers } = run, { tick, foes } = fight, were = foes.map(f => f.at);
    expect([run.level, fight.player.fighter.maxHp]).toEqual([2, run.pack.creature.base.maxHp]);
    expect([new Set(offers!.slots!.map(s => s.charm)).size, offers!.spells]).toEqual([3, []]);
    for (let i = 0; i < 60; i++) { expect(run.on([5, 5])).toEqual([]); }
    expect([fight.tick, fight.foes.map(f => f.at)]).toEqual([tick, were]);
    expect(run.on([5, 5], { takes: 99 })).toEqual([]);
    expect(run.on([5, 5], { takes: 0 })).toEqual([{ kind: 'charmed', ...offers!.slots![0]!, tick } as Receipt]);
    const own = run as unknown as { got: number; rises(): void };
    own.got = run.needs;
    own.rises();
    const { spells } = run.offers!;
    expect(spells.length).toBe(3);
    const spell = spells[0]!;
    expect(run.on([5, 5], { takes: 0 })).toEqual([{ kind: 'learns', spell, tick }]);
    expect([run.offers, run.pack.sockets.some(k => k.spell === spell)]).toEqual([undefined, true]);
    expect(run.pack.creature.state.learnedAbilities).toContain(spell);
    run.on([5, 5]);
    expect([fight.tick, [...fight.slots.standing.keys()]]).toEqual([tick + 1, [spell]]);
  });
  test('a level has whoever plays a hundredth of their first pace quicker, and no spell of the second circle before the third', () => {
    const { self, run } = ((): { self: HallSelf; run: HallRun } => {
      const one = levelled();
      return { self: (one as unknown as { self: HallSelf }).self, run: one };
    })();
    const { pace, fighter } = run.fight.player, bare = HallCast.you([0, 0]).fighter;
    expect(pace).toBeCloseTo(HallCast.pace(2, fighter), 9);
    expect([2, 11].map(level => HallCast.pace(level, bare) / Pace.foot)).toEqual([1.01, 1.1]);
    expect(self.lessons).toEqual(['burning_hands', 'force_shield', 'ray_of_frost', 'grease']);
    self.rises();
    expect(self.lessons).toEqual(['burning_hands', 'force_shield', 'flaming_sphere', 'web', 'protection_from_arrows',
      'ray_of_frost', 'scorching_ray', 'acid_arrow', 'grease', 'gust_of_wind', 'shatter']);
    for (const spell of ['burning_hands', 'web', 'force_shield'] as const) { self.rises(); self.learns(spell); }
    // Every slot is full, and so nothing more is offered but what may take the place of the last (HallLessons.late).
    expect(self.lessons).toEqual(['fireball', 'lightning_bolt']);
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
      said.filter(e => e.type === 'status' && e.detail === HallNames.wound).length;
    const single = light.said.filter(e => e.type === 'damage').every(e => e.type === 'damage' && e.amount === 1);
    expect([single, HallRules.bleeds(light.you), told(light)]).toEqual([true, false, 0]);
    expect([HallRules.bleeds(deep.you), told(deep) > 0]).toEqual([true, true]);
  });
  test('who only stands is down in a minute and a half, not in a quarter of one, and the run is then over', () => {
    // One in five has a ward at the first choice that bears a crowd of shooters for longer.
    const runs = Array.from({ length: 6 }, (_, n) => played('stands', `run-${n}`, r => r.fight.tick >= 90 * HallClock.ticks));
    const down = runs.filter(({ run }) => run.over);
    expect(down.length).toBeGreaterThanOrEqual(4);
    // Who only stands still falls, by a blow or of the wound that one left.
    for (const { run, all } of down.slice(0, 2)) {
      expect(run.fight.tick).toBeGreaterThan(15 * HallClock.ticks);
      expect(all.filter(r => r.kind === 'ends')).toMatchObject([{ by: expect.stringMatching(/^(blow|wound)$/),
        who: expect.stringMatching(/^[a-z]+-/) }]);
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
