// Chance by what is asked and never by when: each question has its own answer, the same for ever, so that one room more
// changes nothing of the others.
export class Chance {
  private readonly base: number;
  constructor(seed: string, from?: number) { this.base = Chance.read(seed, from); }
  // The questions of one thing, asked by its name.
  about(name: string): Chance { return new Chance(` ${name} `, this.base); }
  private static read(words: string, from = 2166136261): number {
    let hash = from;
    for (let i = 0; i < words.length; i++) { hash = Math.imul(hash ^ words.charCodeAt(i), 16777619); }
    return hash >>> 0;
  }
  private static mixed(n: number): number {
    let h = n ^ (n >>> 16);
    h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  // From 0 up to, and not, 1.
  of(question: string): number { return Chance.mixed(Chance.read(question, this.base)); }
  // A whole number from the one to the other, both among them.
  whole(question: string, least: number, most: number): number {
    return least + Math.floor(this.of(question) * (Math.max(least, most) - least + 1));
  }
  pick<T>(question: string, from: readonly T[]): T { return from[Math.floor(this.of(question) * from.length)]!; }
  // By the square, for what is asked of every one.
  at(x: number, y: number, which = 0): number {
    const square = this.base ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    return Chance.mixed(Math.imul(square, 1274126177) + which * 97);
  }
  // The same, running smoothly from place to place: so many squares from one height of it to the next.
  field(x: number, y: number, { across, which = 0 }: { across: number; which?: number }): number {
    const u = x / across, v = y / across, i = Math.floor(u), j = Math.floor(v), s = Chance.eased(u - i);
    const over = this.at(i, j, which) * (1 - s) + this.at(i + 1, j, which) * s;
    const under = this.at(i, j + 1, which) * (1 - s) + this.at(i + 1, j + 1, which) * s, t = Chance.eased(v - j);
    return over * (1 - t) + under * t;
  }
  private static eased(t: number): number { return t * t * (3 - 2 * t); }
}
