// Chance after chance, always the same for the same beginning: for what is only a matter of looks.
export class Dice {
  private state: number;
  constructor(from: number) { this.state = Math.imul(from ^ 0x9e3779b9, 0x85ebca6b) >>> 0; }
  // From 0 up to, and not, 1.
  next(): number {
    this.state = this.state + 0x6d2b79f5 >>> 0;
    let t = Math.imul(this.state ^ this.state >>> 15, 1 | this.state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  // As far to one side of nothing as to the other.
  either(most: number): number { return (this.next() - 0.5) * 2 * most; }
  between(least: number, most: number): number { return least + (most - least) * this.next(); }
}
