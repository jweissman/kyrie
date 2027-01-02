import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallReads } from './hall-reads';
import { HallSpace } from './hall-space';
import { HallSpears } from './hall-spears';
import type { Mind, Nerves, Target } from './hall-standing';
import type { Body, Place } from './hall-types';

type At = 'comes' | 'springs' | 'thrusts' | 'guards' | 'aims' | 'seeks';
// What one of them is at, since which tick and until which; which way it is turned, and from where and to where it
// goes; how many thrusts it has made; its hit points as they were; when a blow was last
// meant for it from near by, whether that landed or not; the ticks from which it may do a thing of its own
// accord again, give ground, leap and throw; the last tick it could do anything; and whether it has come in yet.
interface Does { seen: number; at: At; from: number; until: number; way: Place; to: Place; off: Place; nth: number;
  hp: number; struck: number; rests: number; guarded: number; leaps: number; throws: number; came: boolean }
// This tick: whether it has been struck hard, or at all by one who is near; whom it is for; and how far off they are.
interface Now { tick: number; struck: boolean; one: Target; far: number }

// A captain with a spear (DR-745, OR-14394), the first who fights: it does nothing in a fixed order, but by what
// whoever plays does. It leaps in. Who stands still is leapt at; who keeps off has the spear thrown at them; who is
// near is thrust at; and who comes at it, or strikes it hard, meets its shield, and the spear if they still come. Each
// of these is seen half a second beforehand or longer, and each leaves it open to something.
export class HallCaptain implements Mind {
  // All lengths are in squares, and all times in seconds.
  // A leap: how long they have stood who are leapt at; how far short of them it comes down; from how far off; for how
  // long it is in the air; how far about it the stones crack; for how long it is bent after it; how long until it leaps
  // again; and how many places about them it tries.
  private static readonly springs = { stood: 0.6, short: 1.5, least: 0.4, most: 12, lasts: 0.8, wide: 2, rests: 0.7,
    again: 4, ways: 8 } as const;
  // A thrust: how near whoever it is meant for is; for how long the elbow is back; how far the point goes each time,
  // past its own width, how far it steps in, and no nearer than that, and how wide the way of the point is; and for how
  // long it is over-reached after the last, and rests after that; and how far off they are at whom it thrusts no more.
  private static readonly thrusts = { near: 2.9, up: 0.5, reach: [1.8, 2.4, 3.1], steps: 0.9, least: 1, wide: 0.25,
    spent: 0.9, rests: 0.3, leaves: 4.5 } as const;
  // Who comes at it: how many squares in a second they come, and how near they are then; what part of its hit points
  // lost in about a second is a hard blow; how near they are of whom any blow is, whether it lands or not, and for how
  // long it thinks of one; for how long it gives ground, how
  // far off it keeps, how far round it goes, as an angle, and how quickly; how long until it does so again; and how far
  // to either side a blow is turned, as the cosine.
  private static readonly guards = { pressed: 4, near: 3.8, hard: 0.35, close: 1.2, recalls: 1.4, lasts: 1.6, off: 4.2,
    round: 0.7, quick: 1.2, again: 3.2, covers: 0.35 } as const;
  // For how long it goes after them who keep off, and how far off they are then; how near they are who go on coming,
  // and after how long; for how long it aims; how far past them it throws; and how long until it does so again.
  private static readonly throws = { chased: 1.4, least: 3.4, most: 12, near: 3, after: 0.6, up: 0.6, past: 3,
    again: 3 } as const;
  // How much quicker it runs for its spear; how near to that it takes it up, and past
  // whoever will not go from it; and how near whoever stands on it is, whom
  // it waits for so far off, and for so long at the most.
  private static readonly seeks = { quick: 1.3, near: 0.6, past: 1.4, stood: 0.9, waits: 2.6, long: 3 } as const;
  private readonly does = new Map<Body, Does>();
  private readonly reads = new HallReads();
  private readonly spears: HallSpears;
  constructor(private readonly nerves: Nerves) { this.spears = new HallSpears(nerves); }
  // Whether it is off the floor: nothing holds it there, and it comes down whatever befalls it.
  aloft(foe: Body): boolean { return this.does.get(foe)?.at === 'springs'; }
  on(all: readonly Body[], tick: number): void {
    const { player, whom } = this.nerves;
    this.reads.on(player.at);
    for (const foe of this.does.keys()) { if (foe.fighter.hp <= 0) { this.does.delete(foe); } }
    for (const foe of all) {
      if (foe.kind !== 'captain') { continue; }
      const one = whom(foe), far = HallSpace.far(foe.at, one.at) - one.round - foe.round, does = this.of(foe, tick);
      const { hard, recalls } = HallCaptain.guards, { hp, maxHp } = foe.fighter;
      const struck = does.hp - hp > maxHp * hard || tick - does.struck < HallCaptain.ticks(recalls);
      this.goes(foe, does, { tick, one, far, struck });
      // What it has lost is forgotten in a second.
      does.hp = Math.max(hp, does.hp - maxHp * hard / HallClock.ticks);
    }
    this.spears.on();
  }
  private of(foe: Body, tick: number): Does {
    const does = this.does.get(foe) ?? { seen: tick, at: 'comes', from: tick, until: 0, way: [1, 0], to: foe.at,
      off: foe.at, nth: 0, hp: foe.fighter.hp, struck: -Infinity, rests: 0, guarded: 0, leaps: 0, throws: 0,
      came: false };
    // Whoever was thrown, or held, in the middle of a thing begins anew.
    if (tick - does.seen > 1 && does.at !== 'comes') {
      if (does.at === 'guards') { this.nerves.say({ kind: 'guards', who: foe.fighter.id, set: false }); }
      this.ends(foe, does, tick);
    }
    does.seen = tick;
    this.does.set(foe, does);
    return does;
  }
  private static ticks(seconds: number): number { return Math.round(seconds * HallClock.ticks); }
  private goes(foe: Body, does: Does, now: Now): void {
    switch (does.at) {
      case 'comes': this.comes(foe, does, now); break;
      case 'springs': this.springs(foe, does, now); break;
      case 'thrusts': this.thrusts(foe, does, now); break;
      case 'guards': this.guards(foe, does, now); break;
      case 'aims': this.aims(foe, does, now); break;
      default: this.seeks(foe, does, now);
    }
  }
  // It is at one thing from now on, for so many seconds.
  private begins(does: Does, at: At, tick: number, seconds = 0): void {
    Object.assign(does, { at, from: tick, until: tick + HallCaptain.ticks(seconds) });
  }
  // It is done with that, and what comes next is by what whoever plays does then.
  private ends(foe: Body, does: Does, tick: number, rests = 0): void {
    [foe.quick, foe.to] = [undefined, rests ? 'stays' : undefined];
    this.begins(does, this.spears.has(foe) ? 'comes' : 'seeks', tick);
    does.rests = tick + HallCaptain.ticks(rests);
  }
  // Whether who is near comes at it, or it was struck hard: it puts its shield before it.
  // But not while it is over-reached, which is when it can be struck.
  private pressed(foe: Body, { guarded, rests }: Does, { tick, one, far, struck }: Now): boolean {
    const { near, pressed } = HallCaptain.guards;
    return tick >= Math.max(guarded, rests) && (struck || (far < near && this.reads.comes(one.at, foe.at) > pressed));
  }
  private comes(foe: Body, does: Does, now: Now): void {
    const { tick, one, far } = now, { guards, thrusts, throws } = HallCaptain, clear = this.sees(foe, one.at);
    if (does.came && this.pressed(foe, does, now)) {
      this.begins(does, 'guards', tick, guards.lasts);
      does.nth = HallNames.number(foe.fighter.id);
      this.nerves.say({ kind: 'guards', who: foe.fighter.id, set: true });
      this.guards(foe, does, now);
      return;
    }
    foe.to = tick < does.rests ? 'stays' : undefined;
    if (foe.to || !clear) { return; }
    if (this.would(foe, does, now) && this.leaps(foe, does, now)) { return; }
    if (far < thrusts.near) { does.came = true; this.draws(foe, does, now, 0); return; }
    const chased = tick - does.from >= HallCaptain.ticks(throws.chased);
    if (chased && tick >= does.throws && far > throws.least && far < throws.most) { this.draw(foe, does, now); }
  }
  private sees(foe: Body, at: Place): boolean { return this.nerves.ground.clear(foe.at, at); }
  // Who stands is leapt at, and so is anybody as it comes in; but not by one whom a web or the cold has hold of.
  private would({ slow = 1, cold = 1 }: Body, { came, leaps }: Does, { tick, far }: Now): boolean {
    const { stood, least, most } = HallCaptain.springs;
    return tick >= leaps && slow * cold > 0.5 && far > least && far < most && (!came || this.reads.stands(stood));
  }
  // Down before them, where they will be as it comes, or as near to that as there is a floor that one could walk on
  // from there; or not at all.
  private lands(foe: Body, to: Place): Place | undefined {
    const { ground, ground: { high } } = this.nerves, { short, ways } = HallCaptain.springs;
    const [x, y] = HallSpace.way(to, foe.at), first = Math.atan2(y, x);
    for (let i = 0; i < ways; i++) {
      const turn = first + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 2 * Math.PI / ways;
      const at: Place = [to[0] + Math.cos(turn) * short, to[1] + Math.sin(turn) * short];
      if (HallSpace.far(ground.stood(at, foe.round), at) > 0.02 || ground.stopped?.(at)) { continue; }
      if (high && Math.abs(high(at) - high(to)) > 0.6) { continue; }
      if (HallSpace.treads(ground, at, to) && ground.clear(foe.at, at)) { return at; }
    }
    return undefined;
  }
  private leaps(foe: Body, does: Does, { tick, one }: Now): boolean {
    const { soon, say } = this.nerves, { lasts, wide, again } = HallCaptain.springs;
    const to = this.lands(foe, soon(lasts, one)) ?? this.lands(foe, one.at);
    if (!to) { return false; }
    this.begins(does, 'springs', tick, lasts);
    Object.assign(does, { off: foe.at, to, leaps: tick + HallCaptain.ticks(again), came: true });
    foe.to = 'stays';
    say({ kind: 'springs', who: foe.fighter.id, at: foe.at, to, lasts, wide });
    return true;
  }
  // The leap is the books' Jump, and a globe that no lesser spell comes into ends it there: it comes down outside.
  private kept(foe: Body, { off }: Does, to: Place): Place | undefined {
    const at = this.nerves.stops({ ability: 'jump', by: off, from: foe.at, to });
    if (at) { this.nerves.say({ kind: 'dies', stone: 0, ability: 'jump', from: off, at }); }
    return at;
  }
  private springs(foe: Body, does: Does, { tick }: Now): void {
    const { those, strikes, say, scatters } = this.nerves, { wide, rests } = HallCaptain.springs;
    const part = Math.min(1, (tick - does.from) / (does.until - does.from)), { off: [x, y], to: [a, b] } = does;
    const at: Place = [x + (a - x) * part, y + (b - y) * part], stopped = this.kept(foe, does, at);
    foe.at = stopped ? this.nerves.ground.stood(stopped, foe.round) : at;
    if (part < 1 && !stopped) { return; }
    say({ kind: 'smites', who: foe.fighter.id, at: foe.at, wide });
    this.ends(foe, does, tick, rests);
    for (const one of stopped ? [] : those()) {
      if (HallSpace.far(foe.at, one.at) <= wide + one.round / 2) { strikes(foe, one); }
    }
    scatters(foe, wide + 1);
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
    const { those, strikes, ground, say } = this.nerves, { thrusts } = HallCaptain;
    if (now.tick < does.until) { return; }
    const { nth, way: [x, y] } = does, far = foe.round + thrusts.reach[nth]!, from = foe.at;
    const on = ground.stood([from[0] + x * thrusts.steps, from[1] + y * thrusts.steps], foe.round);
    if (now.far > thrusts.least && HallSpace.treads(ground, from, on)) { foe.at = on; }
    const point: Place = [from[0] + x * far, from[1] + y * far];
    for (const one of those()) {
      if (HallSpace.past(from, point, one.at) <= one.round + thrusts.wide && ground.clear(from, one.at)) {
        strikes(foe, one);
      }
    }
    if (nth + 1 < thrusts.reach.length && now.far < thrusts.leaves) { this.draws(foe, does, now, nth + 1); return; }
    say({ kind: 'spends', who: foe.fighter.id, lasts: thrusts.spent });
    this.ends(foe, does, now.tick, thrusts.spent + thrusts.rests);
  }
  // It gives ground facing them, in a half circle; and throws at who comes on all the same.
  private guards(foe: Body, does: Does, now: Now): void {
    const { tick, one, far } = now, { guards, throws: { near, after } } = HallCaptain;
    does.way = HallSpace.way(foe.at, one.at);
    const [x, y] = does.way, { at: [ox, oy] } = one;
    const turn = Math.atan2(-y, -x) + (does.nth % 2 ? guards.round : -guards.round);
    foe.quick = guards.quick;
    foe.to = this.nerves.ground.stood([ox + Math.cos(turn) * guards.off, oy + Math.sin(turn) * guards.off], foe.round);
    const late = tick - does.from >= HallCaptain.ticks(after) && far < near && this.sees(foe, one.at);
    if (!late && tick < does.until) { return; }
    this.nerves.say({ kind: 'guards', who: foe.fighter.id, set: false });
    does.guarded = tick + HallCaptain.ticks(guards.again);
    if (late) { this.draw(foe, does, now); } else { this.ends(foe, does, tick); }
  }
  // The arm goes back: the spear will go to where they would be, as they go now.
  private draw(foe: Body, does: Does, { tick, one }: Now): void {
    const { up, again } = HallCaptain.throws, { soon, say } = this.nerves;
    const to = soon(up + HallSpace.far(foe.at, one.at) / HallSpears.pace, one);
    this.begins(does, 'aims', tick, up);
    Object.assign(does, { way: HallSpace.way(foe.at, to), to, throws: tick + HallCaptain.ticks(up + again) });
    [foe.quick, foe.to] = [undefined, 'stays'];
    say({ kind: 'aims', who: foe.fighter.id, way: does.way, up });
  }
  private aims(foe: Body, does: Does, { tick }: Now): void {
    if (tick < does.until) { return; }
    this.spears.flings(foe, does.way, HallSpace.far(foe.at, does.to) + HallCaptain.throws.past);
    this.ends(foe, does, tick, 0.3);
  }
  // Straight for its spear; and off from it, while somebody stands there. Where there is no straight way, it goes after
  // whoever plays until there is.
  private seeks(foe: Body, does: Does, { tick, one }: Now): void {
    const { quick, near, past, stood, waits, long } = HallCaptain.seeks, at = this.spears.stands(foe);
    if (!at || tick < does.rests) { foe.to = 'stays'; return; }
    foe.quick = quick;
    foe.to = HallSpace.treads(this.nerves.ground, foe.at, at) ? at : undefined;
    const kept = HallSpace.far(one.at, at) < stood;
    if (kept && tick - does.from < HallCaptain.ticks(long)) {
      const to = HallSpace.toward(at, foe.at, waits);
      foe.to = HallSpace.far(foe.at, to) < 0.4 ? 'stays' : to;
      return;
    }
    if (HallSpace.far(foe.at, at) > (kept ? past : near)) { return; }
    this.spears.takes(foe);
    this.ends(foe, does, tick, 0.2);
  }
  // Whether a blow from there is turned: it gives ground then, and the blow comes from before it.
  fends(foe: Body, from: Place): boolean {
    const does = this.does.get(foe);
    if (!does) { return false; }
    if (HallSpace.far(foe.at, from) - foe.round < HallCaptain.guards.close) { does.struck = does.seen; }
    if (does.at !== 'guards') { return false; }
    const [x, y] = HallSpace.way(foe.at, from), { way: [a, b] } = does;
    if (x * a + y * b < HallCaptain.guards.covers) { return false; }
    this.nerves.say({ kind: 'fends', who: foe.fighter.id, from });
    return true;
  }
}
