import { HallRuns } from './hall-runs';
import { HallHand, type Plays } from './hall-hand';
import { HallCast } from '../../src/survival/hall-cast';
import { HallClock } from '../../src/survival/hall-clock';
import { HallDraws } from '../../src/survival/hall-draws';
import { HallRun } from '../../src/survival/hall-run';
import { HallSpace } from '../../src/survival/hall-space';
import type { Body, FoeKind, Place } from '../../src/survival/hall-types';
// Whether whoever plays walks otherwise for a foe within ten seconds of meeting it: the same run to the tick at which
// it is first seen near, and then with it, without it, and with a rat in its place. Never landed.
type How = 'as it is' | 'without' | 'a rat for it' | 'a rat less';
const median = (a: number[]): string => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1]! : NaN).toFixed(1);
export class Walks {
  static one(key: string, plays: Plays, met?: { tick: number; who: string; how: How }, kind?: FoeKind): { walk: Place[]; met?: { tick: number; who: string } } {
    const { room, ground } = HallRuns as unknown as { room: never; ground: never }, r = room as { start: Place; indoors?: true };
    const run = new HallRun(key, ground, room), hand = new HallHand(plays, run, ground, r.start);
    if (r.indoors) { hand.home = r.start; }
    const draws = new HallDraws(`${key}:hand`), walk: Place[] = [];
    const end = met ? met.tick + 10 * HallClock.ticks : 240 * HallClock.ticks;
    while (!run.over && run.fight.tick < end) {
      const { at, hand: does } = hand.next(() => draws.of('takes', run.level));
      run.on(at, does);
      if (met && run.fight.tick >= met.tick) { walk.push(at); }
      if (met?.tick === run.fight.tick) { this.changes(run, met.who, met.how); }
      if (!met) {
        const one = run.fight.foes.find(f => f.kind === kind && HallSpace.far(f.at, at) < 10 && (ground as { clear(a: Place, b: Place): boolean }).clear(f.at, at));
        if (one) { return { walk, met: { tick: run.fight.tick, who: one.fighter.id } }; }
      }
    }
    return { walk };
  }
  static changes(run: HallRun, who: string, how: How): void {
    const { fight } = run, foe = fight.foes.find(f => f.fighter.id === who);
    if (!foe || how === 'as it is') { return; }
    const rats = fight.foes.filter(f => !f.kind || f.kind === 'rat');
    const gone: Body | undefined = how === 'a rat less' ? rats.sort((a, b) => HallSpace.far(a.at, fight.player.at) - HallSpace.far(b.at, fight.player.at))[0] : foe;
    fight.foes = fight.foes.filter(f => f !== gone);
    if (how === 'a rat for it') { fight.enters(HallCast.foe(90_000, foe.at)); }
  }
  static apart(a: readonly Place[], b: readonly Place[]): number {
    const n = Math.min(a.length, b.length); let all = 0;
    for (let i = 0; i < n; i++) { all += HallSpace.far(a[i]!, b[i]!); }
    return n ? all / n : 0;
  }
  static of(hall: string, plays: Plays, kind: FoeKind, runs: number): void {
    HallRuns.in(hall);
    const out: Record<string, number[]> = { without: [], 'a rat for it': [], 'a rat less': [] }; let met = 0;
    for (let i = 0; i < runs; i++) {
      const key = `walk-${i}`, first = this.one(key, plays, undefined, kind).met;
      if (!first) { continue; }
      met++;
      const as = this.one(key, plays, { ...first, how: 'as it is' }).walk;
      for (const how of Object.keys(out)) { out[how]!.push(this.apart(as, this.one(key, plays, { ...first, how: how as How }).walk)); }
    }
    console.log('WALKS', hall, plays, kind, 'met', met, 'of', runs, '| mean squares apart over ten seconds, median:', Object.entries(out).map(([h, a]) => `${h} ${median(a)} (over 2: ${a.filter(x => x > 2).length})`).join('; '));
  }
}
