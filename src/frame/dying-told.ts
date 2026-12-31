import type { Leaf } from '../presentation/narrator';
import type { Screen } from '../presentation/screen-types';
import { Typography } from '../presentation/typography';
import type { ToldPart } from './scene-told';

// Somebody dying where the company stands is told of on every page there, first of what is told of the place, in the
// roll's own sentence of them ("Simkin lies here under a stone of the broken wall, and has not long.": Narrator). The
// painted page leaves the roll to likenesses, and a page after a talk tells the place no more: three answers to him
// had stood under no word of how he lies (OR-13859).
export class DyingTold {
  static of(told: readonly ToldPart[], { leaf, screen }: { leaf: Pick<Leaf, 'roll'>; screen: Pick<Screen, 'people'> }): ToldPart[] {
    const lines = this.lines(leaf, screen);
    if (!lines.length) { return [...told]; }
    // Said once: where what has just happened says it, it is left to that, and it is never in the roll as well.
    const heard = told.flatMap(p => p.kind === 'happened' ? p.lines.map(l => Typography.curl(l.text)) : []).join(' ');
    const fresh = lines.filter(l => !heard.includes(l)), rest = told.map(p => this.without(p, lines));
    const at = rest.findIndex(p => this.place.has(p.kind) && !(p.kind === 'happened' && p.struck));
    return !fresh.length ? rest : [...rest.slice(0, Math.max(at, 0)), { kind: 'presence', lines: fresh },
      ...rest.slice(Math.max(at, 0))];
  }
  private static readonly place: ReadonlySet<ToldPart['kind']> = new Set(['life', 'setting', 'place', 'presence', 'happened']);
  // The roll's sentences of those who are dying.
  private static lines({ roll }: Pick<Leaf, 'roll'>, { people }: Pick<Screen, 'people'>): string[] {
    const how = people.flatMap(p => p.dying ? [Typography.curl(`here ${p.dying}, and ha`)] : []);
    return !roll || !how.length ? [] : Typography.curl(roll).split(/(?<=\.)\s+/).filter(s => how.some(h => s.includes(h)));
  }
  private static without(part: ToldPart, lines: readonly string[]): ToldPart {
    const less = (t: string): string => lines.reduce((rest, l) => rest.replace(l, ''), Typography.curl(t)).trim();
    const left = (of: readonly string[]): string[] => of.map(t => lines.some(l => Typography.curl(t).includes(l)) ? less(t) : t)
      .filter(Boolean);
    if (part.kind === 'presence') { return { ...part, lines: left(part.lines) }; }
    if (part.kind !== 'setting') { return part; }
    const { roll, ...setting } = part, other = roll && less(roll);
    return { ...setting, presence: left(part.presence), held: left(part.held), ...other ? { roll: other } : {} };
  }
}
