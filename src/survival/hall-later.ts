import type { Cast } from '../rules/charms';
import { HallClock } from './hall-clock';

// What a casting does in its time (Cast.when), and once more for each echo of it, with half the force each time.
export class HallLater {
  private all: { at: number; force: number }[] = [];
  constructor(private readonly apart: number) {}
  sets(tick: number, { when, again, force }: Cast): void {
    for (let n = 0; n <= again; n++) {
      this.all.push({ at: tick + Math.round((when + n * this.apart) * HallClock.ticks), force: force / 2 ** n });
    }
  }
  // With what force each goes off whose time has come.
  due(tick: number): number[] {
    const due = this.all.filter(l => tick >= l.at);
    this.all = this.all.filter(l => tick < l.at);
    return due.map(l => l.force);
  }
}
