import type { ArenaAbility } from 'kyr-lang';
import { HallArms } from './hall-arms';
import { HallBeliefs } from './hall-beliefs';
import { HallBites } from './hall-bites';
import { HallBlows } from './hall-blows';
import { HallBurning } from './hall-burning';
import { HallCaptain } from './hall-captain';
import { HallCharger } from './hall-charger';
import { HallCold } from './hall-cold';
import { HallClock } from './hall-clock';
import { HallCrowd } from './hall-crowd';
import { HallDarts } from './hall-darts';
import { HallDraws } from './hall-draws';
import { HallGoing } from './hall-going';
import { HallHarms, type Struck } from './hall-harms';
import { HallHunts } from './hall-hunts';
import type { HallJars } from './hall-jars';
import { HallLeaps } from './hall-leaps';
import { HallOgres } from './hall-ogres';
import { HallRing } from './hall-ring';
import { HallRules } from './hall-rules';
import { HallShooters } from './hall-shooters';
import { HallShots } from './hall-shots';
import { HallSlots } from './hall-slots';
import { HallSpace } from './hall-space';
import type { Falls, Passing, Target } from './hall-standing';
import { HallThrown, type Sunk } from './hall-thrown';
import type { Body, Bolt, Ground, Hand, Happening, Place, Receipt, Signature, Signed, Slot, SpellId, VesselId } from './hall-types';

