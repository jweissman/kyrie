import { Openings, type Opening } from './openings';
import type { Part } from './stage-ledger';

export type Way = typeof Openings.ways[number];
export type Runs = Record<string, Record<Way, Opening>[]>;
// The openings' runs as tables (Openings): for each seed, each part of each opening, the median and the spread between
// runs; and below it, of what was asked for the fresh country, what is asked for again in a second room and after the
// process begins again, and the largest part of each.
export class OpeningsTable {
  // Less than this of a part, in ms, is not said to recur.
  static readonly least = 25;
  static at(xs: readonly number[]): { low: number; mid: number; high: number } {
    const s = [...xs].sort((a, b) => a - b);
    return { low: s[0]!, mid: s[s.length >> 1]!, high: s.at(-1)! };
  }
  static spread(xs: readonly number[], places = 0): string {
    const { low, mid, high } = this.at(xs);
    return `${mid.toFixed(places)} (${low.toFixed(places)}–${high.toFixed(places)})`;
  }
  private static sum(o: Opening, part: Part): number { return part.stages.reduce((n, s) => n + (o.stages[s] ?? 0), 0); }
  // The parts' medians in one way of opening, the largest first, those too small to say left out.
  private static ranked(parts: readonly Part[], runs: Runs[string], way: Way): [Part, string][] {
    return parts.map((p): [Part, number] => [p, this.at(runs.map(r => this.sum(r[way], p))).mid])
      .filter(([, ms]) => ms >= this.least).sort((a, b) => b[1] - a[1]).map(([p, ms]) => [p, `${p.name} ${ms.toFixed(0)}`]);
  }
  private static listed(parts: readonly Part[], runs: Runs[string], way: Way): string {
    return this.ranked(parts, runs, way).map(([, said]) => said).join(', ') || 'nothing';
  }
  // The largest part of a way of opening, and what is in it.
  private static largest(runs: Runs[string], way: Way): string {
    const [most] = this.ranked(this.parts, runs, way);
    if (!most) { return `${way}, nothing`; }
    const [{ stages }, said] = most, within = stages.map(s => ({ name: s, stages: [s] }));
    return `${way}, ${said}${stages.length > 1 ? ` (${this.listed(within, runs, way)})` : ''}`;
  }
  static readonly parts: readonly Part[] = [...Openings.parts, { name: 'unmarked', stages: ['unmarked'] }];
  static seed(seed: string, runs: Runs[string]): string[] {
    const { ways } = Openings, load = this.spread(runs.flatMap(r => ways.map(w => r[w].load)), 1);
    return [`### ${seed}, ${runs.length} runs, load ${load}`, '', this.row('ms, median (low–high)', [...ways]),
      `|---|${ways.map(() => '---:|').join('')}`,
      ...this.parts.map(p => this.row(p.name, ways.map(w => this.spread(runs.map(r => this.sum(r[w], p)))))),
      this.row('**whole**', ways.map(w => this.spread(runs.map(r => r[w].whole)))),
      this.row('heap kept, MB', ways.map(w => this.spread(runs.map(r => r[w].heap)))), '',
      `- From the start to the first act answered, pressed at once: ${
        this.spread(runs.map(r => r.page.whole + r.pressed.whole))}.`,
      `- In the second room again: ${this.listed(this.parts, runs, 'second')}.`,
      `- After the process begins again: ${this.listed(this.parts, runs, 'again')}.`,
      `- Largest: ${ways.map(w => this.largest(runs, w)).join('; ')}.`, ''];
  }
  private static row(name: string, cells: readonly string[]): string { return `| ${name} | ${cells.join(' | ')} |`; }
}
