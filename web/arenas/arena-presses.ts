// How long the hand waits to see what it has done: from a key pressed to the picture on the screen that first shows
// it, by the browser's own reckoning, of the last twenty presses. It is told in steps of eight milliseconds, and of
// any shown within sixteen the browser says nothing; one that cannot tell at all has nothing told of it.
export class ArenaPresses {
  private static readonly most = 20;
  // What is told of no sooner than this, in milliseconds, is taken to have been shown at once.
  private static readonly least = 16;
  private static readonly silent = 500;
  private able = false;
  private all: { when: number; took?: number }[] = [];
  constructor() {
    if (!PerformanceObserver.supportedEntryTypes.includes('event')) { return; }
    new PerformanceObserver(seen => {
      for (const { startTime, duration } of seen.getEntries()) {
        const press = this.all.find(p => p.when === startTime);
        if (press) { press.took = duration; }
      }
    }).observe({ type: 'event', durationThreshold: ArenaPresses.least } as PerformanceObserverInit);
    this.able = true;
  }
  // A key pressed, at the time its event bears.
  heard(when: number): void {
    if (this.able) { this.all = [...this.all, { when }].slice(-ArenaPresses.most); }
  }
  told(now: number): string {
    const { least, silent } = ArenaPresses;
    const took = this.all.filter(p => p.took || now - p.when > silent).map(p => p.took ?? least);
    return ArenaPresses.of(took);
  }
  // The middle one of them, and the worst.
  static of(took: readonly number[]): string {
    const all = [...took].sort((a, b) => a - b), { length } = all, { least } = this;
    if (!length) { return ''; }
    const [middle, worst] = [all[length >> 1]!, all.at(-1)!]
      .map(ms => ms <= least ? `${least} ms or less` : `${Math.round(ms)} ms`);
    return `; a key shown in ${middle}, at the worst ${worst}, of ${length}`;
  }
}
