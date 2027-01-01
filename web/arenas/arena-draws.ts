// Random numbers by name: the same key and the same names give the same number, whatever else was drawn before.
export class ArenaDraws {
  constructor(private readonly key: string) {}
  // From 0 to 1.
  of(...names: readonly (string | number)[]): number {
    let n = 2166136261;
    for (const c of `${this.key}|${names.join('|')}`) { n = Math.imul(n ^ c.charCodeAt(0), 16777619); }
    n = Math.imul(n ^ n >>> 15, 2246822507);
    n = Math.imul(n ^ n >>> 13, 3266489909);
    return ((n ^ n >>> 16) >>> 0) / 2 ** 32;
  }
  // A die of so many sides.
  die(sides: number, ...names: readonly (string | number)[]): number {
    return 1 + Math.floor(this.of(...names) * sides);
  }
}
