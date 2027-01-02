import type { Fighter } from '../model';
import type { Defense } from '../rules/defenses';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Mind, Nerves, Target } from './hall-standing';
import type { Body, Ground, Place } from './hall-types';

type At = 'comes' | 'lowers' | 'lines' | 'rushes' | 'stunned';
// How a run ends: at a wall, over an edge, at the brink of a terrace, or where its breath does.
type Ends = 'wall' | 'edge' | 'brink' | 'spent';
// Where a run would take it, and how it would end there.
export interface Course { to: Place; ends: Ends; far: number }
// What one of them is at, and until which tick; which way it runs, from where, and how far it has come; whom it has
// met on the way; and the last tick that it could do anything.
// most: how far it goes if nothing ends it.
interface Does { seen: number; at: At; until: number; way: Place; most: number; course: Course; gone: number;
  met: Set<unknown> }
// A line that is marked, or run along now: from where it is, to where it ends, and how far to either side it strikes.
export interface Charge { from: Place; to: Place; wide: number; after: number }

// A great boar that charges (DR-772, OR-14438): it lowers its head, its line is marked, and it runs along that and
// cannot turn. It strikes whoever plays once on its way, and bowls the lesser aside. So one goes out of the line, and
// has it run into something: a wall or a pillar stuns it, and everything tells twice on it then; and over the edge of
// a quay it is gone. It harms in no other way.
export class HallCharger implements Mind {
  // When one comes into a run (HallDuels), and from which level there are two.
  static readonly comes = { level: 10, first: 8, again: 30, two: 18 } as const;
  // All lengths are in squares, and all times in seconds. From how near it charges, if it can run so far at the least,
  // or as far as to them; for how long its head goes down, while it turns with them, and for how long its line is
  // marked, which turns no more; how far it goes in a second, and at the most, and past whoever it is meant for, so
  // that it is in sight as it ends; how long it rests after; for how long it is stunned by a wall, and how hard it
  // meets
  // that, as of one who is thrown (HallThrown.harm); and how far it throws the lesser.
  private static readonly is = { near: 13, least: 4, lowers: 0.35, lines: 0.6, pace: 14, most: 17, past: 7, rests: 0.7,
    stunned: 2.2, hard: 8, throws: 3.4 } as const;
  // How finely a way is looked along; how far a wall may put it aside before that stops it; how far down a brink is;
  // and how wide it makes itself where it stands in less room than it has need of (HallCrowd.stoops), or it could not
  // run from there.
  private static readonly looks = { step: 0.25, aside: 0.12, drop: 0.6, stoops: 0.45 } as const;
  // Harm is twice as much to one that is stunned; and half as much from when it comes until its first run is over, as
  // it is the books' ferocious beast, which fights on through whatever is done to it.
  private static readonly bears = { open: -1, fierce: 0.5 } as const;
  private readonly does = new Map<Body, Does>();
  constructor(private readonly nerves: Nerves) {}
  // Whether it runs: nobody puts it aside then.
  runs(foe: Body): boolean { return this.does.get(foe)?.at === 'rushes'; }
  // The lines that are marked, and those that are run along, for whoever looks.
  lines(tick: number): readonly Charge[] {
    return [...this.does].flatMap(([{ at, round }, { at: does, until, course: { to } }]) =>
      does === 'lines' || does === 'rushes'
        ? [{ from: at, to, wide: round, after: does === 'lines' ? (until - tick) / HallClock.ticks : 0 }] : []);
  }
  on(all: readonly Body[], tick: number): void {
    for (const foe of this.does.keys()) { if (foe.fighter.hp <= 0) { this.does.delete(foe); } }
    for (const foe of all) { if (foe.kind === 'boar') { this.goes(foe, this.of(foe, tick), { tick, all }); } }
  }
  private of(foe: Body, tick: number): Does {
    if (!this.does.has(foe)) { this.bears(foe, 'fierce'); }
    const does = this.does.get(foe) ?? { seen: tick, at: 'comes', until: 0, way: [1, 0], most: 0, gone: 0, met: new Set(),
      course: { to: foe.at, ends: 'spent', far: 0 } };
    // Whoever was held or thrown in the middle of it begins anew.
    if (tick - does.seen > 1 && does.at !== 'comes') { this.ends(foe, does, tick); }
    does.seen = tick;
    this.does.set(foe, does);
    return does;
  }
  private static ticks(seconds: number): number { return Math.round(seconds * HallClock.ticks); }
  private goes(foe: Body, does: Does, { tick, all }: { tick: number; all: readonly Body[] }): void {
    const { at, until } = does;
    if (at === 'comes') { this.comes(foe, does, tick); return; }
    if (at === 'rushes') { this.rushes(foe, does, { tick, all }); return; }
    foe.to = 'stays';
    if (tick < until) { return; }
    if (at === 'lowers') { this.marks(foe, does, tick); }
    else if (at === 'lines') { this.starts(foe, does); }
    else { this.ends(foe, does, tick); }
  }
  private begins(does: Does, at: At, tick: number, seconds: number): void {
    Object.assign(does, { at, until: tick + HallCharger.ticks(seconds) });
  }
  private ends(foe: Body, does: Does, tick: number, rests = 0): void {
    if (does.gone) { this.bears(foe); }
    foe.to = rests ? 'stays' : undefined;
    this.begins(does, 'comes', tick, rests);
  }
  // Where they would be by the time that it is there, if they go on as they do.
  private ahead(foe: Body, whom: Target, after: number): Place {
    const { soon } = this.nerves, { pace } = HallCharger.is;
    return soon(after + HallSpace.far(foe.at, soon(after, whom)) / pace, whom);
  }
  // On after them, until it is near and has a straight way to them, and then its head goes down.
  private comes(foe: Body, does: Does, tick: number): void {
    const { whom, ground, say } = this.nerves, { near, least, lowers, lines, most } = HallCharger.is,
      { slow = 1, cold = 1 } = foe;
    foe.to = tick < does.until ? 'stays' : undefined;
    if (foe.to || slow * cold < 0.5) { return; }
    const one = whom(foe), far = HallSpace.far(foe.at, one.at);
    if (far > near || !ground.clear(foe.at, one.at)) { return; }
    const way = HallSpace.way(foe.at, this.ahead(foe, one, lowers + lines));
    if (HallCharger.course(ground, foe, way, most).far < Math.min(far, least)) { return; }
    this.begins(does, 'lowers', tick, lowers);
    foe.to = 'stays';
    say({ kind: 'lowers', who: foe.fighter.id, way, up: lowers + lines });
  }
  // Its line, which it keeps to, wherever they go.
  private marks(foe: Body, does: Does, tick: number): void {
    const { whom, ground, say } = this.nerves, { lines, most, past } = HallCharger.is;
    const to = this.ahead(foe, whom(foe), lines);
    does.way = HallSpace.way(foe.at, to);
    does.most = Math.min(most, HallSpace.far(foe.at, to) + past);
    does.course = HallCharger.course(ground, foe, does.way, does.most);
    this.begins(does, 'lines', tick, lines);
    say({ kind: 'lines', who: foe.fighter.id, at: foe.at, to: does.course.to, wide: foe.round, up: lines });
  }
  private starts(foe: Body, does: Does): void {
    // It may have been pushed a little, as its line was marked.
    does.course = HallCharger.course(this.nerves.ground, foe, does.way, does.most);
    [does.at, does.gone, does.met] = ['rushes', 0, new Set()];
    const { to, far } = does.course;
    this.nerves.say({ kind: 'rushes', who: foe.fighter.id, at: foe.at, to, lasts: far / HallCharger.is.pace });
  }
  // Straight on from where it stands: so far at the most, or to whatever ends it. Past an edge it goes on
  // until nothing bears it.
  static course(ground: Ground, { at, round: whole }: Pick<Body, 'at' | 'round'>, [x, y]: Place, most: number): Course {
    const { step, aside, drop, stoops } = this.looks;
    const round = HallSpace.far(ground.stood(at, whole), at) > aside / 2 ? Math.min(whole, stoops) : whole;
    let was = at;
    for (let far = step; far <= most; far += step) {
      const to: Place = [at[0] + x * far, at[1] + y * far], on = round + 0.1;
      if (ground.deep?.(to) !== undefined) {
        return { to: [to[0] + x * round, to[1] + y * round], ends: 'edge', far: far + round };
      }
      const stood = ground.stood(to, round), off = HallSpace.far(stood, to);
      const over = ground.deep?.([to[0] + x * on, to[1] + y * on]) !== undefined;
      if (!over && (off > aside || !HallSpace.treads(ground, was, to))) {
        const falls = !!ground.high && ground.high(was) - ground.high([to[0] + x * on, to[1] + y * on]) > drop;
        return { to: was, ends: falls ? 'brink' : 'wall', far: far - step };
      }
      was = to;
    }
    return { to: was, ends: 'spent', far: HallSpace.far(at, was) };
  }
  private rushes(foe: Body, does: Does, { tick, all }: { tick: number; all: readonly Body[] }): void {
    const { way: [x, y], course, course: { to, far } } = does, { slow = 1, cold = 1, slips = 1 } = foe, from = foe.at;
    does.gone += HallCharger.is.pace * slow * cold * slips / HallClock.ticks;
    const left = far - does.gone;
    foe.at = left <= 0 ? to : [to[0] - x * left, to[1] - y * left];
    [foe.to, foe.flung] = ['stays', undefined];
    this.meets(foe, does, from);
    this.bowls(foe, does, { from, all });
    if (left <= 0) { this.stops(foe, does, { tick, course }); }
  }
  private meets(foe: Body, { met }: Does, from: Place): void {
    for (const one of this.nerves.those()) {
      const id = one.image ?? 'you';
      if (met.has(id) || HallSpace.past(from, foe.at, one.at) > foe.round + one.round / 2) { continue; }
      met.add(id);
      this.nerves.strikes(foe, one);
    }
  }
  // The lesser who are in its way go to the side that they are on, and a little on with it.
  private bowls(foe: Body, { way: [x, y], met }: Does, { from, all }: { from: Place; all: readonly Body[] }): void {
    for (const one of all) {
      if (one === foe || met.has(one) || one.kind === 'captain'
        || HallSpace.past(from, foe.at, one.at) > foe.round + one.round) { continue; }
      met.add(one);
      const side = (one.at[0] - foe.at[0]) * -y + (one.at[1] - foe.at[1]) * x < 0 ? -1 : 1;
      const way = HallSpace.way([0, 0], [x * 0.7 - y * side, y * 0.7 + x * side]);
      this.nerves.rams.throws(one, way, HallCharger.is.throws);
    }
  }
  // Nothing bears it there, and what it leaves lies on the quay.
  private sinks(foe: Body, way: Place, to: Place): void {
    const { ground, rams } = this.nerves, [x, y] = way, { round } = foe;
    const [last, quay] = [1, 3].map((n): Place => [to[0] - x * round * n, to[1] - y * round * n]) as [Place, Place];
    this.does.delete(foe);
    rams.sinks(foe, { at: to, way, pace: HallCharger.is.pace / 2, deep: ground.deep?.(last) ?? 1,
      from: ground.stood(quay, round) });
  }
  private stops(foe: Body, does: Does, { tick, course: { ends, to } }: { tick: number; course: Course }): void {
    const { say, rams } = this.nerves, { stunned, hard, rests } = HallCharger.is, { way } = does;
    const who = foe.fighter.id;
    if (ends === 'edge') { this.sinks(foe, way, to); return; }
    if (ends !== 'wall') { this.ends(foe, does, tick, rests); return; }
    this.begins(does, 'stunned', tick, stunned);
    say({ kind: 'crashes', who, at: foe.at, way, lasts: stunned });
    rams.knocks(foe, who, { way, rest: hard });
    this.bears(foe, 'open');
  }
  // By the books' own word for whoever some harm is the worse for; what is known of a body is known by which it is, and
  // so it has another for as long (GatheredModifiers).
  private readonly own = new WeakMap<Body, Fighter['equipment']['body']>();
  private bears(foe: Body, how?: keyof typeof HallCharger.bears): void {
    const { fighter: { equipment } } = foe, own = this.own.get(foe) ?? equipment.body;
    if (!own) { return; }
    this.own.set(foe, own);
    const defense: Defense | undefined = how
      && { kind: 'resistance', to: ['all'], amount: HallCharger.bears[how], mode: 'fraction' };
    equipment.body = defense ? { ...own, defenses: [...own.defenses ?? [], defense] } : own;
  }
}
