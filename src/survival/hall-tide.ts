import { HallClock } from './hall-clock';
import type { Fighter } from '../model';
import type { HallDraws } from './hall-draws';
import { HallGoing } from './hall-going';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Body, Ground, Hall, Place } from './hall-types';

// How they come (OR-14055): a few at first, and a few more in each ten seconds than in the last, one by one, from just
// out of sight of whoever plays, or by the doors of a hall that has its own.
export class HallTide {
  // How many there are at first; how many more come in the first ten seconds, and in each ten after, than in those
  // before; the most there are at once; and how many come in at the most in one tick.
  private static readonly first = 5;
  private static readonly more = { at: 22, by: 15, faster: 0.9 } as const;
  static readonly most = 110;
  private static readonly each = 4;
  // By how much every wave but the first is thicker, for the breath before it that none came in.
  private static readonly thicker = 2.4;
  // How much quicker all of them go than the first did, for each ten seconds gone by; how much more for each ten past
  // the kind first minute, until they are as quick as whoever plays, or a little more (soon); how much from then on;
  // and the most of it (DR-729). And of how many rats one is quicker than the rest from then on, and by how much.
  private static readonly haste = { by: 0.03, later: 0.035, soon: 1.6, on: 0.02, most: 2.2 } as const;
  private static readonly few = { one: 5, by: 1.15 } as const;
  // From when dire rats are among them, in seconds; what part of those who come in they are more of in each ten
  // seconds; and the most they are.
  private static readonly worse = { from: 90, by: 0.03, most: 0.7 } as const;
  // How far out of sight one comes in, in squares, and how far off at the least, where little is seen, as on a phone;
  // and how many places are tried for it.
  private static readonly past = 1.5;
  private static readonly least = 8;
  private static readonly tries = 24;
  // How many doors there are to choose from, the nearest of those out of sight; and how far off one is left behind, in
  // squares, and comes in again by one of them.
  private static readonly near = 3;
  private static readonly behind = 60;
  // For how long none has been met, in ticks, which is in view and so many squares off at the most; for how long that
  // may be, and how long after one the next is sent, while there is still nobody; and where whoever plays was, by which
  // it is known which way they go.
  private static readonly met = 10;
  private static readonly quiet = 2.5 * HallClock.ticks;
  private static readonly again = 0.5 * HallClock.ticks;
  private alone = 0;
  private sent = false;
  private was?: Place;
  private owed = 0;
  private born = 0;
  constructor(private readonly draws: HallDraws, private readonly ground: Ground, private readonly hall: Hall) {}
  // The next that comes in is of that number.
  follows(born: number): void { this.born = born; }
  // More of them would come by each tick, whether any do or not: so that after a breath there are as many more.
  owes(tick: number, thicker = false): void {
    const { at, by, faster } = HallTide.more, tens = 10 * HallClock.ticks, past = Math.floor(tick / tens);
    const many = (at + by * past + faster * past ** 2) / tens * (thicker ? HallTide.thicker : 1);
    if (tick) { this.owed = Math.min(HallTide.most, this.owed + many); }
  }
  // How many come in by a tick, where there are so many already, if only such a part of them may be there; a few at a
  // time.
  many(tick: number, here: number, part = 1): number {
    if (!tick) { return HallTide.first; }
    const many = Math.max(0, Math.min(HallTide.each, Math.floor(this.owed), Math.round(HallTide.most * part) - here));
    this.owed -= many;
    return many;
  }
  // Whether the next that comes in is a dire rat.
  dire(tick: number): boolean {
    const { from, by, most } = HallTide.worse, past = tick / HallClock.ticks - from;
    return past > 0 && this.draws.of('dire', this.born) < Math.min(most, by * past / 10);
  }
  // How quick they are at a tick, as a part of each kind's own pace.
  static quickens(tick: number): number {
    const { by, later, soon, on, most } = HallTide.haste, tens = tick / (10 * HallClock.ticks);
    const kind = HallGoing.from / 10, at = (soon - 1 + later * kind) / (by + later);
    return tens < at ? 1 + by * tens + later * Math.max(0, tens - kind) : Math.min(most, soon + on * (tens - at));
  }
  // All who are there go by that, whenever they came in. own: the pace that each came with.
  private readonly own = new WeakMap<Fighter, number>();
  hastens(tick: number, foes: readonly Body[]): void {
    if (tick % HallClock.ticks) { return; }
    const { one, by } = HallTide.few, late = tick > HallGoing.from * HallClock.ticks;
    for (const foe of foes) {
      const own = this.own.get(foe.fighter) ?? foe.pace;
      this.own.set(foe.fighter, own);
      const few = late && (foe.kind ?? 'rat') === 'rat' && HallNames.number(foe.fighter.id) % one === 0 ? by : 1;
      foe.pace = own * HallTide.quickens(tick) * few;
    }
  }
  // Where the next comes in: beyond what is seen, where it can stand; or by a door, where all the hall is seen.
  // about: from any side, doors or none; side: from that one, as a length of one, where there is any way in.
  place(from: Place, sees: Place, { round, about = false, side }: { round: number; about?: boolean; side?: Place }):
  { n: number; at: Place } {
    const n = this.born++, { hall: { doors, indoors } } = this;
    if (indoors && !about && n >= HallTide.first) { return { n, at: this.door(from, sees, n) }; }
    const at = side && this.beyond(from, sees, { n, round, ahead: side });
    return { n, at: at ?? this.beyond(from, sees, { n, round }) ?? doors[n % doors.length]! };
  }
  private door(from: Place, sees: Place, n: number): Place {
    const { near, past } = HallTide, { hall: { doors }, draws } = this;
    const out = doors.filter(at => HallTide.hidden(at, from, sees, past));
    const some = (out.length ? out : [...doors])
      .sort((a, b) => HallSpace.far(a, from) - HallSpace.far(b, from)).slice(0, near);
    return some[Math.floor(draws.of('door', n) * some.length)]!;
  }
  // Those who have been left far behind come in again nearer by, where a hall has doors to come in by; but not whoever
  // a web holds.
  strays(tick: number, foes: readonly { at: Place; slow?: number }[], from: Place, sees: Place): void {
    if (!this.hall.indoors || tick % HallClock.ticks) { return; }
    for (const [i, foe] of foes.entries()) {
      if (foe.slow !== 0 && HallSpace.far(foe.at, from) > HallTide.behind) { foe.at = this.door(from, sees, tick + i); }
    }
  }
  // Whoever goes about and has met none for a while meets one: whichever is furthest off comes from just out of sight,
  // on the side they go to. Whoever stands, or only keeps their distance, has somebody near them as it is. Where there
  // is no such place, or whoever was sent there did not come, as in a wing that the others are held out of, it is told
  // who the next is, to come down from the gallery instead: so nobody is left alone in a wave for more than some
  // seconds.
  meets<T extends Pick<Body, 'at' | 'round' | 'slow' | 'kind'>>(tick: number, foes: readonly T[], from: Place,
    sees: Place): T | undefined {
    const { was = from } = this, ahead: Place = [from[0] - was[0], from[1] - was[1]];
    this.was = from;
    const met = foes.some(({ at }) => HallSpace.far(at, from) < HallTide.met && !HallTide.hidden(at, from, sees));
    this.alone = met ? 0 : this.alone + 1;
    this.sent &&= !met;
    const free = foes.filter(foe => foe.slow !== 0 && foe.kind !== 'ogre' && foe.kind !== 'captain');
    if (!this.hall.indoors || !free.length || this.alone < HallTide.quiet) { return undefined; }
    const last = free.reduce((a, b) => HallSpace.far(a.at, from) < HallSpace.far(b.at, from) ? b : a);
    const at = this.sent ? undefined : this.beyond(from, sees, { n: tick, round: last.round, ahead });
    this.alone -= HallTide.again;
    this.sent = true;
    if (!at) { return last; }
    last.at = at;
    return undefined;
  }
  private static hidden([x, y]: Place, from: Place, [wide, tall]: Place, past = 0): boolean {
    return Math.abs(x - from[0]) > wide + past || Math.abs(y - from[1]) > tall + past;
  }
  private beyond([x, y]: Place, [wide, tall]: Place, { n, round, ahead: [dx, dy] = [0, 0] }:
  { n: number; round: number; ahead?: Place }): Place | undefined {
    const { draws, ground: { size = [0, 0] }, ground } = this;
    const { past, least } = HallTide, [w, h] = [Math.max(wide, least) + past, Math.max(tall, least) + past];
    for (let i = 0; i < HallTide.tries; i++) {
      // Round the edge of what is seen, each part of it as likely as another.
      const along = draws.of('place', n, i) * 2 * (w + h), side = draws.of('side', n, i) < 0.5 ? 1 : -1;
      const at: Place = along < 2 * w ? [x - w + along, y + side * h] : [x + side * w, y - h + along - 2 * w];
      const stood = ground.stood(at, round);
      if ((at[0] - x) * dx + (at[1] - y) * dy < 0.7 * HallSpace.far(at, [x, y]) * Math.hypot(dx, dy)) { continue; }
      if (at[0] > 1 && at[1] > 1 && at[0] < size[0] - 1 && at[1] < size[1] - 1
        && Math.hypot(stood[0] - at[0], stood[1] - at[1]) < 0.01) { return at; }
    }
    return undefined;
  }
}
