// What a step of a reckoning may take (DangerSense.step): so many fights not yet played, and no more of them once its
// time is gone, but one at least, so that every step gets on.
export class FightBudget {
  // What a step may take, all that an input which comes meanwhile waits: a few fights, no more of them once this is
  // gone. Three fights whatever they took had been a step: 102 ms for a process's first, and 55 to 78 where a band is
  // first met (OR-12075: a way pressed on a life's second page waited 100 ms behind one).
  static readonly slice = 8;
  static step(): FightBudget { return new FightBudget(3, this.slice); }
  private played = 0;
  private readonly until: number;
  constructor(private readonly most: number, ms: number, private readonly apart = false) {
    this.until = performance.now() + ms;
  }
  // Whether it is spent, asked before each fight; not, and the fight is played.
  spent(): boolean {
    if (this.played >= this.most || (this.played > 0 && performance.now() > this.until)) { return true; }
    this.played++;
    return false;
  }
  // The budget a reckoning is made within, where one is (none counted otherwise): what it was asked, or none where it
  // came to a fight past it.
  private static open?: FightBudget;
  static within<T>(budget: FightBudget, reckon: () => T): T | undefined {
    const outer = this.open;
    this.open = budget;
    try { return reckon(); } catch (e) {
      if (e === this.pending) { return undefined; }
      throw e;
    } finally { this.open = outer; }
  }
  // Whether what is asked now is asked ahead, and told on no page.
  static get ahead(): boolean { return !!this.open; }
  // A fight about to be played (DangerSense.trial).
  static play(): void { if (this.open?.spent()) { throw this.pending; } }
  // A page read ahead of the step that comes to it (EngineTakeUp.supposed), which plays no fight and tells no danger:
  // each telling of a band's says how it differs from the one before (ForecastCause), and this is told to no one.
  static unreckoned<T>(read: () => T): T | undefined { return this.within(new FightBudget(0, 0, true), read); }
  static told(): void { if (this.open?.apart) { throw this.pending; } }
  // What a reckoning stopped for its budget throws. Made when first thrown, not as the module is loaded: an error made
  // at the engine's start captures the stack it is made on, the whole engine's script, and where a debugger is attached
  // (the browser lane's) that stack's places were worked out by parsing the 22 MB again (OR-7110).
  private static made?: Error;
  static get pending(): Error {
    return FightBudget.made ??= new Error('one fight played; the reckoning goes on at the next step');
  }
}
