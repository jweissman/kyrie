import type { Point } from 'kyr-cartographer';
import { HallClock } from '../../../src/survival/hall-clock';
import type { Heard, Runs } from './hall-rules';
import type { Film } from './hall-told';

// A film for a play, in place of the rules (HallRules): what they said at each tick of it is heard again as its time
// comes.
export class HallFilmed implements Runs {
  you?: Runs['you'];
  constructor(readonly calling: Runs['calling']) {}
  all: Film['all'] = [];
  private gone = 0;
  private heard = 0;
  opens(): void { [this.gone, this.heard, this.you] = [0, 0, this.all[0]?.you]; }
  on(ms: number): void { this.gone += ms; }
  does(): void { /* Nobody plays it. */ }
  get over(): boolean { return this.heard >= this.all.length; }
  // Which way whoever is in it goes now.
  get heading(): Point | undefined {
    const was = this.all[this.heard - 1], is = this.all[this.heard];
    return was && is && was.at[0] !== is.at[0] ? [is.at[0] - was.at[0], is.at[1] - was.at[1]] : undefined;
  }
  taken(): readonly Heard[] {
    const to = Math.min(this.all.length, Math.floor(this.gone * HallClock.ticks / 1000));
    const some = this.all.slice(this.heard, to);
    this.heard = Math.max(this.heard, to);
    this.you = some.at(-1)?.you ?? this.you;
    return some;
  }
}
