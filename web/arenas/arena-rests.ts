// One frame in which nothing is drawn, after any that came late. A browser shows a picture in the frame it was made in,
// until one is late; from then on it shows each of them a whole frame after it was made, for as long as it is asked for
// one after another, and the hand is felt to drag. A single frame's rest sets it right. It looks like a frame thrown
// away, and is not: with it taken out nothing is seen to break, and every press is a frame slower. Measured on 31
// December in Chromium alone (Playwright's, on Linux, at sixty a second, by its own trace): a picture was 18 ms on its
// way to the screen after each of twelve late frames, and 4 ms after each rest (OR-14205). It knows nothing of arenas:
// whatever draws one frame after another may hold one of its own.
export class ArenaRests {
  // How many frames in a row must have come in time first; how soon there may be another rest, in milliseconds; and how
  // much of a frame's time its work may take before the browser counts it late, or may be gone as it begins: whatever
  // was before it in the page has then run over.
  private static readonly even = 3;
  private static readonly apart = 1000;
  private static readonly work = 0.6;
  private static readonly begun = 0.25;
  private owed = false;
  private intime = 0;
  private was = 0;
  private rested = -Infinity;
  private took = 0;
  // The time from one frame to the next, as the screen has it: the least there has been of late.
  private usual = 40;
  // Asked at the head of every frame, begun so long after its time: whether this is one to rest in.
  due(now: number, begun = 0): boolean {
    const gap = this.was && now - this.was, { even, apart } = ArenaRests;
    this.was = now;
    if (!gap) { return false; }
    this.usual = Math.min(gap, this.usual * 1.01);
    const late = gap > this.usual * 1.5 || this.took > this.usual * ArenaRests.work
      || begun > this.usual * ArenaRests.begun;
    this.intime = late ? 0 : this.intime + 1;
    this.owed ||= late;
    if (!this.owed || this.intime < even || now - this.rested < apart) { return false; }
    [this.owed, this.rested, this.took] = [false, now, 0];
    return true;
  }
  // A frame is done, so long after it began; and whether another is asked for. Where none is, that is a rest.
  done(took: number, more: boolean): void {
    this.took = took;
    if (!more) { [this.was, this.owed, this.intime] = [0, false, 0]; }
  }
}
