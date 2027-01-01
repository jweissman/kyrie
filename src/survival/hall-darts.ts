import { HallBites } from './hall-bites';
import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import { HallTurns } from './hall-turns';
import type { Body, Place } from './hall-types';

// Rats and wolves that spring (OR-14292, OR-14330): one that has come near crouches for a moment, which can be
// seen, and then darts at where whoever plays was, much quicker than they are, and is
// past them if they have stepped aside.
export class HallDarts implements Mind {
  // From how far off one springs, in squares; for how long it crouches and darts, and waits after, in seconds; and how
  // much quicker than it runs it is then.
  // How far past them it goes. A wolf springs from further, further past them, and much oftener.
  private static readonly rat = { off: { least: 2.2, most: 5.5 }, crouches: 0.3, darts: 0.4,
    waits: { least: 4, more: 5 }, quicker: 2.1, past: 1.2 } as const;
  private static readonly wolf = { off: { least: 2.5, most: 8 }, crouches: 0.4, darts: 0.5,
    waits: { least: 1.5, more: 2 }, quicker: 2.2, past: 3 } as const;
  private readonly turns = new HallTurns(1.35, 0.72);
  private readonly does = new WeakMap<Body, { until: number; to?: Place }>();
  constructor(private readonly nerves: Nerves) {}
  on(all: readonly Body[], tick: number): void {
    for (const foe of all) { if (HallBites.has(foe.kind)) { this.minds(foe, tick); } }
  }
  private minds(foe: Body, tick: number): void {
    // Each has its own time, so that they never spring together.
    const own = HallNames.number(foe.fighter.id) * 0.618 % 1, { waits, crouches, darts, off, past,
      quicker } = HallDarts[foe.kind === 'wolf' ? 'wolf' : 'rat'];
    const does = this.does.get(foe) ?? { until: tick + own * waits.more * HallClock.ticks };
    this.does.set(foe, does);
    if (foe.to === 'stays' && does.to) {
      if (tick < does.until) { return; }
      [foe.to, foe.quick, does.until] = [does.to, quicker, tick + Math.round(darts * HallClock.ticks)];
      return;
    }
    if (foe.to) {
      if (tick < does.until && HallSpace.far(foe.at, foe.to as Place) > 0.3) { return; }
      [foe.to, foe.quick, does.to] = [undefined, undefined, undefined];
      does.until = tick + (waits.least + waits.more * own) * HallClock.ticks;
      return;
    }
    if (tick < does.until || !this.turns.free(tick)) { return; }
    const { ground, say, whom } = this.nerves, { at } = whom(foe), far = HallSpace.far(foe.at, at);
    if (far < off.least || far > off.most || !ground.clear(foe.at, at)) { return; }
    this.turns.takes(tick);
    does.to = HallSpace.toward(foe.at, at, far + past);
    [foe.to, does.until] = ['stays', tick + Math.round(crouches * HallClock.ticks)];
    say({ kind: 'crouches', who: foe.fighter.id });
  }
}
