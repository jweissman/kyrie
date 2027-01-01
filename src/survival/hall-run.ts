import { Masteries, type MasteryName } from '../rules/masteries';
import { HallAnswers } from './hall-answers';
import { HallBands } from './hall-bands';
import { Charms, type Charmed } from '../rules/charms';
import { Signatures, type SignatureName } from '../rules/signatures';
import type { VirtueName } from '../rules/virtues';
import { HallCalled } from './hall-called';
import { HallCast } from './hall-cast';
import { HallDraws } from './hall-draws';
import { HallClock } from './hall-clock';
import { HallFight } from './hall-fight';
import { HallGoing } from './hall-going';
import type { Kept } from './hall-kept';
import { HallJars } from './hall-jars';
import { HallLevels } from './hall-levels';
import { HallNames } from './hall-names';
import { HallOffers } from './hall-offers';
import type { HallPack } from './hall-pack';
import { HallRules } from './hall-rules';
import { HallSelf } from './hall-self';
import { HallSignature } from './hall-signature';
import { HallSpace } from './hall-space';
import { HallSparks } from './hall-sparks';
import { HallThings, type Lying } from './hall-things';
import { HallTide } from './hall-tide';
import { HallVirtues } from './hall-virtues';
import type { Body, FoeKind, Ground, Hall, Hand, Happening, Offered, Place, Receipt, Signature, Slot,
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
  private sees: Place = [14, 10];
  private receipts: Receipt[] = [];
  // Whether each tick finds whoever plays unhurt (Kept).
  private whole = false;
  constructor(key: string, ground: Ground, hall: Hall) {
    const you = HallCast.you(hall.start), { slot, signature } = HallCast.spells();
    this.self = new HallSelf(you);
    this.jars = new HallJars(key, ground, hall.start);
    this.fight = new HallFight(key, ground, you, { foes: [], slots: [slot], signature,
      sparks: this.lie.bind(this), jars: this.jars });
    this.draws = new HallDraws(key);
    this.chooses = new HallOffers(this.draws);
    this.tide = new HallTide(this.draws, ground, hall);
    this.sparks = new HallSparks(ground, this.say.bind(this));
    this.things = new HallThings(ground, this.draws, this.say.bind(this));
    [this.missile, this.storm] = [slot, signature];
  }
  // Whoever plays as the engine has them: their Creature, and what they wear and carry, while the run stands still.
  // What is put on or taken off there tells in the fight once it has been read again (dressed).
  get pack(): HallPack { this.self.rests(); return this.self.pack; }
  // A spell that is put in another of their slots, or out of them all, goes off by itself there or no more.
  dressed(): void {
    this.self.reads();
    this.self.rests();
    const { fight, self: { charms: { virtues } } } = this;
    fight.slots.holds(this.self.pack.sockets.map(s => s.spell), this.self.charms);
    fight.virtues.holds(virtues);
    this.rings();
    Object.assign(this.storm, HallVirtues.signs(virtues));
    this.missile.cast = Charms.cast('missile', this.self.charms.grafts?.[this.missile.ability]);
  }
  // How many of their signature they can hold, and whether there is a great spell to come after it.
  private rings(): void {
    Object.assign(this.signature, { holds: Masteries.signatures(this.self.charms),
      great: !!Signatures.great(this.level) });
  }
  // What is grafted on each of their spells.
  get grafts(): Charmed['grafts'] { return this.self.charms.grafts; }
  // Where gold lies for a dead ogre to go to: at the last nowhere, and it comes on like all the others.
  private lie(): readonly Place[] { return this.last ? [] : this.sparks.lying.map(s => s.at); }
  get needs(): number { return HallLevels.needs(this.level); }
  // Whether the last crowd has come, after which nobody does; and whether none of them is left, which wins the run.
  get last(): boolean { return this.level >= HallLevels.last; }
  won = false;
  get over(): boolean { return this.fight.over || this.won; }
  get standing(): Standing {
    const { level, got, needs, fight: { tick, slots: { balls, panes, likenesses, images }, player } } = this;
    const { fighter, pace, slow = 1 } = player, spell = Signatures.great(level);
    return { tick, hp: Math.max(0, fighter.hp), of: fighter.maxHp, level, got, needs, pace: pace * slow,
      ready: this.signature.part(level), ...spell && { great: { spell, part: this.signature.second(level) } },
        bleeds: HallRules.bleeds(fighter),
      balls, panes, likenesses, images,
      ...this.self.charms.virtues && { leant: this.fight.virtues.leant },
      ...this.self.found && { things: this.self.found } };
  }
  // The next tick, as a fight has it. While spells are offered nothing goes on but the choice of one.
  on(at: Place, hand: Hand = {}): readonly Receipt[] {
    this.receipts = [];
    if (this.over) { return []; }
    if (this.offers) { this.takes(hand.takes); return this.receipts; }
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
    if (fight.other) { fight.other = false; this.self.reads(); }
    for (const r of [...this.receipts]) {
      if (r.kind !== 'falls' || r.who === HallNames.you) { continue; }
      this.fell++;
      const foe = here.find(f => f.fighter.id === r.who)!;
      this.leaves(foe, r.at);
      if (fight.tick > this.signed + HallRun.after) { this.signature.fills(HallRun.worth(foe), this.level); }
    }
    this.sparks.gathers(fight.foes.filter(f => f.kind === 'ogre'));
    this.answers.sees(this.receipts, fight.player, fight.slots.likenesses.length + fight.slots.images);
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
  // Those who come in at a tick.
  private comes(at: Place): void {
    const { fight, tide } = this;
    for (let n = tide.many(fight.tick, fight.foes.length); n > 0; n--) {
      const dire = tide.dire(fight.tick), { n: born, at: door } = tide.place(at, this.sees, HallCast.rat.round);
      this.enters(HallCast.foe(born, door, dire));
    }
    const here = this.here.bind(this), { tick } = fight;
    const bands = [...this.answers.come(tick, this.level, here), ...HallBands.come(tick, here)];
    for (const { kind, about } of bands.slice(0, Math.max(0, HallBands.all - fight.foes.length))) {
      const { n: born, at: door } = tide.place(at, this.sees, HallCast[kind].round, about);
      this.enters(HallCast.comes(kind, born, door, HallLevels.foes(this.level)));
    }
  }
  // Taken up where another stood, before its first tick; and what there is to be told of it.
  resumes(kept: Kept): readonly Receipt[] {
    const { tick, at, level, got, spells, charms, found, foes, gold, things, whole, primary } = kept;
    const { fight, fight: { player } } = this;
    player.at = at;
    while (this.level < level) { this.got = this.needs; this.rises(); }
    for (const spell of spells) { this.self.learns(spell as SpellId); }
    for (const [n, of] of found.entries()) { this.self.finds(`found-was-${n}`, of); }
    if (charms) { this.self.keeps(charms); }
    if (primary) { [this.missile.reach, fight.slots.primary] = [0, primary]; }
    this.dressed();
    [this.got, this.offers, this.receipts, fight.tick] = [got, undefined, [], tick];
    for (const [kind, great, n, x, y, hp] of foes) {
      const foe = great ? HallCast.foe(n, [x, y], true) : HallCast.comes(kind, n, [x, y]);
      foe.fighter.hp = hp;
      this.enters(foe);
    }
    this.tide.follows(foes.reduce((most, [, , n]) => Math.max(most, n + 1), 0));
    for (const place of gold) { this.sparks.lays(place); }
    for (const [of, x, y] of things) { this.things.lays([x, y], of); }
    this.whole = !!whole;
    return this.receipts;
  }
  private enters(foe: Body): void { this.fight.enters({ ...foe }); }
  // The signature goes off if it is full, and is then empty; or the great spell, for all there is.
  private signs({ signs, great, ...hand }: Hand): Hand {
    const { level, signature, fight, self: { charms } } = this, full = signature.part(level);
    if (!signs || full < 1) { return hand; }
    const greatest = great && signature.second(level) >= 1 ? Signatures.great(level) : undefined,
      what = greatest ?? charms.signature;
    if (greatest) { signature.empties(); } else { signature.spends(level); }
    this.signed = fight.tick + (what ? HallCalled.lasts(what) * HallClock.ticks : 0);
    return { ...hand, ...what ? { lets: { what, to: signs } } : { signs } };
  }
  // The stronger leave more, and whatever they had gathered.
  private leaves(foe: Body, at: Place): void {
    this.things.falls(at, HallRun.worth(foe), { tick: this.fight.tick, always: foe.kind === 'ogre',
      has: this.self.has.bind(this.self) });
    for (let n = HallRun.worth(foe) + this.sparks.had(foe); n > 0; n--) { this.sparks.leaves(at, n); }
  }
  private static worth({ kind, great }: Body): number { return this.left[kind ?? (great ? 'great' : 'rat')]; }
  private static readonly left = { rat: 1, great: 2, slinger: 2, trapper: 2, archer: 2, ogre: 8, goblin: 2, wolf: 2,
    zombie: 1, gnoll: 4, adept: 3 } as const;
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
    const { use, name } = catalog.get(of);
    if (use && fighter.hp >= fighter.maxHp) { return false; }
    let done: Use = 'drunk';
    if (use) { fight.drinks(catalog.use(of)!); } else { done = self.finds(`found-${id}`, of); }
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
    this.rings();
    this.signature.rises(this.level);
    this.storm.times = HallCast.missiles(this.level);
    this.missile.many = HallCast.missiles(this.level);
    this.sparks.calls(this.fight.player.at, this.sees);
    this.fight.flings(...HallRun.clears);
    this.offers = this.chooses.at(this.level, this.self);
    this.next = this.fight.tick + HallLevels.wait(this.level);
    if (this.last) { this.due = HallAnswers.last.flatMap(([kind, many]) => Array.from({ length: many }, () => kind)); }
    this.say({ kind: 'level', level: this.level, ...this.offers && { offers: this.offers } });
  }
  // A limit is gone, and what there is room for now is to be chosen at once.
  private masters(mastery: MasteryName): void {
    this.self.masters(mastery);
    this.offers = this.chooses.then(mastery, this.level, this.self);
    this.dressed();
    this.say({ kind: 'masters', mastery, ...this.offers && { offers: this.offers } });
  }
  // Whoever plays leans by a virtue from now on.
  private leans(virtue: VirtueName): void {
    this.self.leans(virtue);
    this.offers = HallOffers.signatures(this.self);
    this.dressed();
    this.say({ kind: 'leans', virtue, ...this.offers && { offers: this.offers } });
  }
  // Their signature, for good.
  private keeps(signature: SignatureName): void {
    this.self.signs(signature);
    this.offers = undefined;
    this.say({ kind: 'keeps', signature });
  }
  // At the last level all who come yet come at once, from every side, as fast as there is room for them.
  private due: FoeKind[] = [];
  private ends(): void {
    const { tide, fight, fight: { player: { at } } } = this;
    while (this.due.length && fight.foes.length < HallBands.all) {
      const kind = this.due.shift()!, { n, at: door } = tide.place(at, this.sees, HallCast[kind].round, true);
      this.enters(HallCast.comes(kind, n, door, HallLevels.foes(this.level)));
    }
  }
  private takes(which = -1): void {
    const { spells, charm, slots, masteries, virtues, signatures } = this.offers!, spell = spells[which],
      to = slots?.[which];
    const mastery = masteries?.[which], virtue = virtues?.[which], signature = signatures?.[which];
    if (mastery) { this.masters(mastery); return; }
    if (virtue) { this.leans(virtue); return; }
    if (signature) { this.keeps(signature); return; }
    if (!spell && !(charm && to)) { return; }
    if (spell) { this.self.learns(spell); } else { this.self.charmed(charm!, to!); }
    this.dressed();
    this.offers = undefined;
    this.say(charm && to ? { kind: 'charmed', charm, ...to } : { kind: 'learns', spell: spell! });
  }
}
