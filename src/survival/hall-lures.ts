import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around } from './hall-standing';
import type { Body, Likeness } from './hall-types';

// One that foes go after in place of whoever plays. met: at which tick it is caught, once somebody is at it; clear:
// until which nobody catches it.
export interface Lure extends Likeness { met?: number; clear?: number }

// How foes are drawn off by whoever only looks like whoever plays (DR-727).
export class HallLures {
  // From how far off they draw anybody; how near one is that is at it, past its width; and for how long it stands to
  // that, in seconds.
  private static readonly is = { near: 7, reach: 0.9, struck: 0.6 } as const;
  private led = new Set<Body>();
  constructor(private readonly around: Around) {}
  // Whoever is nearer to one of them than to whoever plays goes after it. One that stands to a blow, or to throw, is
  // not moved from it.
  leads(those: readonly Lure[], all: readonly Body[], tick: number): void {
    const { near, reach, struck } = HallLures.is, { player: { at } } = this.around, led = new Set<Body>();
    for (const foe of those.length ? all : []) {
      const one = those.reduce((a, b) => HallSpace.far(a.at, foe.at) <= HallSpace.far(b.at, foe.at) ? a : b);
      const far = HallSpace.far(one.at, foe.at);
      // A wolf goes by the nose, and after nobody else.
      if (foe.kind === 'wolf' || foe.to === 'stays' || far > near || far > HallSpace.far(at, foe.at) + 1) { continue; }
      foe.to = one.at;
      led.add(foe);
      if (far < reach + foe.round && tick > (one.clear ?? -1)) { one.met ??= tick + struck * HallClock.ticks; }
    }
    for (const foe of this.led) { if (!led.has(foe) && foe.to !== 'stays') { foe.to = undefined; } }
    this.led = led;
  }
}
