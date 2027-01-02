import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, FoeKind, Place } from './hall-types';

// A blow that is up, where it comes down, and when.
interface Raised { at: Place; until: number; wide: number }

// Blows that can be seen coming (OR-14280, OR-14330): whoever has come near enough lifts what is in their hand, and it
// comes down where whoever plays would be by then if they went on as they did, on them if they are there.
export class HallBlows implements Mind {
  // How far one reaches, past the width of both, and how wide the blow falls, in squares; how long it is up, and how
  // long whoever struck rests after it, in seconds. An ogre's takes a third of what
  // somebody has, and is the longest up.
  static readonly of: Partial<Record<FoeKind, { reach: number; wide: number; up: number; rests: number }>> = {
    ogre: { reach: 1.5, wide: 1.25, up: 0.9, rests: 1 },
    goblin: { reach: 0.6, wide: 0.55, up: 0.4, rests: 0.8 },
    zombie: { reach: 0.5, wide: 0.6, up: 0.5, rests: 0.6 },
    gnoll: { reach: 1, wide: 0.8, up: 0.45, rests: 0.7 },
  };
  private readonly does = new WeakMap<Body, { from: number; raised?: Raised }>();
  constructor(private readonly nerves: Nerves) {}
  // An ogre asks by itself, having its own way about the hall (HallOgres).
  on(all: readonly Body[], tick: number): void {
    for (const foe of all) { if (foe.kind !== 'ogre' && !this.strikes(foe, tick)) { this.goes(foe); } }
  }
  private goes(foe: Body): void { if (foe.kind && HallBlows.of[foe.kind]) { foe.to = undefined; } }
  // The blows that are up, and where each comes down.
  raised(all: readonly Body[]): readonly Raised[] {
    return all.flatMap(foe => this.does.get(foe)?.raised ?? []);
  }
  // Whether one is at a blow in this tick, and so stays where it is.
  strikes(foe: Body, tick: number): boolean {
    const { nerves: { ground, say, soon } } = this, is = foe.kind && HallBlows.of[foe.kind];
    if (!is) { return false; }
    const whom = this.nerves.whom(foe), does = this.does.get(foe) ?? { from: 0 };
    const on = soon(is.up, whom), far = HallSpace.far(foe.at, on);
    this.does.set(foe, does);
    if (does.raised) {
      foe.to = 'stays';
      if (tick >= does.raised.until) {
        this.falls(foe, does.raised);
        [does.raised, does.from] = [undefined, tick + is.rests * HallClock.ticks];
      }
      return true;
    }
    if (tick < does.from
      || far - foe.round - whom.round > is.reach || !ground.clear(foe.at, whom.at)) {
      return false;
    }
    const at = HallSpace.toward(foe.at, on, Math.min(far, foe.round + is.reach));
    does.raised = { at, until: tick + Math.round(is.up * HallClock.ticks), wide: is.wide };
    foe.to = 'stays';
    say({ kind: 'raises', who: foe.fighter.id, at, wide: is.wide });
    return true;
  }
  // On all who are where it comes down, and not on the one alone that it was meant for.
  private falls(foe: Body, { at, wide }: Raised): void {
    const { nerves: { those, say, strikes } } = this;
    say({ kind: 'smites', who: foe.fighter.id, at });
    for (const one of those()) { if (HallSpace.far(at, one.at) <= wide + one.round / 2) { strikes(foe, one); } }
  }
}
