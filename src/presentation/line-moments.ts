import { CombatPresenter } from './combat-presenter';
import type { BattleState, CombatEvent } from '../model';
import { ToldWitness, type CampaignEvent } from '../record';
import { Conditions } from '../ports/conditions';
import { ObservationText, SecondPerson, World, type ObservationView } from 'kyr-lang';

// What a line of the telling is, said by the engine that wrote it, so that no client reads it back from its words
// (AR-05, MT-18's remainder: the page had read "seen through", "reaches level", a roll's sum and a panorama's bearings
// out of the sentences, each a regex over prose that a rewording would have silently broken).
// A roll made outside a fight, as it fell (CombatPresenter.check and .save): the face that came up, when the die was
// rolled; the least face that would have done it (2 to 20 for a roll; 1 when nothing was needed of luck, 21 when no
// luck could have done it); whether it was done; unrolled, sure when it could not fail.
export interface Throw {
  who: string; what: string; kind: 'check' | 'save'; die?: number; need: number; made: boolean; sure?: boolean;
}
// Something seen through, worth experience to who gained it ("Elen and Bran each gain 300 experience: the fever").
export interface Ended { who: string; gain: string; amount: string; what: string }
// A level gained, and the hit points it gave.
export interface Levelled { who: string; level: string; hp: string }
// One part of what is seen from up high (Mission 17's vantage points, see RegionSights): a sight round the compass,
// the knowing of it by its look, whose knowledge that was, the way to it, and over a march what lies beyond.
// Each as the view's generator said it (ObservationView, OR-5204), its words rendered as the company names things;
// whose knowledge it was, as the feedback said it (ActionFeedback.credit).
export type SightPart = { part: 'sight'; bearing: string; distance: string; place: string }
  | { part: 'known'; place: string } | { part: 'credit' } | { part: 'way'; way: string } | { part: 'beyond'; beyond: string };
