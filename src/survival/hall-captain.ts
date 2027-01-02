import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import { HallSpears } from './hall-spears';
import type { Mind, Nerves, Target } from './hall-standing';
import type { Body, Place } from './hall-types';

// What one of them is at, since which tick and until which; which way it is turned, and to where it goes; how many
// thrusts it has made; its hit points as they were; and the ticks from which it may do a thing of its own accord again,
// and give ground.
interface Does { seen: number; at: 'comes' | 'springs' | 'thrusts' | 'guards' | 'aims' | 'seeks'; from: number; until: number;
  way: Place; to: Place; off: Place; nth: number; hp: number; rests: number; guarded: number; pressed: number }
// This tick: whether it has been struck hard, whom it is for, and how far off they are.
interface Now { tick: number; struck: boolean; one: Target; far: number }

// A captain with a spear (DR-745, OR-14394), the first who fights: it does nothing in a fixed order, but by what
// whoever plays does. Who runs, or keeps off, is leapt at; who stands is thrust at; who comes at it, or strikes it hard,
// is kept off, and if they still come has the spear thrown at them. Each of these is seen beforehand, and each leaves it
// open to something.
export class HallCaptain implements Mind {
  // All lengths are in squares, and all times in seconds.
  // A leap: how far short of whoever it is for it comes down; from how far off; for how long it is in the air; how far about it the stones crack; for how long it is bent
  // after it; and how long until it, or another, leaps again.
  private static readonly springs = { short: 1.8, least: 2.8, most: 12, lasts: 0.8, wide: 2, rests: 0.6, again: 4.5 } as const;
  // A thrust: how near whoever it is meant for is; for how long the elbow is back; how far the point goes each time,
  // past its own width, how far it steps in, and no nearer than that, and how wide the way of the point is; and for how long it is over-reached
  // after the last, and rests after that.
  private static readonly thrusts = { near: 2.2, up: 0.36, reach: [1.8, 2.4, 3.1], steps: 0.45, least: 1, wide: 0.25,
    spent: 0.85, rests: 0.4 } as const;
  // Who comes at it: by how many squares they have lately, of which so much is left from one tick to the next, and how
  // near they are, or that they are past its point; what part of its hit points at once is a hard blow; for how long
  // it gives ground, how far off it keeps, how far round it goes, as an angle, and how quickly; how long until it does
  // so again; and how far to either side a blow is turned, as the cosine.
  private static readonly guards = { pressed: 1, fades: 0.99, near: 3.8, inside: 0.5, hard: 0.15, lasts: 1.6, off: 4.2, round: 0.7, quick: 1.2,
    again: 2.5, covers: 0.35 } as const;
  // How near they are who go on coming, and after how long; for how long it aims; and how far past them it throws.
  private static readonly throws = { near: 3, after: 0.6, up: 0.5, past: 3 } as const;
  // How much quicker it runs for its spear; how near to that it takes it up; and how near whoever stands on it is, whom
  // it waits for so far off, and for so long at the most.
  private static readonly seeks = { quick: 1.5, near: 0.6, stood: 0.9, waits: 2.6, long: 3 } as const;
  private readonly does = new WeakMap<Body, Does>();
  // The tick from which any of them may leap: two never do so at once.
  private next = 0;
  private was?: Place;
  private readonly spears: HallSpears;
  // For how long it stands as it has come in.
  private static readonly comes = 1.1;
  constructor(private readonly nerves: Nerves) { this.spears = new HallSpears(nerves); }
  on(all: readonly Body[], tick: number): void {
    const { player: { at }, whom } = this.nerves, was = this.was ?? at;
    this.was = at;
    for (const foe of all) {
      if (foe.kind !== 'captain') { continue; }
      const one = whom(foe), far = HallSpace.far(foe.at, one.at) - one.round - foe.round, does = this.of(foe, tick);
      const { hard } = HallCaptain.guards, { hp, maxHp } = foe.fighter;
      const comes = (HallSpace.far(was, foe.at) - HallSpace.far(at, foe.at)) * HallClock.ticks;
      this.goes(foe, does, { tick, one, far, struck: does.hp - hp > maxHp * hard });
      does.pressed = Math.max(0, Math.min(3, does.pressed * HallCaptain.guards.fades + comes / HallClock.ticks));
      // What it has lost is forgotten in a second.
      does.hp = Math.max(hp, does.hp - maxHp * hard / HallClock.ticks);
    }
    this.spears.on();
  }
  private of(foe: Body, tick: number): Does {
    const rests = tick + HallCaptain.ticks(HallCaptain.comes);
    const does = this.does.get(foe) ?? { seen: tick, at: 'comes', from: tick, until: 0, way: [1, 0], to: foe.at,
      off: foe.at, nth: 0, hp: foe.fighter.hp, rests, guarded: rests, pressed: 0 };
    // Whoever was thrown, or held, in the middle of a thing begins anew.
    if (tick - does.seen > 1 && does.at !== 'comes') {
      if (does.at === 'guards') { this.nerves.say({ kind: 'guards', who: foe.fighter.id, set: false }); }
      this.ends(foe, does, tick, 0);
    }
    does.seen = tick;
    this.does.set(foe, does);
    return does;
  }
  private static ticks(seconds: number): number { return Math.round(seconds * HallClock.ticks); }
  private goes(foe: Body, does: Does, now: Now): void {
    if (does.at === 'comes') { this.comes(foe, does, now); }
    else if (does.at === 'springs') { this.springs(foe, does, now); }
    else if (does.at === 'thrusts') { this.thrusts(foe, does, now); }
    else if (does.at === 'guards') { this.guards(foe, does, now); }
    else if (does.at === 'aims') { this.aims(foe, does, now); } else { this.seeks(foe, does, now); }
  }
  // It is at one thing from now on, for so many seconds.
  private begins(does: Does, at: Does['at'], tick: number, seconds = 0): void {
    Object.assign(does, { at, from: tick, until: tick + HallCaptain.ticks(seconds) });
  }
  // It is done with that, and what comes next is by what whoever plays does then.
  private ends(foe: Body, does: Does, tick: number, rests: number): void {
    [foe.quick, foe.to] = [undefined, rests ? 'stays' : undefined];
    this.begins(does, this.spears.has(foe) ? 'comes' : 'seeks', tick);
    does.rests = tick + HallCaptain.ticks(rests);
  }
  private comes(foe: Body, does: Does, now: Now): void {
    const { tick, one, far, struck } = now, { guards, thrusts, springs } = HallCaptain;
    if (tick >= does.guarded && (struck || (far < guards.inside || (far < guards.near && does.pressed > guards.pressed)))) {
      this.begins(does, 'guards', tick, guards.lasts);
      does.nth = HallNames.number(foe.fighter.id);
      this.nerves.say({ kind: 'guards', who: foe.fighter.id, set: true });
      this.guards(foe, does, now);
      return;
    }
    foe.to = tick < does.rests ? 'stays' : undefined;
    if (foe.to) { return; }
    if (far < thrusts.near) { this.draws(foe, does, now, 0); return; }
    if (tick < this.next || far < springs.least || far > springs.most || !this.nerves.ground.clear(foe.at, one.at)) { return; }
    this.leaps(foe, does, now);
  }
  // Where they will be as it comes down, if there is room for it there.
  private leaps(foe: Body, does: Does, { tick, one }: Now): void {
    const { ground, soon, say } = this.nerves, { lasts, wide, again, short } = HallCaptain.springs;
    const lands = (at: Place): Place => ground.stood(HallSpace.toward(at, foe.at, short), foe.round);
    const to = lands(soon(lasts, one)), land = ground.clear(foe.at, to) ? to : lands(one.at);
    this.next = tick + HallCaptain.ticks(again);
    this.begins(does, 'springs', tick, lasts);
    Object.assign(does, { off: foe.at, to: land, way: HallSpace.way(foe.at, land) });
    foe.to = 'stays';
    say({ kind: 'springs', who: foe.fighter.id, at: foe.at, to: land, lasts, wide });
  }
  private springs(foe: Body, does: Does, { tick }: Now): void {
    const { those, strikes, say, scatters } = this.nerves, { wide, rests } = HallCaptain.springs;
    const part = Math.min(1, (tick - does.from) / (does.until - does.from)), [x, y] = does.off;
    foe.at = [x + (does.to[0] - x) * part, y + (does.to[1] - y) * part];
    if (part < 1) { return; }
    say({ kind: 'smites', who: foe.fighter.id, at: foe.at, wide });
    for (const one of those()) { if (HallSpace.far(foe.at, one.at) <= wide + one.round / 2) { strikes(foe, one); } }
    scatters(foe, wide + 1);
    this.ends(foe, does, tick, rests);
  }
  // The elbow goes back: where the point shall go is set now, and not when it does.
  private draws(foe: Body, does: Does, { tick, one }: Now, nth: number): void {
    const { up, reach } = HallCaptain.thrusts, { soon, say } = this.nerves;
    this.begins(does, 'thrusts', tick, up);
    Object.assign(does, { nth, way: HallSpace.way(foe.at, soon(up / 2, one)) });
    foe.to = 'stays';
    say({ kind: 'thrusts', who: foe.fighter.id, way: does.way, nth, up, reach: foe.round + reach[nth]! });
  }
  private thrusts(foe: Body, does: Does, now: Now): void {
    const { those, strikes, ground, say } = this.nerves, { reach, steps, least, wide, spent, rests } = HallCaptain.thrusts;
    if (now.tick < does.until) { return; }
    const { nth, way: [x, y] } = does, far = foe.round + reach[nth]!, from = foe.at;
    const on = ground.stood([from[0] + x * steps, from[1] + y * steps], foe.round);
    if (now.far > least && ground.clear(from, on)) { foe.at = on; }
    const point: Place = [from[0] + x * far, from[1] + y * far];
    for (const one of those()) {
      if (HallSpace.past(from, point, one.at) <= one.round + wide && ground.clear(from, one.at)) { strikes(foe, one); }
    }
    if (nth + 1 < reach.length) { this.draws(foe, does, now, nth + 1); return; }
    say({ kind: 'spent', who: foe.fighter.id, lasts: spent });
    this.ends(foe, does, now.tick, spent + rests);
  }
  // It gives ground facing them, in a half circle; and throws at who comes on all the same.
  private guards(foe: Body, does: Does, { tick, one, far }: Now): void {
    const { guards: { off, round, quick, again }, throws: { near, after, up } } = HallCaptain;
    does.way = HallSpace.way(foe.at, one.at);
    const [x, y] = does.way, turn = Math.atan2(-y, -x) + (does.nth % 2 ? round : -round), { at: [ox, oy] } = one;
    foe.quick = quick;
    foe.to = this.nerves.ground.stood([ox + Math.cos(turn) * off, oy + Math.sin(turn) * off], foe.round);
    const late = tick - does.from >= HallCaptain.ticks(after) && far < near;
    if (!late && tick < does.until) { return; }
    this.nerves.say({ kind: 'guards', who: foe.fighter.id, set: false });
    does.guarded = tick + HallCaptain.ticks(again);
    if (!late) { this.ends(foe, does, tick, 0); return; }
    this.begins(does, 'aims', tick, up);
    [foe.quick, foe.to] = [undefined, 'stays'];
    this.nerves.say({ kind: 'aims', who: foe.fighter.id, way: does.way, up });
  }
  private aims(foe: Body, does: Does, { tick, one }: Now): void {
    if (tick < does.until) { return; }
    const way = HallSpace.way(foe.at, one.at);
    this.spears.flings(foe, way, HallSpace.far(foe.at, one.at) + HallCaptain.throws.past);
    this.ends(foe, does, tick, 0.3);
  }
  // Straight for its spear; and off from it, while somebody stands there.
  private seeks(foe: Body, does: Does, { tick, one }: Now): void {
    const { quick, near, stood, waits, long } = HallCaptain.seeks, at = this.spears.stands(foe);
    if (!at || tick < does.rests) { foe.to = 'stays'; return; }
    foe.quick = quick;
    if (HallSpace.far(one.at, at) < stood && tick - does.from < HallCaptain.ticks(long)) {
      const to = HallSpace.toward(at, foe.at, waits);
      foe.to = HallSpace.far(foe.at, to) < 0.4 ? 'stays' : to;
      return;
    }
    foe.to = at;
    if (HallSpace.far(foe.at, at) > near) { return; }
    this.spears.takes(foe);
    this.ends(foe, does, tick, 0.2);
  }
  // Whether a blow from there is turned: it gives ground then, and the blow comes from before it.
  fends(foe: Body, from: Place): boolean {
    const does = this.does.get(foe);
    if (does?.at !== 'guards') { return false; }
    const [x, y] = HallSpace.way(foe.at, from), { way: [a, b] } = does;
    if (x * a + y * b < HallCaptain.guards.covers) { return false; }
    this.nerves.say({ kind: 'fends', who: foe.fighter.id, from });
    return true;
  }
}
