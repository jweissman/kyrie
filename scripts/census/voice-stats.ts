// The sums of the voice census (scripts/census/voices.ts), over speakers each cut in two halves (their lines dealt
// alternately, so both halves come from the whole of their talk):
// - profiles: each half's measures (VoiceFeatures), z-scored over every half of the corpus;
// - attribution: a half is given to the speaker of its pool whose other half it is nearest by cosine; right where
//   that is the same speaker. The pool is the speaker's module (the people one adventure sets side by side), or,
//   as a control, the speaker with as many strangers drawn from other modules;
// - spread: for each measure, the variance of the speakers' means against the variance two halves of one speaker
//   would give by chance alone (1 is no voice at all in that measure), and the correlation of the halves;
// - manners: a one-way analysis of variance of each measure over the manners, with the share of variance the
//   manner explains and the share of shuffles of the manners that do as well (a permutation p).
import { VoiceFeatures } from './voice-features';
import type { Speaker } from './voice-lines';

export interface Halved { speaker: Speaker; a: number[]; b: number[]; za: number[]; zb: number[] }
export interface Attribution { trials: number; right: number; accuracy: number; chance: number }
// mean: the measure over all speakers; none: the share of speakers in whom it is nought.
export interface Spread { feature: string; mean: number; none: number; ratio: number; halves: number;
  ratioWithin: number; halvesWithin: number }
export interface MannerRow { manner: string; module: string; values: number[] }
export interface MannerTest { feature: string; f: number; eta: number; p: number; pModule: number;
  means: Record<string, number> }

export class VoiceStats {
  static readonly style = VoiceFeatures.style.map((_, i) => i);
  static readonly words = VoiceFeatures.functionWords.map((_, i) => VoiceFeatures.style.length + i);
  static readonly all = [...this.style, ...this.words];

  static mean(values: number[]): number { return values.reduce((x, y) => x + y, 0) / Math.max(1, values.length); }
  static squares(values: number[], about = this.mean(values)): number {
    return values.reduce((n, v) => n + (v - about) ** 2, 0);
  }

  static variance(values: number[]): number { return this.squares(values) / Math.max(1, values.length - 1); }

  static correlation(x: number[], y: number[]): number {
    const mx = this.mean(x), my = this.mean(y);
    const cov = x.reduce((n, v, i) => n + (v - mx) * (y[i]! - my), 0);
    const size = Math.sqrt(this.squares(x) * this.squares(y));
    return size ? cov / size : 0;
  }

  static byModule(halved: Halved[]): Map<string, Halved[]> {
    const modules = new Map<string, Halved[]>();
    for (const h of halved) { modules.set(h.speaker.module, [...modules.get(h.speaker.module) ?? [], h]); }
    return modules;
  }

  // A speaker's sentences in two halves: their lines dealt in turn, or their sentences where the lines are few.
  static halves(speaker: Speaker): [string[], string[]] {
    const lines = speaker.lines.map(l => l.sentences);
    const units = lines.length >= 4 ? lines : lines.flat().map(s => [s]);
    return [units.filter((_, i) => i % 2 === 0).flat(), units.filter((_, i) => i % 2 === 1).flat()];
  }

  static halved(speakers: Speaker[]): Halved[] {
    const raw = speakers.map(speaker => {
      const [first, second] = this.halves(speaker);
      return { speaker, a: VoiceFeatures.of(first), b: VoiceFeatures.of(second) };
    });
    const columns = VoiceFeatures.names.map((_, i) => raw.flatMap(r => [r.a[i]!, r.b[i]!]));
    const means = columns.map(c => this.mean(c)), sds = columns.map(c => Math.sqrt(this.variance(c)) || 1);
    return raw.map(r => ({ ...r, za: r.a.map((x, i) => (x - means[i]!) / sds[i]!),
      zb: r.b.map((x, i) => (x - means[i]!) / sds[i]!) }));
  }

