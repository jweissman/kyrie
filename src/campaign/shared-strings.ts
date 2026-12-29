// A save read back, each of its strings held once (OR-10681). Read from its text, every name in every fact, every
// kind and every id is a string of its own, some 250,000 of them for 47,000 different; in the world it was written
// from most were one. Done to what was handed over, for this alone (Campaign's owned), in place: nothing in it changes
// but which copy of the same words it holds.
// A start made ahead, its facts kept apart with every name in them once (KeptFacts), is not gone through (OR-13480,
// OR-12123): what is left of it repeats little, 2.2 MB of the 94 a first page holds, and going through it stood between
// Play and the first press answered, a third of the taking up.
type Held = Record<string | number, unknown>;
export class SharedStrings {
  // A string this short is held once by the engine's own reading of JSON already (V8's and JavaScriptCore's alike), and
  // looking up each again had been two fifths of this (OR-13225).
  static readonly short = 10;
  static of<T extends object>(read: T): T {
    const known = new Map<string, string>(), open: Held[] = [read as Held];
    for (let at = open.pop(); at; at = open.pop()) {
      if (Array.isArray(at)) { for (let i = 0; i < at.length; i++) { this.one(at, i, { known, open }); } }
      else { for (const key of Object.keys(at)) { this.one(at, key, { known, open }); } }
    }
    return read;
  }
  private static one(at: Held, key: string | number, { known, open }: { known: Map<string, string>; open: Held[] }) {
    const value = at[key];
    if (typeof value === 'string') {
      if (value.length <= this.short) { return; }
      const one = known.get(value);
      if (one === undefined) { known.set(value, value); } else { at[key] = one; }
    } else if (value && typeof value === 'object') { open.push(value as Held); }
  }
}
