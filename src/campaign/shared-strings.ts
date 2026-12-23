// A save read back, each of its strings held once (OR-10681). Read from its text, every name in every fact, every
// kind and every id is a string of its own, some 250,000 of them for 47,000 different; in the world it was written
// from most were one. Done to what was handed over, for this alone (Campaign's owned), in place: nothing in it changes
// but which copy of the same words it holds.
export class SharedStrings {
  static of<T extends object>(read: T): T {
    const known = new Map<string, string>(), open: Record<string, unknown>[] = [read as Record<string, unknown>];
    for (let at = open.pop(); at; at = open.pop()) {
      for (const key of Object.keys(at)) {
        const value = at[key];
        if (typeof value === 'string') {
          const one = known.get(value);
          if (one === undefined) { known.set(value, value); } else { at[key] = one; }
        } else if (value && typeof value === 'object') { open.push(value as Record<string, unknown>); }
      }
    }
    return read;
  }
}
