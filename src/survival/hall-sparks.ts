import { HallClock } from './hall-clock';
import { HallLeft } from './hall-left';
import { HallSpace } from './hall-space';
import type { Body, Ground, Happening, Place } from './hall-types';

// A spark that lies where somebody fell, or is on its way to whoever plays, or to a foe that gathers them.
// since: for how many ticks it has come.
export interface Spark { id: number; at: Place; comes?: true; since?: number; to?: Body }

// What the fallen leave (OR-14055): each lies where it is until whoever plays is near, and then comes to them.
export class HallSparks {
  // From how far off one comes, in squares; and how far it goes in a second: slowly at first, and then quicker than any
  // legs.
  reach = 5;
  private static readonly pace = { from: 4, more: 36, most: 26 } as const;
  // How fast one goes that has come for so many seconds.
  static goes(seconds: number): number {
    const { from, more, most } = HallSparks.pace;
    return Math.min(most, from + more * seconds);
  }
  // All that lie no further off than that come, as they do at a level.
  calls([x, y]: Place, [wide, tall]: Place): void {
    for (const s of this.lying) {
      if (s.comes || Math.abs(s.at[0] - x) > wide || Math.abs(s.at[1] - y) > tall) { continue; }
      s.comes = true;
      this.say({ kind: 'comes', spark: s.id });
    }
  }
  private static readonly aside = 0.65;
  private static readonly round = 0.2;
  // From how far off a foe that gathers them has one come, past its own width; and how fast it comes.
  private static readonly gathers = { reach: 2.6, pace: 5 } as const;
  // How many each such foe has.
  private readonly with = new WeakMap<Body, number>();
  lying: Spark[] = [];
  private many = 0;
  constructor(private readonly ground: Ground, private readonly say: (what: Happening) => void) {}
  // Left a little aside of whoever fell, each another way, so that it is not taken for a part of them.
  // n: of how many that are left at once it is, which lie the wider.
  leaves(from: Place, n = 1): void {
    const turn = (this.many + 1) * 2.39996, { round } = HallSparks, aside = HallSparks.aside * Math.sqrt(n);
    this.lays(new HallLeft(this.ground, from, round).at({ turn, aside }));
  }
  lays(at: Place): void {
    const id = ++this.many;
    this.lying.push({ id, at });
    this.say({ kind: 'leaves', spark: id, at });
  }
  // What a foe had gathered, which is left again where it falls.
  had(foe: Body): number { return this.with.get(foe) ?? 0; }
  // Those that lie near a foe go to it, and it has them until it falls. Whoever plays has a spark before it does.
  gathers(foes: readonly Body[]): void {
    const { reach, pace } = HallSparks.gathers;
    for (const s of this.lying) {
      const to = s.comes ? undefined : foes.find(f => HallSpace.far(s.at, f.at) < f.round + reach);
      if (to && !s.to) { s.to = to; this.say({ kind: 'comes', spark: s.id, to: to.fighter.id }); }
      if (!s.to || s.comes) { continue; }
      if (!foes.includes(s.to)) { delete s.to; continue; }
      s.at = HallSpace.toward(s.at, s.to.at, Math.min(pace / HallClock.ticks, HallSpace.far(s.at, s.to.at)));
    }
    this.lying = this.lying.filter(s => {
      if (s.comes || !s.to || HallSpace.far(s.at, s.to.at) > 0.3) { return true; }
      this.with.set(s.to, this.had(s.to) + 1);
      return false;
    });
  }
  // A tick of them all: how many have come to whoever plays.
  on(you: Place): number {
    const before = this.lying.length;
    this.lying = this.lying.filter(s => {
      const far = HallSpace.far(s.at, you);
      if (!s.comes && far <= this.reach) { s.comes = true; this.say({ kind: 'comes', spark: s.id }); }
      const by = HallSparks.goes((s.since ?? 0) / HallClock.ticks) / HallClock.ticks;
      if (s.comes) { [s.since, s.at] = [(s.since ?? 0) + 1, HallSpace.toward(s.at, you, Math.min(by, far))]; }
      return !s.comes || far > by;
    });
    return before - this.lying.length;
  }
}
