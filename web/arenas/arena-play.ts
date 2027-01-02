import type { Point } from 'kyr-cartographer';
import { ArenaBeen } from './arena-been';
import { ArenaBirds, type Bird } from './arena-birds';
import { ArenaBlows, type Figures } from './arena-blows';
import { ArenaCompany } from './arena-company';
import { ArenaDraws } from './arena-draws';
import type { Bearing } from './arena-figure';
import { ArenaFlames } from './arena-flames';
import { Carriage } from './figure/carriage';
import { ArenaGround } from './arena-ground';
import { ArenaLeads } from './arena-leads';
import { ArenaSomething } from './arena-something';
import { ArenaLoose } from './arena-loose';
import { ArenaPeople } from './arena-people';
import { ArenaPerson } from './arena-person';
import { ArenaPicked, type Looking } from './arena-picked';
import { ArenaRats, type Rat } from './arena-rats';
import { ArenaStairs } from './arena-stairs';
import { ArenaTreads } from './arena-treads';
import { ArenaThings, type Thing } from './arena-things';
import { OwnEyes } from './own-eyes';
import type { Arena, Flight, Standing, Way, WayTo } from './arena-types';
import { ArenaWalk } from './arena-walk';

// What goes on in an arena, with nothing drawn (OR-14145): somebody who walks, strikes, is hurt and falls, the rats
// there, and all that is loose, on ticks of one length and by draws from a key, so that the same presses make the same
// end.
export class ArenaPlay {
  readonly walk: ArenaWalk;
  readonly rats: ArenaRats;
  readonly loose: ArenaLoose;
  readonly birds: ArenaBirds;
  readonly people: ArenaPeople;
  readonly company: ArenaCompany;
  readonly stairs: ArenaStairs;
  readonly treads: ArenaTreads;
  // Where they wake, once they have fallen and lain, if that is elsewhere.
  wakes?: WayTo;
  // A way that they have gone on to, and are not yet through.
  leads?: Way | undefined;
  private readonly ways: ArenaLeads;
  // How many rats they have killed.
  killed = 0;
  private readonly ground: ArenaGround;
  private readonly draws: ArenaDraws;
  private readonly been: ArenaBeen;
  readonly flames: ArenaFlames;
  // How the weight of whoever walks there comes after them, where they are drawn in the round.
  private borne = new Carriage();
  private spare = 0;
  private stood = 0;
  private ticks = 0;
  // How many ticks into a swing they are, and how many they have lain.
  private swing = 0;
  private lain = 0;
  // How many ticks all of it stands still yet, a blow having met something: two of them, by which it is felt.
  private holds = 0;
  private static readonly held = 3;
  constructor(readonly arena: Arena, readonly person = new ArenaPerson()) {
    const { rules: { rat } } = person;
    this.ground = new ArenaGround(arena);
    [this.stairs, this.treads] = [new ArenaStairs(arena), new ArenaTreads(arena)];
    this.ways = new ArenaLeads({ ...arena, spawns: arena.spawns?.filter(w => !this.stairs.leads(w.id)) ?? [] },
      person.had.bind(person));
    this.been = new ArenaBeen(arena, person.been(arena.kind));
    this.flames = new ArenaFlames(arena, person);
    this.draws = new ArenaDraws(`${arena.kind} ${arena.key}`);
    this.rats = new ArenaRats(this.ground, this.draws, rat ?? ArenaPerson.nobody,
      { many: rat ? arena.rats ?? 0 : 0, from: arena.start.at });
    this.loose = new ArenaLoose(arena, this.ground, this.draws);
    this.people = new ArenaPeople(arena, this.ground);
    this.birds = new ArenaBirds(arena.roosts ?? [], this.ground, this.draws);
    this.walk = new ArenaWalk(this.ground, arena.start.at, this.stairs.pace.bind(this.stairs));
    this.company = new ArenaCompany(arena, this.ground, this.walk, () => [person.of, 0]);
  }
  // Come in by a way of it, facing in; or where one comes in first.
  enters(way?: string): void {
    const by = this.arena.spawns?.find(w => w.id === way);
    this.walk.set(by?.at ?? this.arena.start.at);
    this.walk.facing = by ? by.facing * Math.PI / 2 : Math.PI / 2;
    [this.wakes, this.leads, this.swing, this.lain, this.stood] = [undefined, undefined, 0, 0, 0];
    this.ways.from(way);
    this.company.enters();
  }
  // Come on to by a stair from another storey, half way: nothing of whoever does is changed by it.
  steps({ walk, spare, stood, swing, holds, borne }: ArenaPlay): void {
    this.walk.goes(walk);
    this.company.enters();
    [this.wakes, this.leads, this.lain] = [undefined, undefined, 0];
    Object.assign(this, { spare, stood, swing, holds, borne });
    this.ways.from();
  }
  // Where the way leads that they come near to: a second and a half off, and two at the most.
  private static readonly nearing = 10;
  get near(): WayTo | undefined { return this.ways.near(this.walk.at, ArenaPlay.nearing)?.to; }
  // The stair on which they have gone so far that they are on the other storey.
  get past(): Flight | undefined { return this.stairs.past(this.walk.at); }
  get figures(): Figures { return this.person.figures; }
  get left(): number { return this.person.left; }
  // Whether anything there moves, or may at any time.
  get moving(): boolean {
    return this.acting || this.rats.all.length > 0 || this.loose.awake.length > 0 || this.birds.astir
      || this.company.moving;
  }
  // Whether whoever walks there does anything.
  get acting(): boolean { return this.walk.moving || this.swing > 0 || this.lain > 0; }
  get down(): boolean { return this.lain > 0; }
  head(to: Point, runs = false): void {
    this.walk.turned(this.carried, () => { this.walk.head(this.down ? [0, 0] : to); this.walk.quick = runs; });
  }
  to(place: Point): Point | undefined {
    let end: Point | undefined;
    if (!this.down) { this.walk.turned(this.carried, () => { end = this.walk.to(place); }); }
    return end;
  }
  // Turned to face a place.
  turns([x, y]: Point): void {
    const { walk } = this;
    if (!this.down) { walk.facing = Math.atan2(y - walk.at[1], x - walk.at[0]); }
  }
  // A blow before them, begun now: not a second before the first is done, and none by somebody lying down.
  strike(): void { if (!this.swing && !this.down) { this.swing = 1; } }
  on(ms: number): void {
    this.borne.next();
    this.walk.settled(ms);
    this.spare += ms;
    for (const each = 1000 / ArenaWalk.ticks; this.spare >= each; this.spare -= each) { this.tick(); }
  }
  tick(): void {
    const { walk } = this;
    if (this.holds && --this.holds) { return; }
    this.ticks++;
    if (this.lain) { this.lies(); } else { walk.tick(); }
    this.company.tick();
    this.been.at(walk.at);
    this.flames.at(walk.at);
    this.loose.shoved(walk.at, walk.heads);
    this.stood = walk.pace > 0.05 ? 0 : this.stood + 1;
    if (!this.lain) { this.leads ??= this.ways.at(walk.at, this.stood > 2); }
    if (this.swing) { this.swung(); }
    this.loose.on(this.flown.bind(this));
    this.birds.on({ at: walk.at, pace: walk.pace, strikes: this.swing === ArenaBlows.lands });
    const harm = this.rats.on({ at: walk.at, runs: walk.pace > 0.4, stood: this.stood, figures: this.figures });
    if (harm && !this.lain) { this.hurt(harm); }
  }
  private swung(): void {
    if (this.swing === ArenaBlows.lands) {
      const { at, facing } = this.walk;
      const { met, dead } = this.rats.struck(at, facing, this.figures);
      this.killed += dead;
      if (this.loose.struck(at, facing, this.figures) || met) { this.holds = ArenaPlay.held; }
      this.stood = 0;
    }
    this.swing = this.swing === ArenaBlows.long ? 0 : this.swing + 1;
  }
  // What flies into a rat hurts it by its weight and its pace.
  private flown(t: Thing, pace: number): void {
    if (t.up > 0.4 || pace * t.weight < 2) { return; }
    this.killed += this.rats.flown(t.at, t.round, this.draws.die(6, 'flown', t.name, this.ticks));
  }
  private hurt(harm: number): void {
    this.person.hurt(harm);
    if (!this.left) { [this.lain, this.swing] = [1, 0]; this.walk.head([0, 0]); this.walk.stop(); }
  }
  // They lie a while, and wake where the arena says, as whole as they were. Nothing is lost by it.
  private static readonly lying = 55;
  private lies(): void {
    if (this.lain++ < ArenaPlay.lying) { return; }
    this.person.whole();
    if (this.arena.wakes) { this.wakes = this.arena.wakes; } else { this.enters(); }
  }
  // How they are drawn: whoever is walked by hand, carried on from the last tick by so much of the next; and all else,
  // and how far into a blow, so much of the way from the last tick but one to the last.
  get part(): number { return this.holds ? 1 : this.spare * ArenaWalk.ticks / 1000; }
  private get carried(): number { return this.holds || this.down ? 0 : this.part; }
  get bearing(): Bearing & { at: Point } {
    const swing = this.swing ? (this.swing - 1 + this.part) / ArenaBlows.long : 0;
    return { ...this.walk.ahead(this.carried), swing, lies: Math.min(1, this.lain / 8), look: this.person.look,
      light: this.flames.lit && !this.lain, borne: this.borne };
  }
  ratAt({ at, was, before, gone }: Rat): { at: Point; gone: number } {
    return { at: this.partly(was, at), gone: before + (gone - before) * this.part };
  }
  thingAt({ at, was, before, turn }: Thing): { at: Point; turn: number } {
    return { at: this.partly(was, at), turn: before + (turn - before) * this.part };
  }
  birdAt({ at, was, up, rose }: Bird): { at: Point; up: number } {
    return { at: this.partly(was, at), up: rose + (up - rose) * this.part };
  }
  private partly(was: Point, at: Point): Point {
    return [was[0] + (at[0] - was[0]) * this.part, was[1] + (at[1] - was[1]) * this.part];
  }
  // Whether a rat is about at a place, near enough to be struck.
  ratBy(at: Point): boolean {
    return this.rats.about.some(({ at: r, doing }) => doing !== 'fallen' && ArenaRats.far(r, at) < 0.7
      && ArenaRats.far(r, this.walk.at) < ArenaBlows.reach + 0.4);
  }
  // All that can be pointed at, as it is now: what is loose where it lies, and nothing of what is broken. A stair of a
  // town is no thing: it is walked on.
  get pointed(): readonly Standing[] {
    const { loose: { stirred }, people: { pointed: people }, part } = this;
    if (!this.all || this.all.stirred !== stirred || this.all.people !== people
      || (this.all.moving && this.all.part !== part)) {
      this.all = { stirred, people, part, moving: this.loose.all.some(t => t.awake && t.piece === undefined),
        pointed: [...people, ...this.pointable()] };
    }
    return this.all.pointed;
  }
  // Asked for three times in a frame, and the same until something moves.
  private all?: { stirred: number; part: number; moving: boolean;
    people: readonly Standing[]; pointed: readonly Standing[] };
  // Keep the first paths as long as a thing has never moved.
  private readonly still = new WeakMap<Thing, Standing>();
  private pointable(): readonly Standing[] {
    const { pointed = [], loose = [] } = this.arena, was = new Set(loose.map(l => l.name));
    const now = new Map(this.loose.all.map(t => [t.name, t]));
    return pointed.flatMap(p => {
      if (p.of !== undefined && this.stairs.leads(p.of)) { return []; }
      const t = now.get(p.name);
      if (!t) { return was.has(p.name) ? [] : [p]; }
      const pose = this.still.get(t);
      if (pose && !t.awake && !t.moved) { return [pose]; }
      // In a place of solids it is as high as it stands, and no picture of it is seen.
      const look = this.arena.storeyed?.solids ? undefined : ArenaThings.look(t, this.arena.kinds ?? {});
      const outline = ArenaThings.outline(t, p, look, this.thingAt(t));
      if (!t.moved) { this.still.set(t, outline); }
      return [outline];
    });
  }
  thing(name: string): Thing | undefined { return this.loose.all.find(t => t.name === name); }
  private get something(): Standing | undefined { return ArenaSomething.by(this.arena, this.pointed, this.walk.at); }
  // What is hard by them and before them: what a life has them stand before, and somebody, before any other thing.
  get faced(): Standing | undefined {
    const { people, pointed, walk: { at, facing } } = this;
    return this.something ?? people.by(at) ?? ArenaPicked.by(pointed, at, facing);
  }
  // What is at the end of a look out of somebody's own eyes, from 0 over the floor they are on (ArenaPicked.before).
  before(from: Looking['from'], way: Looking['way'], far = 8): Standing | undefined {
    return ArenaPicked.before(this.pointed, at => this.ground.stopped(at), { from, way, far });
  }
  // What they look at themselves, where the place is seen from their own eyes: those are told from where its solids
  // begin.
  get eyed(): Standing | undefined {
    const { looking } = OwnEyes, { up = 0, solids } = this.arena.storeyed ?? {};
    if (!looking || !solids) { return undefined; }
    const { from: [x, y, z], way } = looking;
    return this.before([x + solids.at[0], y + solids.at[1], z - up], way);
  }
  // Whether they stand by a thing, whichever way they face.
  beside(name: string): boolean {
    const { people, pointed, walk: { at } } = this;
    return this.something?.name === name || people.by(at)?.name === name
      || ArenaPicked.close(pointed.find(p => p.name === name), at);
  }
}
