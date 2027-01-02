import { describe, expect, test } from 'bun:test';
import { Runs } from 'kyr-cartographer';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallDraws } from '../src/survival/hall-draws';
import { HallFight } from '../src/survival/hall-fight';
import { HallRun } from '../src/survival/hall-run';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Place, Receipt } from '../src/survival/hall-types';
import { HallWaves, type Face } from '../src/survival/hall-waves';
import { HallBreath } from '../web/arenas/hall/hall-breath';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallRoom } from '../web/arenas/hall/hall-room';

// Foes come in waves, each with a face of its own, and with a breath between them (DR-745, OR-14396).
const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
const { ticks } = HallClock, { start } = HallRoom;
const keys = Array.from({ length: 40 }, (_, i) => `run-${i}`);
// A run whose wave has come in, with nobody who can be harmed, as far as its breath.
const breathing = (key = 'one'): { run: HallRun; said: readonly Receipt[] } => {
  const run = new HallRun(key, ground, HallRoom), { fighter } = run.fight.player;
  for (;;) {
    const said = run.on(start, run.offers ? { takes: 0 } : {});
    fighter.hp = fighter.maxHp;
    if (said.some(r => r.kind === 'breath')) { return { run, said }; }
  }
};
const goes = (run: HallRun, seconds: number, at: Place = start): Receipt[] =>
  Array.from({ length: Math.round(seconds * ticks) }, () => [...run.on(at, run.offers ? { takes: 0 } : {})]).flat();

describe('the waves of a run', () => {
  test('no two that follow one another have a face alike, and all are met by the seventh minute', () => {
    for (const key of keys) {
      const waves = new HallWaves(new HallDraws(key)), all = Array.from({ length: 16 }, (_, i) => waves.faces(i + 1));
      for (const [i, faces] of all.slice(1).entries()) { expect(faces.some(f => all[i]!.includes(f))).toBe(false); }
      const first = all.slice(0, 8);
      expect([new Set(first.slice(0, 7).flat()).size, first[7]!.length, first[0], first[3]])
        .toEqual([7, 2, ['swarm'], ['spear']]);
      const begins = first.slice(1).reduce((at, _, i) =>
        at + HallWaves.lasts.most * ticks + HallWaves.breathes(i + 1), 0);
      expect(begins).toBeLessThan(420 * ticks);
    }
    expect(new Set(keys.map(k => String(new HallWaves(new HallDraws(k)).faces(2)))).size).toBe(3);
  });
  test('each comes in by surges for half a minute, and then no more; and one that is mostly down is over', () => {
    const waves = new HallWaves(new HallDraws('one'));
    waves.now = { ...waves.now, faces: ['pack'], from: 0 };
    const came = (second: number, here = 0): number => waves.surges(second * ticks, () => here)
      .reduce((n, { many }) => n + many, 0);
    expect([came(0) > 0, came(6) > 0, came(7), came(6, 99), came(42)]).toEqual([true, true, 0, 0, 0]);
    expect([waves.on(10 * ticks, 40), waves.on(20 * ticks, 2), waves.on(39 * ticks, 20), waves.on(39 * ticks, 10)])
      .toEqual([undefined, undefined, undefined, 'breath']);
    expect([waves.quiet, waves.now.breath!.until - 39 * ticks]).toEqual([true, 20 * ticks]);
    expect([1, 4, 7, 12].map(n => HallWaves.breathes(n) / ticks)).toEqual([20, 11, 8, 8]);
  });
  test('in the breath the rest of them run and strike nobody, all gold comes, and who comes next is told', () => {
    const { run } = breathing(), { fight } = run;
    const were = fight.foes.length, hp = fight.player.fighter.hp = fight.player.fighter.maxHp;
    run.sparks.lays([start[0] + 12, start[1]]);
    const all = goes(run, 7);
    expect([were > 0, fight.foes.length, all.filter(r => r.kind === 'swings' || r.kind === 'smites')])
      .toEqual([true, 0, []]);
    expect([fight.player.fighter.hp >= hp, run.sparks.lying.length]).toEqual([true, 0]);
    const told = all.find(r => r.kind === 'tells')!;
    const rest = goes(run, 20), wave = rest.find(r => r.kind === 'wave')!;
    expect(told.kind === 'tells' && wave.kind === 'wave' && [told.faces, wave.n]).toEqual([
      wave.kind === 'wave' ? wave.faces : [], 2]);
    expect(run.fight.foes.length).toBeGreaterThan(3);
  });
  test('a level that is won in a wave only rings, and what it brings is chosen in the breath after it', () => {
    const run = new HallRun('one', ground, HallRoom), all: Receipt[] = [], { fighter } = run.fight.player;
    while (!all.some(r => r.kind === 'breath')) {
      if (run.level < 5) { Object.assign(run, { got: run.needs, next: 0 }); }
      all.push(...run.on(start, run.offers ? { takes: 0 } : {}));
      fighter.hp = fighter.maxHp;
    }
    const levels = all.flatMap(r => r.kind === 'level' ? [[r.level, !!r.offers]] : []);
    expect(levels.slice(0, 4)).toEqual([[2, true], [3, true], [4, false], [5, false]]);
    const { tick } = run.fight, then = [...all, ...goes(run, 1)];
    expect(then.flatMap(r => r.kind === 'offers' ? [[r.level, r.tick - tick <= 2]] : []).slice(0, 2))
      .toEqual([[4, true], [5, true]]);
  });
  test('whoever stands at a door for a moment in the breath has them come at once, and more gold', () => {
    const { run } = breathing(), door = HallRoom.doors[0]!, by: Place = [door[0], door[1] + 1];
    goes(run, 5);
    const { got, level } = run, all = goes(run, 0.8, by);
    expect(all.map(r => r.kind)).toEqual(expect.arrayContaining(['calls', 'wave']));
    expect(all.filter(r => r.kind === 'leaves').length + run.got - got + (run.level - level) * 20).toBeGreaterThan(5);
    const wave = all.findIndex(r => r.kind === 'wave');
    expect(all.slice(0, wave).some(r => r.kind === 'calls')).toBe(true);
  });
  test('whoever is in a room with no way into it is not left alone for more than some seconds of a wave', () => {
    const arena = HallRoom.arena(), { fine, wide } = arena, step = Runs.laid(arena.step, wide * arena.tall * fine ** 2);
    for (let j = 14 * fine; j < 26 * fine; j++) {
      for (let i = 24 * fine; i < 36 * fine; i++) {
        if (i < 25 * fine || i >= 35 * fine || j < 15 * fine || j >= 25 * fine) { step[j * wide * fine + i] = 1; }
      }
    }
    const shut = HallRoom.told({ ...arena, step: Runs.of(step), spawns: HallRoom.doors.map((at, i) =>
      ({ id: `door-${i}`, at, facing: 0 })) });
    const run = new HallRun('one', HallRoom.ground(shut), shut);
    run.fight.player.wards = 1e6;
    let alone = 0, most = 0;
    for (let i = 0; i < 40 * ticks; i++) {
      const said = run.on(start, { sees: [14, 10], ...run.offers && { takes: 0 } });
      if (said.some(r => r.kind === 'breath')) { break; }
      alone = run.fight.foes.some(f => HallSpace.far(f.at, start) < 6) ? 0 : alone + 1;
      most = Math.max(most, alone);
    }
    expect(most).toBeLessThan(6 * ticks);
  });
  test('the next is named by what is heard, and each by something else', () => {
    const faces = Object.keys(HallWaves.faces) as Face[], east = faces.map(f => HallBreath.heard(f, [9, 1], [0, 0]));
    expect(new Set(east).size).toBe(7);
    expect(HallBreath.heard('pack', [9, 1], [0, 0])).toBe('Wolves are heard to the east');
    expect(HallBreath.heard('pack', [0, -5], [0, 0])).toBe('Wolves are heard to the north');
  });
});

