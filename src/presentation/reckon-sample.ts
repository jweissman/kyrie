// How many fights a reckoning plays (DangerSense.play), and when it may stop (OR-6803): each word a fight is told in
// turns on a line of its odds (deadly under a quarter, grave under three in four alone or three in five together, hard
// under nine in ten), and whether it could end the one who plays on one fight in ten. It plays six at a time and stops
// once the Wilson bounds at 95 in 100 one-sided put the odds clear of every line, and the one who plays falling clear
// of one in ten; else at the most, where it says what the fights played say. At nine in ten (FightOdds) a stop taken
// after every six had let a lucky first few settle a fight near its line: the barrow ghoul against a second-level
// warrior, 69% won over 300 fights, read 40 of its first 48 and was told hard (OR-6307).
export class ReckonSample {
  static readonly most = 192;
  static readonly mortality = 0.1;
  static readonly lines = [0.25, 0.9];
  static readonly z = 1.6449;
  static settled(played: readonly { won: boolean; lead: boolean }[], line: number): boolean {
    const n = played.length, won = played.filter(t => t.won).length, fell = played.filter(t => t.lead).length;
    const [lo, hi] = [this.bound(won, n, -1), this.bound(won, n, 1)];
    // One who plays sure to fall one fight in ten or more is told it could (hard at best): nine in ten, which only
    // parts hard from fair, is no line of theirs, and is not played out (a tenth of a reckoning's fights).
    const mortal = this.bound(fell, n, -1) >= this.mortality;
    if ([...mortal ? [this.lines[0]!] : this.lines, line].some(l => lo < l && l <= hi)) { return false; }
    return !(this.bound(fell, n, -1) < this.mortality && this.mortality <= this.bound(fell, n, 1));
  }
  // Which side of a line the odds fall, once the bounds settle it: under it (true) or not (false); else undefined.
  static side(played: readonly { won: boolean }[], line: number): boolean | undefined {
    const n = played.length, won = played.filter(t => t.won).length;
    return this.bound(won, n, 1) < line ? true : this.bound(won, n, -1) >= line ? false : undefined;
  }
  // Whether the one who plays fell in one fight in ten or more of those played.
  static mortal(played: readonly { lead: boolean }[]): boolean {
    return played.filter(t => t.lead).length >= this.mortality * played.length;
  }
  private static bound(k: number, n: number, side: number): number {
    if (!n) { return side < 0 ? 0 : 1; }
    const p = k / n, z2 = this.z * this.z;
    const spread = this.z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
    return (p + z2 / (2 * n) + side * spread) / (1 + z2 / n);
  }
}
