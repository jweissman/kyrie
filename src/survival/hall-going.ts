import { HallClock } from './hall-clock';
import type { Place } from './hall-types';

// How whoever plays goes about, as anybody can see who watches them for a moment (DR-729): so a foe can tell where they
// will be, if they go on so. Nobody looks ahead in the first minute, which is a kind one, and each further ahead after
// it than they did, until they look as far as they have to. Whoever turns is not there.
export class HallGoing {
  // From when they look ahead, and for how long they are learning to, in seconds; and how much of how they go is known
  // by how they went in the last tick; and how far round one is thought to turn in a second at the most.
  static readonly from = 60;
  private static readonly learns = 90;
  private static readonly lately = 0.15;
  private static readonly most = 2.5;
  private was?: Place;
  private tick = 0;
  // In squares a second; and how far round they turn in one.
  private by: Place = [0, 0];
  private turns = 0;
  on(at: Place, tick: number): void {
    const { was = at, by: [x, y] } = this, { lately } = HallGoing, { ticks } = HallClock;
    const dx = (at[0] - was[0]) * ticks, dy = (at[1] - was[1]) * ticks, goes = Math.hypot(x, y) * Math.hypot(dx, dy);
    [this.was, this.tick] = [at, tick];
    // How far the way they go now is from how they went, which is behind it by as many ticks as it is the mean of.
    const aside = goes > 1 ? Math.atan2(x * dy - y * dx, x * dx + y * dy) * ticks * lately : 0;
    this.turns += (Math.max(-HallGoing.most, Math.min(HallGoing.most, aside)) - this.turns) * lately;
    this.by = [x + (dx - x) * lately, y + (dy - y) * lately];
  }
  // Round, if they go round.
  soon(ahead: number): Place {
    const { was: [x, y] = [0, 0], by: [dx, dy], turns } = this, { from, learns } = HallGoing;
    const seconds = ahead * Math.min(1, (this.tick / HallClock.ticks - from) / learns);
    if (seconds <= 0) { return [x, y]; }
    // The middle of an arc lies half its turn aside; and the way they went is a little old.
    const round = turns * (seconds / 2 + 1 / HallGoing.lately / HallClock.ticks), half = turns * seconds / 2;
    const long = Math.abs(half) > 0.01 ? seconds * Math.sin(half) / half : seconds;
    const [c, s] = [Math.cos(round), Math.sin(round)];
    return [x + (dx * c - dy * s) * long, y + (dx * s + dy * c) * long];
  }
}
