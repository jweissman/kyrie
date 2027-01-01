import '../../src/boot/preload';
import { HallDraws } from '../../src/survival/hall-draws';
import { HallClock } from '../../src/survival/hall-clock';
import { HallNames } from '../../src/survival/hall-names';
import { HallRun } from '../../src/survival/hall-run';
import type { CardId, SpellId } from '../../src/survival/hall-types';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { HallRoom, type Floor } from '../../web/arenas/hall/hall-room';
import { ArenaBook } from '../arenas/arena-book';
import { HallHand, type Plays } from './hall-hand';

// So many runs of the survival game with no page, by a simple hand (OR-14055): how long each lasts, how many fall, what
// level is come to and what each card was worth. bun scripts/survival/hall-runs.ts <stands|circles|keeps> [runs] [from]
// [kind of arena] [spell]. spell: hands, sphere or web, to begin with that and to take no other; none, to take none.
interface Ended { seconds: number; fell: number; level: number; most: number; hundred?: number;
  taken: readonly CardId[]; by?: string; hurts: Readonly<Record<string, number>>; kinds: Readonly<Record<string, number>> }
export class HallRuns {
  // A run is stopped here, by the clock of the hall, and is counted as one that was not lost.
  static longest = 15 * 60;
  private static room: Floor = HallRoom.room();
  private static ground = HallRoom.ground(HallRuns.room);
  // The hall they are played in, an arena by its kind: the plain one, where none is told.
  static in(kind?: string): void {
    this.room = kind ? HallRoom.told(ArenaSheets.sheet(ArenaBook.all.laid(kind, 'one'))) : HallRoom.room();
    this.ground = HallRoom.ground(this.room);
  }
  private static readonly spells: readonly SpellId[] = ['hands', 'sphere', 'web'];
  static played(key: string, plays: Plays, spell?: string): Ended {
    const { room, ground } = this, run = new HallRun(key, ground, room);
    const hand = new HallHand(plays, run, ground, room.start);
    if (room.indoors) { hand.home = room.start; }
    if (spell) { hand.leaves = this.spells; }
    for (const one of this.spells) { if (one === spell) { run.fight.slots.takes(one); } }
    const draws = new HallDraws(`${key}:hand`);
    const hurts: Record<string, number> = {}, kinds: Record<string, number> = {};
    let most = 0, hundred: number | undefined, by: string | undefined;
    while (!run.over && run.fight.tick < this.longest * HallClock.ticks) {
      const { at, hand: does } = hand.next(() => draws.of('takes', run.level));
      for (const r of run.on(at, does)) {
        if (r.kind === 'ends') { by = r.who; }
        if (r.kind === 'falls') { const k = r.who.split('-')[0]!; kinds[k] = (kinds[k] ?? 0) + 1; }
        if (r.kind !== 'rules' || r.event.type !== 'damage' || r.event.target !== HallNames.you) { continue; }
        const of = (r.event.actor ?? '').split('-')[0]!;
        hurts[of] = (hurts[of] ?? 0) + r.event.amount;
      }
      most = Math.max(most, run.fight.foes.length);
      if (most >= 100) { hundred ??= run.fight.tick / HallClock.ticks; }
    }
    return { seconds: run.fight.tick / HallClock.ticks, fell: run.fell, level: run.level, most, hundred,
      taken: run.taken, by, hurts, kinds };
  }
  private static part(of: readonly number[], part: number): number {
    return [...of].sort((a, b) => a - b)[Math.min(of.length - 1, Math.floor(of.length * part))]!;
  }
  static start([plays = 'keeps', runs = '100', from = '0', kind, spell]: readonly string[]): void {
    this.in(kind);
    const all: Ended[] = [], began = performance.now();
    for (let i = 0; i < Number(runs); i++) { all.push(this.played(`run-${Number(from) + i}`, plays as Plays, spell)); }
    for (const what of ['seconds', 'fell', 'level', 'most'] as const) {
      const of = all.map(r => r[what]);
      console.log(plays, what, [0.1, 0.25, 0.5, 0.75, 0.9].map(p => this.part(of, p).toFixed(0)).join(' '));
    }
    console.log('never lost', all.filter(r => r.seconds >= this.longest).length, 'of', all.length,
      'ms a run', ((performance.now() - began) / all.length).toFixed(0));
    console.log(JSON.stringify(all));
  }
}
if (import.meta.main) { HallRuns.start(process.argv.slice(2)); }
