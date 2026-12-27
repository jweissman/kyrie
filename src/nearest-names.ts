// A name that is none of a list's, said with the ones it was most likely meant for, and with where the list is read:
// "unknown profession rememberer" had left its author to find 598 names by trial (The Bumping at Fendley's friction).
export class NearestNames {
  static unknown(kind: string, wrong: string, names: readonly string[], list: string): string {
    const near = names.length <= 12 ? names : this.of(wrong, names);
    return `unknown ${kind} ${wrong}${near.length ? ` (${names.length <= 12 ? 'there are' : 'nearest are'} ${near.join(', ')})` : ''}: `
      + `bin/kyrie list ${list} says every one`;
  }
  // The few that share most of its letters, two by two; none where none shares a third of them.
  static of(wrong: string, names: readonly string[], most = 5): string[] {
    const asked = this.pairs(wrong);
    return names.map(name => ({ name, like: this.like(asked, this.pairs(name)) })).filter(n => n.like > 1 / 3)
      .sort((a, b) => b.like - a.like || (a.name < b.name ? -1 : 1)).slice(0, most).map(n => n.name);
  }
  private static like(a: Set<string>, b: Set<string>): number {
    return 2 * [...a].filter(p => b.has(p)).length / (a.size + b.size || 1);
  }
  private static pairs(word: string): Set<string> {
    const said = ` ${word.toLowerCase().replace(/[^a-z]+/g, ' ')} `;
    return new Set(Array.from({ length: said.length - 1 }, (_, i) => said.slice(i, i + 2)));
  }
}
