// One arena made ready at a time, and by one painter.
export class ArenaTurns {
  private last: Promise<unknown> = Promise.resolve();
  // How many are waited for, the one that is under way among them.
  waiting = 0;
  async take(work: () => Promise<void>): Promise<void> {
    this.waiting++;
    const done = this.last.then(work).finally(() => { this.waiting--; });
    this.last = done.catch(() => undefined);
    return done;
  }
}
