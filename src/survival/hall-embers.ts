import { HallClock } from './hall-clock';
import { HallFireball } from './hall-fireball';
import { HallSpace } from './hall-space';
import type { Body } from './hall-types';

// A ball in the first place (DR-758): one small one after another, as fast as they can be thrown, at whoever is
// nearest. Each bursts on those beside them alone, and so it is thrown nearer than a great one could be.
export class HallEmbers extends HallFireball {
  // How far about each bursts, in squares; how far it is thrown; how many seconds from one to the
  // next; with how much of the whole force; and how far apart two are that go at once.
  private static readonly is = { far: 1.7, reach: 8, every: 0.5, force: 0.3, apart: 2 } as const;
  pace = 1;
  protected override get far(): number { return HallEmbers.is.far * this.cast.large; }
  override on(tick: number): void {
    const { every, force } = HallEmbers.is, { around, cast, far } = this;
    this.lands(tick);
    const to = tick < this.ready ? [] : this.whom();
    if (!to.length) { return; }
    this.ready = tick + Math.round(every * HallClock.ticks);
    for (const from of around.casters()) {
      for (const foe of to) {
        this.hurls(from, { to: this.soon(foe), far, force: cast.force * cast.many * force, on: cast.on }, tick);
      }
    }
  }
  // The nearest, and as many others, each some way from those before.
  private whom(): Body[] {
    const { around: { player: { at }, foes }, cast: { many } } = this, { reach, apart } = HallEmbers.is;
    const out: Body[] = [], all = foes().map(foe => ({ foe, far: HallSpace.far(foe.at, at) }))
      .filter(({ foe, far }) => far <= reach && this.seen(foe)).sort((a, b) => a.far - b.far);
    for (const { foe } of all) {
      if (out.length < many && out.every(o => HallSpace.far(o.at, foe.at) >= apart)) { out.push(foe); }
    }
    return out;
  }
}