// A fight in a hall with nothing drawn (OR-14202; DR-683): somebody who goes where they are taken, spells that go off
// by themselves at whoever is nearest (HallShots), and foes who come on (HallCrowd) and strike. It goes by ticks of one
// length, and a round of the rules goes by in a second. The hall says where everybody is and what is in the way; the
// rules settle the rest (HallRules). The same key, and the same hand, make the same end.
export class HallFight {
  static readonly ticks = HallClock.ticks;
  foes: Body[];
  tick = 0;
  private readonly rules: HallRules;
  private readonly crowd: HallCrowd;
  private readonly shots: HallShots;
  // What stands in the slots besides; at what level it is cast; and which way whoever plays went last, a length of one,
  // and whether they go now.
  readonly slots: HallSlots;
  level = 1;
  // The foes that have a mind of their own.
  readonly shooters: HallShooters;
  readonly blows: HallBlows;
  private readonly ogres: HallOgres;
  private readonly leaps: HallLeaps;
  private readonly captain: HallCaptain;
  readonly charger: HallCharger;
  private readonly ring: HallRing;
  private readonly darts: HallDarts;
  private readonly bites: HallBites;
  private readonly hunts: HallHunts;
  readonly burning: HallBurning;
  private readonly thrown: HallThrown;
  private readonly jars: HallJars | undefined;
  private readonly cold = new HallCold(this.say.bind(this));
  // What they fight with who have no spells.
  readonly arms?: HallArms;
  private went: Place = [0, 1];
  private goes = false;
  private readonly going = new HallGoing();
  private readonly beliefs: HallBeliefs;
  // The tick at which each can strike again.
  private readonly rested: Record<string, number> = {};
  private receipts: Receipt[] = [];
  // sparks: where each lies, for those who gather them. armed: whoever plays fights with what is in their hand.
  constructor(key: string, private readonly ground: Ground, readonly player: Body, { foes, slots, signature,
    sparks = HallFight.none, jars, armed }: { foes: readonly Body[]; slots: readonly Slot[]; signature?: Signature;
    sparks?: () => readonly Place[]; jars?: HallJars; armed?: boolean }) {
    this.jars = jars;
    this.foes = [...foes];
    this.crowd = new HallCrowd(ground);
    this.rules = new HallRules(key, [player, ...foes].map(b => b.fighter));
    this.shots = new HallShots({ player, able: this.able.bind(this), casters: this.casters.bind(this),
      lesser: this.lesser.bind(this), foes: this.all.bind(this), say: this.say.bind(this), lands: this.lands.bind(this),
      breaks: this.breaks.bind(this), signs: this.signed.bind(this), nova: { strikes: this.passed.bind(this),
        chills: this.chills.bind(this), throws: this.throws.bind(this), draws: this.slips.bind(this) } }, ground, slots,
    signature);
    const nerves = { ground, player, say: this.say.bind(this), whom: this.whom.bind(this),
      those: this.those.bind(this), strikes: this.meets.bind(this),
      casts: this.cast.bind(this), stops: this.stops.bind(this), hangs: this.hangs.bind(this),
      sees: this.seen.bind(this), soon: this.soon.bind(this), scatters: this.scatters.bind(this),
      rams: { throws: this.bowled.bind(this), knocks: this.knocked.bind(this), sinks: this.sinks.bind(this) } };
    this.darts = new HallDarts(nerves);
    this.shooters = new HallShooters(nerves);
    this.blows = new HallBlows(nerves);
    this.hunts = new HallHunts(nerves);
    this.ogres = new HallOgres(nerves, this.blows, sparks);
    this.leaps = new HallLeaps(nerves);
    [this.captain, this.ring, this.charger] = [new HallCaptain(nerves), new HallRing(nerves), new HallCharger(nerves)];
    this.bites = new HallBites(nerves, this.ready.bind(this));
    this.thrown = new HallThrown({ ground, foes: this.all.bind(this), say: this.say.bind(this),
      strikes: this.knocked.bind(this), touched: this.touched.bind(this), passes: this.breaks.bind(this),
      sinks: this.sinks.bind(this) });
    const around = { ground, player, way: this.way.bind(this), back: this.back.bind(this),
      foes: this.all.bind(this), say: this.say.bind(this), falls: this.falls.bind(this),
      ignites: this.ignites.bind(this), fire: this.burns.bind(this), casters: this.casters.bind(this),
      self: this.self.bind(this), sees: this.seen.bind(this), level: this.at.bind(this),
      gives: this.gives.bind(this), alight: this.alight.bind(this), throws: this.throws.bind(this),
      slips: this.slips.bind(this), lights: this.lights.bind(this),
      cold: this.cold.deep.bind(this.cold), chills: this.chills.bind(this), cracks: this.cracks.bind(this),
      flies: this.thrown.has.bind(this.thrown), heaves: this.thrown.throws.bind(this.thrown),
      looses: this.shots.missile.bind(this.shots) };
    this.slots = new HallSlots(around);
    this.beliefs = new HallBeliefs(key, this.slots.targets.bind(this.slots));
    if (armed) {
      this.arms = new HallArms({ ...around, strikes: this.hews.bind(this) });
    }
    this.burning = new HallBurning({ ground, foes: this.all.bind(this), say: this.say.bind(this),
      kindles: this.kindles.bind(this), fire: this.burns.bind(this) }, new HallDraws(`${key}:fire`));
  }
  private static none(this: void): readonly Place[] { return []; }
  private at(): number { return this.level; }
  private seen(): Place { return this.shots.sees; }
  private signed(): Signed { return this.slots.signs; }
  private able(): boolean { return HallRules.able(this.player.fighter); }
  private all(): readonly Body[] { return this.foes; }
  private casters(): readonly Place[] { return [this.player.at, ...this.slots.doubles.map(d => d.at)]; }
  private lesser(): readonly Place[] { return this.slots.lesser; }
  private burns(at: Place, far: number): void { this.slots.burns(at, far); }
  get bolts(): readonly Bolt[] { return this.shots.bolts; }
  // Whether whoever plays is down.
  get over(): boolean { return !HallRules.up(this.player.fighter); }
  // One more foe, come in by a door.
  enters(foe: Body): void { this.foes.push(foe); this.rules.enters(foe.fighter); }
  // The next tick, whoever plays being where they have walked to, with whatever else their hand does. What happened.
  on(at: Place, { strikes, signs, sees }: Hand = {}): readonly Receipt[] {
    this.receipts = [];
    if (this.over) { return this.receipts; }
    this.tick++;
    this.walked(at);
    if (sees) { this.shots.sees = sees; }
    if (this.tick % HallFight.ticks === 0) { this.rules.passes(); this.told(); }
    this.shots.casts(this.tick);
    if (this.able()) { this.slots.on(this.tick); this.arms?.on(this.tick); }
    if (signs && this.shots.signed()) { this.slots.signed(at, this.tick); }
    if (signs) { this.arms?.signed(signs, this.tick); }
    if (strikes) { this.struck(); }
    this.shots.flies();
    this.burning.on(this.tick);
    this.beliefs.clear();
    this.thrown.on(this.tick);
    this.cold.on(this.tick, this.foes);
    const able = this.standing(), sane = able.filter(f => !this.burning.wild(f));
    for (const mind of [this.hunts, this.darts, this.shooters, this.blows, this.ogres, this.leaps, this.ring,
      this.captain, this.charger]) {
      if (!this.over) { mind.on(sane, this.tick); }
    }
    // Whoever can do nothing is put back all the same.
    this.crowd.comes(this.foes.filter(f => (f.flung !== undefined || able.includes(f)) && !this.captain.aloft(f)
      && !this.charger.runs(f)),
      this.player, this.whom.bind(this));
    if (!this.over) { this.bites.on(sane, this.tick); }
    return this.receipts;
  }
  // Whom a foe takes for whoever plays; and all whom one could.
  private whom(foe: Body): Target { return this.beliefs.whom(foe, this.player); }
  private those(): readonly Target[] { return [this.player, ...this.beliefs.all]; }
  private soon(seconds: number, { at: [x, y], image, goes }: Target): Place {
    const { going, player: { at } } = this;
    if (goes) { return [x + goes[0] * seconds, y + goes[1] * seconds]; }
    const to = going.soon(seconds);
    return image ? [x + to[0] - at[0], y + to[1] - at[1]] : to;
  }
  // A foe's blow has come to whoever plays, or to an image, which bursts and is no more.
  private meets(by: Body, { image }: Target): boolean {
    if (!image) { return this.strikes(by, this.player); }
    this.rested[by.fighter.id] = this.tick + HallFight.ticks;
    this.say({ kind: 'swings', who: by.fighter.id });
    this.slots.struck(image, this.tick);
    this.beliefs.clear();
    return false;
  }
  // Those who can do anything now, and are not thrown or down, or held.
  // One who is off the floor comes down first, whatever has hold of them.
  private standing(): Body[] { return this.foes.filter(f => HallRules.able(f.fighter) && !this.thrown.has(f)
    && this.arms?.held !== f && (this.captain.aloft(f) || (!this.cold.frozen(f) && !this.slots.binds(f)))); }
  // The dead who are on their way yet.
  get corpses(): readonly Body[] { return this.thrown.dead; }
  // One who was thrown has come against another.
  private touched(by: Body, on: Body): void {
    this.say({ kind: 'knocks', who: by.fighter.id, on: on.fighter.id, at: on.at });
    this.burning.meets(by, on, this.tick);
  }
  // Struck by one who was thrown, or by the wall they were thrown at.
  private knocked(on: Body, by: string, { way, rest }: { way: Place; rest: number }): void {
    if (!HallRules.up(on.fighter) || !HallRules.up(this.player.fighter)) { return; }
    this.rules.does(this.player.fighter, HallThrown.harm(rest), on.fighter.id, `${this.tick}:${by}`);
    this.told({ with: 'thrown', way, ...by !== on.fighter.id && { back: rest } });
  }
  // Over an edge nobody comes back from: whatever they leave lies where they went over it.
  private sinks(body: Body, { from, ...how }: Sunk): void {
    this.say({ kind: 'sinks', who: body.fighter.id, ...how });
    body.at = from;
    if (!HallRules.up(body.fighter)) { return; }
    body.fighter.hp = 0;
    this.told();
  }
  private walked(at: Place): void {
    const { player, player: { at: was } } = this, far = HallSpace.far(was, at);
    this.goes = far > 0.01;
    if (this.goes) { this.went = [(at[0] - was[0]) / far, (at[1] - was[1]) / far]; }
    player.at = at;
    this.going.on(at, this.tick);
  }
  // Toward the nearest, for whoever stands; and where the last was, once there is nobody.
  private way(): Place {
    const { player: { at } } = this, foe = this.goes ? undefined : this.shots.nearest(at, Infinity);
    const far = foe && HallSpace.far(at, foe.at);
    if (foe && far) { this.went = [(foe.at[0] - at[0]) / far, (foe.at[1] - at[1]) / far]; }
    return this.went;
  }
  private back(): Place { const { goes, went: [x, y] } = this; return goes ? [-x, -y] : this.way(); }
  private falls(ability: string, on: Body, { when, force, from = this.player.at, back = 0 }: Falls): void {
    this.say({ kind: 'touches', ability, who: on.fighter.id });
    this.rules.falls(this.player.fighter, ability, on.fighter, { when, level: this.level, force });
    const more = this.player.fighter.shots?.[ability]?.back ?? 0;
    this.told({ with: ability, way: HallSpace.way(from, on.at), back: back + more });
    this.warms(ability, on, when);
  }
  // Fire catches (DR-749): whoever a fire has come to thaws by it, and burns on if they have lived through it and no
  // save of theirs keeps it off.
  private warms(ability: string, on: Body, when: string): void {
    if (!this.rules.burning(ability)) { return; }
    this.cold.thaws(on);
    this.lights(on, when);
    // And so does whatever burns under them.
    this.burns(on.at, on.round);
  }
  // A foe's own blow, as the rules have that, on whoever it is turned against.
  private gives(by: Body, on: Body, { when, force, from = this.player.at, back }: Falls): void {
    this.rules.falls(by.fighter, 'melee', on.fighter, { when, level: 1, force });
    const way = HallSpace.way(from, on.at);
    this.told({ with: 'given', way, back });
    // It throws them though it does no harm.
    if (back && HallRules.up(on.fighter) && !this.thrown.has(on)) { this.thrown.throws(on, way, { squares: back }); }
  }
  private throws(on: Body, way: Place, squares: number): void { this.thrown.throws(on, way, { squares }); }
  // Aside, out of the way of whoever runs them down; and they strike nobody, least of all that one.
  private bowled(on: Body, way: Place, squares: number): void { this.thrown.throws(on, way, { squares, many: 0 }); }
  // Down, and on along the floor; and nobody is struck by it.
  private slips(on: Body, way: Place, squares: number): void {
    if (!this.thrown.has(on)) { this.thrown.throws(on, way, { squares, many: 0, low: true }); }
  }
  private chills(on: Body, by: number): void { if (HallRules.up(on.fighter)) { this.cold.chills(on, by, this.tick); } }
  // One that is frozen is broken, and is frozen no more if they live.
  private cracks(on: Body, { when, force, from = this.player.at }: Falls): void {
    this.say({ kind: 'splits', who: on.fighter.id, at: on.at });
    this.rules.cracks(this.player.fighter, on.fighter, { when, level: this.level, force });
    this.told({ with: 'shatter', way: HallSpace.way(from, on.at) });
    this.cold.thaws(on);
  }
  private self(ability: string, when: string): void {
    const { player: { fighter }, level } = this;
    this.rules.falls(fighter, ability, fighter, { when, level });
    this.told();
  }
  // Whoever plays drinks something, as the rules have it of anybody who does in a fight.
  drinks(what: ArenaAbility): void {
    this.rules.drinks(this.player.fighter, what, this.tick);
    this.told();
  }
  private alight(foe: Body): boolean { return this.burning.has(foe); }
  // Somebody has stepped in a fire.
  private lights(on: Body, when: string): void { if (HallRules.up(on.fighter)) { this.burning.lights(on, when); } }
  private kindles(on: Body, when: string): void {
    this.rules.kindles(this.player.fighter, on.fighter, when);
    this.told({ with: 'burning' });
  }
  // Grease and oil burn as a web does, and are on them, and so they may burn on.
  private ignites(on: Body, when: string, of: SpellId | VesselId = 'web'): void {
    this.say({ kind: 'touches', ability: of, who: on.fighter.id });
    this.rules.burns(this.player.fighter, 'web', on.fighter, { when, level: this.level });
    this.told({ with: of });
    if (of !== 'web') { this.burning.lights(on, when); }
  }
  private say(what: Happening): void {
    this.receipts.push({ ...what, tick: this.tick });
    if (what.kind === 'bursts') { this.breaks(what.at, what.far); }
    if (what.kind === 'smites') { this.breaks(what.at, 1); }
    if (what.kind === 'crashes') { this.breaks(what.at, 1.2); }
    if (what.kind === 'treads') { this.breaks(what.at, what.far); }
  }
  private breaks(at: Place, far: number, way?: Place): void { this.jars?.breaks(at, far, this.say.bind(this), way); }
  private lands({ id, ability, times = 1, back, toward, force = 1 }: Bolt, foe: Body): void {
    const { player } = this, way = toward ?? HallSpace.way(player.at, foe.at), act = this.rules.weaker(ability, force);
    if (this.captain.fends(foe, [foe.at[0] - way[0], foe.at[1] - way[1]])) { return; }
    for (let i = 0; i < times && HallRules.up(foe.fighter); i++) {
      this.rules.does(player.fighter, act, foe.fighter.id, id + i * 1e6);
      this.told({ with: ability, way, bolt: id, back });
    }
    this.warms(ability, foe, String(id));
  }
  // The sphere of a spell has come to somebody, with the force of that spell, and throws them the way it goes.
  private passed({ id, ability, back, toward: [x, y] = [1, 0] }: Bolt, foe: Body): void {
    const from: Place = [foe.at[0] - x, foe.at[1] - y];
    this.falls(ability, foe, { when: `sphere:${id}`, force: HallFight.sphere, from, back });
    if (!back || !HallRules.up(foe.fighter) || this.thrown.has(foe)) { return; }
    this.thrown.throws(foe, [x, y], { squares: back });
  }
  private static readonly sphere = 1;
  // A stroke of whoever fights with arms has come to somebody.
  private hews(on: Body, { when, way, back, act = 'melee', force = 1 }: { when: string; way: Place; back: number;
    act?: string; force?: number }): void {
    if (this.captain.fends(on, this.player.at)) { return; }
    this.rules.does(this.player.fighter, this.rules.weaker(act, force), on.fighter.id, when);
    this.told({ with: 'stroke', way, back });
  }
  // All who are so near to whoever plays are thrown back, by a level.
  flings(near: number, back: number): void {
    const { player: { at } } = this;
    this.breaks(at, near);
    for (const foe of this.foes) {
      if (HallSpace.far(at, foe.at) - foe.round >= near) { continue; }
      this.thrown.throws(foe, HallSpace.way(at, foe.at), { squares: back });
    }
  }
  // The lesser who are so near to where a captain has come down.
  private scatters(by: Body, far: number): void {
    for (const foe of this.foes) {
      const off = far - HallSpace.far(by.at, foe.at);
      if (foe === by || foe.kind === 'captain' || off <= 0) { continue; }
      this.thrown.throws(foe, HallSpace.way(by.at, foe.at), { squares: 1.5 + off });
    }
  }
  // Whether one has rested a round since its last blow.
  private ready(by: Body): boolean { return this.tick >= (this.rested[by.fighter.id] ?? 0); }
  private near(by: Body, on: Body): boolean {
    return this.ready(by)
      && HallSpace.far(by.at, on.at) - by.round - on.round <= (by.reach ?? HallSpace.blow)
      && this.ground.clear(by.at, on.at);
  }
  // A blow of the hand, at the nearest. It can be struck at nobody, and is not wasted.
  private struck(): void {
    const { player } = this, foe = HallRules.able(player.fighter) && this.shots.nearest(player.at, Infinity);
    if (foe && this.near(player, foe) && !this.captain.fends(foe, player.at)) { this.strikes(player, foe); }
  }
  private stops(spell: Passing): Place | undefined { return this.slots.stops(spell); }
  // What is shot and stops in the air is a blow all the same to the rules, which take it from what the ward has left: a
  // spear with half of its force, as more would come through.
  private hangs(by: Body, from: Place, to: Place): Place | undefined {
    const { player } = this, at = HallRules.up(player.fighter) ? this.slots.hangs(from, to, by.kind === 'captain' ? undefined : by) : undefined;
    if (at) {
      this.rules.does(by.fighter, this.rules.weaker('melee', by.kind === 'captain' ? 0.5 : 1), player.fighter.id, this.tick);
      this.told({ with: 'melee', way: HallSpace.way(by.at, player.at) });
    }
    return at;
  }
  // A spell of a foe's has come to whoever plays, with half of its force: the hall's own rule, as there are so many of
  // them. A pane is no help against it, as by the books.
  private cast(by: Body, ability: string): boolean {
    const { player, player: { fighter } } = this, { hp } = fighter;
    if (!HallRules.up(fighter)) { return false; }
    this.slots.blown(by, this.tick);
    if (player.wards) { this.say({ kind: 'wards', who: fighter.id, left: --player.wards }); return false; }
    this.rules.falls(by.fighter, ability, fighter, { when: String(this.tick), level: 3, force: 0.5 });
    this.told({ with: ability, way: HallSpace.way(by.at, player.at) });
    return fighter.hp < hp;
  }
  // Who takes half of a blow that is struck at whoever plays, where a fork stands in the slot of their reactions: the
  // foe who is nearest, and whoever struck it if there is nobody else.
  private shares(by: Body): Body | undefined {
    const { player: { at }, foes } = this;
    if (!this.slots.has('reaction', 'fork')) { return undefined; }
    const all = foes.filter(f => f !== by && HallSpace.far(f.at, at) < HallFight.shared && HallRules.up(f.fighter));
    return all.length ? all.reduce((a, b) => HallSpace.far(a.at, at) <= HallSpace.far(b.at, at) ? a : b) : by;
  }
  private static readonly shared = 4;
  private strikes(by: Body, on: Body): boolean {
    // Of two stones that come in the same tick the first may be the end of them.
    if (!HallRules.up(on.fighter)) { return false; }
    this.rested[by.fighter.id] = this.tick + HallFight.ticks;
    this.say({ kind: 'swings', who: by.fighter.id });
    if (on === this.player) { this.slots.blown(by, this.tick); }
    if (on.wards) { this.say({ kind: 'wards', who: on.fighter.id, left: --on.wards }); return false; }
    const you = on === this.player;
    if (you && (this.slots.turns(by) || this.arms?.turns(by))) { return false; }
    const other = you ? this.shares(by) : undefined;
    const blow = this.rules.weaker('melee', (other ? 0.5 : 1) * (you ? this.arms?.harm ?? 1 : 1));
    const { hp } = on.fighter;
    this.rules.does(by.fighter, blow, on.fighter.id, this.tick);
    this.told({ with: 'melee', way: HallSpace.way(by.at, on.at) });
    const harmed = on.fighter.hp < hp;
    if (!other) { return harmed; }
    this.say({ kind: 'shared', who: other.fighter.id, at: other.at });
    this.rules.falls(by.fighter, 'melee', other.fighter, { when: String(this.tick), level: 1, force: 0.5 });
    this.told({ with: 'melee', way: HallSpace.way(on.at, other.at) });
    return harmed;
  }
  // What the rules have just said is told, and whoever is down by it has fallen.
  // how: of a blow, what it was struck with, and which way.
  private told(how: Struck = {}): void {
    const { player } = this, events = this.rules.taken();
    for (const event of events) { this.say({ kind: 'rules', event }); }
    const harms = HallHarms.of(events, id => this.rules.fighters.find(f => f.id === id), how), here = this.foes;
    for (const harm of harms) { this.say(harm); }
    for (const body of [player, ...this.foes].filter(b => !HallRules.up(b.fighter))) {
      const { fighter } = body;
      if (fighter !== player.fighter) {
        this.foes = this.foes.filter(b => b.fighter !== fighter);
        this.rules.leaves(fighter);
      }
      this.say({ kind: 'falls', who: fighter.id, at: this.thrown.lies(body) });
    }
    for (const foe of here) { if (!HallRules.up(foe.fighter)) { this.arms?.fallen(foe, this.tick); } }
    // And whoever was struck hard goes with the blow.
    for (const harm of harms) {
      const foe = harm.kind === 'harms' && here.find(f => f.fighter.id === harm.who);
      if (foe) { this.thrown.struck(foe, harm, how.back); }
    }
  }
}
