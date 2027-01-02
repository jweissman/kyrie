import { expect, test } from 'bun:test';
import { HallAnswers } from '../src/survival/hall-answers';
import { HallBands } from '../src/survival/hall-bands';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallLevels } from '../src/survival/hall-levels';
import { HallNames } from '../src/survival/hall-names';
import { HallRun } from '../src/survival/hall-run';
import type { FoeKind, Happening, Place, Receipt } from '../src/survival/hall-types';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallRoom } from '../web/arenas/hall/hall-room';

// Past the books' last level the crowd answers how whoever plays fights, and at the thirtieth the run can be won
// (DR-737, OR-14366).
const harm = (by: string, what: string): Happening =>
  ({ kind: 'harms', who: 'rat-1', by, with: what, harm: 3, had: 3, most: 3, kills: true });
const turned: Happening = { kind: 'turned', who: 'rat-1', from: [0, 0], pane: 0, way: 0, covers: 1, until: 0 };
// The kinds that come for one who does this in every tick of some seconds.
const answer = (does: readonly Happening[], level = 24, { goes = 0, many = 0, here = 0 } = {}): readonly string[] => {
  const answers = new HallAnswers(), you = HallCast.you([0, 0]);
  for (let tick = 1; tick <= 600; tick++) {
    you.at = [tick * goes * you.pace / HallClock.ticks, 0] as Place;
    answers.sees(does.map((d): Receipt => ({ ...d, tick })), you, many);
  }
  return Array.from({ length: 7 * HallClock.ticks }, (_, i) => answers.come(600 + i, level, () => here)).flat()
    .map(a => a.kind);
};
test('whoever leans on fire meets bows, on a shield clubs, on likenesses wolves, and who only stands gnolls', () => {
  const met = [answer([harm(HallNames.you, 'burning')]), answer([turned]), answer([], 24, { many: 2 }),
    answer([harm(HallNames.you, 'magic_missile')], 24, { goes: 1 }), answer([harm(HallNames.you, 'magic_missile')])];
  expect(met.map(all => [...new Set(all)])).toEqual([['archer'], ['ogre'], ['wolf'], ['wolf'], ['gnoll']]);
});
test('nobody comes so before the books\' last level; more do with each after it, while there is room', () => {
  const fire = [harm(HallNames.you, 'fireball')], many = (level: number): number => answer(fire, level).length;
  expect([many(20), many(21) > 0, many(29) > many(21),
    answer(fire, 29, { here: 11 }).length]).toEqual([0, true, true, 1]);
});
test('those who come are the more, and the more seasoned by the books, the further a run has gone', () => {
  const none = (): number => 0, many = (kind: FoeKind, seconds: number): number =>
    HallBands.come(seconds * HallClock.ticks, none).filter(b => b.kind === kind).length;
  expect([many('goblin', 75), many('goblin', 285) > 12, many('zombie', 195), many('zombie', 315)])
    .toEqual([6, true, 22, 22]);
  const hp = (kind: FoeKind, level: number): number =>
    HallCast.comes(kind, 1, [0, 0], HallLevels.foes(level)).fighter.maxHp;
  expect([HallLevels.foes(12), hp('goblin', 24) > hp('goblin', 16), hp('goblin', 16) > hp('goblin', 1),
    hp('ogre', 24) === hp('ogre', 1)]).toEqual([1, true, true, true]);
});
test('of ogres there are two at once at the most, however late it is, and goblins come for those that do not', () => {
  const at = (seconds: number, kind: FoeKind, here: number): number => HallBands.come(seconds * HallClock.ticks,
    k => k === 'ogre' ? here : 0).filter(b => b.kind === kind).length;
  const late = Array.from({ length: 40 }, (_, i) => 45 + 25 * i);
  expect(late.map(s => at(s, 'ogre', 0))).toEqual(late.map(() => 1));
  expect([at(295, 'ogre', 2), at(45, 'goblin', 0), at(295, 'goblin', 2)]).toEqual([0, 0, 12]);
  const guard = answer([turned], 29);
  expect(guard.filter(k => k === 'ogre').length).toBeLessThanOrEqual(HallBands.ogres);
});
test('at the last level a crowd of every kind comes at once, and it is won when none is left', () => {
  const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
  const run = new HallRun('one', ground, HallRoom);
  run.level = HallLevels.last - 1;
  run.got = run.needs;
  run.on(HallRoom.start);
  run.offers = undefined;
  run.on(HallRoom.start);
  const many = run.fight.foes.length, kinds = new Set(run.fight.foes.map(f => f.kind));
  expect([run.level, many > 40, kinds.size >= 5, run.over]).toEqual([HallLevels.last, true, true, false]);
  for (let i = 0; i < 20; i++) { run.on(HallRoom.start); }
  expect(run.fight.foes.length).toBeLessThanOrEqual(many);
  expect(run.fight.foes.filter(f => f.kind === 'ogre')).toHaveLength(HallBands.ogres);
  // Those who had no room come as the others fall.
  for (let i = 0; i < 3; i++) { run.fight.foes = []; expect(run.won).toBe(false); run.on(HallRoom.start); }
  run.fight.foes = [];
  const end = run.on(HallRoom.start).find(r => r.kind === 'ends');
  expect([end, run.won, run.on(HallRoom.start)]).toEqual([{ kind: 'ends', by: 'won', about: 0, tick: run.fight.tick },
    true, []]);
});
const risen = (level: number): HallRun => {
  const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
  const run = new HallRun('one', ground, HallRoom), { fighter } = run.fight.player;
  while (run.level < level) {
    Object.assign(run, { got: run.needs, next: 0 });
    run.on(HallRoom.start, run.offers ? { takes: 0 } : {});
    // Nobody is there to fight meanwhile: it is the levels that are asked about.
    [fighter.hp, run.fight.foes] = [fighter.maxHp, []];
  }
  return run;
};
test('each level past the books\' last offers masteries that one has not, each a limit that is gone', () => {
  const run = risen(21), { offers } = run;
  expect([offers!.spells, [...offers!.masteries!].sort()]).toEqual([[], ['second', 'third', 'twice']]);
  // A second spell in the area's slot is chosen at once, and stands there beside the first.
  const before = run.pack.sockets.filter(s => s.spell).length;
  const [told] = run.on(HallRoom.start, { takes: offers!.masteries!.indexOf('second') });
  expect(told).toMatchObject({ kind: 'masters', mastery: 'second' });
  expect(run.pack.sockets).toHaveLength(5);
  expect(run.offers?.spells.length).toBeGreaterThan(0);
  const spell = run.offers!.spells[0]!;
  run.on(HallRoom.start, { takes: 0 });
  expect([run.pack.sockets.filter(s => s.spell).length - before, run.pack.sockets.some(s => s.spell === spell)])
    .toEqual([1, true]);
});
