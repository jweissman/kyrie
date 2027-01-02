import type { Point } from 'kyr-cartographer';
import { HallChoices } from '../../../src/survival/hall-choices';
import type { Kept } from '../../../src/survival/hall-kept';
import { HallNames } from '../../../src/survival/hall-names';
import type { Calling, Ground, Happening, Harms, Offered, Receipt } from '../../../src/survival/hall-types';
import { ArenaFigure } from '../arena-figure';
import type { Loosing } from '../arena-painter';
import type { ArenaGround } from '../arena-ground';
import { Deeds } from '../figure/deeds';
import type { Aloft } from './hall-arc';
import { HallBalls } from './hall-balls';
import { HallBlowsSeen } from './hall-blows-seen';
import { HallBolts, type End } from './hall-bolts';
import { HallOrbiting } from './hall-orbiting';
import { HallOrbs } from '../../../src/survival/hall-orbs';
import { HallFeel } from './hall-feel';
import { HallFound } from './hall-found';
import { HallFlights } from './hall-flights';
import type { Asked, Hand } from './hall-hands';
import { HallHurts } from './hall-hurts';
import { HallJets } from './hall-jets';
import { HallPieces } from './hall-pieces';
import { HallRats } from './hall-rats';
import { HallRoom, type Room } from './hall-room';
import type { Heard, Runs } from './hall-rules';
import { HallSelves } from './hall-selves';
import { HallGlobed } from './hall-globed';
import { HallHex } from './hall-hex';
import { HallShield } from './hall-shield';
import { HallSpears } from './hall-spears';
import { HallSparks } from './hall-sparks';
import { HallSound } from './hall-sound';
import { HallSpells } from './hall-spells';
import { HallTaken } from './hall-taken';
import { HallCasts } from './hall-casts';
import { HallRollings } from './hall-rollings';
import { HallRopes } from './hall-ropes';
import { HallScorched } from './hall-scorched';
import { HallWebs } from './hall-webs';
import { HallAura } from './hall-aura';
import { HallNovas } from './hall-novas';
import { HallWields } from './hall-wields';
import { HandWalk } from './hand-walk';

