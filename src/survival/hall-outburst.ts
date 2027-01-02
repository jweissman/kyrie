import { HallClock } from './hall-clock';
import { HallFireball } from './hall-fireball';
import type { Body } from './hall-types';

// A ball that answers a blow (DR-758): it is never thrown, but bursts about whoever plays as they are struck, on all
// who stand near them, and harms them not at all. Where it is forked the second bursts where the blow came from.
export class HallOutburst extends HallFireball {
  // How much of a thrown one's reach it has, and how many seconds are between two.
  static readonly is = { large: 0.7, rests: 5 } as const;
  private by?: Body | undefined;
  blown(by: Body, tick: number): void { if (tick >= this.ready) { this.by ??= by; } }
  override on(tick: number): void {
    this.lands(tick);
    const { by, around: { player: { at } }, far, cast: { many, when } } = this, { large, rests } = HallOutburst.is;
    if (!by || tick < this.ready) { return; }
    this.by = undefined;
    this.ready = tick + Math.round(rests * HallClock.ticks);
    const to = [at, by.at].slice(0, many);
    for (const one of to) { this.sets(one, far * large, tick + Math.round(when * HallClock.ticks)); }
  }
}
