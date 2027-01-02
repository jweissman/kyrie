import { Masteries, type MasteryName } from '../rules/masteries';
import { HallAnswers } from './hall-answers';
import { HallBands } from './hall-bands';
import { Charms, slotNames, type SlotName } from '../rules/charms';
import { HallCast } from './hall-cast';
import { HallCharger } from './hall-charger';
import { HallDraws } from './hall-draws';
import { HallClock } from './hall-clock';
import { HallDuels } from './hall-duels';
import { HallFight } from './hall-fight';
import type { Filming } from './hall-film';
import { HallGoing } from './hall-going';
import type { Kept } from './hall-kept';
import { HallJars } from './hall-jars';
import { HallLevels } from './hall-levels';
import { HallNames } from './hall-names';
import { HallOffers } from './hall-offers';
import { HallPack } from './hall-pack';
import { HallPlaces } from './hall-places';
import { HallRules } from './hall-rules';
import { HallSelf } from './hall-self';
import { HallSignature } from './hall-signature';
import { HallSpace } from './hall-space';
import { HallSparks } from './hall-sparks';
import { HallThings, type Lying } from './hall-things';
import { HallTide } from './hall-tide';
import type { ArmId, Body, Calling, FoeKind, Ground, Hall, Hand, Happening, Offered, Place, Receipt, Signature, Slot,
  SpellId, Standing, Use } from './hall-types';