// What goes on in the plain hall, with nothing drawn and nothing known of who draws it (OR-13983): a mage whom the hand
// walks, the bolts that go off by themselves, the rats, and the sparks they leave. The rules settle what is done
// (HallRules); this is how it is seen to be done, frame by frame.
export class HallPlay {
  walk: HandWalk;
  readonly rats = new HallRats();
  readonly sparks = new HallSparks();
  readonly spells = new HallSpells();
  readonly stones = new HallFlights();
  readonly found = new HallFound();
  readonly selves = new HallSelves();
  readonly hurts = new HallHurts();
  readonly blows = new HallBlowsSeen();
  readonly feel = new HallFeel();
  readonly pieces = new HallPieces();
  readonly sound = new HallSound();
  private readonly gathers = { where: this.rats.stands.bind(this.rats), had: this.rats.has.bind(this.rats),
    yours: this.feel.gold.bind(this.feel) };
  readonly balls = new HallBalls();
  readonly jets = new HallJets(this);
  webs: HallWebs;
  readonly novas: HallNovas;
  readonly aura = new HallAura();
  readonly scorched = new HallScorched();
  readonly rollings = new HallRollings();
  readonly ropes = new HallRopes();
  readonly shield = new HallShield();
  readonly globe = new HallGlobed();
  readonly hexes = new HallHex();
  readonly spears = new HallSpears();
  readonly casts = new HallCasts();
  readonly wields = new HallWields();
  readonly bolts = new HallBolts(this.where.bind(this), HallTaken.meets);
  readonly ground: ArenaGround & Ground;
  readonly orbits = new HallOrbiting();
  // How many bolts and blows have met anything, and how many rats have fallen.
  done = { met: 0, fell: 0 };
  // What whoever plays has done by hand since the page was opened, so that they need not be told how any more: how far
  // they have walked, in squares, and whether they have used the fan.
  readonly learned = { walked: 0, fan: false };
  // The spells that are offered, those that were learned, and how the run ended, once it is over. While there is a
  // spell to choose, and when it is over, all stands still. had: the names of the things that were found; finds: what
  // the last of them does, in words, or what has just been left, and how long since it was.
  offers?: Offered;
  taken: string[] = [];
  had: string[] = [];
  private readonly seen = new Set<string>();
  finds?: { says: string; since: number };
  over?: Extract<Happening, { kind: 'ends' }>;
  // How long they have been striking, in milliseconds; nothing, where they are not.
  private struck = 0;
  // Their arm held out at what a spell goes to: which way, and how long since.
  private readonly cast = { aim: 0, since: Infinity, was: 0 };
  private sees: Point = [0, 0];
  // For how long it is said what a thing does, once it has been picked up, in milliseconds.
  private static readonly told = 3500;
  private static readonly blow = { long: 270, rests: 1000 } as const;
  // How long the arm is going up, is held out, and is let down.
  private static readonly arm = { up: 50, out: 170, down: 160 } as const;
  private rested = Infinity;
  // hall: another play in the same room, whose ground is this one's too: it is half a tenth of a second to make. plain:
  // for whoever asks for less motion.
  constructor(private readonly rules: Runs, readonly room: Room = HallRoom.room(), hall?: HallPlay,
    private readonly plain = false) {
    this.ground = hall?.ground ?? HallRoom.ground(room);
    const high = this.ground.high?.bind(this.ground);
    for (const one of [this.rats, this.stones, this.balls, this.hexes, this.bolts, this.sparks]) { one.high = high; }
    this.webs = new HallWebs(this.ground);
    this.novas = new HallNovas();
    this.walk = new HandWalk(this.ground, room.start);
  }
  // Another run, by its key; from: taken up where one stood, for whoever looks at the hall late in a run
  // (scripts/survival/hall-late.ts).
  opens(key: string, from?: Kept): void {
    this.rules.opens(key, undefined, from);
    for (const those of [this.rats, this.sparks, this.bolts, this.spells, this.stones, this.found, this.blows,
      this.feel, this.balls, this.shield, this.orbits, this.globe, this.hexes, this.selves, this.jets, this.scorched,
      this.pieces, this.rollings, this.ropes, this.casts, this.novas, this.aura, this.wields, this.spears]) {
      those.clear();
    }
    this.webs = new HallWebs(this.ground);
    this.walk = new HandWalk(this.ground, from?.at ?? this.room.start);
    [this.hurts.all, this.hurts.edge] = [[], 0];
    this.done = { met: 0, fell: 0 };
    this.sees = [0, 0];
    this.seen.clear();
    [this.offers, this.taken, this.over, this.had, this.finds] = [undefined, [], undefined, [], undefined];
  }
  // The spells of foes, and the globe that they die on.
  private spelled(r: Receipt): void {
    const { hexes, globe, walk: { at } } = this;
    if (r.kind === 'throws') { hexes.throws(r); }
    if (r.kind === 'breaks') { hexes.ends(r.stone, r.at); }
    if (r.kind === 'globes') { globe.rises(r); }
    if (r.kind === 'dies') { hexes.ends(r.stone, r.at, true); globe.dies(r, at); }
  }
  private where(id: string): Point | undefined { return HallRats.is(id) ? this.rats.where(id) : undefined; }
  // How far is seen each way from whoever plays, in squares, so that no spell goes off at what is not.
  shows([wide, tall]: Point): void {
    if (wide === this.sees[0] && tall === this.sees[1]) { return; }
    this.sees = [wide, tall];
    this.rules.does({ sees: this.sees });
  }
  // One of the spells, by its place among them.
  // into: the place that was chosen for it, by its number.
  takes(which: number, into?: number): void {
    const one = this.offers && HallChoices.told(this.offers)[which];
    if (!one) { return; }
    this.taken.push(one.short);
    this.offers = undefined;
    this.rules.does({ takes: which, ...into !== undefined && { into } });
  }
  get still(): boolean { return this.stopped || !!this.over || !!this.offers; }
  // Stood still by whoever plays, and gone on with from there.
  private stopped = false;
  stops(still: boolean): void { this.stopped = still; }
  // The next frame: the hand first, then all else.
  on(ms: number, { asked, heading }: Hand): void {
    const { walk, rules, bolts, rats, sparks, cast } = this;
    this.feel.on(ms);
    if (this.still) { return; }
    for (const one of asked) { this.does(one); }
    walk.full = rules.you?.pace ?? walk.full;
    const went = walk.on(ms, heading);
    if (went) { this.learned.walked += walk.full * ms / 1000; }
    this.struck = this.struck && this.struck + ms < HallPlay.blow.long ? this.struck + ms : 0;
    this.rested += ms;
    cast.since += ms;
    rules.on(ms, walk.at);
    for (const heard of rules.taken()) { this.hear(heard); }
    // For as long as a blow stops time all stands still but whoever plays, and what may yet strike them.
    const held = this.feel.held && !this.plain ? 0 : ms;
    rats.on(held, walk.at);
    this.pieces.on(held);
    this.stones.on(ms);
    this.found.on(ms);
    if (this.finds && (this.finds.since += ms) > HallPlay.told) { this.finds = undefined; }
    sparks.on(ms, walk.at, this.gathers);
    this.spells.on(ms, rules.you?.balls);
    this.selves.on(ms, walk, rules.you);
    this.hurts.on(ms, !!rules.you?.bleeds);
    this.blows.on(held);
    this.balls.on(held);
    this.jets.on(held, walk.at, walk.facing);
    this.webs.on(ms, rats.all);
    this.scorched.on(ms, rats.all);
    this.rollings.on(ms);
    this.ropes.on(ms);
    this.shield.on(ms, rules.you?.panes);
    this.orbits.on(ms, rules.you);
    this.globe.on(ms);
    this.hexes.on(ms);
    this.spears.on(ms);
    this.casts.on(held, walk.at);
    this.wields.on(ms, walk);
    this.novas.on(held);
    this.aura.on(held);
    for (const { ends, way, met } of bolts.on(held, { ...this.hand, about: walk.at })) { this.came(ends, way, met); }
    // Standing, they turn to what they shoot at.
    if (!went && this.arm > 0) { walk.turn(cast.aim, ms); }
    if (this.wields.throwing || (!went && this.wields.turns)) { walk.turn(this.wields.aim, ms); }
  }
  // How far their arm is up, from 0 to 1; and how ready the signature is.
  get arm(): number {
    const { cast: { since } } = this, { up, out, down } = HallPlay.arm;
    return Math.max(0, Math.min(1, since / up, (up + out + down - since) / down));
  }
  // The same arm, by seconds, for whoever draws it in the round.
  get flings(): Loosing | undefined {
    const { cast: { aim, since, was } } = this;
    return since / 1000 < Deeds.flung ? { aim, since: since / 1000, was } : undefined;
  }
  // Where the hand is that looses a bolt, over the floor and how high.
  private get hand(): Aloft {
    const { walk: { at: [x, y], facing }, cast: { aim, since, was } } = this, { tall } = ArenaFigure;
    const [right, before, up] = Deeds.flinging(aim - facing, { since: since / 1000, was });
    const [c, s] = [Math.cos(facing) * tall, Math.sin(facing) * tall];
    return { at: [x + c * before - s * right, y + s * before + c * right], up: up * tall };
  }
  // How far they are through a blow.
  get swing(): number { return this.struck / HallPlay.blow.long; }
  private get given(): number { const { since, was } = this.cast; return Deeds.given({ since: since / 1000, was }); }
  get aim(): number { return this.cast.aim; }
  // What whoever plays is, by the name of their class.
  get calling(): Calling { return this.rules.calling; }
  // The spell that is about them, and waits for whoever strikes.
  get guarded(): string | undefined { return this.rules.you?.about; }
  get ready(): number { return this.rules.you?.ready ?? 0; }
  // Nothing in the hall can be used yet.
  uses(): boolean { return false; }
  private does(one: Asked): void {
    const { walk } = this;
    if (one.does === 'strike') { this.strike(); }
    if (one.does === 'go') { walk.to(one.at); }
    if (one.does === 'signature' && this.ready >= 1) {
      this.signs(one.at ?? [walk.at[0] + Math.cos(walk.facing), walk.at[1] + Math.sin(walk.facing)]);
    }
  }
  // The signature, seen at once as a blow is: a mage's ring goes out, and their arm with it; a warrior turns to where
  // they will leap. The rules are told, and say what it met.
  private signs(at: Point): void {
    const { cast, feel, walk } = this, [x, y] = walk.at, aim = Math.atan2(at[1] - y, at[0] - x);
    if (this.calling !== 'mage') { walk.facing = aim; } else if (feel.signs(at, [x, y])) {
      Object.assign(cast, { aim, was: this.given, since: 0 });
    }
    this.rules.does({ signs: at });
  }
  // A blow, seen at once, no more than one in a round. The rules are told, and say whether it met anything.
  private strike(): void {
    if (this.rested < HallPlay.blow.rests) { return; }
    this.rested = 0;
    this.struck = 1;
    this.rules.does({ strikes: true });
  }
  // What the rules have told of. Who falls by a bolt is seen to fall when it comes to them; by a blow, at once.
  private hear({ receipts, rats, found }: Heard): void {
    if (found) { this.finds = { says: found.at(-1)!, since: 0 }; }
    let last: End | undefined, tick = 0;
    for (const r of receipts) {
      if (r.tick !== tick) { [last, tick] = [undefined, r.tick]; }
      if (r.kind === 'lands') { last = this.bolts.ends(r.bolt, { at: r.at, on: r.on, fell: [] }); }
      if (r.kind === 'stopped') { this.bolts.ends(r.bolt, { at: r.at, fell: [] }); }
      if (r.kind === 'stays') { this.bolts.stays(r); }
      if (r.kind === 'passes') { this.bolts.passes(r.bolt, r.at); }
      if (r.kind === 'swings' || r.kind === 'touches' || r.kind === 'passes') { last = undefined; }
      if (r.kind === 'harms') { if (last && r.bolt !== undefined) { (last.harms ??= []).push(r); } else {
        this.met(r); }
      }
      if (r.kind === 'flies' && last) { this.rats.waits(r.who); (last.flies ??= []).push(r); continue; }
      if (r.kind === 'flies') { this.rats.flies(r); }
      if (r.kind === 'falls' && last) { last.fell.push(r.who); } else { this.told(r); }
    }
    this.rats.told(rats);
  }
  private told(r: Receipt): void {
    if (r.kind === 'looses') { this.looses(r); }
    if (r.kind === 'signs') { this.learned.fan = true; }
    if (r.kind === 'falls' && r.who !== HallNames.you) { this.rats.falls(r.who); this.done.fell++; }
    if ((r.kind === 'level' || r.kind === 'masters') && r.offers) { this.offers = r.offers; }
    if (r.kind === 'finds') { this.had.push(r.name); }
    // Of a thing that they have seen before, as a potion, no more is said.
    if (r.kind === 'lies' && !this.seen.has(r.name)) {
      this.seen.add(r.name);
      this.finds = { says: `On the floor: ${r.name}.`, since: 0 };
    }
    if (r.kind === 'ends') { this.over = r; }
    // They turn to the way the flames go out of their hand.
    if (r.kind === 'fans') { Object.assign(this.cast, { aim: Math.atan2(r.way[1], r.way[0]), since: 0 }); }
    // The light of a signature is a mage's: a warrior goes with theirs, and is felt as they come down.
    if (r.kind !== 'signs' || this.calling === 'mage') { this.feel.told(r, this.walk.at); }
    this.sound.told(r, this.rats, this.walk.at);
    if (r.kind === 'hurls') {
      Object.assign(this.cast, { aim: Math.atan2(r.to[1] - r.at[1], r.to[0] - r.at[0]), since: 0 });
    }
    this.wields.told(r);
    if (r.kind === 'leaps') { this.walk.leaps(r.to, r.lasts); }
    this.pieces.told(r, this.plain);
    this.balls.told(r);
    if (r.kind === 'absorbs') { this.bolts.spent([r.at[0], r.at[1]], HallOrbiting.up, this.orbits.parts); }
    this.rollings.told(r);
    this.novas.told(r);
    this.aura.told(r);
    this.jets.told(r, this.rules.you?.level, this.walk.at);
    this.webs.told(r);
    this.ropes.told(r);
    this.spelled(r);
    this.shield.told(r, this.walk.at, this.rats.throws.bind(this.rats));
    this.casts.told(r);
    this.spells.told(r, this.walk.at);
    this.selves.told(r);
    this.stones.told(r, this.walk.facing);
    this.found.told(r);
    this.rats.does(r);
    if (r.kind === 'smites' && r.wide) { this.spears.comes(r.at, r.wide); }
    this.sparks.told(r);
  }
  // From their hand, held out as it goes.
  private looses(bolt: Extract<Happening, { kind: 'looses' }>): void {
    const { walk: { at, facing }, cast } = this, to = bolt.to === undefined ? undefined : this.where(bolt.to);
    const [dx, dy] = bolt.toward ?? (to ? [to[0] - at[0], to[1] - at[1]] : [Math.cos(facing), Math.sin(facing)]);
    if (bolt.from === HallOrbs.from) {
      this.orbits.parts = bolt.parts;
      this.bolts.looses(bolt, { at: [bolt.at[0], bolt.at[1]], up: HallOrbiting.up });
      return;
    }
    const from = bolt.from === undefined ? undefined : this.where(bolt.from) ?? bolt.at;
    if (from) { this.bolts.looses(bolt, { at: from, up: 0.2, springs: bolt.to !== undefined }); return; }
    // Those loosed together go off one arm, which is flung toward the first of them.
    if (cast.since) { Object.assign(cast, { aim: Math.atan2(dy, dx), was: this.given, since: 0 }); }
    this.bolts.looses(bolt, { ...this.hand, ...bolt.all && { about: at } });
  }
  // One whom a blow has told on is seen to take it, the way that it went.
  private met(harm: Harms, last = false, on?: Aloft): void {
    const { who } = harm, you = who === HallNames.you, at = you ? this.walk.at : this.where(who);
    if (you) { this.hurts.lost(harm.harm, harm.with === HallNames.wound); }
    if (!at) { return; }
    const dealt = this.blows.add(harm, at, last, on);
    this.feel.blows.struck(dealt);
    if (you) { this.feel.hurt(dealt); } else { this.rats.struck(dealt); }
  }
  // What a bolt did is seen as it comes there; one that did no harm is seen to have come.
  private came({ on, fell, harms = [], flies = [], last = false }: End, way: Point, met: Aloft): void {
    if (on !== undefined && !harms.length) {
      this.rats.struck({ who: on, way, hard: 0, share: 0, with: '', kills: false, last });
    }
    for (const harm of harms) { this.met(harm, last, met); }
    for (const id of fell) { this.rats.falls(id); this.done.fell++; }
    for (const one of flies) { this.rats.flies(one); }
    if (on !== undefined) { this.done.met++; }
  }
}
