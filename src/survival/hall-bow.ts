import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Armed } from './hall-standing';
import type { Body, Place } from './hall-types';

// An arrow in the air: where, which way it goes, a length of one, how far it has yet to go, how many more it goes
// through, and whom it has passed or met.
interface Shaft { id: number; at: Place; way: Place; left: number; more: number; met: Set<Body> }
// One that comes down out of the air: where, and at which tick.
interface Falling { id: number; to: Place; lands: number }

// The arrows of whoever plays (DR-739, OR-14375), from where they leave the string to where they stick: straight on,
// and very fast, into the first who is in the way; or up, and down on a place. Each that comes to somebody is a blow
// with the bow by the rules; and one that the rules have miss goes on past.
export class HallBow {
  // In squares: how far one goes in a second, how wide of its way it meets somebody yet, how much about where it falls,
  // and how far whoever it strikes is put back.
  static readonly pace = 34;
  private static readonly is = { wide: 0.12, falls: 0.32, back: 0.5, down: 0.25 } as const;
  private shafts: Shaft[] = [];
  private falling: Falling[] = [];
  private many = 0;
  constructor(private readonly around: Armed) {}
  // On its way to somebody, it is so far to where it would be in the floor.
  shoots(way: Place, { far, more, on }: { far: number; more: number; on?: Body }): void {
    const { player: { at }, say } = this.around, id = ++this.many;
    this.shafts.push({ id, at, way, left: far, more, met: new Set() });
    say({ kind: 'shoots', shaft: id, at, way, far, ...on && { to: on.fighter.id, off: HallSpace.far(at, on.at) } });
  }
  // All of them up at once, each to come down at a place of its own, after so many seconds.
  arcs(all: readonly { to: Place; lasts: number }[], tick: number): void {
    const { player: { at }, say } = this.around;
    const up = all.map(one => ({ ...one, shaft: ++this.many }));
    for (const { shaft, to, lasts } of up) {
      this.falling.push({ id: shaft, to, lands: tick + Math.round(lasts * HallClock.ticks) });
    }
    say({ kind: 'arcs', at, all: up });
  }
  on(tick: number): void {
    for (const shaft of this.shafts) { this.flies(shaft); }
    this.shafts = this.shafts.filter(s => s.left > 1e-6);
    const down = this.falling.filter(f => f.lands <= tick);
    this.falling = this.falling.filter(f => f.lands > tick);
    for (const one of down) { this.falls(one); }
  }
  private flies(shaft: Shaft): void {
    const { ground, say } = this.around, { id, at: from, way } = shaft, by = Math.min(shaft.left,
      HallBow.pace / HallClock.ticks);
    const end: Place = [from[0] + way[0] * by, from[1] + way[1] * by];
    const part = ground.clear(from, end) ? 1 : this.clears(from, end), to = HallBow.along(from, end, part);
    for (const foe of this.meets(shaft, to)) {
      shaft.met.add(foe);
      if (!this.hurts(foe, `${id}`, { way, back: HallBow.is.back })) { continue; }
      // It has gone in, and stays there; or is out on the other side.
      if (shaft.more-- > 0) { continue; }
      shaft.left = 0;
      say({ kind: 'sticks', shaft: id, at: foe.at, in: 'body', who: foe.fighter.id });
      return;
    }
    [shaft.at, shaft.left] = [to, part < 1 ? 0 : shaft.left - by];
    if (shaft.left <= 1e-6) { say({ kind: 'sticks', shaft: id, at: to, in: part < 1 ? 'wall' : 'floor' }); }
  }
  // How much of its way is clear, to a hair's breadth.
  private clears(from: Place, end: Place): number {
    let [clear, shut] = [0, 1];
    for (let i = 0; i < 6; i++) {
      const half = (clear + shut) / 2;
      if (this.around.ground.clear(from, HallBow.along(from, end, half))) { clear = half; } else { shut = half; }
    }
    return clear;
  }
  private static along([x, y]: Place, [a, b]: Place, part: number): Place {
    return [x + (a - x) * part, y + (b - y) * part];
  }
  // Those it comes to on a length of its way, the nearest first.
  private meets({ at, met }: Shaft, to: Place): Body[] {
    return this.around.foes().filter(f => !met.has(f) && HallSpace.past(at, to, f.at) <= f.round + HallBow.is.wide)
      .sort((a, b) => HallSpace.far(a.at, at) - HallSpace.far(b.at, at));
  }
  // Into the nearest to where it comes down, if anybody is there; or the floor.
  private falls({ id, to }: Falling): void {
    const { falls: wide, down: back } = HallBow.is, { foes, say, player } = this.around;
    const near = foes().map(f => ({ f, off: HallSpace.far(f.at, to) - f.round })).filter(({ off }) => off < wide);
    const foe = near.sort((a, b) => a.off - b.off)[0]?.f;
    const hurt = !!foe && this.hurts(foe, `${id}`, { way: HallSpace.way(player.at, to), back });
    say({ kind: 'sticks', shaft: id, at: hurt ? foe.at : to, in: hurt ? 'body' : 'floor',
      ...hurt && { who: foe.fighter.id } });
  }
  private hurts(foe: Body, when: string, { way, back }: { way: Place; back: number }): boolean {
    const { hp } = foe.fighter;
    this.around.strikes(foe, { when: `arrow:${when}:${foe.fighter.id}`, way, back, with: 'arrow' });
    return foe.fighter.hp < hp;
  }
}