const open: Ground = { stood: at => at, clear: () => true };
const fight = (foes: readonly Body[]): HallFight => new HallFight('one', open, { ...HallCast.you([0, 0]), wards: 1e6 },
  { foes, slots: [] });

describe('those who come together', () => {
  test('of a pack one waits out of reach while the others are on whoever plays, and then comes too', () => {
    const wolves = [1, 2, 3, 4, 5].map(n => HallCast.comes('wolf', n, [7 + n, 0])), one = fight(wolves);
    for (let i = 0; i < 6 * ticks; i++) { one.on([0, 0]); }
    const far = wolves.map(w => HallSpace.far(w.at, [0, 0]));
    expect([far.slice(0, 4).every(f => f < 7), far[4]! > 8]).toEqual([true, true]);
    for (let i = 0; i < 6 * ticks; i++) { one.on([0, 0]); }
    expect(HallSpace.far(wolves[4]!.at, [0, 0])).toBeLessThan(7);
  });
  test('the guard of an adept stands between them and whoever plays, and goes for one who comes near', () => {
    const adept = HallCast.comes('adept', 1, [9, 0]), guard = HallCast.comes('gnoll', 2, [10, 3]);
    const one = fight([adept, guard]);
    for (let i = 0; i < 4 * ticks; i++) { one.on([0, 0]); }
    expect([HallSpace.far(guard.at, adept.at) < 3, guard.at[0] < adept.at[0]]).toEqual([true, true]);
    const near: Place = [adept.at[0] - 4, 0];
    let least = 9;
    for (let i = 0; i < 2 * ticks; i++) { one.on(near); least = Math.min(least, HallSpace.far(guard.at, near)); }
    expect(least).toBeLessThan(2);
  });
});
