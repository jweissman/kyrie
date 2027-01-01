import { HallClock } from './hall-clock';
import { HallImages } from './hall-images';
import { HallLures, type Lure } from './hall-lures';
import { HallSpace } from './hall-space';
import type { Around } from './hall-standing';
import type { Body, Place } from './hall-types';

// Mirror Image in the aura (DR-737). Fork there has many pale images close about whoever plays; this is one, as plain to
// see as they are, that goes as they would in a mirror: to the right as they go to the left, and away as they come. So
// whoever plays leads it by going the other way, and it leads the crowd; and it casts a missile as they do. It is
// gone once it has been struck as often as the rules have images of it.
export class HallMirror extends HallImages {
  // How far from the glass between them each is, at the least and at the most, in squares; how quickly it goes at the
  // most, in a second; and for how long after a blow it cannot be struck again, in seconds.
  private static readonly off = { least: 1.2, most: 3.3, pace: 14, clear: 0.8 } as const;
  private glass: Place = [0, 0];
  private one?: Lure;
  private readonly lures: HallLures;
  constructor(_ability: string, private readonly by: Around) {
    super(by);
    this.lures = new HallLures(by);
  }
  get shown(): readonly Lure[] { return this.one ? [this.one] : []; }
  override on(tick: number): void {
    super.on(tick);
    const { one, by: { player: { at }, say } } = this;
    if (!this.many) { this.one = undefined; return; }
    if (!one) { this.comes(tick); return; }
    if (one.met !== undefined && tick >= one.met) {
      this.spends();
      [one.met, one.clear] = [undefined, tick + HallMirror.off.clear * HallClock.ticks];
      say({ kind: 'shivers', who: one.id, at: one.at, left: this.many });
      if (!this.many) { this.one = undefined; return; }
    }
    this.goes(one, at);
  }
  // Out of whoever plays, to one side of the way they go.
  private comes(tick: number): void {
    const { by: { player: { at: [x, y] }, way, say } } = this, [dx, dy] = way(), { least } = HallMirror.off;
    this.glass = [x - dy * least, y + dx * least];
    this.one = { id: 'mirrored', as: 'double', at: [x, y], clear: tick + HallMirror.off.clear * HallClock.ticks };
    say({ kind: 'steps', who: this.one.id, at: [x, y], way: [-dy, dx] });
  }
  // The glass stays where it is while they are neither too near it nor too far off, and else goes with them.
  private goes(one: Lure, at: Place): void {
    const { least, most, pace } = HallMirror.off, off = HallSpace.far(at, this.glass);
    const far = Math.max(least, Math.min(most, off));
    if (far !== off) { this.glass = HallSpace.toward(at, off < 1e-6 ? one.at : this.glass, far); }
    const [x, y] = this.glass, to: Place = [2 * x - at[0], 2 * y - at[1]], left = HallSpace.far(one.at, to);
    const { ground, player: { round } } = this.by;
    one.at = ground.stood(HallSpace.toward(one.at, to, Math.min(left, pace / HallClock.ticks)), round);
  }
  leads(all: readonly Body[], tick: number): void { this.lures.leads(this.shown, all, tick); }
  override ends(): void { super.ends(); this.one = undefined; }
}
