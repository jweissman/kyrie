import { HallClock } from './hall-clock';

// Whose turn it is to strike (OR-14330). However many are about whoever plays, so much time lies between one that
// begins and the next, and less and less of it once a run has gone on for a minute: what comes is so seen one by
// one, and whoever is hemmed in has a moment to break out of it.
export class HallTurns {
  private last = -Infinity;
  // For how many half minutes it stays as it is at first.
  private static readonly stays = 2;
  // first: how many seconds lie between two at first; left: how much of that after each half minute from then on.
  constructor(private readonly first: number, private readonly left: number) {}
  // Whether it is anybody's turn.
  free(tick: number): boolean {
    const past = Math.max(0, tick / HallClock.ticks / 30 - HallTurns.stays);
    return tick - this.last >= HallClock.ticks * this.first * this.left ** past;
  }
  takes(tick: number): void { this.last = tick; }
}
