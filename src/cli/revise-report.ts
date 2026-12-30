import { AuthoredRows } from './authored-rows';
import type { Moment } from './kept-moment';
import type { Again, Played } from './moment-again';
import type { ToldLine } from './told-lines';

// What `kyrie revise` says: where a line told was written, and a moment played again beside what was kept of it: the
// words before and after, what else came out otherwise on the way, and where the way was lost, if it was.
export class ReviseReport {
  // The lines of the last step, or of every step that told the words given.
  static where(kept: Moment, words: string): string[] {
    const steps = kept.steps.map((s, i) => ({ s, n: i + 1 }));
    const meant = words ? steps.filter(({ s }) => AuthoredRows.tells(s.page, words)) : steps.slice(-1);
    if (!meant.length) { return [words ? `no step told “${words}”` : 'it has no step']; }
    return meant.flatMap(({ s, n }) => {
      const lines = (s.lines ?? []).filter(l => !words || AuthoredRows.tells(l.text, words)
        || AuthoredRows.tells(words, l.text));
      return [`${n}. [${s.label}] ${s.page}`, ...lines.flatMap(l => this.line(l)),
        ...lines.length ? [] : ['  no declaration of the step made it whole: the engine\'s own telling']];
    });
  }
  private static line({ by, at }: ToldLine): string[] {
    return at ? at.map(r => `  ${r.file}:${r.line}: ${r.text}`) : [`  ${by}: no line of its author's is known (OR-13741)`];
  }
  static again(kept: Moment, { steps, parted }: Played): string[] {
    const last = parted ? undefined : steps.at(-1), changed = steps.filter(s => s !== last && this.differs(s));
    return [...last ? this.step(last) : [], ...this.elsewhere(changed, steps.length, !!parted),
      ...parted ? this.parting(kept, parted) : []];
  }
  private static differs(s: Again): boolean { return s.was !== s.now || !!s.what.length || !!s.choices.length; }
  private static step(s: Again): string[] {
    const head = `${s.n}. [${s.label}]`;
    return [...s.was === s.now ? [`${head} the same words: ${s.now}`] : [head, `  was: ${s.was}`, `  now: ${s.now}`],
      ...s.what.map(w => `  ${w}`), ...s.choices.map(c => `  choice ${c}`)];
  }
  private static elsewhere(changed: Again[], total: number, parted: boolean): string[] {
    if (!changed.length) {
      return parted ? [] : ['nothing else changed on the way, in words, outcomes or choices: '
        + `where it begins${total > 2 ? `, and the ${total - 2} before it` : ''}`];
    }
    return ['changed on the way too:', ...changed.flatMap(s => this.step(s))];
  }
  private static parting(kept: Moment, { n, label, why }: NonNullable<Played['parted']>): string[] {
    const left = kept.steps.slice(n).map(s => s.label);
    return [`PARTED at ${n ? `step ${n} of ${kept.steps.length}, [${label}]` : label}: ${why.join('; ')}`,
      ...left.length ? [`  not played, as they would be another play: ${left.join(' | ')}`] : []];
  }
}
