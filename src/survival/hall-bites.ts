import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Mind, Nerves, Target } from './hall-standing';
import { HallTurns } from './hall-turns';
import type { Body, FoeKind } from './hall-types';

// What bites (OR-14330): one that has come up against whoever plays is seen to gather itself, and bites a moment after
// if they are still there. It does so too before one who runs at it, as anybody can see that they do. One that springs
// (HallDarts) has been seen to already, and bites as it comes.
export class HallBites implements Mind {
  // For how long it is seen to before it bites, and how long it rests after one that met nobody, in seconds; and how
  // much further its teeth go than it stood when it began, in squares.
  private static readonly takes = { gathers: 0.25, misses: 0.4, past: 0.1 } as const;
  private readonly turns = new HallTurns(0.68, 0.8);
  private readonly does = new WeakMap<Body, { from: number; until?: number }>();
  constructor(private readonly nerves: Nerves, private readonly rested: (foe: Body) => boolean) {}
  static has(kind?: FoeKind): boolean { return !kind || kind === 'rat' || kind === 'wolf'; }
  on(all: readonly Body[], tick: number): void {
    for (const foe of all) { if (HallBites.has(foe.kind) && !foe.flung && foe.pace) { this.bites(foe, tick); } }
  }
  private bites(foe: Body, tick: number): void {
    const { nerves: { say, strikes, soon } } = this, whom = this.nerves.whom(foe);
    const { gathers, misses, past } = HallBites.takes;
    const does = this.does.get(foe) ?? { from: 0 };
    this.does.set(foe, does);
    if (does.until === undefined) {
      if (tick < does.from || !this.rested(foe)
        || !this.near(foe, whom) && !this.near(foe, { ...whom, at: soon(gathers, whom) })) { return; }
      if (foe.quick) { strikes(foe, whom); return; }
      if (!this.turns.free(tick)) { return; }
      this.turns.takes(tick);
      does.until = tick + Math.round(gathers * HallClock.ticks);
      say({ kind: 'crouches', who: foe.fighter.id });
      return;
    }
    if (tick < does.until) { return; }
    [does.until, does.from] = [undefined, tick + misses * HallClock.ticks];
    if (this.near(foe, whom, past)) { strikes(foe, whom); }
  }
  // Whether one could bite somebody where they are, or will be.
  private near(foe: Body, { at, round }: Target, past = 0): boolean {
    return HallSpace.far(foe.at, at) - foe.round - round <= (foe.reach ?? HallSpace.blow) + past
      && this.nerves.ground.clear(foe.at, at);
  }
}
