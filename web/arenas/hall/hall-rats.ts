import type { Point } from 'kyr-cartographer';
import { HallBlows } from '../../../src/survival/hall-blows';
import { HallClock } from '../../../src/survival/hall-clock';
import { HallNames } from '../../../src/survival/hall-names';
import { HallShooters } from '../../../src/survival/hall-shooters';
import type { Body, FoeKind, Happening, Missile } from '../../../src/survival/hall-types';
import { HallWeb } from '../../../src/survival/hall-web';
import type { High } from '../../effects/spells/over-ground';
import { LooseBody } from '../figure/loose-body';
import type { Dealt } from './hall-blows-seen';
import { HallBoar, type Boar } from './hall-boar';
import { HallCaptain, type Captain } from './hall-captain';

// A blow that can be seen coming: where it falls, how far about that, how many milliseconds since, and for how many it
// is up before it does.
export interface Blow { at: Point; wide: number; since: number; up: number }
// A rat as it is shown: where it was and is, by the last ticks the rules told of; how long since; which way it faces
// and how far it has run; for how long it has stood; for how long it has lain dead; and how long since it was last
// struck, and which way the blow went; all in milliseconds.
// held: whether a web has a hold on it; hung: how far off its feet it is for that, from 0 to 1. large: how large it
// is, as a part of a common rat. crouches: for how many milliseconds more it is low on the floor, before it bites or
// darts; snaps: for how many it has been at that. kind: what it is, as the other foes go and stand and fall as a rat
// does (HallFoes): one that whirls a sling, for so long; one that draws a bow, and one that has let it go; one whose
// club is up, over a place, or has come down there; a wolf that springs or bites, for so long; and how many sparks it
// has.
export interface Rat extends May { was: Point; at: Point; since: number; facing: number; gone: number; stood: number;
  kind: FoeKind }
// burns: how long since a great fire came upon it. alight, quenched: how long since it caught fire, and since it
// burnt out (HallBurning); and lick: where the one was that it caught it of. waits: it is thrown, and the bolt
// that does it is not seen to have come yet. deep, chilled: how deep the cold in it is, and since when; cracked: how
// long since it was broken; and acid: since acid last told on it. lifted: whoever plays has hold
// of it, since when, and for how long; and where it was. leapt: it comes down from a gallery (HallLeaps), from there
// to here.
// captain: what one is at with its spear; boar: what one is at that charges. rests: where one is seen that
// has lain for long, by where it was told to be (HallFalls.at).
type May = { [what in 'bites' | 'whirls' | 'draws' | 'looses' | 'has' | 'large' | 'crouches' | 'snaps' | 'hung' | 'dead'
  | 'burns' | 'alight' | 'quenched' | 'deep' | 'chilled' | 'cracked' | 'acid']?: number | undefined }
  & { raised?: Blow | undefined; smote?: Blow | undefined; held?: boolean | undefined; waits?: boolean | undefined;
    struck?: Hit | undefined; lick?: Point | undefined; flies?: Flies | undefined;
    sinks?: Sinks | undefined; captain?: Captain | undefined; boar?: Boar | undefined;
    lifted?: { since: number; lasts: number; from: Point } | undefined;
    leapt?: { since: number; from: Point; at: Point; lasts: number } | undefined;
    rests?: { from: Point; at: Point } | undefined;
    // floor: how high that is which it is over; over: how far it is over that, as one is who has gone over an edge and
    // is on the way down; and falls: how fast.
    floor?: number | undefined; over?: number | undefined; falls?: number | undefined };
// One who goes down over an edge: since when, by how many squares in a second each way, and how far down.
export interface Sinks { since: number; pace: Point; deep: number }
// One who is thrown (HallThrown): since when, which way, how far and for how long off the floor; from where; since
// when it lies, and since when it gets up; high: how high it was as that began; low: it is not off the floor at all,
// for it has slipped.
export interface Flies { since: number; way: Point; far: number; lasts: number; from: Point; lies?: number;
  rises?: number; high?: number; low?: boolean }
// How one was struck last, and how long since (Dealt).
type Hit = Omit<Dealt, 'id' | 'who' | 'at' | 'harm'>;

