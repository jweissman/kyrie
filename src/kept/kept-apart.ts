// A value kept as it stands apart from another it grew out of (a room's world from its country's: RoomCountry), and
// made whole again with that other beside it. What is the other's is told by its place there and not written: a part
// that is the very one (0), a list's entries by where each run of them begins and how long it is. What is not is
// written whole, in its place. Told apart by identity, never by likeness: a campaign's records are shared by its copies
// and by what is installed into it, and none is changed once made, so an entry made anew is at worst written though it
// need not be, and is never taken for another. (The page's own keeping tells a world by its key, and keeps it whole
// again whenever anything is installed into it: KeptGame.)
export type Apart = 0 | { is: unknown } | { list: Run[] } | { parts: Record<string, Apart>; every?: true };
export type Run = [from: number, count: number] | { own: unknown[] };
type Parts = Record<string, unknown>;

export class KeptApart {
  static of(now: unknown, was: unknown): Apart {
    if (now === was) { return 0; }
    if (Array.isArray(now) && Array.isArray(was)) { return { list: this.runs(now, was) }; }
    return this.parted(now) && this.parted(was) ? this.parts(now, was) : { is: now };
  }
  static whole(apart: Apart, was: unknown): unknown {
    if (apart === 0) { return was; }
    if ('is' in apart) { return apart.is; }
    if ('list' in apart) {
      const from = was as unknown[];
      return apart.list.flatMap(run => Array.isArray(run) ? from.slice(run[0], run[0] + run[1]) : run.own);
    }
    const parts = Object.entries(apart.parts).map(([k, part]) => [k, this.whole(part, (was as Parts)[k])]);
    return { ...apart.every ? {} : was as Parts, ...Object.fromEntries(parts) as Parts };
  }
  // The parts that differ, where both have the same ones in the same order; every part in its order where they do not.
  private static parts(now: Parts, was: Parts): Apart {
    const names = this.names(now), before = this.names(was);
    const alike = names.length === before.length && names.every((k, i) => k === before[i]);
    const parts = names.map(k => [k, this.of(now[k], was[k])] as const).filter(([, part]) => !alike || part !== 0);
    return { parts: Object.fromEntries(parts), ...alike ? {} : { every: true } };
  }
  // The runs of a list's entries that are the other's, each where the last left off if it can be, and its own between.
  private static runs(now: readonly unknown[], was: readonly unknown[]): Run[] {
    const runs: Run[] = [];
    let places: Map<unknown, number> | undefined, next = 0;
    for (const entry of now) {
      const goesOn = next < was.length && was[next] === entry, last = runs.at(-1);
      const at = goesOn ? next : (places ??= new Map(was.map((e, i) => [e, i]))).get(entry);
      if (at === undefined) {
        if (last && !Array.isArray(last)) { last.own.push(entry); } else { runs.push({ own: [entry] }); }
        continue;
      }
      if (goesOn && Array.isArray(last)) { last[1]++; } else { runs.push([at, 1]); }
      next = at + 1;
    }
    return runs;
  }
  private static parted(value: unknown): value is Parts {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
  // A part that is there and undefined is not written, as JSON has it.
  private static names(value: Parts): string[] { return Object.keys(value).filter(k => value[k] !== undefined); }
}
