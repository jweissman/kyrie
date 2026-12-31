// Something the country has, or could be asked to hold: what it is called and said to be, and the lines it is told in.
export interface Held { kind: string; name: string; said?: string; id?: string; lines?: readonly string[] }
export interface Near extends Held { line?: string }
interface Said { held: Held; words: Set<string>; line?: string }

// What of a country comes nearest to a few words of a narrator's: the words they share, each worth more the fewer
// things say it, with the line that says them. It understands nothing, and a narrator is told so: places to look.
export class PlanMatch {
  private static readonly small = new Set(('a an and are as at be by for from her his in into is it its of on one or she he '
    + 'that the their them they this to under up was were who with whose some old new town village place people will not there then someone something somebody after before you your have has had what when '
    + 'which can could would they are all any more than out over').split(' '));
  private readonly said: Said[];
  private readonly rare: ReadonlyMap<string, number>;
  constructor(held: readonly Held[]) {
    this.said = held.flatMap(h => [{ held: h, words: new Set(PlanMatch.words(`${h.name} ${h.said ?? ''}`)) },
      ...(h.lines ?? []).map(line => ({ held: h, line, words: new Set(PlanMatch.words(line)) }))]);
    const rare = new Map<string, number>();
    for (const { words } of this.said) { for (const w of words) { rare.set(w, (rare.get(w) ?? 0) + 1); } }
    this.rare = rare;
  }
  static words(text: string): string[] {
    return (text.toLowerCase().normalize('NFD').match(/\p{L}+/gu) ?? []).filter(w => w.length > 2 && !this.small.has(w))
      .map(w => w.replace(/(?:ing|ed|es|s)$/, '')).filter(w => w.length > 2);
  }
  // The best few, by the best said of each: a third of what the words are worth in what it is called and said to be,
  // two of them at the least where there are three, or two of them and half their worth in one line of it.
  near(text: string, most = 2): Near[] {
    const asked = [...new Set(PlanMatch.words(text))], all = this.worth(asked);
    const best = new Map<Held, { at: number; line?: string }>();
    for (const { held, words, line } of this.said) {
      const shared = asked.filter(w => words.has(w)), at = this.worth(shared) / all;
      if (at < (line === undefined ? 1 / 3 : 1 / 2)) { continue; }
      if (shared.length < 2 && (line !== undefined || asked.length > 2)) { continue; }
      if (at > (best.get(held)?.at ?? 0)) { best.set(held, { at, ...line === undefined ? {} : { line } }); }
    }
    return [...best].sort(([, a], [, b]) => b.at - a.at).slice(0, most)
      .map(([held, { line }]) => ({ ...held, ...line ? { line } : {} }));
  }
  private worth(words: readonly string[]): number {
    return words.reduce((n, w) => n + Math.log(1 + this.said.length / (this.rare.get(w) ?? 1)), 0);
  }
}
