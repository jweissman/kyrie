// What is looked up of a list of lines (a module's rules, its observations, its acts), read once for the list and not
// once for every turn that heard one of them: each by its id, those that teach a fact, those of a place, and those acts
// that come to one outcome (resolve). Three thousand lines had been gone through for the two or three an act told, some
// ten times a turn (OR-13451). Read again where the list has grown. Each answer is in the list's own order, as going
// through it gives.
interface Line { id: string; teaches?: string; place?: string; resolve?: { name: string } }
type Filed = Map<string, number | number[]>;
export class LineIndex<T extends Line> {
  private static readonly kept = new WeakMap<readonly Line[], LineIndex<Line>>();
  private static readonly none: readonly Line[] = [];
  static of<T extends Line>(lines: readonly T[] | undefined): LineIndex<T> {
    const of = lines ?? this.none, had = this.kept.get(of);
    if (had?.length === of.length) { return had as LineIndex<T>; }
    const made = new LineIndex(of);
    this.kept.set(of, made);
    return made as LineIndex<T>;
  }
  private readonly length: number;
  // Each filed by where it stands in the list: alone, as nearly every id is, or with others.
  private readonly ids: Filed = new Map();
  private readonly facts: Filed = new Map();
  private readonly places: Filed = new Map();
  private readonly outcomes: Filed = new Map();
  private constructor(private readonly lines: readonly T[]) {
    this.length = lines.length;
    for (const [i, line] of lines.entries()) {
      LineIndex.file(this.ids, line.id, i);
      if (line.teaches) { LineIndex.file(this.facts, line.teaches, i); }
      if (line.place) { LineIndex.file(this.places, line.place, i); }
      if (line.resolve) { LineIndex.file(this.outcomes, line.resolve.name, i); }
    }
  }
  private static file(by: Filed, key: string, i: number) {
    const had = by.get(key);
    if (Array.isArray(had)) { had.push(i); } else { by.set(key, had === undefined ? i : [had, i]); }
  }
  // The first of this id, as a search through the list finds it.
  get(id: string): T | undefined {
    const at = this.ids.get(id);
    return this.lines[(Array.isArray(at) ? at[0] : at) ?? -1];
  }
  // Those of any of these ids; those that teach any of these facts; those of this place; those that come to this.
  picked(ids: Iterable<string>): T[] { return this.all(this.ids, ids); }
  teaching(facts: Iterable<string>): T[] { return this.all(this.facts, facts); }
  placed(place: string): T[] { return this.all(this.places, [place]); }
  resolving(outcome: string): T[] { return this.all(this.outcomes, [outcome]); }
  private all(by: Filed, keys: Iterable<string>): T[] {
    const at = [...new Set(keys)].flatMap(k => by.get(k) ?? []);
    return at.sort((a, b) => a - b).map(i => this.lines[i]!);
  }
}