// The rats that the rules tell of, carried by the frame from each place they are told to be at to the next.
export class HallRats {
  readonly all = new Map<number, Rat>();
  private static readonly each = 1000 / HallClock.ticks;
  // How long one lies there, in milliseconds.
  private static readonly lies = 6000;
  // How long it takes to fall; and how long it must have stood before it is seen to, as one in a press starts and
  // stops by turns.
  private static readonly takes = { falling: 260, standing: 130 } as const;
  static is(id: string): boolean { return id !== HallNames.you; }
  private static readonly kinds: readonly FoeKind[] = ['rat', 'slinger', 'trapper', 'archer', 'ogre', 'goblin', 'wolf', 'zombie',
    'gnoll', 'adept', 'captain', 'boar'];
  clear(): void { this.all.clear(); }
  // What is told of one to the page: its number, across and down, whether a web holds it, whether it is a dire rat
  // and whether it is dead, and its kind.
  static telling(foe: Body): number[] {
    return [HallNames.number(foe.fighter.id), foe.at[0], foe.at[1], (HallWeb.has(foe) ? 1 : 0) + (foe.great ? 2 : 0)
      + (foe.fighter.hp > 0 ? 0 : 4),
      HallRats.kinds.indexOf(foe.kind ?? 'rat')];
  }
  told(rats: Float32Array): void {
    for (let i = 0; i < rats.length; i += 5) {
      const at: Point = [rats[i + 1]!, rats[i + 2]!], rat = this.all.get(rats[i]!);
      const held = !!(rats[i + 3]! & 1), large = rats[i + 3]! & 2 ? HallRats.dire : 1;
      if (rat?.waits || rat?.lifted) { continue; }
      if (rat) { Object.assign(rat, { was: HallRats.seen(rat), at, since: 0, held }); continue; }
      const fresh = HallRats.fresh(at, { held, large, kind: HallRats.kinds[rats[i + 4] ?? 0]! });
      // One may be dead before it was ever told of, and nobody tells of its fall again.
      if (rats[i + 3]! & 4) { fresh.dead = 0; }
      this.all.set(rats[i]!, fresh);
    }
  }
  // One that is at nothing.
  private static readonly idle = { crouches: undefined, snaps: undefined, bites: undefined, raised: undefined,
    whirls: undefined, draws: undefined, looses: undefined };
  // One that has just come, with a place for all that may be so of it, and none of them is ever taken away: whatever
  // reads a hundred of them many times in every frame is quick only where they are all made alike (OR-14393).
  private static fresh(at: Point, { held, large, kind }: Pick<Rat, 'held' | 'large' | 'kind'>): Rat {
    return { was: at, at, since: 0, facing: 0, gone: 0, stood: 0, held, large, kind, ...HallRats.idle,
      smote: undefined, has: undefined, hung: undefined, dead: undefined, struck: undefined, burns: undefined,
      alight: undefined, quenched: undefined, lick: undefined, flies: undefined, waits: undefined, deep: undefined,
      chilled: undefined, cracked: undefined, acid: undefined, lifted: undefined, leapt: undefined, rests: undefined,
      sinks: undefined, boar: undefined, floor: undefined, over: undefined, falls: undefined };
  }
  // How high the floor is, where it is not all of one height.
  high?: High | undefined;
  // Who has no floor under them any more falls to the one that there is; on a stair they only go down it.
  private static readonly drops = { edge: 0.12, heavy: 17 } as const;
  private bears(rat: Rat, high: High, ms: number): void {
    const { edge, heavy } = HallRats.drops, { leapt, floor: was } = rat, s = ms / 1000;
    const floor = high(HallRats.seen(rat));
    rat.floor = floor;
    if (leapt) { rat.over = high(leapt.at) - floor; return; }
    if (was !== undefined && was - floor > edge) { rat.over = (rat.over ?? 0) + was - floor; }
    if (!rat.over) { return; }
    rat.falls = (rat.falls ?? 0) + heavy * s;
    rat.over -= rat.falls * s;
    if (rat.over <= 0) { rat.over = rat.falls = undefined; }
  }
  where(id: string): Point | undefined {
    const rat = this.all.get(HallNames.number(id));
    return rat && HallRats.seen(rat);
  }
  // What it throws or shoots, if it does either.
  throws(id: string): Missile | undefined {
    return HallShooters.shoots(this.all.get(HallNames.number(id))?.kind)?.what;
  }
  // Where it is while it is up.
  stands(id: string): Point | undefined {
    const rat = this.all.get(HallNames.number(id));
    return rat && rat.dead === undefined ? HallRats.seen(rat) : undefined;
  }
  struck({ who, way, hard, share, with: what, kills, last }: Omit<Dealt, 'id' | 'at' | 'since' | 'harm'>): void {
    const rat = this.all.get(HallNames.number(who));
    if (rat) { rat.struck = { since: 0, way, hard, share, with: what, kills, last }; }
    if (rat && what.startsWith('acid')) { rat.acid = 0; }
    if (rat && (what === 'fireball' || what === 'burning_hands')) { rat.burns = 0; }
  }
  falls(id: string): void {
    const rat = this.all.get(HallNames.number(id));
    if (rat && rat.dead === undefined) { Object.assign(rat, { dead: 0, was: HallRats.seen(rat),
      at: HallRats.seen(rat), leapt: undefined }); }
  }
  // It is thrown, or it will be as soon as a bolt is seen to come.
  waits(id: string): void {
    const rat = this.all.get(HallNames.number(id));
    if (rat) { rat.waits = true; }
  }
  private static stops(rat: Rat): void { HallCaptain.stops(rat); HallBoar.stops(rat); }
  // Which way one looks that does something, if that is not the way it goes.
  private static looks(rat: Rat, you?: Point): Point | undefined {
    return HallCaptain.faces(rat, you) ?? HallBoar.faces(rat);
  }
  flies({ who, way, far, lasts, low }: Extract<Happening, { kind: 'flies' }>): void {
    const rat = this.all.get(HallNames.number(who));
    if (!rat) { return; }
    rat.waits = undefined;
    Object.assign(rat, HallRats.idle);
    HallRats.stops(rat);
    rat.flies = { since: 0, way, far, lasts: lasts * 1000, from: HallRats.seen(rat), ...low && { low },
      ...rat.lifted && { high: HallRats.held } };
    rat.lifted = undefined;
    rat.leapt = undefined;
  }
  // It goes on a little as it goes down, and is dead by then.
  private static sunk(rat: Rat, { at, way: [x, y], pace, deep }: Extract<Happening, { kind: 'sinks' }>): void {
    Object.assign(rat, { was: at, at, waits: undefined, dead: rat.dead ?? 0,
      sinks: { since: 0, pace: [x * pace, y * pace], deep } });
  }
  private static sinking({ sinks }: Rat, ms: number): void { if (sinks) { sinks.since += ms; } }
  // One comes down from the gallery: it is at the foot of the wall for the rules, and on its way there for the eye.
  private static descends(rat: Rat, { from, at, lasts }: Extract<Happening, { kind: 'descends' }>): void {
    Object.assign(rat, { was: at, at, leapt: { since: 0, from, at, lasts: lasts * 1000 },
      facing: Math.atan2(at[1] - from[1], at[0] - from[0]) });
  }
  // It is low on the floor as it lands.
  private static lands(rat: Rat, ms: number): void {
    if (!rat.leapt || (rat.leapt.since += ms) <= rat.leapt.lasts) { return; }
    rat.leapt = undefined;
    rat.crouches = HallRats.crouches;
  }
  // How high whoever is held overhead is, in squares.
  static readonly held = 1.3;
  // Taken hold of: whatever it was at is over, and if it was dead it does not burn away in anybody's hands.
  private static seized(rat: Rat, lasts: number): void {
    Object.assign(rat, HallRats.idle, { flies: undefined, leapt: undefined });
    HallRats.stops(rat);
    if (rat.dead !== undefined) { rat.dead = 0; }
    rat.lifted = { since: 0, lasts: lasts * 1000, from: HallRats.seen(rat) };
  }
  // What the rules say that one does, besides to go.
  does(r: Happening): void {
    const rat = 'who' in r && r.who !== undefined ? this.all.get(HallNames.number(r.who)) : undefined;
    if (!rat) { return; }
    if (rat.kind === 'captain') { HallCaptain.hears(rat, r); }
    if (rat.kind === 'boar') { HallBoar.hears(rat, r); }
    if (r.kind === 'seizes') { HallRats.seized(rat, r.lasts); }
    if (r.kind === 'drops') { rat.waits = undefined; }
    if (rat.flies) {
      if (r.kind === 'drops') { rat.flies.lies ??= 0; }
      if (r.kind === 'rises') { rat.flies.rises ??= 0; }
    }
    if (r.kind === 'sinks') { HallRats.sunk(rat, r); }
    if (r.kind === 'descends') { HallRats.descends(rat, r); }
    if (r.kind === 'crouches') { if (rat.kind === 'wolf') { rat.bites = 0; } else {
      rat.crouches = HallRats.crouches; }
    }
    if (r.kind === 'swings' && rat.crouches) { HallRats.snap(rat); }
    if (r.kind === 'catches') {
      Object.assign(rat,
        { alight: 0, quenched: undefined, lick: r.from === undefined ? undefined : this.where(r.from) });
    }
    if (r.kind === 'chills') { Object.assign(rat, { deep: r.deep, chilled: 0 }); }
    if (r.kind === 'splits') { Object.assign(rat, { deep: 0, cracked: 0 }); }
    if (r.kind === 'quenched') { rat.quenched = 0; }
    if (r.kind === 'whirls') { rat.whirls = 0; }
    if (r.kind === 'draws') { rat.draws = 0; }
    if (r.kind === 'throws') {
      if (rat.draws !== undefined) { rat.looses = 0; }
      rat.whirls = undefined;
      rat.draws = undefined;
    }
    if (r.kind === 'raises') { rat.raised = { at: r.at, wide: r.wide, since: 0, up: HallRats.up(rat.kind) }; }
    if (r.kind === 'smites') {
      [rat.smote, rat.raised] = [{ at: r.at, wide: r.wide ?? rat.raised?.wide ?? 1, since: 0, up: 0 }, undefined];
    }
  }
  // For how long the blow of a kind is up, as the rules have it, in milliseconds.
  static up(kind: FoeKind): number { return (HallBlows.of[kind]?.up ?? 1) * 1000; }
  // One more spark that it has.
  has(id: string): void {
    const rat = this.all.get(HallNames.number(id));
    if (rat) { rat.has = (rat.has ?? 0) + 1; }
  }
  // For how long one gets up that was thrown.
  static readonly rises = LooseBody.rises;
  private static flying(rat: Rat, ms: number): void {
    const { flies } = rat;
    if (!flies) { return; }
    flies.since += ms;
    if (flies.lies !== undefined) { flies.lies += ms; }
    if (flies.rises !== undefined && (flies.rises += ms) > HallRats.rises) { rat.flies = undefined; }
  }
  // So much longer at what it does; and one that stands looks at whoever plays.
  private passes(rat: Rat, ms: number, you?: Point): void {
    HallRats.hangs(rat, ms);
    HallCaptain.on(rat, ms);
    HallBoar.on(rat, ms);
    if (rat.crouches && (rat.crouches -= ms) <= 0) { HallRats.snap(rat); }
    if (rat.snaps !== undefined && (rat.snaps += ms) > HallRats.snaps) { rat.snaps = undefined; }
    if (rat.bites !== undefined && (rat.bites += ms) > HallRats.bites) { rat.bites = undefined; }
    if (rat.whirls !== undefined) { rat.whirls += ms; }
    if (rat.draws !== undefined) { rat.draws += ms; }
    if (rat.looses !== undefined && (rat.looses += ms) > HallRats.looses) { rat.looses = undefined; }
    if (rat.raised) { rat.raised.since += ms; }
    if (rat.smote && (rat.smote.since += ms) > HallRats.smites) { rat.smote = undefined; }
    const way = HallRats.looks(rat, you);
    if (way) { HallRats.turns(rat, way, ms * 2); } else if (you && !HallRats.runs(rat)) {
      HallRats.turns(rat, [you[0] - rat.at[0], you[1] - rat.at[1]], ms);
    }
  }
  // A web has whoever it holds off their feet in a third of a second, and lets them drop in half of that.
  private static hangs(rat: Rat, ms: number): void {
    if (rat.held && rat.dead === undefined) { rat.hung = Math.min(1, (rat.hung ?? 0) + ms / 330); } else if (rat.hung) {
      rat.hung = Math.max(0, rat.hung - ms / 150);
    }
  }
  // In the hands of whoever plays, and with them as they go.
  private static lifts(rat: Rat, lifted: NonNullable<Rat['lifted']>, [x, y]: Point, ms: number): void {
    const { from: [a, b] } = lifted, part = Math.min(1, (lifted.since += ms) / lifted.lasts / 0.6);
    const at: Point = [a + (x - a) * part, b + (y + 0.06 - b) * part];
    Object.assign(rat, { was: at, at, since: 0 });
  }
  private static snap(rat: Rat): void {
    rat.crouches = undefined;
    rat.snaps = 0;
  }
  static readonly smites = 420;
  // For how long a rat is seen to gather itself.
  static readonly crouches = 300;
  // For how long a rat is at its bite, or its spring, and at coming back from it.
  static readonly snaps = 380;
  // For how long a bow comes down again, once it is let go.
  static readonly looses = 300;
  // For how long a wolf is at its spring, or its bite.
  static readonly bites = 520;
  private static readonly dire = 1.6;
  private static turns(rat: Rat, [dx, dy]: Point, ms: number): void {
    const turn = Math.atan2(dy, dx) - rat.facing;
    rat.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-ms / 70));
  }
  static seen({ was, at, since, leapt, sinks }: Rat): Point {
    if (sinks) { const s = sinks.since / 1000; return [at[0] + sinks.pace[0] * s, at[1] + sinks.pace[1] * s]; }
    if (leapt) {
      const { from: [x, y], at: to, lasts } = leapt, s = Math.min(1, leapt.since / lasts);
      return [x + (to[0] - x) * s, y + (to[1] - y) * s];
    }
    const part = Math.min(1, since / this.each);
    // Of one that goes nowhere it is the same place, and whoever keeps what is so of a place has it still.
    if (part === 1) { return at; }
    return [was[0] + (at[0] - was[0]) * part, was[1] + (at[1] - was[1]) * part];
  }
  // How far it is down, from 0 to 1; and whether it runs.
  static down({ dead, flies }: Rat): number {
    if (flies) {
      return flies.rises === undefined ? Math.min(1, (flies.since + 16) / flies.lasts)
        : Math.max(0, 1 - flies.rises / this.rises);
    }
    return dead === undefined ? 0 : Math.min(1, (dead + 16) / this.takes.falling);
  }
  // For how long one has been falling that is so far down.
  static falling(down: number): number { return down * this.takes.falling - 16; }
  static runs({ stood }: Rat): boolean { return stood < this.takes.standing; }
  // How long since each thing was done to it that is seen for a while. Said out, as it is asked of each in every frame.
  private static ages(rat: Rat, ms: number): void {
    if (rat.burns !== undefined) { rat.burns += ms; }
    if (rat.alight !== undefined) { rat.alight += ms; }
    if (rat.quenched !== undefined) { rat.quenched += ms; }
    if (rat.chilled !== undefined) { rat.chilled += ms; }
    if (rat.cracked !== undefined) { rat.cracked += ms; }
    if (rat.acid !== undefined) { rat.acid += ms; }
  }
  on(ms: number, you?: Point): void {
    for (const [n, rat] of this.all) {
      if (this.high) { this.bears(rat, this.high, ms); }
      if (rat.struck) { rat.struck.since += ms; }
      HallRats.ages(rat, ms);
      HallRats.flying(rat, ms);
      HallRats.lands(rat, ms);
      HallRats.sinking(rat, ms);
      if (rat.lifted && you) { HallRats.lifts(rat, rat.lifted, you, ms); continue; }
      if (rat.dead !== undefined) {
        rat.dead += ms;
        rat.since += ms;
        if (rat.dead > HallRats.lies) { this.all.delete(n); }
        continue;
      }
      // Nobody runs, or turns, who is thrown.
      if (rat.flies && rat.flies.rises === undefined) { rat.since += ms; continue; }
      const [dx, dy] = [rat.at[0] - rat.was[0], rat.at[1] - rat.was[1]], far = Math.hypot(dx, dy);
      rat.stood = far > 0.03 ? 0 : rat.stood + ms;
      // One that is only jostled does not turn about for it.
      if (far > 0.03 && !HallRats.looks(rat, you)) { HallRats.turns(rat, [dx, dy], ms); }
      this.passes(rat, ms, you);
      if (rat.since < HallRats.each) {
        rat.gone += far * Math.min(ms, HallRats.each - rat.since) / HallRats.each
          * (HallCaptain.backs(rat, [dx, dy]) ? -1 : 1);
      }
      rat.since += ms;
    }
  }
}
