import { HallSound } from '../arenas/hall/hall-sound';
import type { SolidPlace, V } from './solid-types';

// Stones over a stream that give each a note when a foot is set on it, the lowest first, and send a ring out over the
// water. It is heard only where sound has been asked for (HallSound); the ring is seen by everybody.
export class StoneNotes {
  // Five notes, no two of which are at odds: one can cross in any order.
  private static readonly pitches = [293.7, 329.6, 392, 440, 523.3];
  private sound?: HallSound;
  private on = -1;
  private last: readonly [number, number, number, number] = [0, 0, 0, -99];
  // Where the last was, and how many seconds ago it was trodden on, as the card is told it. who: where whoever plays
  // stands.
  struck({ sounds = [] }: Pick<SolidPlace, 'sounds'>, [x, y, z]: V, seconds: number): readonly number[] {
    const on = Math.abs(z) > 0.5 ? -1 : sounds.findIndex(([a, b, far]) => Math.hypot(x - a, y - b) < far + 0.06);
    if (on >= 0 && on !== this.on) {
      const [a, b] = sounds[on]!;
      this.last = [a, b, 0, seconds];
      (this.sound ??= new HallSound()).chimes(StoneNotes.pitches[on % StoneNotes.pitches.length]!);
    }
    this.on = on;
    const [a, b, c, at] = this.last, age = seconds - at;
    return [a, b, c, age < 0 || age > 20 ? 20 : age];
  }
}
