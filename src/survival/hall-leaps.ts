import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, FoeKind, Place } from './hall-types';

// Who has waited too long behind the others, where whoever plays stands in a wing with one way into it (OR-14366): they
// climb, and come down from the gallery by a wall of that very room, each at a side of its own. So a narrow way holds
// them off for a while, and is no safe place. Each is seen in the air, and lands and crouches before it comes on.
export class HallLeaps implements Mind {
  // How near one has to be who waits, in squares; for how long, in seconds; and how many of them, before any leaps.
  private static readonly waits = { near: 22, long: 3, many: 8 } as const;
  // How many seconds from some of them to the next; how many at once, and one more for each so many who wait; how long
  // one is in the air, and for how long it crouches then.
  private static readonly leaps = { every: 1.2, many: 2, each: 8, lasts: 0.7, rests: 0.4 } as const;
  // How near whoever plays one comes down, and how far off a wall may be; and how many ways it looks for one.
  private static readonly lands = { least: 3, most: 8, ways: 12 } as const;
  private static readonly never: readonly FoeKind[] = ['ogre', 'zombie', 'captain', 'boar'];
  // Since which tick each has waited; and until which one that has leapt stays where it came down.
  private readonly since = new WeakMap<Body, number>();
  private readonly until = new Map<Body, number>();
  private next = 0;
  constructor(private readonly nerves: Nerves) {}
  on(all: readonly Body[], tick: number): void {
    for (const [foe, until] of this.until) {
      foe.to = tick < until ? 'stays' : undefined;
      if (tick >= until) { this.until.delete(foe); }
    }
    if (tick < this.next) { return; }
    const { leaps: { every, many, each }, waits } = HallLeaps, here = all.filter(foe => this.waited(foe, tick));
    this.next = tick + Math.round(every * HallClock.ticks / 4);
    if (here.length < waits.many) { return; }
    this.next = tick + Math.round(every * HallClock.ticks);
    for (const foe of here.slice(0, many + Math.floor(here.length / each))) { this.comes(foe, tick); }
  }
  // Near, and for long with no clear way to whoever plays.
  private waited(foe: Body, tick: number): boolean {
    const { nerves: { player: { at }, ground }, since } = this, { near, long } = HallLeaps.waits;
    if ((foe.kind && HallLeaps.never.includes(foe.kind)) || foe.slow === 0) { return false; }
    if (HallSpace.far(foe.at, at) > near || ground.clear(foe.at, at)) { since.delete(foe); return false; }
    const from = since.get(foe) ?? tick;
    since.set(foe, from);
    return tick - from >= long * HallClock.ticks;
  }
  private comes(foe: Body, tick: number): void {
    const { lasts, rests } = HallLeaps.leaps, to = this.place(foe);
    if (!to) { return; }
    this.since.delete(foe);
    foe.at = to.at;
    this.until.set(foe, tick + Math.round((lasts + rests) * HallClock.ticks));
    this.nerves.say({ kind: 'descends', who: foe.fighter.id, from: to.from, at: to.at, lasts });
  }
  // At the foot of a wall that whoever plays could walk straight to, the first way round from one of its own.
  private place(foe: Body): { at: Place; from: Place } | undefined {
    const { player: { at: [x, y] }, ground } = this.nerves, { least, most, ways } = HallLeaps.lands;
    const first = HallNames.number(foe.fighter.id) * 2.39996;
    for (let i = 0; i < ways; i++) {
      const turn = first + i * 2 * Math.PI / ways, way: Place = [Math.cos(turn), Math.sin(turn)];
      let far = least;
      const [a, b] = way;
      while (far < most && HallSpace.treads(ground, [x, y], [x + a * (far + 1), y + b * (far + 1)])) { far += 0.5; }
      const at: Place = [x + way[0] * far, y + way[1] * far];
      if (far >= most || !HallSpace.treads(ground, [x, y], at)) { continue; }
      if (HallSpace.far(ground.stood(at, foe.round), at) > 0.05) { continue; }
      const from: Place = [at[0] + way[0] * 0.6, at[1] + way[1] * 0.6];
      // Nobody comes down who would have to come from lower: where whoever plays is over the rest, it is by the steps.
      if (ground.high && ground.high([at[0] + way[0], at[1] + way[1]]) < ground.high(at) + 1) { continue; }
      return { at, from };
    }
    return undefined;
  }
}
