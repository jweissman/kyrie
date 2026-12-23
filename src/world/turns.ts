// Long work done a part at a time (a generator that yields where it may be left), whole at once, or giving the loop a
// turn between its parts where it has held it long enough: a country drawn ahead while the player reads had held the
// engine's worker for as long as its writing took, and a press made meanwhile waited behind the whole of it (OR-8500).
type Run = <T>(run: () => T) => T;
export class Turns {
  private since = performance.now();
  // ms: how long the loop is held before a turn is given.
  constructor(private readonly ms = 12) {}
  static whole<T>(work: Generator<unknown, T>): T {
    for (;;) {
      const step = work.next();
      if (step.done) { return step.value; }
    }
  }
  // Each part is done within (what must hold while a part is written and not between two: ModuleSource.written).
  async through<T>(work: Generator<unknown, T>, within?: Run): Promise<T> {
    for (;;) {
      const step = within ? within(() => work.next()) : work.next();
      if (step.done) { return step.value; }
      await this.take();
    }
  }
  // A turn of the loop, where it is due.
  async take(): Promise<void> {
    if (performance.now() - this.since < this.ms) { return; }
    await new Promise<void>(resolve => { setTimeout(resolve, 0); });
    this.since = performance.now();
  }
}
