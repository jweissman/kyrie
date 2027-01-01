import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Ground, Happening, Place } from './hall-types';

// A spark that lies where somebody fell, or is on its way to whoever plays.
export interface Spark { id: number; at: Place; comes?: true }

// What the fallen leave (OR-14055): each lies where it is until whoever plays is near, and then comes to them.
export class HallSparks {
  // From how far off one comes, in squares; and how far it goes in a second, which no legs outrun.
  reach = 2;
  private static readonly pace = 16;
  private static readonly aside = 0.65;
  private static readonly round = 0.2;
  lying: Spark[] = [];
  private many = 0;
  constructor(private readonly ground: Ground, private readonly say: (what: Happening) => void) {}
  // Left a little aside of whoever fell, each another way, so that it is not taken for a part of them.
  leaves(from: Place): void {
    const id = ++this.many, turn = id * 2.39996, { aside, round } = HallSparks;
    const at = this.ground.stood([from[0] + Math.cos(turn) * aside, from[1] + Math.sin(turn) * aside], round);
    this.lying.push({ id, at });
    this.say({ kind: 'leaves', spark: id, at });
  }
  // A tick of them all: how many have come to whoever plays.
  on(you: Place): number {
    const before = this.lying.length, by = HallSparks.pace / HallClock.ticks;
    this.lying = this.lying.filter(s => {
      const far = HallSpace.far(s.at, you);
      if (!s.comes && far <= this.reach) { s.comes = true; this.say({ kind: 'comes', spark: s.id }); }
      if (s.comes) { s.at = HallSpace.toward(s.at, you, Math.min(by, far)); }
      return !s.comes || far > by;
    });
    return before - this.lying.length;
  }
}
