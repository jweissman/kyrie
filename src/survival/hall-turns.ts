import { HallClock } from './hall-clock';

// Whose turn it is to strike (OR-14330). However many are about whoever plays, so much time lies between one that
// begins and the next, and less and less of it as a run goes on: what comes is so seen one by one, and whoever is
// hemmed in has a moment to break out of it.
export class HallTurns {
  private last = -Infinity;
  // first: how many seconds lie between two at first; left: how much of that after each half minute.
  constructor(private readonly first: number, private readonly left: number) {}
  // Whether it is anybody's turn.
  free(tick: number): boolean {
    return tick - this.last >= HallClock.ticks * this.first * this.left ** (tick / HallClock.ticks / 30);
  }
  takes(tick: number): void { this.last = tick; }
}
