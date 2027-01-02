import { Charms, type Cast } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// One burning: since which tick; whom it has burnt, in this going of it, and how many times it has gone; and which way
// it is held. last: when it last burnt somebody.
interface Held { since: number; last: number; met: Set<string>; times: number; aim: number }

// A cone in a slot, as Burning Hands is: flames out of both hands, held for a while the way one goes, which whoever
// plays may turn over the foes. Everyone whom they come upon is burnt once in each burning. It waits for somebody, and
// so one has to go at them, or turn and stand. As it is forked they go out to other sides too, and all turn together.
//
// In the first slot it is a fire that is fed: held for as long as there is somebody in it to burn, and each of them
// burnt again every so often; and it is let go a moment after the last.
export class HallFlames extends HallRested implements Stands {
  // The books' fifteen feet, in squares, and a quarter of a turn; and how many seconds to the next.
  static readonly far = 3;
  // They go further for whoever is greater: a square and a half further at the sixteenth level.
  private get far(): number {
    return (HallFlames.far + Math.min(2, (this.around.level() - 1) * 0.1)) * this.cast.large;
  }
  private static readonly half = Math.PI / 4;
  private static readonly every = 4.5;
  // For how many seconds they are held; how long it is before they are out; and how many ticks from one telling of what
  // burns on the floor to the next.
  static readonly lasts = 1.7;
  private static readonly gathers = 0.16;
  private static readonly tells = 6;
  // Of a fire that is fed: how many seconds from one burning of each to the next; how long it is held with nobody in
  // it; and how long at the most.
  private static readonly fed = { again: 0.6, starves: 0.6, most: 7 } as const;
  // turns: how far round they are swept in a second, however quickly whoever holds them turns about.
  private static readonly turns = 4;
  private held?: Held;
  private readonly aim: HallAim;
  constructor(readonly ability: string, private readonly around: Around, readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
  }
  // For how long it is held in all: an echo is a burning more, of half the force.
  private get lasts(): number {
    if (this.often) { return HallFlames.fed.most; }
    return HallFlames.lasts * (1 + this.cast.again) + this.cast.stays / 2;
  }
  // Each way that they go out, where they are held one way.
  private ways([x, y]: Place): { way: Place; turned: number }[] {
    return Charms.turns(this.cast, false).map(turned => {
      const [c, s] = [Math.cos(turned), Math.sin(turned)];
      return { turned, way: turned ? [x * c - y * s, x * s + y * c] : [x, y] };
    });
  }
  on(tick: number): void {
    const { around, around: { player: { at } }, cast: { when } } = this, to = this.toward();
    if (this.held) { this.sweeps(tick, this.held); return; }
    if (!this.due(tick) || !around.foes().some(f => this.ways(to).some(w => this.in(f, at, w.way)))) { return; }
    this.gone(tick, HallFlames.every);
    this.held = { last: tick, since: tick + Math.round(when * HallClock.ticks), met: new Set(), times: 0,
      aim: Math.atan2(to[1], to[0]) };
    for (const from of around.casters()) {
      for (const { way, turned } of this.ways(to)) {
        around.say({ kind: 'fans', at: from, way, far: this.far, lasts: this.lasts, ...turned && { turned } });
      }
    }
  }
  // The way that whoever plays goes; or to whoever struck them; and a fire that is fed, to whoever is nearest.
  private toward(): Place {
    const { around, around: { player: { at } } } = this;
    const by = this.by ?? (this.often ? this.aim.nearest(this.aim.seen(this.far + 1))[0] : undefined);
    return by && HallSpace.far(at, by.at) ? HallSpace.way(around.player.at, by.at) : around.way();
  }
  // The way that they are held now, which comes round to the way one goes.
  private round(held: Held): void {
    const { around } = this, [x, y] = this.toward(), most = HallFlames.turns / HallClock.ticks;
    const off = Math.atan2(y, x) - held.aim, turn = Math.atan2(Math.sin(off), Math.cos(off));
    held.aim += Math.max(-most, Math.min(most, turn));
    if (Math.abs(turn) > 1e-3) { around.say({ kind: 'sweeps', way: [Math.cos(held.aim), Math.sin(held.aim)] }); }
  }
  private sweeps(tick: number, held: Held): void {
    const { gathers, lasts, tells, fed } = HallFlames, { often: feeds } = this;
    this.round(held);
    const gone = (tick - held.since) / HallClock.ticks - gathers, each = feeds ? fed.again : lasts;
    const times = Math.floor(Math.max(0, gone) / each);
    if (gone < 0) { return; }
    if (feeds && tick - held.last > (fed.starves + gathers) * HallClock.ticks) { this.lets(tick); return; }
    if (gone > this.lasts - gathers) { this.held = undefined; return; }
    if (times > held.times) { [held.times, held.met] = [times, new Set()]; }
    const marks = (tick - held.since) % tells === 0, { far } = this;
    for (const from of this.around.casters()) {
      for (const { way: [x, y] } of this.ways([Math.cos(held.aim), Math.sin(held.aim)])) {
        if (this.sears(held, from, [x, y], gone)) { held.last = tick; }
        if (marks) { this.around.fire([from[0] + x * far / 2, from[1] + y * far / 2], far / 2); }
      }
    }
  }
  // It is let go, and rests from now.
  private lets(tick: number): void {
    this.held = undefined;
    this.gone(tick, HallFlames.every / 2);
    this.around.say({ kind: 'ebbs' });
  }
  private sears({ met, since, times }: Held, from: Place, way: Place, gone: number): boolean {
    const { around, often: feeds, cast: { force } } = this;
    let some = false;
    for (const foe of around.foes()) {
      const { id } = foe.fighter;
      // They go out as fast as they are seen to.
      if (met.has(id) || HallSpace.far(from, foe.at) - foe.round > gone * HallFlames.pace || !this.in(foe, from, way)) {
        continue; }
      met.add(id);
      some = true;
      around.falls(this.ability, foe, { when: `${since}:${times}`, force: feeds ? force : force / 2 ** times, from });
    }
    return some;
  }
  // How many squares of it they go in a second.
  private static readonly pace = 12;
  private in({ at, round }: Body, from: Place, [x, y]: Place): boolean {
    const [dx, dy] = [at[0] - from[0], at[1] - from[1]];
    const far = HallSpace.far(from, at), aside = Math.atan2(round, far || 1);
    return far - round <= this.far && this.around.ground.clear(from, at)
      && Math.acos(Math.max(-1, Math.min(1, (dx * x + dy * y) / (far || 1)))) <= HallFlames.half + aside;
  }
}
