import type { Cast } from '../rules/charms';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// Magic Missile always about one (the owner, 2 January; OR-14461): a sphere at a time gathers and goes round whoever
// plays, and once there are three they fly at the nearest, all of them. Whoever strikes before that is struck at the
// cost of one: it takes the blow, whatever that was.
export class HallOrbs implements Stands {
  // How many gather, and how many seconds there are to each; how far off somebody is flown at; how far out they go
  // round, and how many times in a second.
  static readonly is = { many: 3, every: 1.6, reach: 8, out: 1.05, round: 0.45 } as const;
  // What they are said to leave, as they fly.
  static readonly from = 'orbs';
  readonly ability = 'magic_missile';
  private has = 0;
  private next = 0;
  private turned = 0;
  private now = 0;
  constructor(private readonly around: Around, private readonly cast: Cast) {}
  // By a fork there are as many more as it makes of one.
  private get most(): number { return HallOrbs.is.many + this.cast.many - 1; }
  on(tick: number): void {
    const { every, round, reach } = HallOrbs.is, { ticks } = HallClock, { around, around: { player: { at } } } = this;
    this.now = tick;
    this.turned = tick / ticks * round % 1;
    if (!this.next) { this.next = tick + Math.round(every * ticks); }
    if (this.has < this.most) {
      if (tick < this.next) { return; }
      [this.has, this.next] = [this.has + 1, tick + Math.round(every * ticks)];
      return;
    }
    const near = around.foes().filter(f => HallSpace.far(f.at, at) - f.round <= reach)
      .sort((a, b) => HallSpace.far(a.at, at) - HallSpace.far(b.at, at))[0];
    if (!near) { return; }
    for (const turn of this.shown) { around.looses(this.at(turn), near, this.cast, HallOrbs.from); }
    [this.has, this.next] = [0, tick + Math.round(every * ticks)];
  }
  // One goes, and the blow with it.
  takes(by: Body): boolean {
    const last = this.shown.at(-1);
    if (last === undefined) { return false; }
    const at = this.at(last);
    this.has--;
    this.next = this.now + Math.round(HallOrbs.is.every * HallClock.ticks);
    this.around.say({ kind: 'absorbs', at, on: by.fighter.id });
    return true;
  }
  // How far round each is now, from 0 to 1.
  get shown(): readonly number[] {
    return Array.from({ length: this.has }, (_, i) => (this.turned + i / this.most) % 1);
  }
  private at(turn: number): Place {
    const { out } = HallOrbs.is, [x, y] = this.around.player.at, way = turn * 2 * Math.PI;
    return [x + Math.cos(way) * out, y + Math.sin(way) * out];
  }
}