// A run in the hall (OR-14055), from its beginning to its end, with nothing drawn: a few foes and then more, a spark
// from each that falls, and now and then a thing; a level of the books for enough of them, with a spell to choose where
// the books have them learn one; and the end when whoever plays is down. All of it stands still while a spell is
// chosen. The same key and the same hand make the same run.
export class HallRun {
  readonly fight: HallFight;
  readonly sparks: HallSparks;
  level = 1;
  // How many sparks have come since the last level.
  got = 0;
  fell = 0;
  // The spells that are offered now.
  offers?: Offered;
  // From which tick the next level can come.
  private next = 0;
  readonly things: HallThings;
  private readonly missile: Slot;
  private readonly reach: number;
  private readonly storm: Signature;
  private readonly self: HallSelf;
  // The signature, when it last went off, and for how many ticks after that nothing that falls fills it: it would else
  // pay for itself.
  private readonly signature = new HallSignature();
  private signed = -Infinity;
  private static readonly after = 20;
  private readonly draws: HallDraws;
  private readonly chooses: HallOffers;
  private readonly tide: HallTide;
  private readonly jars: HallJars;
  private readonly answers = new HallAnswers();
  private readonly duels = new HallDuels();
  private readonly charges = new HallDuels(HallCharger.comes);
  private sees: Place = [14, 10];
  private receipts: Receipt[] = [];
  // Whether each tick finds whoever plays unhurt (Kept).
  private whole = false;
  constructor(key: string, ground: Ground, hall: Hall, readonly calling: Calling = 'mage') {
    const you = HallCast.you(hall.start, calling), armed = calling !== 'mage', { slot, signature } = HallCast.spells();
    this.self = new HallSelf(you, calling);
    this.jars = new HallJars(key, ground, hall.start);
    this.fight = new HallFight(key, ground, you, { foes: [], slots: armed ? [] : [slot],
      ...armed ? { armed } : { signature },
      sparks: this.lie.bind(this), jars: this.jars });
    this.draws = new HallDraws(key);
    this.chooses = new HallOffers(this.draws);
    this.tide = new HallTide(this.draws, ground, hall);
    this.sparks = new HallSparks(ground, this.say.bind(this));
    this.things = new HallThings(ground, this.draws, this.say.bind(this));
    [this.missile, this.storm, this.reach] = [slot, signature, slot.reach];
    this.signature.costs = this.costs;
  }
  // Whoever plays as the engine has them: their Creature, and what they wear and carry, while the run stands still.
  // What is put on or taken off there tells in the fight once it has been read again (dressed).
  get pack(): HallPack { this.self.rests(); return this.self.pack; }
  // What they have learned of arms.
  get arms(): readonly ArmId[] { return this.self.arms; }
  // A spell that is put in another of their slots, or out of them all, goes off by itself there or no more.
  dressed(): void {
    this.self.reads();
    this.self.rests();
    const all = this.stands;
    this.fight.slots.holds(all.map(s => s.of), this.self.charms, Object.fromEntries(all.map(s => [s.of, s.slot])));
    // The missile goes off by itself only as it stands in the first place.
    this.missile.reach = all.some(s => s.of === this.missile.ability && s.slot === 'primary') ? this.reach : 0;
    this.fight.arms?.holds(this.self.arms);
    this.signature.costs = this.costs;
    this.missile.cast = Charms.cast('missile', this.self.charms.grafts?.[this.missile.ability]);
  }
  // What it costs to let go, for a great sphere, or for the leap of whoever fights with arms, beside the small ones.
  private get costs(): number {
    const { calling, fight: { slots: { signs: { sphere, spell } } } } = this;
    return calling !== 'mage' ? HallSignature.sphere : sphere ? HallSignature.sphere * HallPlaces.large(spell) : 1;
  }
  // Each spell and tool of theirs that stands in a place, and which.
  get stands(): readonly { slot: SlotName; of: string }[] {
    return [...this.self.standing.map(({ slot, spell }) => ({ slot, of: spell })), ...this.self.tools];
  }
  // To which of the places a spell would go that they learned now.
  into(spell: SpellId): number { return this.self.into(spell); }
  // As they are for a film of what is offered (HallFilm).
  get filming(): Omit<Filming, 'start'> {
    const { level, self: { charms: { grafts, signs, slots } } } = this, way = slots?.signature;
    return { level, ...grafts && { grafts }, signs, ...way && { way } };
  }
  // Where gold lies for a dead ogre to go to: at the last nowhere, and it comes on like all the others.
  private lie(): readonly Place[] { return this.last ? [] : this.sparks.lying.map(s => s.at); }
  get needs(): number { return HallLevels.needs(this.level); }
  // Whether the last crowd has come, after which nobody does; and whether none of them is left, which wins the run.
  get last(): boolean { return this.level >= HallLevels.last; }
  won = false;
  get over(): boolean { return this.fight.over || this.won; }
  get standing(): Standing {
    const { level, got, needs, fight: { tick, slots: { balls, panes, likenesses, about }, player } } = this;
    const { fighter, pace, slow = 1 } = player;
    return { tick, hp: Math.max(0, fighter.hp), of: fighter.maxHp, level, got, needs, pace: pace * slow,
      ready: this.signature.part(level), bleeds: HallRules.bleeds(fighter),
      balls, panes, likenesses, ...about && { about },
      ...this.self.found && { things: this.self.found } };
  }
  // The next tick, as a fight has it. While spells are offered nothing goes on but the choice of one.
  on(at: Place, hand: Hand = {}): readonly Receipt[] {
    this.receipts = [];
    if (this.over) { return []; }
    if (this.offers) { this.takes(hand); return this.receipts; }
    const { fight, tide } = this;
    this.jars.tells(this.say.bind(this));
    this.sees = hand.sees ?? this.sees;
    const does = this.signs(hand), { fighter } = fight.player;
    if (this.whole) { fighter.hp = fighter.maxHp; }
    if (this.last) { this.ends(); } else { this.comes(at); }
    tide.hastens(fight.tick, fight.foes);
    tide.strays(fight.tick, fight.foes, at, this.sees);
    tide.meets(fight.tick, fight.foes, at, this.sees);
    const here = [...fight.foes];
    for (const said of fight.on(at, does)) { this.receipts.push(said); }
    for (const r of [...this.receipts]) {
      if (r.kind !== 'falls' || r.who === HallNames.you) { continue; }
      this.fell++;
      const foe = here.find(f => f.fighter.id === r.who)!;
      this.leaves(foe, r.at);
      if (fight.tick > this.signed + HallRun.after) { this.signature.fills(HallRun.worth(foe), this.level); }
    }
    for (const r of [...this.receipts]) { if (r.kind === 'spent') { this.self.loses(r.of); this.things.again(r.of); this.dressed(); } }
    this.sparks.gathers(fight.foes.filter(f => f.kind === 'ogre'));
    this.answers.sees(this.receipts, fight.player, fight.slots.likenesses.length);
    this.won = this.last && !fight.over && !this.due.length && !fight.foes.length;
    if (this.over) { this.say({ kind: 'ends', ...this.ended() }); return this.receipts; }
    const gold = this.sparks.on(at);
    // No more than a level needs is gathered before it comes.
    this.got = Math.min(this.needs, this.got + gold);
    this.signature.fills(gold, this.level);
    this.things.on(at, this.picks.bind(this));
    if (this.got >= this.needs && fight.tick >= this.next) { this.rises(); }
    return this.receipts;
  }
  private here(kind: FoeKind): number { return this.fight.foes.filter(f => f.kind === kind).length; }
  private full(kind: FoeKind): boolean { return kind === 'ogre' && this.here(kind) >= HallBands.ogres; }
  // Those who come in at a tick.
  private comes(at: Place): void {
    const { fight, tide } = this, part = this.here('captain') ? HallDuels.others : 1;
    for (let n = tide.many(fight.tick, fight.foes.length, part); n > 0; n--) {
      const dire = tide.dire(fight.tick), { n: born, at: door } = tide.place(at, this.sees, HallCast.rat.round);
      this.enters(HallCast.foe(born, door, dire));
    }
    const here = this.here.bind(this), { tick } = fight;
    // Never the two of them at once.
    const alone = here('captain') + here('boar');
    if (this.charges.comes(tick, this.level, alone) && !this.duels.comes(tick, this.level, alone)) {
      for (let i = this.level < HallCharger.comes.two ? 1 : 2; i > 0; i--) {
        const { n, at: from } = tide.place(at, this.sees, HallCast.boar.round, 'about');
        this.enters(HallCast.comes('boar', n, from, HallLevels.alone('boar', this.level)));
      }
    } else if (this.duels.comes(tick, this.level, alone)) {
      const { n, at: from } = tide.place(at, this.sees, HallCast.captain.round);
      this.enters(HallCast.comes('captain', n, from, HallLevels.alone('captain', this.level)));
    }
    const bands = [...this.answers.come(tick, this.level, here), ...HallBands.come(tick, here, tide.throws)];
    const room = Math.min(Math.ceil(bands.length * part), HallBands.all - fight.foes.length);
    for (const { kind, about } of bands.slice(0, Math.max(0, room))) {
      if (this.full(kind)) { continue; }
      const by = about ? 'about' : tide.throws && HallBands.afar(kind) ? 'far' : 'near';
      const { n: born, at: door } = tide.place(at, this.sees, HallCast[kind].round, by);
      this.enters(HallCast.comes(kind, born, door, HallLevels.foes(this.level)));
    }
  }
  // Taken up where another stood, before its first tick; and what there is to be told of it.
  resumes(kept: Kept): readonly Receipt[] {
    const { tick, at, level, got, spells, charms, found, foes, gold, things, whole, primary, places = {} } = kept;
    const { fight, fight: { player } } = this;
    player.at = at;
    while (this.level < level) { this.got = this.needs; this.rises(); }
    for (const spell of spells) {
      const at = spell === primary ? 'primary' : places[spell];
      this.self.learns(spell as SpellId | ArmId, at && slotNames.indexOf(at));
    }
    const own = places[HallPack.first];
    if (own && own !== 'primary') { this.self.pack.puts(HallPack.first, slotNames.indexOf(own)); }
    // Another in the missile's place that is not among their spells is nothing there.
    if (primary && !spells.includes(primary)) { this.self.pack.leaves(HallPack.first); }
    for (const [n, of] of found.entries()) { this.self.finds(`found-was-${n}`, of); }
    for (const [of, slot] of Object.entries(places)) { if (found.includes(of)) { this.self.lays(of, slot); } }
    if (charms) { this.self.keeps(charms); }
    if (charms?.signs) { this.self.signs(charms.signs); }
    fight.slots.fills(kept.left);
    this.dressed();
    [this.got, this.offers, this.receipts, fight.tick] = [got, undefined, [], tick];
    for (const [kind, great, n, x, y, hp] of foes) {
      const foe = great ? HallCast.foe(n, [x, y], true)
        : HallCast.comes(kind, n, [x, y], HallLevels.alone(kind, level));
      foe.fighter.hp = hp;
      this.enters(foe);
    }
    this.tide.follows(foes.reduce((most, [, , n]) => Math.max(most, n + 1), 0));
    for (const place of gold) { this.sparks.lays(place); }
    for (const [of, x, y] of things) { this.things.lays([x, y], of); }
    this.whole = !!whole;
    if (kept.holds) { this.signature.fills(Infinity, this.level); }
    return this.receipts;
  }
  private enters(foe: Body): void { this.fight.enters({ ...foe }); }
  // The signature goes off if it is full, and is then empty.
  private signs({ signs, ...hand }: Hand): Hand {
    if (!signs || this.signature.part(this.level) < 1) { return hand; }
    this.signature.spends(this.level);
    this.signed = this.fight.tick;
    return { ...hand, signs };
  }
  // The stronger leave more, and whatever they had gathered.
  private leaves(foe: Body, at: Place): void {
    this.things.falls(at, HallRun.worth(foe), { tick: this.fight.tick, always: foe.kind === 'ogre' || foe.kind === 'captain',
      has: this.self.has.bind(this.self) });
    for (let n = HallRun.worth(foe) + this.sparks.had(foe); n > 0; n--) { this.sparks.leaves(at, n); }
  }
  private static worth({ kind, great }: Body): number { return this.left[kind ?? (great ? 'great' : 'rat')]; }
  private static readonly left = { rat: 1, great: 2, slinger: 2, trapper: 2, archer: 2, ogre: 8, goblin: 2, wolf: 2,
    zombie: 1, gnoll: 4, adept: 3, captain: 25, boar: 12 } as const;
  private say(what: Happening): void { this.receipts.push({ ...what, tick: this.fight.tick }); }
  // How near whoever stands about them at the end is, in squares.
  private static readonly about = 1.5;
  // What brought whoever plays down: the last harm that was done to them, and whose it was.
  private ended(): { by: 'wound' | 'blow' | 'won'; who?: string; about: number } {
    const { player: { at, fighter: { id, statuses } }, foes } = this.fight;
    const about = foes.filter(f => HallSpace.far(f.at, at) - f.round < HallRun.about).length;
    if (this.won) { return { by: 'won', about: 0 }; }
    const last = this.receipts.findLast(r => r.kind === 'rules' && r.event.type === 'damage' && r.event.target === id);
    const who = last?.kind === 'rules' && last.event.type === 'damage' ? last.event.actor : undefined;
    return who === HallNames.wound ? { by: 'wound', who: statuses.find(s => s.id === who)?.by, about }
      : { by: 'blow', who, about };
  }
  // A thing is put to use as it is picked up. A potion is for one who has been hurt, and lies on until then.
  private picks({ id, of }: Lying): boolean {
    const { self, self: { pack: { catalog } }, fight } = this, { fighter } = fight.player;
    const { use, name } = catalog.get(of), drunk = use && !HallPlaces.tool(of);
    if (drunk && fighter.hp >= fighter.maxHp) { return false; }
    let done: Use = 'drunk';
    if (drunk) { fight.drinks(catalog.use(of)!); } else { done = self.finds(`found-${id}`, of); }
    this.say({ kind: 'finds', thing: id, of, name, use: done });
    return true;
  }
  // How near, and how many squares back, a level throws whoever stands about them, so that one who chose a spell in
  // the thick of it has a moment to use it (OR-14330).
  private static readonly clears = [2.5, 2.5] as const;
  // How much of what they have lost a level gives back: all of it in the kind first minute, and then less and less, to
  // a quarter.
  private static mends(tick: number): number {
    return Math.max(0.25, Math.min(1, 1 - (tick / HallClock.ticks - HallGoing.from) / 80));
  }
  // A level: what the books give for it; and whoever plays is whole again by it at first, which is the hall's own, so
  // that each level is a breath, and who takes some harm early still comes to whatever is after them.
  private rises(): void {
    this.got -= this.needs;
    this.fight.level = ++this.level;
    this.self.rises();
    const { fighter } = this.fight.player;
    fighter.hp = Math.ceil(fighter.hp + (fighter.maxHp - fighter.hp) * HallRun.mends(this.fight.tick));
    this.signature.rises(this.level);
    Object.assign(this.storm, HallSignature.grown(this.level, HallCast.missiles(this.level)));
    this.missile.many = HallCast.missiles(this.level);
    this.sparks.calls(this.fight.player.at, this.sees);
    this.fight.flings(...HallRun.clears);
    this.mastered = undefined;
    this.again();
    this.next = this.fight.tick + HallLevels.wait(this.level);
    if (this.last) { this.due = HallAnswers.last.flatMap(([kind, many]) => Array.from({ length: many }, () => kind)); }
    this.say({ kind: 'level', level: this.level, ...this.offers && { offers: this.offers } });
  }
  // What is offered, as their things stand now: it may be that some were moved since it was.
  private mastered?: MasteryName | undefined;
  again(): void {
    const { mastered, chooses, level, self } = this;
    this.offers = mastered ? chooses.then(mastered, level, self) : chooses.at(level, self);
  }
  // A limit is gone, and what there is room for now is to be chosen at once.
  private masters(mastery: MasteryName): void {
    this.self.masters(mastery);
    this.signature.holds = Masteries.signatures(this.self.charms);
    this.mastered = mastery;
    this.again();
    this.dressed();
    this.say({ kind: 'masters', mastery, ...this.offers && { offers: this.offers } });
  }
  // At the last level all who come yet come at once, from every side, as fast as there is room for them, and for ogres.
  private due: FoeKind[] = [];
  private ends(): void {
    const { tide, fight, fight: { player: { at } } } = this;
    while (fight.foes.length < HallBands.all) {
      const next = this.due.findIndex(kind => !this.full(kind));
      if (next < 0) { return; }
      const [kind] = this.due.splice(next, 1) as [FoeKind];
      const { n, at: door } = tide.place(at, this.sees, HallCast[kind].round, 'about');
      this.enters(HallCast.comes(kind, n, door, HallLevels.foes(this.level)));
    }
  }
  private takes({ takes: which = -1, into }: Hand): void {
    const { masteries, charm: own } = this.offers!, { to, spell } = HallOffers.chosen(this.offers!, which);
    const charm = to?.charm ?? own, mastery = masteries?.[which];
    if (mastery) { this.masters(mastery); return; }
    if (!spell && !(charm && to)) { return; }
    if (spell) { this.self.learns(spell, into); } else { this.self.charmed(charm!, to!); }
    this.dressed();
    this.offers = undefined;
    this.say(charm && to ? { kind: 'charmed', ...to, charm } : { kind: 'learns', spell: spell! });
  }
}
