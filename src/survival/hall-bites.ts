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
  // bit: when it last had its turn.
  private readonly does = new WeakMap<Body, { from: number; until?: number; bit: number }>();
  constructor(private readonly nerves: Nerves, private readonly rested: (foe: Body) => boolean) {}
  static has(kind?: FoeKind): boolean { return !kind || kind === 'rat' || kind === 'wolf'; }
  on(all: readonly Body[], tick: number): void {
    const would = all.filter(f => HallBites.has(f.kind) && !f.flung && f.pace && this.bites(f, tick));
    if (!would.length || !this.turns.free(tick)) { return; }
    // Whoever has waited the longest, or the same few would bite for all, and nobody else who stands by them.
    const foe = would.reduce((a, b) => this.does.get(b)!.bit < this.does.get(a)!.bit ? b : a);
    const does = this.does.get(foe)!;
    this.turns.takes(tick);
    [does.until, does.bit] = [tick + Math.round(HallBites.takes.gathers * HallClock.ticks), tick];
    this.nerves.say({ kind: 'crouches', who: foe.fighter.id });
  }
  // Whether one would begin to, if it had its turn.
  private bites(foe: Body, tick: number): boolean {
    const { nerves: { strikes, soon } } = this, whom = this.nerves.whom(foe);
    const { gathers, misses, past } = HallBites.takes;
    const does = this.does.get(foe) ?? { from: 0, bit: -Infinity };
    this.does.set(foe, does);
    if (does.until === undefined) {
      if (tick < does.from || !this.rested(foe)
        || !this.near(foe, whom) && !this.near(foe, { ...whom, at: soon(gathers, whom) })) { return false; }
      if (foe.quick) { strikes(foe, whom); return false; }
      return true;
    }
    if (tick < does.until) { return false; }
    [does.until, does.from] = [undefined, tick + misses * HallClock.ticks];
    if (this.near(foe, whom, past)) { strikes(foe, whom); }
    return false;
  }
  // Whether one could bite somebody where they are, or will be.
  private near(foe: Body, { at, round }: Target, past = 0): boolean {
    return HallSpace.far(foe.at, at) - foe.round - round <= (foe.reach ?? HallSpace.blow) + past
      && this.nerves.ground.clear(foe.at, at);
  }
}
