import type { HallBlows } from './hall-blows';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, Place } from './hall-types';

// Dead ogres (OR-14280): one goes slowly to where the most sparks lie and gathers them, and has them until it falls, so
// that whoever only keeps away is left with none (HallSparks). It strikes at whoever is near: the club
// is up for a second, and comes down where they were.
export class HallOgres implements Mind {
  // From how near it goes for whoever plays, in squares; how near one another sparks lie that are one heap; and how
  // many make one.
  private static readonly near = 5;
  private static readonly heap = { wide: 2.5, least: 3 } as const;
  private readonly does = new WeakMap<Body, { goal?: Place; looks: number }>();
  // blows: its club, as of all who strike so. sparks: where each lies.
  constructor(private readonly nerves: Nerves, private readonly blows: HallBlows,
    private readonly sparks: () => readonly Place[]) {}
  on(all: readonly Body[], tick: number): void {
    for (const foe of all) { if (foe.kind === 'ogre') { this.minds(foe, tick); } }
  }
  private minds(foe: Body, tick: number): void {
    const does = this.does.get(foe) ?? { looks: 0 }, far = HallSpace.far(foe.at, this.nerves.whom(foe).at);
    this.does.set(foe, does);
    if (this.blows.strikes(foe, tick)) { return; }
    if (tick >= does.looks) { [does.goal, does.looks] = [this.heap(foe.at), tick + HallClock.ticks]; }
    const { goal } = does;
    foe.to = far < HallOgres.near || !goal ? undefined : HallSpace.far(foe.at, goal) < 0.4 ? 'stays' : goal;
  }
  // The spark that the most others lie about, and the nearer the better.
  private heap(from: Place): Place | undefined {
    const all = this.sparks().filter(at => this.nerves.ground.clear(from, at)), { wide, least } = HallOgres.heap;
    let best: Place | undefined, most = -Infinity;
    for (const at of all) {
      let many = 0;
      for (const other of all) { if (HallSpace.far(at, other) < wide) { many++; } }
      const worth = many - HallSpace.far(at, from) * 0.3;
      if (many >= least && worth > most) { [best, most] = [at, worth]; }
    }
    return best;
  }
}
