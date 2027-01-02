import { join } from 'node:path';
import { HallClock } from '../../src/survival/hall-clock';

// How long something took, in milliseconds: in the middle of all the times it was done, at nine in ten, and so on.
export interface Spread { middle: number; '9 in 10': number; '99 in 100': number; worst: number }
// What a measure of the hall found: the page's thread in a frame, the card in a frame, and the rules in a tick; and
// the time between each frame shown and the next.
export interface Measured { script: Spread; card: number; rules: Spread; gaps: readonly number[] }
type Part = keyof typeof HallBudget.line;

// The budget of a frame of the hall (DR-744, OR-14393), at which half of one is kept free; and the most that each
// part may take meanwhile, which is the least that it has taken (hall-budget.json), by the level of the run. Three
// things are judged, and none stands for another: whether a part is dearer than it was, at which the command fails,
// as it does where nothing was ever held to judge by; whether it is within the line, which is told, met or not; and
// how many frames in a hundred come late, which is what a hand feels (OR-14344) and no middle shows.
export class HallBudget {
  static readonly line = { 'page, middle': 8, 'page, 9 in 10': 12, card: 8, 'rules, 9 in 10': 500 / HallClock.ticks,
    'late, in 100': 1 };
  // The spells that there is the most to see of, all at once.
  static readonly spells = ['burning_hands', 'fireball', 'web', 'force_shield', 'ray_of_frost', 'scorching_ray',
    'acid_arrow', 'grease', 'lightning_bolt'];
  // By how much two measures of the same differ, on a machine that has nothing else to do.
  private static readonly slack = 1.12;
  // And of the late frames by how many, since there may be none at all.
  private static readonly few = 1;
  // A frame is late that missed its turn on a screen of sixty a second: half a turn over is no longer chance.
  private static readonly late = 1.5 * 1000 / 60;
  private readonly all = new Map<string, Record<Part, number>>();
  constructor(private readonly kept = join(import.meta.dir, 'hall-budget.json')) {}
  takes(level: number, { script, card, rules, gaps }: Measured): void {
    const late = gaps.filter(ms => ms > HallBudget.late).length / Math.max(1, gaps.length) * 100;
    this.all.set(String(level), { 'page, middle': script.middle, 'page, 9 in 10': script['9 in 10'],
      card: Number(card.toFixed(1)), 'rules, 9 in 10': rules['9 in 10'],
      'late, in 100': Number(late.toFixed(1)) });
  }
  // All of it by level and part, with what is over the line; and what there is to say, if anything, of what is dearer
  // than it was or has nothing to be judged by.
  async told(lowers: boolean): Promise<string | undefined> {
    const file = Bun.file(this.kept), held = await file.json() as Record<string, Partial<Record<Part, number>>>;
    const { line } = HallBudget, parts = Object.keys(line) as Part[];
    const rows = [...this.all].flatMap(([level, by]) => parts.map(part =>
      ({ level, part, is: by[part], line: Number(line[part].toFixed(1)), held: held[level]?.[part] })));
    const over = rows.filter(row => row.is > row.line);
    console.table(rows.map(row => ({ ...row, over: row.is > row.line ? `by ${(row.is - row.line).toFixed(1)}` : '' })));
    console.log(over.length ? `The budget is not met: ${over.length} of ${rows.length} are over their line.` : 'The budget is met.');
    if (lowers) {
      for (const { level, part, is, held: was } of rows) { (held[level] ??= {})[part] = Math.min(is, was ?? is); }
      await Bun.write(file, `${JSON.stringify(held, null, 2)}\n`);
      return undefined;
    }
    const wrong = rows.flatMap(({ level, part, is, held: most }) => most === undefined ? [`${part} at level ${level} was never held`]
      : is > HallBudget.most(part, most) ? [`${part} at level ${level} is dearer: ${is}, held at ${most}`] : []);
    return wrong.length ? `${wrong.join('; ')}.` : undefined;
  }
  private static most(part: Part, held: number): number {
    return part === 'late, in 100' ? held + this.few : held * this.slack;
  }
}