  static cosine(x: number[], y: number[], dims: number[]): number {
    let dot = 0, nx = 0, ny = 0;
    for (const i of dims) { dot += x[i]! * y[i]!; nx += x[i]! ** 2; ny += y[i]! ** 2; }
    return nx && ny ? dot / Math.sqrt(nx * ny) : 0;
  }

  // The speaker of a pool whose half (on that side) a probe is nearest.
  private static nearest(probe: number[], pool: Halved[], side: 'za' | 'zb', dims: number[]): Halved {
    return pool.reduce((best, other) =>
      this.cosine(probe, other[side], dims) > this.cosine(probe, best[side], dims) ? other : best);
  }

  // Whether each half of a speaker is nearest its own other half among the pool's.
  static trial(one: Halved, pool: Halved[], dims: number[]): boolean[] {
    return [this.nearest(one.za, pool, 'zb', dims) === one, this.nearest(one.zb, pool, 'za', dims) === one];
  }

  // probe: the speakers whose halves are tried (all of them, unless said); the pool is always the whole module.
  static attribution(halved: Halved[], dims: number[], strangers = false, probe?: (h: Halved) => boolean): Attribution {
    const modules = this.byModule(halved);
    let trials = 0, right = 0, chance = 0;
    for (const h of halved.filter(x => !probe || probe(x))) {
      const mates = modules.get(h.speaker.module) ?? [];
      if (mates.length < 2) { continue; }
      const pool = strangers ? [h, ...this.strangers(h, halved, mates.length - 1)] : mates;
      for (const hit of this.trial(h, pool, dims)) { trials++; right += hit ? 1 : 0; chance += 1 / pool.length; }
    }
    return { trials, right, accuracy: right / Math.max(1, trials), chance: chance / Math.max(1, trials) };
  }

  // So many speakers of other modules, the same ones each run: drawn by a key of the two speakers' names.
  private static strangers(one: Halved, all: Halved[], count: number): Halved[] {
    return all.filter(h => h.speaker.module !== one.speaker.module)
      .map(h => ({ h, key: Bun.hash(`${one.speaker.key}|${h.speaker.key}`) }))
      .sort((x, y) => x.key < y.key ? -1 : x.key > y.key ? 1 : 0).slice(0, count).map(x => x.h);
  }

  // A speaker's distance from the others of their module: the likeness of each half to their own other half, less
  // its mean likeness to the others'.
  static margin(one: Halved, mates: Halved[], dims = this.all): number {
    const away = mates.filter(m => m !== one)
      .flatMap(o => [this.cosine(one.za, o.zb, dims), this.cosine(one.zb, o.za, dims)]);
    return this.cosine(one.za, one.zb, dims) - this.mean(away);
  }

  // The variance two halves of one speaker give the mean of a measure by chance: a quarter of their squared
  // difference, on average.
  private static noise(rows: Halved[], i: number): number {
    return this.mean(rows.map(h => (h.a[i]! - h.b[i]!) ** 2)) / 4 || 1e-12;
  }

  static spread(halved: Halved[]): Spread[] {
    const grouped = [...this.byModule(halved).values()].filter(m => m.length >= 2);
    return VoiceFeatures.names.map((feature, i) => {
      const within = grouped.flatMap(m => {
        const ma = this.mean(m.map(h => h.a[i]!)), mb = this.mean(m.map(h => h.b[i]!));
        return m.map(h => ({ a: h.a[i]! - ma, b: h.b[i]! - mb }));
      });
      const devs = within.map(w => (w.a + w.b) / 2), free = Math.max(1, within.length - grouped.length);
      const whole = halved.map(h => (h.a[i]! + h.b[i]!) / 2);
      return { feature, mean: this.mean(whole), none: whole.filter(v => v === 0).length / Math.max(1, whole.length),
        ratio: this.variance(whole) / this.noise(halved, i),
        halves: this.correlation(halved.map(h => h.a[i]!), halved.map(h => h.b[i]!)),
        ratioWithin: this.squares(devs, 0) / free / this.noise(grouped.flat(), i),
        halvesWithin: this.correlation(within.map(w => w.a), within.map(w => w.b)) };
    });
  }

