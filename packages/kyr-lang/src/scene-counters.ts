import { SceneNames } from './scene-names';
import { SceneValues } from './scene-values';

// What the company carries and counts, said in the script's front matter (OR-8097, slice 4): `carries: 3 matches`, a
// count each, `,` apart. Each a measure of the company's, set at the start, and spent by a choice's `a match spent`.
export class SceneCounters {
  static of(front: Record<string, string>, declared: Map<string, string>):
    Map<string, { measure: string; count: number }> {
    const out = new Map<string, { measure: string; count: number }>();
    for (const entry of SceneNames.list(front.carries ?? '')) {
      const m = /^(\d+)\s+(.+)$/.exec(entry);
      if (!m) { throw new Error(`carries: ${entry}: a count and what is counted (3 matches)`); }
      const measure = SceneNames.ident(m[2]!), one = this.singular(m[2]!.trim());
      declared.set(measure, [SceneValues.measure(measure, ['group']),
        SceneValues.initially(SceneValues.set(measure, ['party'], Number(m[1])))].join('\n'));
      out.set(one, { measure, count: Number(m[1]) });
    }
    return out;
  }
  // The thing counted, one of it: matches is a match, torches a torch, coins a coin.
  static singular(plural: string): string {
    return /(ch|sh|x|s)es$/.test(plural) ? plural.slice(0, -2) : plural.replace(/s$/, '');
  }
  static readonly words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
}
