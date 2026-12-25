// Many journeys laid from one place at one moment, as the map's are: what they each ask of the ways about here is
// worked out once for all of them (OR-11326: each of some forty places had asked for the same search again, a third of
// every page of a life with the map). Only within one reading (within), nothing kept past it; whoever keeps that
// reading has what it read noted by the first asker. Never asked by a reading kept of its own within it.
export class LaidOnce {
  private static made?: Map<string, unknown>;
  // The same reading, its askers sharing what each works out.
  static within<A, T>(read: (from: A) => T): (from: A) => T {
    return this.reading.bind<typeof LaidOnce, [(from: A) => T], [A], T>(this, read);
  }
  private static reading<A, T>(read: (from: A) => T, from: A): T {
    const was = this.made;
    this.made = new Map();
    try { return read(from); } finally { this.made = was; }
  }
  static of<T>(key: string, read: () => T): T {
    const { made } = this;
    if (!made) { return read(); }
    if (!made.has(key)) { made.set(key, read()); }
    return made.get(key) as T;
  }
}