  private static fStatistic(values: number[], groups: string[]): { f: number; eta: number } {
    const names = [...new Set(groups)], grand = this.mean(values), total = this.squares(values);
    const between = names.reduce((n, g) => {
      const own = values.filter((_, i) => groups[i] === g);
      return n + own.length * (this.mean(own) - grand) ** 2;
    }, 0);
    const within = (total - between) / Math.max(1, values.length - names.length) || 1e-12;
    return { f: between / Math.max(1, names.length - 1) / within, eta: total ? between / total : 0 };
  }

  // The manners dealt again among the speakers, so many times, the same each run: among all of them, or (blocks) only
  // among the speakers of one module, which keeps the habits its author's hand gives every one of its people.
  private static shuffles(groups: string[], count: number, blocks?: string[]): string[][] {
    let seed = 20261228;
    const sets = [...new Set(blocks ?? [''])].map(b => groups.map((_, i) => i).filter(i => !blocks || blocks[i] === b));
    return Array.from({ length: count }, () => {
      const out = [...groups];
      for (const set of sets) {
        for (let i = set.length - 1; i > 0; i--) {
          seed = (seed * 1103515245 + 12345) % 2147483648;
          const j = Math.floor(seed / 2147483648 * (i + 1)), x = set[i]!, y = set[j]!;
          [out[x], out[y]] = [out[y]!, out[x]!];
        }
      }
      return out;
    });
  }

  // The share of shuffles in which a measure differs by manner as much as it does in truth.
  private static beaten(values: number[], real: number, orders: string[][]): number {
    return (orders.filter(o => this.fStatistic(values, o).f >= real).length + 1) / (orders.length + 1);
  }

  // Each measure of style over the manners: its F, the share of variance the manner explains, and the share of
  // shuffles that do as well, free (p) and within a module (pModule).
  static manners(rows: MannerRow[], count = 1000): MannerTest[] {
    const groups = rows.map(r => r.manner);
    const free = this.shuffles(groups, count), kept = this.shuffles(groups, count, rows.map(r => r.module));
    return VoiceFeatures.style.map((feature, i) => {
      const values = rows.map(r => r.values[i]!), real = this.fStatistic(values, groups);
      const means = Object.fromEntries([...new Set(groups)].sort().map(g =>
        [g, this.mean(values.filter((_, k) => groups[k] === g))]));
      return { feature, ...real, p: this.beaten(values, real.f, free), pModule: this.beaten(values, real.f, kept),
        means };
    });
  }

  // Each speaker's manner guessed from the others': the manner whose mean style (z-scored, that speaker left out)
  // theirs is nearest.
  static mannerGuess(rows: MannerRow[]): Attribution {
    const columns = this.style.map(i => rows.map(r => r.values[i]!)), dims = this.style;
    const means = columns.map(c => this.mean(c)), sds = columns.map(c => Math.sqrt(this.variance(c)) || 1);
    const z = rows.map(r => dims.map(i => (r.values[i]! - means[i]!) / sds[i]!));
    const manners = [...new Set(rows.map(r => r.manner))];
    let right = 0;
    rows.forEach((row, k) => {
      const centres = new Map(manners.map(m => [m, dims.map(d =>
        this.mean(z.filter((_, j) => j !== k && rows[j]!.manner === m).map(v => v[d]!)))]));
      const guess = manners.reduce((best, m) =>
        this.cosine(z[k]!, centres.get(m)!, dims) > this.cosine(z[k]!, centres.get(best)!, dims) ? m : best);
      right += guess === row.manner ? 1 : 0;
    });
    const largest = Math.max(0, ...manners.map(m => rows.filter(r => r.manner === m).length));
    return { trials: rows.length, right, accuracy: right / Math.max(1, rows.length),
      chance: largest / Math.max(1, rows.length) };
  }
}
