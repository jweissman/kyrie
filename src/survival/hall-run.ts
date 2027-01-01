import { HallCards, type Kit } from './hall-cards';
import { HallCast } from './hall-cast';
import { HallDraws } from './hall-draws';
import { HallFight } from './hall-fight';
import { HallNames } from './hall-names';
import type { HallPack } from './hall-pack';
import { HallRules } from './hall-rules';
import { HallSelf } from './hall-self';
import { HallSignature } from './hall-signature';
import { HallSlots } from './hall-slots';
import { HallSparks } from './hall-sparks';
import { HallTide } from './hall-tide';
import type { Body, CardId, Ground, Hall, Hand, Happening, Place, Receipt, Standing } from './hall-types';

// A run in the hall (OR-14055), from its beginning to its end, with nothing drawn: a few foes and then more, a spark
// from each that falls, a level for enough of them and a choice of three cards at it, and the end when whoever plays is
// down. All of it stands still while a card is chosen. The same key and the same hand make the same run.
export class HallRun {
  readonly fight: HallFight;
  readonly sparks: HallSparks;
  level = 1;
  // How many sparks have come since the last level.
  got = 0;
  fell = 0;
  // The cards that are offered now, and those that were taken.
  offers?: readonly CardId[];
  readonly taken: CardId[] = [];
  private readonly kit: Kit;
  private readonly self: HallSelf;
  // The signature, when it last went off, and for how many ticks after that nothing that falls fills it: it would else
  // pay for itself.
  private readonly signature = new HallSignature();
  private signed = -Infinity;
  private static readonly after = 20;
  private readonly draws: HallDraws;
  private readonly tide: HallTide;
  private sees: Place = [14, 10];
  private receipts: Receipt[] = [];
  constructor(key: string, ground: Ground, hall: Hall) {
    const you = HallCast.you(hall.start), { slot, signature } = HallCast.spells();
    this.self = new HallSelf(you);
    this.fight = new HallFight(key, ground, you, { foes: [], slots: [slot], signature,
      sparks: this.lie.bind(this) });
    this.draws = new HallDraws(key);
    this.tide = new HallTide(this.draws, ground, hall);
    this.sparks = new HallSparks(ground, this.say.bind(this));
    this.kit = { missile: slot, signature, you, sparks: this.sparks, slots: this.fight.slots };
  }
  // Whoever plays as the engine has them: their Creature, and what they wear and carry, while the run stands still.
  // What is put on or taken off there tells in the fight once it has been read again (dressed).
  get pack(): HallPack { this.self.rests(); return this.self.pack; }
  dressed(): void { this.self.reads(); this.self.rests(); this.self.stands(this.spells); }
  // How many bolts their signature is now.
  get fan(): number { return this.kit.signature.many; }
  // Their four spell slots: what is cast from each, the missile's first, and nothing from one that is empty.
  get spells(): readonly (string | undefined)[] {
    const { kit: { missile, slots: { standing } } } = this;
    const all = [missile.ability, ...[...standing.values()].map(s => s.ability)];
    return Array.from({ length: HallSlots.most }, (_, n) => all[n]);
  }
  private lie(): readonly Place[] { return this.sparks.lying.map(s => s.at); }
  // How many sparks make the next level, by a table of our own; and no number does past the books' last.
  static needs(level: number): number {
    return HallSelf.last(level) ? Infinity : Math.round(12 + 8 * (level - 1) + 1.5 * (level - 1) ** 2);
  }
  get needs(): number { return HallRun.needs(this.level); }
  get over(): boolean { return this.fight.over; }
  get standing(): Standing {
    const { level, got, needs, fight: { tick, slots: { ball }, player } } = this;
    const { fighter, pace, slow = 1, wards = 0 } = player;
    return { tick, hp: Math.max(0, fighter.hp), of: fighter.maxHp, level, got, needs, pace: pace * slow, wards,
      ready: this.signature.part(level), bleeds: HallRules.bleeds(fighter), ...ball && { ball },
      ...this.self.found && { things: this.self.found } };
  }
  // The next tick, as a fight has it. While cards are offered nothing goes on but the taking of one.
  on(at: Place, hand: Hand = {}): readonly Receipt[] {
    this.receipts = [];
    if (this.over) { return []; }
    if (this.offers) { this.takes(hand.takes); return this.receipts; }
    const { fight, tide } = this;
    this.sees = hand.sees ?? this.sees;
    const does = this.signs(hand);
    for (let n = tide.many(fight.tick, fight.foes.length); n > 0; n--) {
      const dire = tide.dire(fight.tick), { n: born, at: door } = tide.place(at, this.sees, HallCast.rat.round);
      this.enters(HallCast.foe(born, door, dire));
    }
    for (const kind of tide.others(fight.tick, k => fight.foes.filter(f => f.kind === k).length)) {
      const { n: born, at: door } = tide.place(at, this.sees, HallCast[kind].round);
      this.enters(HallCast.comes(kind, born, door));
    }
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
    this.sparks.gathers(fight.foes.filter(f => f.kind === 'ogre'));
    if (this.over) { this.say({ kind: 'ends', ...this.ended() }); return this.receipts; }
    const gold = this.sparks.on(at);
    this.got += gold;
    this.signature.fills(gold, this.level);
    if (this.got >= this.needs) { this.rises(); }
    return this.receipts;
  }
  private enters(foe: Body): void {
    this.fight.enters({ ...foe, pace: foe.pace * HallTide.quickens(this.fight.tick) });
  }
  // The signature goes off if it is full, and is then empty.
  private signs({ signs, ...hand }: Hand): Hand {
    if (!signs || this.signature.part(this.level) < 1) { return hand; }
    this.signature.spends();
    this.signed = this.fight.tick;
    return { ...hand, signs };
  }
  // The stronger leave more, and whatever they had gathered.
  private leaves(foe: Body, at: Place): void {
    for (let n = HallRun.worth(foe) + this.sparks.had(foe); n > 0; n--) { this.sparks.leaves(at, n); }
  }
  private static worth({ kind, great }: Body): number { return this.left[kind ?? (great ? 'great' : 'rat')]; }
  private static readonly left = { rat: 1, great: 2, slinger: 2, ogre: 8 } as const;
  private say(what: Happening): void { this.receipts.push({ ...what, tick: this.fight.tick }); }
  // What brought whoever plays down: the last harm that was done to them, and whose it was.
  private ended(): { by: 'wound' | 'blow'; who?: string } {
    const { player: { fighter: { id, statuses } } } = this.fight;
    const last = this.receipts.findLast(r => r.kind === 'rules' && r.event.type === 'damage' && r.event.target === id);
    const who = last?.kind === 'rules' && last.event.type === 'damage' ? last.event.actor : undefined;
    return who === HallRules.wound ? { by: 'wound', who: statuses.find(s => s.id === who)?.by } : { by: 'blow', who };
  }
  // A level: the books' hit points for it, and three cards.
  private rises(): void {
    const { kit } = this;
    this.got -= this.needs;
    this.fight.level = ++this.level;
    this.self.rises();
    this.signature.rises(this.level);
    kit.signature.times = HallCast.missiles(this.level);
    kit.missile.many! += HallCast.missiles(this.level) - HallCast.missiles(this.level - 1);
    this.offers = HallCards.deal(kit, this.draws, this.level);
    this.sparks.calls(this.fight.player.at, this.sees);
    this.say({ kind: 'level', level: this.level, cards: this.offers });
  }
  private takes(which?: number): void {
    const card = which === undefined ? undefined : this.offers?.[which];
    if (!card) { return; }
    HallCards.takes(card, this.kit);
    this.taken.push(card);
    this.offers = undefined;
    this.say({ kind: 'takes', card });
  }
}
