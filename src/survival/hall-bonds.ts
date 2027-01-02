import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, Place } from './hall-types';

// Those who come together and keep together (DR-745): of a pack one in so many waits, out of reach, until the others
// have whoever plays turned to them; and a guard does not leave the adept that it came with, so that whoever would come
// to that one has to come by it.
export class HallBonds implements Mind {
  // Of how many wolves one waits; how far off; and for how long at the most, in seconds.
  private static readonly waiting = { one: 5, off: 10, long: 9 } as const;
  // How far from an adept its guard goes out; from how near to either of them whoever plays is gone for; and how many
  // keep by one.
  private static readonly guards = { out: 1.8, near: 4.5, many: 4 } as const;
  private readonly by = new WeakMap<Body, Body>();
  private from = 0;
  constructor(private readonly nerves: Nerves) {}
  // Since when the wave has come in which they are.
  waits(from: number): void { this.from = from; }
  on(all: readonly Body[], tick: number): void {
    const wolves = all.filter(f => f.kind === 'wolf'), adepts = all.filter(f => f.kind === 'adept');
    const { one, long } = HallBonds.waiting;
    if (tick - this.from < long * HallClock.ticks) {
      for (const wolf of wolves) { if (HallNames.number(wolf.fighter.id) % one === 0) { this.off(wolf); } }
    }
    if (adepts.length) { for (const foe of all) { if (foe.kind === 'gnoll') { this.keeps(foe, adepts); } } }
  }
  // About whoever plays on its own side, and no nearer.
  private off(wolf: Body): void {
    const { at } = this.nerves.whom(wolf), { off } = HallBonds.waiting, far = HallSpace.far(wolf.at, at);
    if (far < off + 2) { wolf.to = far > off - 1 ? 'stays' : HallSpace.toward(at, wolf.at, off); }
  }
  private keeps(foe: Body, adepts: readonly Body[]): void {
    const { out, near, many } = HallBonds.guards, { at } = this.nerves.whom(foe);
    let ward = this.by.get(foe);
    if (!ward || !adepts.includes(ward)) {
      ward = adepts.filter(a => adepts.length === 1 || this.kept(a) < many)
        .reduce<Body | undefined>((a, b) => a && HallSpace.far(a.at, foe.at) < HallSpace.far(b.at, foe.at) ? a : b,
        undefined);
      if (!ward) { return; }
      this.by.set(foe, ward);
      this.count.set(ward, this.kept(ward) + 1);
    }
    if (foe.to === 'stays' || Math.min(HallSpace.far(ward.at, at), HallSpace.far(foe.at, at)) < near) { return; }
    const to: Place = HallSpace.toward(ward.at, at, out);
    foe.to = HallSpace.far(foe.at, to) < 0.5 ? 'stays' : to;
  }
  private readonly count = new WeakMap<Body, number>();
  private kept(adept: Body): number { return this.count.get(adept) ?? 0; }
}
