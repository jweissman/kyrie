// What a step of a reckoning may take (DangerSense.step): so many fights not yet played, and no more of them once its
// time is gone, but one at least, so that every step gets on.
export class FightBudget {
  private played = 0;
  private readonly until: number;
  constructor(private readonly most: number, ms: number) { this.until = performance.now() + ms; }
  // Whether it is spent, asked before each fight; not, and the fight is played.
  spent(): boolean {
    if (this.played >= this.most || (this.played > 0 && performance.now() > this.until)) { return true; }
    this.played++;
    return false;
  }
  // What a reckoning stopped for its budget throws. Made when first thrown, not as the module is loaded: an error made
  // at the engine's start captures the stack it is made on, the whole engine's script, and where a debugger is attached
  // (the browser lane's) that stack's places were worked out by parsing the 22 MB again (OR-7110).
  private static made?: Error;
  static get pending(): Error {
    return FightBudget.made ??= new Error('one fight played; the reckoning goes on at the next step');
  }
}
