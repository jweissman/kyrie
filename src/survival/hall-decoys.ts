import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Likeness, Place } from './hall-types';

// Fork alone in the slots that are one's own, and not a spell's (DR-727). By a timer two likenesses of whoever plays
// run out to either side, and draw off the foes who are near, until one is struck or a few seconds have gone by.
export class HallDecoys implements Stands {
  readonly ability = 'fork';
  // How many seconds from one pair to the next, and how long each lasts; how far they go in a second, and for how long
  // one that has somebody at it stands; from how far off they draw anybody; and for how many they go out. clear:
  // for how long nobody catches one, as it gets away.
  private static readonly is = { every: 8, lasts: 3.5, pace: 6.5, struck: 0.6, near: 7, least: 3, reach: 0.9,
    most: 5, clear: 0.7 } as const;
  all: (Likeness & { way: Place; until: number; met?: number })[] = [];
  get shown(): readonly Likeness[] { return [...this.all, ...this.ring]; }
  private ready = 0;
  private many = 0;
  private led = new Set<Body>();
  constructor(private readonly around: Around) {}
  // How many have come to the end of their time with nobody at them, since this was last asked.
  private home: Place[] = [];
  homes(): readonly Place[] { return this.home.splice(0); }
  again(tick: number): void { this.ready = tick; }
  // The images of whoever plays, while they have those too (HallSlots.feeds): each stands off from them on its own side
  // and looks outward, so that the crowd goes at the nearest and parts. Who has been caught, by where each stood.
  ring: (Likeness & { met?: number })[] = [];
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
    const id = `likeness-${++this.many}`;
    this.all.push({ id, as: 'likeness', at, way, until: tick + HallDecoys.is.lasts * HallClock.ticks });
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
  // Whoever is nearer to one of them than to whoever plays goes after it. One that stands to a blow, or to throw, is
  // not moved from it.
  leads(all: readonly Body[], tick: number): void {
    const { near, reach, struck, lasts, clear } = HallDecoys.is, { player: { at } } = this.around;
    const led = new Set<Body>(), those = [...this.all, ...this.ring];
    for (const foe of those.length ? all : []) {
      const one = those.reduce((a, b) => HallSpace.far(a.at, foe.at) <= HallSpace.far(b.at, foe.at) ? a : b);
      const far = HallSpace.far(one.at, foe.at);
      // A wolf goes by the nose, and after nobody else.
      if (foe.kind === 'wolf' || foe.to === 'stays' || far > near || far > HallSpace.far(at, foe.at) + 1) { continue; }
      foe.to = one.at;
      led.add(foe);
      const from = 'until' in one ? (one.until as number) - tick : 0;
      if (far < reach + foe.round && from < (lasts - clear) * HallClock.ticks) {
        one.met ??= tick + struck * HallClock.ticks;
      }
    }
    for (const foe of this.led) { if (!led.has(foe) && foe.to !== 'stays') { foe.to = undefined; } }
    this.led = led;
  }
}
