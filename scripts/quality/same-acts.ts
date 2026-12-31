import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner, type Offered } from '../../src/cli/runner';
import { SteadyReckoning } from './steady-reckoning';
import type { Reading } from './walk-timings';

export type Same = 'sameWait' | 'sameAimed' | 'sameWalk';
interface Said { error?: string; offer?: unknown }
// The same few acts in the same place every night, whatever the golden walk has become (OR-13589). The gate had timed
// the turns of a walk, and the walk changes as the world does: it said that a turn was a tenth quicker over a revision
// in which one act in one place had grown a third to a half slower (retro-2026-12-29.md), and nobody was told.
//   sameWait:   a while waited where a life of s0 begins, no aim yet its own
//   sameAimed:  the same on the green, its first aim followed
//   sameWalk:   a step taken between the green and the next place, and back
// Each the quickest quarter of its acts, warm, over the quickest quarter of the fixed reckoning's runs between them
// (SteadyReckoning), so that a night's runner is set aside, and what else it was doing: a median moved by a tenth or
// two from one run to the next of one tree. The milliseconds are in the note. began: what the same acts read at the
// revision's first commit (e60e5d0bfa, 20 December), by this file in that tree: the middle of fifteen runs on three of
// CI's runners, in turn with the tree of 29 December, which read 1.81, 1.74 and 2.22. A baseline is taken again as a
// night is taken in, and so can creep; this never is, and the note says how far from it the acts now stand.
export class SameActs {
  static readonly labels: Record<Same, string> = { sameWait: 'waits, no aim', sameAimed: 'waits, an aim followed',
    sameWalk: 'steps' };
  static readonly warm = 20;
  static readonly each = 20;
  static readonly began: Readonly<Record<Same, number>> = { sameWait: 1.38, sameAimed: 1.58, sameWalk: 2.19 };
  private readonly ms: Record<Same, { ms: number; by: number }[]> = { sameWait: [], sameAimed: [], sameWalk: [] };
  private said: Said;
  private constructor(private readonly runner: Runner) { this.said = this.runner.said('look') as Said; }
  // In a process of its own, as the readings it stands beside were (began): after the gate's walk the engine is warm,
  // and the same acts read a tenth to a quarter less.
  static spawned(): Record<Same, Reading> {
    const r = Bun.spawnSync(['bun', import.meta.path], { stderr: 'inherit' });
    if (r.exitCode) { throw new Error(`SameActs failed (${r.exitCode})`); }
    return JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as Record<Same, Reading>;
  }
  static async played(): Promise<Record<Same, Reading>> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
    for (let i = 0; i < SteadyReckoning.runs; i++) { SteadyReckoning.worked(); }
    const same = new SameActs(new Runner(journey.session));
    await same.waited(this.warm);
    await same.waited(this.each, 'sameWait');
    await same.stepped();
    await same.waited(this.each, 'sameAimed');
    for (let i = 0; i < this.each; i++) { await same.stepped('sameWalk'); }
    return same.read();
  }
  private async waited(times: number, as?: Same): Promise<void> {
    for (let i = 0; i < times; i++) { await this.act('company/0:Wait a while', as); }
  }
  // By the first way on foot the page offers: from the road in to the green, and between the two after.
  private async stepped(as?: Same): Promise<void> {
    const go = SameActs.rows(this.said.offer).find(x => x.does?.startsWith('go('));
    if (!go) { throw new Error('SameActs: no way on foot is offered'); }
    await this.act(go.id, as);
  }
  private async act(act: string, as?: Same): Promise<void> {
    const t = performance.now();
    this.said = await this.runner.ask(JSON.stringify({ act })) as Said;
    const ms = performance.now() - t;
    if (this.said.error) { throw new Error(`SameActs: ${act}: ${this.said.error}`); }
    if (as) { this.ms[as].push({ ms, by: SteadyReckoning.timed() }); }
  }
  private static rows(offer: unknown): Offered[] {
    if (!offer || typeof offer !== 'object') { return []; }
    return Object.values(offer).flat().flatMap((x: unknown) => x && typeof x === 'object' && 'id' in x
      ? [x as Offered, ...this.rows({ opens: (x as Offered).opens })] : this.rows(x));
  }
  private read(): Record<Same, Reading> {
    return Object.fromEntries((Object.keys(this.ms) as Same[])
      .map(m => [m, SameActs.reading(m, this.ms[m])])) as Record<Same, Reading>;
  }
  // Some acts, each with the reckoning read beside it, as the gate holds them and as a person is told of them.
  static reading(m: Same, xs: readonly { ms: number; by: number }[]): Reading {
    const ms = this.quick(xs.map(x => x.ms)), value = Math.round(100 * ms / this.quick(xs.map(x => x.by))) / 100;
    const since = Math.round(100 * (value / this.began[m] - 1));
    return { value, note: `${Math.round(ms)} ms, the quickest quarter of ${xs.length} ${this.labels[m]}; `
      + `${Math.abs(since)}% ${since > 0 ? 'slower' : 'quicker'} than on 20 December` };
  }
  private static quick(xs: number[]): number { return [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 4)]!; }
}

if (import.meta.main) { console.log(JSON.stringify(await SameActs.played())); }
