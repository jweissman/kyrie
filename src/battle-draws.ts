// Who draws a fight's dice, by a stable identity: each creature by its place among those the fight began with, and one
// that joins it (a summoning) by the order it first draws in, never by its id, which an installation's name prefixes
// (test/random-streams: a renamed installation's fight rolls as it did). With the round, the key of its stream
// (Expressions.keyed; OR-6302).
export class BattleDraws {
  private readonly at = new Map<string, number>();
  constructor(ids: readonly string[]) { ids.forEach(id => this.of(id)); }
  get ids(): readonly string[] { return [...this.at.keys()]; }
  of(id: string): number {
    let n = this.at.get(id);
    if (n === undefined) { n = this.at.size; this.at.set(id, n); }
    return n;
  }
}