// How far off a sight is, as a view says it.
export type Reach = 'near' | 'off' | 'far' | 'glass';
// concluded: a line that says how a fight ended, as the fight says it once (OR-5203): set from its end event, never
// read from its sentence ("The fight is won."). A band's yielding and a foe's flight are their own lines, not the end.
// fell: who fell, the line of their fall (a death event), and ours where they were of the company; down: those of the
// company down after a fight, the line
// that says so (ActionFeedback.downed): what says a fall twice is known by these, never by the words (OR-5203).
export interface Typed {
  // An authored line within this occurrence of an event. Two speakers may say the same thing.
  utterance?: string;
  // fled: a foe who got away, the line of its flight (a flee event), counted with others alike as falls are.
  ended?: Ended; levelled?: Levelled; roll?: Throw; sight?: SightPart; concluded?: true; fell?: string; ours?: true;
  fled?: string;
  // fates: what became of each of the company in a fight it ran from, as a sentence of its own (FightFates), said
  // though a fall it names was told.
  down?: string[]; fates?: string;
  // won: the end of a fight the company won, how many it was won over and whether unhurt (FightSummed.felled).
  won?: { over: number; unhurt?: true };
  // bout: of a command of several fights (OR-8700), which one an end's line ends or a gain's came of, its end's place
  // among the command's; given only where there are several, so that each fight's end is its own, never one fight's
  // said for all because their words are alike (OR-8701).
  bout?: number;
  // got: one thing got, who and the thing in its line's words (CombatPresenter.got): said already, not said again.
  got?: { who: string; what: string };
  // from: the kind of event the line was made from (a blow, a fall, the end); turning: a turning point of a fight, told
  // when its blows are not (a fall, the end, a flight made good, experience or a level, a foe beaten into yielding);
  // hit: whom its strike hit; hurt: who took its damage. A fight is condensed by these, never by its words (OR-5203).
  from?: CombatEvent['type']; turning?: true; hit?: string; hurt?: string;
  // ours whom its harm or healing was to, how much, and what they have left: what a fight told by its turning points
  // cost the company (FightSummed.cost).
  left?: { who: string; lost: number; hp: number };
  // retold: the line as the act's telling says it, from its event (CombatPresenter.retold): made, its words as made,
  // and to, as told; never rewritten from its words (OR-5203).
  retold?: { made: string; to: string };
  // undiced: the line as a fight condensed to its turning points says it, from its event (CombatPresenter.undiced):
  // made, its words as made with its dice, and to, without them; never cut out of its words (OR-5203).
  undiced?: { made: string; to: string };
  // update: an engine update, the log's and the Book's, never the flow's (ScreenEconomy): a level reached or a count
  // gained, experience among them (CombatPresenter.update), or a note said as it is noted (RuleWords.noting); set where
  // the line is made, never known by its words (OR-5203).
  update?: true;
  // parted: a line made of sentences of which some are an update (a fight's exchange told with the harm it did apart
  // from the blow: CombatTelling), as it was made: made, its words; told, what the flow says of it; logged, the
  // update's own sentences. Parted by these (ScreenEconomy.parted), never by its sentences read again (OR-6306).
  parted?: { made: string; told: string; logged: string };
  // names: the things its words name as its author wrote them (the act's own telling: ConsequencesRead.said), so that a
  // thing got that it names is said already, never matched in its words (OR-5203).
  names?: readonly string[];
  // used: of a condition begun by using up a thing (a torch lit: Items.consume), the thing, so that the act's own words
  // that name it tell its beginning already (OR-8400), never by the two lines' words compared (OR-5203).
  used?: string;
  // run: the one thing told that this line and those beside it are of (a fight fought through, a sight and whose
  // knowledge made it out, a place newly lit), told as one paragraph by every client (ToldLines.paragraphs).
  run?: string;
}
export class LineMoments {
  // Who fell, as a line says them: the company's first is the one who plays, said "you".
  static fell(after: { party: readonly { id: string; name: string }[] }, p: { id: string; name: string }): string {
    return p.id === after.party[0]?.id ? 'you' : p.name;
  }
  // Whether the next event is the same law felt again by the same one, in the same way, or one more thing they learn:
  // told with it in one line.
  static again(e: CombatEvent, next: CombatEvent | undefined): boolean {
    if (e.type === 'learn') { return next?.type === 'learn' && next.target === e.target; }
    if (!next || (e.type !== 'damage' && e.type !== 'heal') || next.type !== e.type) { return false; }
    return !!Conditions.exact(e.actor)?.law && next.actor === e.actor && next.target === e.target
      && next.damageType === e.damageType && !next.stoppedBy;
  }
  // Of several fights in one command, which one each end ends and each gain came of (Typed: bout), so that two alike in
  // what they gave are each told (OR-10309); none where there was one fight or none.
  static bouts(events: readonly CombatEvent[]): ReadonlyMap<CombatEvent, number> {
    const bouts = new Map<CombatEvent, number>();
    let ended = 0;
    for (const e of events) {
      if (e.type === 'end') { bouts.set(e, ended++); } else if (e.type === 'gain' && ended) { bouts.set(e, ended - 1); }
    }
    return ended > 1 ? bouts : new Map<CombatEvent, number>();
  }
  // How far off, in words.
  static readonly reaches: Record<Reach, string> = { near: 'not far off', off: 'some way off', far: 'a long way off',
    glass: 'far off, through the glass' };
  // What each event a thing's use brought about was brought about by: the thing an act used (its source: a torch lit),
  // for the events after it until the next act (Typed: used).
  static used(events: readonly CombatEvent[]): Map<CombatEvent, string> {
    const out = new Map<CombatEvent, string>();
    let thing: string | undefined;
    for (const e of events) {
      if (e.type === 'action') { thing = e.source?.kind === 'item' ? e.source.id : undefined; } else if (thing) { out.set(e, thing); }
    }
    return out;
  }
  // What a spell laid on someone for the act it was cast for, and that act outlasted: neither its coming nor its going
  // is told, the cast and the act being said (OR-12527: cast to read the old boards for an hour, "The old letters will
  // read plainly to you for a little while. The old letters are strange to you again."). One cast for itself is told.
  static passed({ action, combat }: Pick<CampaignEvent, 'action' | 'combat'>): ReadonlySet<CombatEvent> {
    const out = new Set<CombatEvent>();
    const cast = combat.findIndex(e => e.type === 'action' && !!e.command.ability);
    if (cast < 0 || ToldWitness.act(action) === 'act:field_spell' || combat.some(e => e.type === 'initiative')) { return out; }
    for (const [i, e] of combat.entries()) {
      const laid = e.type !== 'expire' ? undefined : combat.slice(cast, i).find(s => s.type === 'status'
        && s.target === e.target && s.detail === e.detail);
      if (laid) { out.add(laid).add(e); }
    }
    return out;
  }
  // What a line is said to be, alone (a line made with one carries it on: see Narration.tidied).
  static carried(l: Typed): Typed {
    return { ...l.roll ? { roll: l.roll } : {}, ...l.ended ? { ended: l.ended } : {},
      ...l.levelled ? { levelled: l.levelled } : {}, ...l.concluded ? { concluded: true as const } : {},
      ...l.sight ? { sight: l.sight } : {} };
  }
  // A part of a view from up high as its observation says it, what it names as the company names it (label: through
  // the knowledge door, CompanySenses.label).
  static viewed(v: ObservationView, label: (id: string) => string): SightPart {
    const said = this.said.bind(this, label);
    return v.part === 'sight' ? { part: 'sight', bearing: v.bearing.replace('_', '-'),
      distance: this.reaches[v.reach as Reach] ?? v.reach, place: said(v.seen) }
      : v.part === 'known' ? { part: 'known', place: said(v.name) } : v.part === 'way' ? { part: 'way', way: said(v.way) }
        : { part: 'beyond', beyond: said(v.beyond) };
  }
  private static said(label: (id: string) => string, text: string): string {
    return ObservationText.map(text, World.format.bind(World), label);
  }
  // What a check, a save or a gain is as its line tells it (CombatPresenter.format), from the event itself: a roll
  // (who made it, by name as the line says them; what, as the page says it; the face; the least face that would have
  // done it), a level gained and what it gave, or experience for something seen through. Set on the line as it is
  // made (ActionFeedback.immediate), never read back from its words, nor joined to it by them (OR-5201, OR-5203).
  static moment(e: CombatEvent, state: BattleState): Typed {
    const to = CombatPresenter.retold(e, state), bare = CombatPresenter.undiced(e, state);
    const made = to === undefined && bare === undefined ? undefined : CombatPresenter.format(e, state);
    return { ...this.made(e, state), ...this.fought(e, state),
      ...CombatPresenter.update(e) ? { update: true as const } : {}, ...to !== undefined && made !== to
      ? { retold: { made: made!, to } } : {}, ...bare !== undefined ? { undiced: { made: made!, to: bare } } : {} };
  }
  // What the line is to a fight's telling, by its event: see Typed.
  private static fought(e: CombatEvent, state: BattleState): Typed {
    return { from: e.type, ...this.turning(e) ? { turning: true as const } : {},
      ...e.type === 'attack' && e.success ? { hit: this.called(state, e.target) } : {},
      ...e.type === 'damage' ? { hurt: this.called(state, e.target) } : {}, ...this.left(e, state) };
  }
  private static left(e: CombatEvent, state: BattleState): Typed {
    if (e.type !== 'damage' && e.type !== 'heal') { return {}; }
    const ours = state.combatants.find(f => f.id === e.target && f.team === 'fighters' && !f.summoner);
    return ours ? { left: { who: this.called(state, e.target), lost: e.type === 'damage' ? e.amount : -e.amount,
      hp: e.hp } } : {};
  }
  // A turning point of a fight: a fall, the end, a flight made good, experience or a level, a foe beaten into yielding.
  static turning(e: CombatEvent): boolean {
    return e.type === 'death' || e.type === 'end' || (e.type === 'flee' && e.success)
      || (e.type === 'gain' && (e.detail === 'experience' || /^(experience: |level )/.test(e.detail)))
      || (e.type === 'revive' && e.detail === 'yields');
  }
  private static called(state: BattleState, id: string): string {
    return SecondPerson.who(CombatPresenter.called(state, id));
  }
  private static made(e: CombatEvent, state: BattleState): Typed {
    const roll = this.thrown(e, state);
    if (e.type === 'death') {
      const ours = state.combatants.find(f => f.id === e.actor)?.team === 'fighters';
      return { fell: this.called(state, e.actor), ...ours ? { ours: true as const } : {} };
    }
    if (e.type === 'flee' && e.success && state.combatants.find(f => f.id === e.actor)?.team === 'goblins') {
      return { fled: this.called(state, e.actor) };
    }
    if (e.type === 'gain') {
      const got = CombatPresenter.got(e, this.called(state, e.target));
      if (got) { return { got, ...this.gained(e, state) }; }
    }
    return roll ? { roll } : this.concluded(e) ? { concluded: true, ...this.won(e) } : this.gained(e, state);
  }
  private static won(e: CombatEvent): Typed {
    return e.type === 'end' && e.outcome === 'fighters' && e.beaten
      ? { won: { over: e.beaten.length, ...e.unhurt ? { unhurt: true as const } : {} } } : {};
  }
  // How a fight ended, the fight's own word on it: won, lost (or yielded by the company), even, or the company clear of
  // it; not the foes yielding, nor one of them fleeing, which are told as what they do (CombatPresenter.format).
  static concluded(e: CombatEvent): boolean {
    return e.type === 'end' && !(e.outcome === 'fighters' && e.reason === 'yielded')
      && !(e.outcome === 'escaped' && e.fled?.team === 'goblins');
  }
  // A level gained (CombatPresenter.gained: "Hild reaches level 3 (+6 HP)."), or experience for something seen through
  // ("Hild gains 300 experience: the fever, seen through.", Progression: its `seen`).
  private static gained(e: CombatEvent, state: BattleState): Typed {
    if (e.type !== 'gain' || e.amount === undefined) { return {}; }
    const who = this.called(state, e.target);
    if (!who) { return {}; }
    if (e.detail.startsWith('level ')) { return { levelled: { who, level: e.detail.slice(6), hp: String(e.amount) } }; }
    return e.seen && e.detail === `experience: ${e.seen}, seen through`
      ? { ended: { who, gain: who === 'you' ? 'gain' : 'gains', amount: String(e.amount), what: e.seen } } : {};
  }
  static thrown(e: CombatEvent, state: BattleState): Throw | undefined {
    if (e.type !== 'check' && e.type !== 'save') { return undefined; }
    const who = this.called(state, e.type === 'check' ? e.actor : e.target);
    if (e.type === 'check') {
      if (!e.actor) { return undefined; }
      const what = this.named(e.skill);
      if (e.unrolled) {
        const sure = e.success || !!e.proof;
        return { who, what, kind: 'check', need: sure ? 1 : 21, made: sure, sure };
      }
      return e.die === undefined ? undefined : { who, what, kind: 'check', die: e.die, need: this.need(e), made: e.success };
    }
    // A foe's death save is never told (CombatPresenter.format).
    const foe = state.combatants.find(f => f.id === e.target)?.team === 'goblins';
    if (!who || e.immune || e.die === undefined || (e.kind === 'death' && foe)) {
      return undefined;
    }
    return { who, what: this.named(e.kind ?? e.stat ?? ''), kind: 'save', die: e.die, need: this.need(e),
      made: e.success };
  }
  // The least face that would have done it: what was needed less all that was added to the die, on its twenty faces.
  private static need(e: { difficulty: number; rolled: number; die?: number }): number {
    return Math.min(20, Math.max(2, e.difficulty - (e.rolled - e.die!)));
  }
  // A skill as the page says it ("sleight_of_hand" is "sleight of hand").
  private static named(skill: string): string { return skill.replace(/_/g, ' ').trim(); }
}
