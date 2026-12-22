import type { Call } from './world-definition';
import { FactLineage, type Line } from './fact-lineage';

type Held = Call | { call: Call; value: number };
// Read-only views of one relation's facts, or one measure's values: the list of them and indexes by an argument,
// built on first use and kept with the map they were read from. A world shares a relation's map with the world it
// was forked from until it writes that relation (see World.fork), and so shares what was read of it, before or after
// the fork (Mission 15's profile: every watch's worlds read every relation they asked of afresh). A map a world is
// writing is forgotten here as it is written.
// A map of a line (FactLineage) is read by an argument off its root's index and what was written since, never indexed
// whole: a person's step wrote where everyone is, and the next reading of anyone's place indexed all 1,500 of them.
export class RelationViews {
  private static readonly lists = new WeakMap<Map<string, Held>, Held[]>();
  private static readonly indexes = new WeakMap<Map<string, Held>, Map<number, Map<string, Held[]>>>();
  // What was read by an argument off a map's line, by place and argument.
  private static readonly answers = new WeakMap<Map<string, Held>, Map<string, readonly Held[]>>();
  static readonly none: readonly never[] = [];
  static list<T extends Held>(held: Map<string, T>): readonly T[] {
    let list = this.lists.get(held) as T[] | undefined;
    if (!list) { list = [...held.values()]; this.lists.set(held, list); }
    return list;
  }
  // Those whose argument at this place is this one.
  static by<T extends Held>(held: Map<string, T>, at: number, value: string): readonly T[] {
    let indexes = this.indexes.get(held);
    const built = indexes?.get(at) as Map<string, T[]> | undefined;
    if (built) { return built.get(value) ?? this.none; }
    const line = FactLineage.of(held);
    if (line) { return this.lined(held, line, at, value); }
    if (!indexes) { indexes = new Map(); this.indexes.set(held, indexes); }
    const index = new Map<string, T[]>();
    for (const x of this.list(held)) {
      const key = RelationViews.args(x)[at]!, those = index.get(key);
      if (those) { those.push(x); } else { index.set(key, [x]); }
    }
    indexes.set(at, index);
    return index.get(value) ?? this.none;
  }
  // Read off the root's index: those of the root still held, then those written since, in the order the map has them.
  private static lined<T extends Held>(held: Map<string, T>, line: Line<T>, at: number, value: string): readonly T[] {
    let answers = this.answers.get(held) as Map<string, readonly T[]> | undefined;
    const key = `${at}\u0000${value}`, had = answers?.get(key);
    if (had) { return had; }
    const root = this.by(line.root as Map<string, T>, at, value);
    const those = line.gone.size ? root.filter(x => !line.gone.has(x)) : [...root];
    for (const x of line.added.values()) { if (RelationViews.args(x)[at] === value) { those.push(x); } }
    const answer = those.length ? those : this.none;
    if (!answers) { answers = new Map(); this.answers.set(held, answers); }
    answers.set(key, answer);
    return answer;
  }
  private static args(x: Held): string[] { return 'value' in x ? x.call.args : x.args; }
  static forget(held: Map<string, Held>) {
    this.lists.delete(held); this.indexes.delete(held); this.answers.delete(held);
  }
}
