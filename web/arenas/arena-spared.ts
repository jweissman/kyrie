// How many of its effects an arena does without, where the screen does not keep up with them (OR-14214): one more goes
// for as long as frames go on being late, and each comes back once they have long been in time. What the screen keeps
// to is the best it has been seen to. A lone frame that is late is the machine's, and nothing goes for it.
export class ArenaSpared {
  // How many frames are judged together; how many of those late are too many; and how often that must be in a row. A
  // machine with much else to do is late one frame in ten, and no effect is to blame.
  private static readonly together = 120;
  private static readonly many = 30;
  private static readonly often = 2;
  // A gap so long, in milliseconds, is no frame of ours: the page was away, or the whole machine was.
  private static readonly away = 250;
  // How often they must be in time before one comes back; twice that for each time one came back too soon.
  private static readonly calm = 15;
  gone = 0;
  private gaps: number[] = [];
  private best = Infinity;
  private late = 0;
  private intime = 0;
  private wait = ArenaSpared.calm;
  private back = false;
  // A frame drawn, so long after the one before it; of so many effects that there are to do without.
  drawn(gap: number, of: number): void {
    const { gaps } = this, { together, many, away } = ArenaSpared;
    if (!gap || gap > away) { return; }
    gaps.push(gap);
    if (gaps.length < together) { return; }
    this.gaps = [];
    gaps.sort((a, b) => a - b);
    const usual = gaps[together >> 1]!, slow = gaps[together - many]!;
    this.best = Math.min(this.best, usual);
    if (slow <= this.best * 1.5) { this.timely(); return; }
    [this.intime, this.late] = [0, this.late + 1];
    if (this.late >= ArenaSpared.often) { this.without(of, usual, slow); }
  }
  private without(of: number, usual: number, slow: number): void {
    this.late = 0;
    if (this.back) { [this.back, this.wait] = [false, this.wait * 2]; }
    if (this.gone < of) { this.gone++; return; }
    // With all of them gone it is as even as ever, and slower: it is another screen, and that is its rate.
    if (slow < usual * 1.2) { [this.best, this.gone] = [usual, 0]; }
  }
  private timely(): void {
    [this.late, this.intime] = [0, this.intime + 1];
    if (this.intime > ArenaSpared.often) { this.back = false; }
    if (!this.gone || this.intime < this.wait) { return; }
    [this.gone, this.intime, this.back] = [this.gone - 1, 0, true];
  }
  // All of them are had again, and it is seen afresh whether the screen keeps up.
  again(): void {
    [this.gone, this.gaps, this.late, this.intime, this.wait, this.back] = [0, [], 0, 0, ArenaSpared.calm, false];
  }
}
