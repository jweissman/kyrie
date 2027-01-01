import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands, Target } from './hall-standing';
import type { Likeness, Place } from './hall-types';

// Fork alone in the slots that are one's own, and not a spell's (DR-727). By a timer two likenesses of whoever plays
// run out to either side, and whoever takes one for them goes after it (HallBeliefs), until it is struck or a few
// seconds have gone by.
export class HallDecoys implements Stands {
  readonly ability = 'fork';
  // How many seconds from one pair to the next, and how long each lasts; how far they go in a second; how near foes
  // have to be for them to go out, and how many; and how many there are at the most.
  private static readonly is = { every: 8, lasts: 3.5, pace: 6.5, near: 7, least: 3, most: 5 } as const;
  private all: (Likeness & { way: Place; until: number })[] = [];
  private ready = 0;
  private many = 0;
  // How many pairs have gone out.
  stood = 0;
  constructor(private readonly around: Around) {}
  get shown(): readonly Likeness[] { return this.all.map(({ id, as, at }) => ({ id, as, at })); }
  get targets(): readonly Target[] {
    const { pace } = HallDecoys.is, { round } = this.around.player;
    return this.all.map(({ id, at, way: [x, y] }) => ({ image: id, at, round, goes: [x * pace, y * pace] }));
  }
  // Where each was that has come to the end of its time and was not struck, since this was last asked.
  private home: Place[] = [];
  homes(): readonly Place[] { return this.home.splice(0); }
  again(tick: number): void { this.ready = tick; }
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
  // One of them is struck, and is no more. Where it was.
  struck(id: string): Place | undefined {
    const one = this.all.find(o => o.id === id);
    this.all = this.all.filter(o => o !== one);
    return one?.at;
  }
  on(tick: number): void {
    const { around, around: { ground, player: { at, round } } } = this;
    const { every, pace, near, least } = HallDecoys.is, by = pace / HallClock.ticks;
    for (const one of this.all) {
      one.at = ground.stood([one.at[0] + one.way[0] * by, one.at[1] + one.way[1] * by], round);
      if (tick >= one.until) { this.home.push(one.at); }
    }
    this.all = this.all.filter(o => tick < o.until);
    if (tick < this.ready || around.foes().filter(f => HallSpace.far(f.at, at) < near).length < least) { return; }
    this.ready = tick + every * HallClock.ticks;
    this.stood++;
    const [x, y] = around.way();
    for (const way of [[-y, x], [y, -x]] as const) { this.sends(at, way, tick); }
  }
}
