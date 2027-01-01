import { HallClock } from './hall-clock';
import { HallLures, type Lure } from './hall-lures';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Likeness, Place } from './hall-types';

// Fork alone in the slots that are one's own, and not a spell's (DR-727). By a timer two likenesses of whoever plays
// run out to either side, and draw off the foes who are near, until one is struck or a few seconds have gone by.
export class HallDecoys implements Stands {
  readonly ability = 'fork';
  // How many seconds from one pair to the next, and how long each lasts; how far they go in a second; how near
  // foes are, and how many, for whom they go out. clear: for how long nobody catches one, as it gets away.
  private static readonly is = { every: 8, lasts: 3.5, pace: 6.5, near: 7, least: 3, most: 5,
    clear: 0.7 } as const;
  all: (Lure & { way: Place; until: number })[] = [];
  get shown(): readonly Likeness[] { return [...this.all, ...this.ring]; }
  private ready = 0;
  private many = 0;
  private readonly lures: HallLures;
  constructor(private readonly around: Around) { this.lures = new HallLures(around); }
  // How many have come to the end of their time with nobody at them, since this was last asked.
  private home: Place[] = [];
  homes(): readonly Place[] { return this.home.splice(0); }
  again(tick: number): void { this.ready = tick; }
  // The images of whoever plays, while they have those too (HallSlots.feeds): each stands off from them on its own side
  // and looks outward, so that the crowd goes at the nearest and parts. Who has been caught, by where each stood.
  ring: Lure[] = [];
  rings(many: number, tick: number): readonly Place[] {
    const { player: { at: [x, y], round }, ground } = this.around, { off, turns } = HallDecoys.ringed;
    const caught = this.ring.filter(o => o.met !== undefined && tick >= o.met);
    const left = Math.max(0, many - caught.length);
    const kept = this.ring.filter(o => !caught.includes(o)).slice(0, left);
    this.ring = Array.from({ length: left }, (_, n) => {
      const faces = 2 * Math.PI * n / left + tick / HallClock.ticks * turns;
      return { ...kept[n], id: `image-${n}`, as: 'likeness' as const, faces,
        at: ground.stood([x + Math.cos(faces) * off, y + Math.sin(faces) * off], round) };
    });
    return caught.map(o => o.at);
  }
  private static readonly ringed = { off: 2.7, turns: 0.35 } as const;
  // One more, out of whoever plays and away from whoever is nearest (HallSlots.feeds), while there are not too many.
  // from: where it stood, if it did already.
  steps(tick: number, from?: Place): void {
    const { around } = this, at = from ?? around.player.at, [x, y] = around.way(), turn = this.many * 2.4;
    if (this.all.length >= HallDecoys.is.most) { return; }
    const way: Place = [-x * Math.cos(turn) + y * Math.sin(turn), -x * Math.sin(turn) - y * Math.cos(turn)];
    around.say({ kind: 'steps', who: this.sends(at, way, tick), at, way });
  }
  private sends(at: Place, way: Place, tick: number): string {
    const id = `likeness-${++this.many}`, { lasts, clear } = HallDecoys.is, { ticks } = HallClock;
    this.all.push({ id, as: 'likeness', at, way, until: tick + lasts * ticks, clear: tick + clear * ticks });
    return id;
  }
  on(tick: number): void {
    const { around, around: { ground, player: { at, round } } } = this;
    const { every, pace, near, least } = HallDecoys.is, by = pace / HallClock.ticks;
    for (const one of this.all) {
      one.at = ground.stood([one.at[0] + one.way[0] * by, one.at[1] + one.way[1] * by], round);
    }
    for (const one of this.all) { if (tick >= one.until && one.met === undefined) { this.home.push(one.at); } }
    this.all = this.all.filter(o => tick < o.until && !(o.met !== undefined && tick >= o.met));
    if (tick < this.ready || around.foes().filter(f => HallSpace.far(f.at, at) < near).length < least) { return; }
    this.ready = tick + every * HallClock.ticks;
    const [x, y] = around.way();
    for (const way of [[-y, x], [y, -x]] as const) { this.sends(at, way, tick); }
  }
  leads(all: readonly Body[], tick: number): void { this.lures.leads([...this.all, ...this.ring], all, tick); }
}
