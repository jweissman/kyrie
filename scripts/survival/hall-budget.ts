import { join } from 'node:path';
import { HallClock } from '../../src/survival/hall-clock';

// How long something took, in milliseconds: in the middle of all the times it was done, at nine in ten, and so on.
export interface Spread { middle: number; '9 in 10': number; '99 in 100': number; worst: number }
// What a measure of the hall found: the page's thread in a frame, the card in a frame, and the rules in a tick.
export interface Measured { script: Spread; card: number; rules: Spread }
type Part = keyof typeof HallBudget.line;

// The budget of a frame of the hall (DR-744, OR-14393), at which half of one is kept free; and the most that each
// part may take meanwhile, which is the least that it has taken (hall-budget.json), by the level of the run. What is
// over the line is told; what is over what is held has been made dearer, and the command fails.
export class HallBudget {
  static readonly line = { 'page, middle': 8, 'page, 9 in 10': 12, card: 8, 'rules, 9 in 10': 500 / HallClock.ticks };
  // The spells that there is the most to see of, all at once.
  static readonly spells = ['burning_hands', 'fireball', 'web', 'force_shield', 'ray_of_frost', 'scorching_ray',
    'acid_arrow', 'grease', 'lightning_bolt'];
  // By how much two measures of the same differ, on a machine that has nothing else to do.
  private static readonly slack = 1.12;
  private readonly all = new Map<string, Record<Part, number>>();
  constructor(private readonly kept = join(import.meta.dir, 'hall-budget.json')) {}
  takes(level: number, { script, card, rules }: Measured): void {
    this.all.set(String(level), { 'page, middle': script.middle, 'page, 9 in 10': script['9 in 10'],
      card: Number(card.toFixed(1)), 'rules, 9 in 10': rules['9 in 10'] });
  }
  // All of it by level and part; and what there is to say of what is dearer than it was, if anything is.
  async told(lowers: boolean): Promise<string | undefined> {
    const file = Bun.file(this.kept), held = await file.json() as Record<string, Partial<Record<Part, number>>>;
    const { line } = HallBudget, parts = Object.keys(line) as Part[];
    const rows = [...this.all].flatMap(([level, by]) => parts.map(part =>
      ({ level, part, is: by[part], line: Number(line[part].toFixed(1)), held: held[level]?.[part] ?? Infinity })));
    console.table(rows.map(row => ({ ...row, over: row.is > row.line ? `by ${(row.is - row.line).toFixed(1)}` : '' })));
    if (lowers) {
      for (const { level, part, is, held: was } of rows) { (held[level] ??= {})[part] = Math.min(is, was); }
      await Bun.write(file, `${JSON.stringify(held, null, 2)}\n`);
    }
    const dearer = rows.filter(({ is, held: most }) => is > most * HallBudget.slack);
    return dearer.length ? `Dearer than it was: ${dearer.map(r => `${r.part} at level ${r.level}, ${r.is} ms, held at ${r.held}`)
      .join('; ')}` : undefined;
  }
}
