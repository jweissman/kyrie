import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, Place } from './hall-types';

// A club that is up, and where it comes down: the middle of that, and when.
interface Raised { at: Place; until: number }

// Dead ogres (OR-14280): one goes slowly to where the most sparks lie and gathers them, and has them until it falls, so
// that whoever only keeps away is left with none (HallSparks). It strikes at whoever is near: the club
// is up for a second, and comes down where they were.
export class HallOgres implements Mind {
  // How far it reaches, past the width of both, and how wide the blow falls, in squares; how long the club is up, and
  // how long it rests after it, in seconds, as one that can do but one thing in a round.
  static readonly blow = { reach: 1.5, wide: 1.25, up: 0.6, rests: 1 } as const;
  // From how near it goes for whoever plays, in squares; how near one another sparks lie that are one heap; and how
  // many make one.
  private static readonly near = 5;
  private static readonly heap = { wide: 2.5, least: 3 } as const;
  private readonly does = new WeakMap<Body, { from: number; raised?: Raised; goal?: Place; looks: number }>();
  // sparks: where each lies.
  constructor(private readonly nerves: Nerves, private readonly sparks: () => readonly Place[]) {}
  on(all: readonly Body[], tick: number): void {
    for (const foe of all) { if (foe.kind === 'ogre') { this.minds(foe, tick); } }
  }
  // Where the clubs that are up come down.
  raised(all: readonly Body[]): readonly Place[] {
    return all.flatMap(foe => { const up = this.does.get(foe)?.raised; return up ? [up.at] : []; });
  }
  private minds(foe: Body, tick: number): void {
    const { nerves: { player, ground, say } } = this, { reach, up, rests, wide } = HallOgres.blow;
    const does = this.does.get(foe) ?? { from: 0, looks: 0 }, far = HallSpace.far(foe.at, player.at);
    this.does.set(foe, does);
    if (does.raised) {
      foe.to = 'stays';
      if (tick >= does.raised.until) {
        this.falls(foe, does.raised.at);
        [does.raised, does.from] = [undefined, tick + rests * HallClock.ticks];
      }
      return;
    }
    if (tick >= does.from && far - foe.round - player.round <= reach && ground.clear(foe.at, player.at)) {
      const at = HallSpace.toward(foe.at, player.at, Math.min(far, foe.round + reach));
      does.raised = { at, until: tick + up * HallClock.ticks };
      foe.to = 'stays';
      say({ kind: 'raises', who: foe.fighter.id, at, wide });
      return;
    }
    if (tick >= does.looks) { [does.goal, does.looks] = [this.heap(foe.at), tick + HallClock.ticks]; }
    const { goal } = does;
    foe.to = far < HallOgres.near || !goal ? undefined : HallSpace.far(foe.at, goal) < 0.4 ? 'stays' : goal;
  }
  private falls(foe: Body, at: Place): void {
    const { nerves: { player, say, strikes } } = this;
    say({ kind: 'smites', who: foe.fighter.id, at });
    if (HallSpace.far(at, player.at) <= HallOgres.blow.wide + player.round / 2) { strikes(foe, player); }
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
