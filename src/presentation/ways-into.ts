import { type Call, type EntityIndex } from 'kyr-lang';

// The ways into each place from outside it: for every way (connects(way, from, to)), each place its far end is in and
// its near end is not. Found once for each place asked of, for a world's ways and its places (what the ways are is the
// same from world to world until one is written): of the few places a company has been told of or its aims name, never
// of every place of the country, which had been worked out whole for them, each way walked up from both its ends.
export class WaysInto {
  private static readonly kept = new WeakMap<readonly Call[], { index?: EntityIndex; into: Map<string, string[]>;
    ends?: Map<string, Call[]> }>();
  static of(connects: readonly Call[], index: EntityIndex, place: string): readonly string[] {
    let kept = this.kept.get(connects);
    if (kept?.index !== index) {
      kept = { index, into: new Map(), ...kept?.ends ? { ends: kept.ends } : {} };
      this.kept.set(connects, kept);
    }
    let into = kept.into.get(place);
    if (!into) { into = this.read(connects, index.held(place)); kept.into.set(place, into); }
    return into;
  }
  // The ways by the places at either end of them, in the order the world holds them: gone through once for a world's
  // ways, where every place of a town with no quarter of its own had gone through them all (OR-7614: forty places by
  // the country's 2,500 ways, at every step about the town).
  static ends(connects: readonly Call[]): ReadonlyMap<string, readonly Call[]> {
    let kept = this.kept.get(connects);
    if (!kept) { this.kept.set(connects, kept = { into: new Map() }); }
    if (!kept.ends) {
      kept.ends = new Map();
      for (const c of connects) {
        for (const id of new Set([c.args[1]!, c.args[2]!])) {
          const those = kept.ends.get(id);
          if (those) { those.push(c); } else { kept.ends.set(id, [c]); }
        }
      }
    }
    return kept.ends;
  }
  private static read(connects: readonly Call[], held: ReadonlySet<string>): string[] {
    return connects.filter(c => held.has(c.args[2]!) && !held.has(c.args[1]!)).map(c => c.args[0]!);
  }
}
