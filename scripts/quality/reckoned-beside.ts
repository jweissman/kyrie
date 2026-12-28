import { SteadyReckoning } from './steady-reckoning';

// A walk's turns set over the fixed reckoning read close beside each of them, in the same process (OR-12855). The gate
// had judged a turn in plain milliseconds, and so by the runner it happened to get: one branch read 116 ms a turn on
// one night of 27 December and 97 on the next (52188129832, 52190818337), and one tree here 146 to 183 over six walks
// and 310 to 329 over three crowded on two cores. Set over the reckoning read once as the job ends, as the start is,
// they spread as far or further (3.9 to 5.2, and 4.6 to 7.2): a runner shares its machine, and what slowed the walk had
// gone by then, or had not yet come. So one run of the reckoning is timed before the first turn and after each,
// outside every turn, and a turn is set over the runs beside it: two before it and two after (4.5 to 5.4).
//
// Each reading is times the reckoning, and no unit of a player's time: the milliseconds, and the budgets they are owed
// (BRIEF.md §4), are said beside them and are still unmet (QualityBands.owed, DR-286).
interface Walked { ms: number; act?: { n: number; ms: number }; legs: number[] }
interface Reading { value: number | null; note: string }
export type Steady = 'turnSteady' | 'stillSteady' | 'still95Steady' | 'decisionSteady' | 'decision95Steady' | 'legSteady'
  | 'leg95Steady';
export class ReckonedBeside {
  // How many runs stand beside a turn on either side: four in all, so that one run a collection fell in moves nothing.
  static readonly near = 2;
  private constructor(readonly runs: number[]) {}
  // Begun with the reckoning warm and one run read, before the first turn.
  static begin(): ReckonedBeside {
    for (let i = 0; i < SteadyReckoning.runs; i++) { SteadyReckoning.worked(); }
    return new ReckonedBeside([SteadyReckoning.timed()]);
  }
  static of(runs: number[]): ReckonedBeside { return new ReckonedBeside(runs); }
  // One run more, after a turn.
  take(): void { this.runs.push(SteadyReckoning.timed()); }
  // The reckoning beside the walk's nth turn (from none), in milliseconds.
  at(turn: number): number {
    const { near } = ReckonedBeside;
    return ReckonedBeside.middle(this.runs.slice(Math.max(0, turn + 1 - near), turn + 1 + near));
  }
  // The walk's measures over it: each turn, act and leg over the runs beside its own turn, and then the median or p95.
  read(turns: Walked[]): Record<Steady, Reading> {
    const each = turns.map((t, i) => ({ ...t, by: this.at(i) })), still = each.filter(t => !t.legs.length);
    const turned = each.map(t => t.ms / t.by), stood = still.map(t => t.ms / t.by);
    const acts = still.filter(t => t.act?.n === 1).map(t => t.act!.ms / t.by);
    const legs = each.flatMap(t => t.legs.map(ms => ms / t.by));
    return { turnSteady: this.over('turns', turned, 0.5), stillSteady: this.over('turns', stood, 0.5),
      still95Steady: this.over('turns', stood, 0.95), decisionSteady: this.over('acts', acts, 0.5),
      decision95Steady: this.over('acts', acts, 0.95), legSteady: this.over('legs', legs, 0.5),
      leg95Steady: this.over('legs', legs, 0.95) };
  }
  // None read is no reading, and does not hold (QualityBands.holds).
  private over(what: string, xs: number[], q: number): Reading {
    const value = xs.length ? Math.round(ReckonedBeside.quantile(xs, q) * 100) / 100 : null;
    return { value, note: `over ${xs.length} ${what}; the reckoning ${ReckonedBeside.middle(this.runs).toFixed(1)} ms in `
      + `the middle of ${this.runs.length} runs, nine in ten of them ${[0.05, 0.95].map(x =>
        ReckonedBeside.quantile(this.runs, x).toFixed(1)).join(' to ')}` };
  }
  private static quantile(xs: number[], q: number): number {
    return [...xs].sort((a, b) => a - b)[Math.floor(q * (xs.length - 1))]!;
  }
  private static middle(xs: number[]): number {
    const sorted = [...xs].sort((a, b) => a - b), n = sorted.length;
    return (sorted[Math.floor((n - 1) / 2)]! + sorted[Math.floor(n / 2)]!) / 2;
  }
}
