import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, Place } from './hall-types';

// Rats that spring (OR-14292): one that has come near crouches for a moment, which can be seen, and then darts at where
// whoever plays was, much quicker than they are, and is past them if they have stepped aside.
export class HallDarts implements Mind {
  // From how far off one springs, in squares; for how long it crouches and darts, and waits after, in seconds; and how
  // much quicker than it runs it is then.
  private static readonly off = { least: 2.2, most: 5.5 } as const;
  private static readonly crouches = 0.3;
  private static readonly darts = 0.4;
  private static readonly waits = { least: 2, more: 3 } as const;
  private static readonly quicker = 2.1;
  // How far past them it goes.
  private static readonly past = 1.2;
  private readonly does = new WeakMap<Body, { until: number; to?: Place }>();
  constructor(private readonly nerves: Nerves) {}
  on(all: readonly Body[], tick: number): void {
    for (const foe of all) { if (!foe.kind) { this.minds(foe, tick); } }
  }
  private minds(foe: Body, tick: number): void {
    // Each has its own time, so that they never spring together.
    const own = HallNames.number(foe.fighter.id) * 0.618 % 1, { waits, crouches, darts, off, past } = HallDarts;
    const does = this.does.get(foe) ?? { until: tick + own * waits.more * HallClock.ticks };
    this.does.set(foe, does);
    if (foe.to === 'stays' && does.to) {
      if (tick < does.until) { return; }
      [foe.to, foe.quick, does.until] = [does.to, HallDarts.quicker, tick + Math.round(darts * HallClock.ticks)];
      return;
    }
    if (foe.to) {
      if (tick < does.until && HallSpace.far(foe.at, foe.to as Place) > 0.3) { return; }
      [foe.to, foe.quick, does.to] = [undefined, undefined, undefined];
      does.until = tick + (waits.least + waits.more * own) * HallClock.ticks;
      return;
    }
    if (tick < does.until) { return; }
    const { player: { at }, ground, say } = this.nerves, far = HallSpace.far(foe.at, at);
    if (far < off.least || far > off.most || !ground.clear(foe.at, at)) { return; }
    does.to = HallSpace.toward(foe.at, at, far + past);
    [foe.to, does.until] = ['stays', tick + Math.round(crouches * HallClock.ticks)];
    say({ kind: 'crouches', who: foe.fighter.id });
  }
}
