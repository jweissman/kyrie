import { Content } from '../content';
import { BlowRecords, type BlowRecord } from '../blows/blow-record';
import { Conditions as ConditionSense } from '../ports/conditions';
import { CombatPresenter } from '../presentation/combat-presenter';
import { DefenseTelling } from '../presentation/defense-telling';
import { LineMoments } from '../presentation/line-moments';
import { Barks } from '../narrative/barks';
import type { BattleState, CombatEvent, Fighter } from '../model';
import { ItemCatalog } from '../item-catalog';
import { Summoning } from '../summoning';
import { ItemNames, SecondPerson } from 'kyr-lang';
import { Counted } from '../counted';
import { ToldApart } from './told-apart';
import { PoolsSeen } from './pools-seen';
import type { Stands } from '../rules/pools';

// One exchange: what was told, the dice behind it, the round it fell in, and who acted (if anyone did); told as one
// line of its actor's (the owner, 26 November, the combat experiment's legibility: "one line per actor, cause then
// effect"):
// cause, what the actor did and how it landed; effect, what came of it, a fighter it struck down said by "it" where it
// was just named; and apart, what anyone said of it (bark), never run into the blow. text is all of them, for a client
// that reads one line.
// struck: each fighter its blows hurt, by how much and how much was left them (OR-3052: a struck foe drawn struck, a
// heavy blow taken felt, by every client that draws one, from the engine's events and never from the words).
// turning: a turning point of the fight among its events (LineMoments.turning), or one struck down: what a fight told
// after it keeps of its exchanges (Narration), by its events, never its words (OR-5203).
// parted: where some of what came of it is an engine update (harm told apart from the blow, a level, a count gained),
// what the flow says of it (told) and the update's own sentences (logged), as they were made (OR-6306, OR-5203).
// blows: the record of each blow, harm and mending in it (BlowRecords, OR-10210), which its sentences of them, its
// struck and every sum of the fight are rendered from, never composed apart.
// stands: what stood before anyone's hit points once it had fallen (PoolsSeen), by fighter.
export interface Telling { text: string; detail: string; round: number; actor?: string; cause?: string; effect?: string;
  bark?: string; struck?: { id: string; amount: number; hp: number }[]; missed?: string[]; turning?: true;
  parted?: { told: string; logged: string }; blows?: BlowRecord[]; stands?: Record<string, Stands> }
type Of<T extends CombatEvent['type']> = Extract<CombatEvent, { type: T }>;
type Harm = Extract<CombatEvent, { type: 'damage' | 'heal' }>;
// A blow as the telling says it: its record (every number it says), and its attack (whose weapon, how it missed).
interface Blow { record: BlowRecord; attack: Of<'attack'> }
// A group's events and the records of what they did to bodies (BlowRecords), the harm records by their first event.
interface Group { events: CombatEvent[]; all: readonly CombatEvent[]; records: BlowRecord[];
  harmed: Map<CombatEvent, BlowRecord> }

// A fight as the company sees it: each exchange (someone acts, and what follows from it) told in a sentence or two,
// "Elen hits the boar with the spear, for 4. The boar is knocked flat." The dice stay with the exchange, for whoever
// looks closer, and nothing is said that a watcher could not see.
export class CombatTelling {
  static exchanges(events: CombatEvent[], state: BattleState, said?: ReadonlyMap<string, string>): Telling[] {
    return this.since(events, 0, state, said);
  }
  // The exchanges begun at or after one event, of the whole fight told: a client telling a fight turn by turn had told
  // each turn's events as a fight of their own, its barks begun afresh, and a companion said "Damn it" at each miss
  // (the owner's headless review, 14 November: never the same line twice in one fight).
  static since(events: CombatEvent[], from: number, state: BattleState, said?: ReadonlyMap<string, string>): Telling[] {
    const barks = this.barker(state, said), told = new CombatTelling(state, CombatTelling.unlasted(events));
    const records = BlowRecords.of(events), groups = this.groups(events);
    const pools = new PoolsSeen(events, state.combatants);
    return groups.map((g, n) => ({ g, end: groups[n + 1]?.at ?? events.length, bark: barks.of(g.events, n) }))
      .filter(({ g }) => g.at >= from)
      .map(({ g, end, bark }) => ({ ...this.tell(CombatTelling.recorded(CombatTelling.unheld(g.events), events,
        records.filter(r => r.at >= g.at && r.at < end)), g.round, told, bark), ...pools.before(end) }))
      .filter(t => t.text);
  }
  // A group with its records, each record's harm known by its first event (a blow's own, where no act tells it).
  private static recorded(events: CombatEvent[], all: readonly CombatEvent[], records: BlowRecord[]): Group {
    return { events, all, records,
      harmed: new Map(records.filter(r => r.harms.length).map(r => [all[r.harms[0]!]!, r])) };
  }
  // What fighters said in a fight, line by line, as its telling says them: for the campaign's record of what has been
  // told, so that a line said in one fight is not said again in the next (CL-37).
  static barks(events: CombatEvent[], state: BattleState): { id: string; kind: 'bark'; actor: string; text: string }[] {
    const barks = this.barker(state);
    return this.groups(events).flatMap((g, n) => {
      const line = barks.line(g.events, n);
      return line ? [{ ...line, kind: 'bark' as const }] : [];
    });
  }
  // What fighters say at the turning points, now and then (see Barks), and what they said in the fights before.
  private static barker(state: BattleState, said?: ReadonlyMap<string, string>): Barks {
    const fighters = [...state.combatants, ...state.departed ?? []];
    return new Barks(fighters, fighters.map(f => f.id).join(','), said,
      { ...state.barked ? { before: state.barked } : {}, bout: !!state.bout, ...state.you ? { you: state.you } : {} });
  }
  // Each exchange: an act, or a heavy blow gathered, and what follows from it, in the round it fell in.
  private static groups(events: CombatEvent[]): { round: number; at: number; events: CombatEvent[] }[] {
    const groups: { round: number; at: number; events: CombatEvent[] }[] = [];
    let round = 0;
    events.forEach((e, at) => {
      if (e.type === 'initiative') { round++; return; }
      if (e.type === 'action' || e.type === 'windup' || !groups.length) { groups.push({ round: Math.max(1, round), at, events: [e] }); }
      else { groups.at(-1)!.events.push(e); }
    });
    return groups;
  }
  // A save held against a condition is not told where the same blow then lays that condition on the same fighter by
  // another way (a venomous bite: its poison's own trigger held, its applied poison not): "shrugs off the poison. …
  // is poisoned" had been told a breath apart (Mission 20's sixth round, J 47).
  private static unheld(events: CombatEvent[]): CombatEvent[] {
    return events.filter((e, i) => e.type !== 'save' || !e.success || !e.against || !events.slice(i + 1)
      .some(f => f.type === 'status' && f.target === e.target && ConditionSense.resolve(f.detail) === e.against));
  }
  // What is rolled for, whose numbers say how a blow fell.
  private static readonly rolled = new Set<CombatEvent['type']>(['attack', 'damage', 'save', 'check']);
  // Several of one name in it are told apart in it (ToldApart): one swing's four bats had been one bat, struck four
  // times.
  private static tell(g: Group, round: number, all: CombatTelling, bark?: string): Telling {
    const apart = ToldApart.of(g.events, all.state), told = apart.names.length
      ? new CombatTelling(apart.state, all.unsaid) : all;
    const t = this.addressed(this.telling(g, round, told, bark)), names = apart.names, { cause, effect, parted } = t;
    if (told === all) { return t; }
    return { ...t, text: ToldApart.said(t.text, names), ...cause ? { cause: ToldApart.said(cause, names) } : {},
      ...parted ? { parted: { told: ToldApart.said(parted.told, names),
        logged: ToldApart.said(parted.logged, names) } } : {},
      ...effect ? { effect: ToldApart.said(effect, names, cause) } : {} };
  }
  // Told to the one who plays: "you" wherever they stand in it (BattleState.you).
  private static addressed(t: Telling): Telling {
    const said = SecondPerson.worded.bind(SecondPerson), { cause, effect, parted } = t;
    return { ...t, text: said(t.text), ...cause ? { cause: said(cause) } : {},
      ...effect ? { effect: said(effect) } : {},
      ...parted ? { parted: { told: said(parted.told), logged: said(parted.logged) } } : {} };
  }
  private static telling(g: Group, round: number, told: CombatTelling, bark?: string): Telling {
    const group = g.events, [first, ...rest] = group;
    // One stepping in front of another is told before the blow they stepped into, and the blow as it fell on them:
    // told after it as "steps in front of Carlin and takes it", a miss had read "bite misses Wenna. Wenna steps in
    // front of Carlin and takes it" (cold play 2, CL-11).
    const stepped = group.filter((e): e is Of<'intercept'> => e.type === 'intercept')
      .map(e => e.ward ? `${e.ward} protects ${told.name(e.actor)}.` : e.turned ? `${told.name(e.actor)} turns the spell back on ${told.name(e.target)}.`
        : `${told.name(e.actor)} steps in front of ${told.name(e.target)}.`);
    // Each blow of an act told with what it did: a routine of several (a ghoul's claws, claws and bite) had been
    // told by its first alone, and the harm of the others taken as told, so that a turn said "for 6" and cost 10, or
    // "miss" and cost 2 (cold play 3, CL-13).
    const acted = first?.type === 'action', blows = acted ? CombatTelling.blows(g) : [];
    const dealt = new Set<CombatEvent>(blows.flatMap(b => b.record.harms.map(k => g.all[k]!)));
    const cause = CombatTelling.joined([...stepped, ...acted ? told.act(first, rest, blows) : []]);
    // Its target, where it is another than the actor (one fleeing is no "it").
    const target = acted && first.command.target !== first.command.actor ? first.command.target : undefined;
    const after = acted ? told.after(rest, dealt, g.harmed) : told.after(group, new Set(), g.harmed);
    const effects = told.pronouned([...after.map(a => a.text), ...told.guards(group)], target, cause);
    const effect = CombatTelling.joined(effects);
    // What of it is an engine update, by the events its sentences were made from (logged), never by their words.
    const logged = CombatTelling.joined(effects.filter((_, i) => after[i]?.logged));
    return { text: CombatTelling.said(cause, effect, bark), ...logged ? { parted: { told: CombatTelling.said(cause,
      CombatTelling.joined(effects.filter((_, i) => !after[i]?.logged)), bark), logged } } : {},
      ...cause ? { cause } : {}, ...effect ? { effect } : {}, ...bark ? { bark } : {},
      // Each sentence begun as one ("The fourth bat misses Ralf", not "the fourth bat misses Ralf").
      // How it fell is the dice, not the blow again: the last blow of the rats' fight was told, then told again
      // with its rolls, its rat falling and the fight won (the owner, 11 November late).
      detail: group.filter(e => CombatTelling.rolled.has(e.type)).map(e => CombatPresenter.format(e, told.state))
        .filter(Boolean)
        .map(l => `${l.charAt(0).toUpperCase()}${l.slice(1)}`).join(' '),
      round, ...first?.type === 'action' ? { actor: first.command.actor } : {}, ...CombatTelling.struck(g.records),
      ...CombatTelling.missed(group), ...CombatTelling.turned(group) ? { turning: true as const } : {},
      ...g.records.length ? { blows: g.records } : {} };
  }
  // An exchange's sentences as one: two conditions that come to the same thing ("cannot act") are said once.
  private static said(cause: string, effect: string, bark?: string): string {
    return [...new Set([cause, effect, ...bark ? [bark] : []].filter(Boolean))].join(' ');
  }
  // Whom an exchange's attacks missed (an attack roll failed, evaded or turned), for a client's sound of it.
  private static missed(group: CombatEvent[]): Pick<Telling, 'missed'> {
    const missed = group.flatMap(e => e.type === 'attack' && (!e.success || e.evaded || e.concealed) ? [e.target] : []);
    return missed.length ? { missed: [...new Set(missed)] } : {};
  }
  // Each fighter an exchange's blows hurt, by how much in all and how much was left them.
  private static turned(group: CombatEvent[]): boolean {
    return group.some(e => LineMoments.turning(e) || (e.type === 'damage' && e.amount > 0 && e.hp === 0));
  }
  private static struck(records: readonly BlowRecord[]): Pick<Telling, 'struck'> {
    const by = new Map<string, { id: string; amount: number; hp: number }>();
    for (const r of records) {
      if (r.applied <= 0) { continue; }
      const was = by.get(r.whom);
      by.set(r.whom, { id: r.whom, amount: (was?.amount ?? 0) + r.applied, hp: r.after! });
    }
    return by.size ? { struck: [...by.values()] } : {};
  }
  // Sentences as one telling: each begun as a sentence, two that come to the same thing said once.
  private static joined(sentences: string[]): string {
    return [...new Set(sentences.filter(Boolean).map(s => s.charAt(0).toUpperCase() + s.slice(1)))].join(' ');
  }
  // What came of a blow, its target said by "it" where the blow has just named it (a creature of no calling, never one
  // who follows one, said by name): "Hamo hits the hungry dead of the ossuary with the battleaxe, for 10. It falls."
  private pronouned(effects: string[], target: string | undefined, cause: string): string[] {
    const f = target ? this.fighter(target) : undefined, name = target && this.name(target);
    // Not where the blow itself was said by "it" ("and it lands"): "It falls" would be the blow's.
    if (!f?.raceId || f.classId || !name || !cause.includes(name) || / it /.test(cause)
      || CombatTelling.many(name)) { return effects; }
    const said = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return effects.map(e => e.replace(new RegExp(`^${said}'s\\s`, 'i'), 'Its ')
      .replace(new RegExp(`^${said}(?=\\s)`, 'i'), 'It'));
  }
  // A name of many ("the rats"), never said by "it".
  private static many(name: string): boolean { return /s$/.test(name.split(/\s+(?:of|in|under|by)\s+/)[0]!); }
  // Bleeding is told once it has lasted, as it bleeds ("Bruni bleeds, for 1"), and not as the wound is dealt: a bite
  // in the round a fight ended in had been told "Bruni is bleeding", and the bleeding was gone with the fight before it
  // ever bled; nor is a second bite's held save told, of one bleeding already, as their not bleeding (the cold
  // playtest's "Bruni is bleeding… Bruni is not bleeding" in one round: the register's CMB-02).
  private static unlasted(events: CombatEvent[]): Set<CombatEvent> {
    const unsaid = new Set<CombatEvent>(), bleeding = new Set<string>();
    for (const e of events) {
      if (e.type === 'status' && CombatTelling.bleeds(e.detail)) { unsaid.add(e); bleeding.add(e.target); }
      else if (e.type === 'save' && e.success && bleeding.has(e.target) && CombatTelling.bleeds(e.against)) {
        unsaid.add(e);
      } else if ((e.type === 'expire' || e.type === 'remove') && CombatTelling.bleeds(e.detail)) {
        bleeding.delete(e.target);
      } else if (e.type === 'death') { bleeding.delete(e.actor); }
    }
    return new Set([...unsaid, ...CombatTelling.holding(events)]);
  }
  // A save held against a condition its fighter already has from an earlier blow is not told as shrugging it off: "Ralf
  // shrugs off the armor shred" had been told while Armor Shred stood on his card (round 9, P 78; R9-06).
  private static holding(events: CombatEvent[]): CombatEvent[] {
    const held = new Set<string>(), unsaid: CombatEvent[] = [];
    for (const e of events) {
      if (e.type === 'status') { held.add(CombatTelling.on(e.target, e.detail)); }
      else if (e.type === 'expire' || e.type === 'remove') { held.delete(CombatTelling.on(e.target, e.detail)); }
      else if (e.type === 'save' && e.success && e.against && held.has(CombatTelling.on(e.target, e.against))) {
        unsaid.push(e);
      }
    }
    return unsaid;
  }
  private static on(target: string, id: string): string { return `${target} ${ConditionSense.resolve(id)}`; }
  // A condition that is a wound bleeding: Orsino's bleed, which ends with the fight, and Kyr's, which outlasts it.
  private static bleeds(id?: string): boolean {
    return !!id && ConditionSense.of(id)?.saveKind === 'bleed';
  }
  private constructor(private readonly state: BattleState, private readonly unsaid: ReadonlySet<CombatEvent>) {}
  private fighter(id: string): Fighter | undefined {
    return [...this.state.combatants, ...(this.state.departed ?? []) as Fighter[]].find(f => f.id === id);
  }
  // A creature named in a sentence: "a reedbank boar" is "the reedbank boar" once it is in the fight; and the one who
  // plays, the mark that is said "you" (SecondPerson, worded in tell).
  private name(id: string): string {
    return SecondPerson.called((this.fighter(id)?.name ?? id).replace(/^an? /, 'the '), id === this.state.you);
  }
  private weapon(id: string): string {
    const w = this.fighter(id)?.equipment?.weapon;
    return w ? w.name.toLowerCase() : '';
  }
  // What someone did and how it landed: a blow struck, a shot, an ability used.
  private act(action: Of<'action'>, rest: CombatEvent[], blows: Blow[]): string[] {
    const c = action.command, actor = this.name(c.actor);
    if (action.source?.kind === 'trap') { return [`${action.source.name ?? 'A trap'} goes off.`]; }
    const kind = c.ability === 'ranged' ? 'ranged' : 'melee', more = blows.slice(1).map(b => this.blow(kind, b));
    if ((c.ability === 'melee' || c.ability === 'ranged') && blows.length) {
      return [this.blow(c.ability, blows[0]!), ...more];
    }
    const attack = blows[0]?.attack, record = blows[0]?.record;
    const carried = action.source?.kind === 'item' && ItemCatalog.carried(c.ability) ? action.source.name : undefined;
    const ability = carried ? ItemNames.called(carried)
      : Content.ability(c.ability)?.name ?? c.ability;
    if (c.ability === 'wait') { return [`${actor} waits.`]; }
    if (c.ability === 'demand') { return [`${actor} calls on them to throw down their arms.`]; }
    // A foe's call for another of its own (Summoning.calls), told as it is named: "The goblin chief calls for help."
    const called = Content.ability(c.ability);
    if (called && Summoning.calls(called)) { return [`${actor} calls${called.name.slice('call'.length).toLowerCase()}.`]; }
    const target = c.target && c.target !== c.actor ? ` on ${this.name(c.target)}` : '';
    // A blow that brings its target down is told with what it was dealt too, its falling said after (the owner, 18
    // November); a number is what the die gave it, not the little left to take (BP-02).
    // A heavy blow that met a guard (HeavyBlow.overreached), whether it would have landed or not.
    const turned = rest.some(e => e.type === 'status' && e.target === c.actor && e.detail === 'overreached');
    const landed = attack?.image ? CombatTelling.imaged(attack)
      : turned ? `, and ${CombatTelling.whose(this.name(c.target ?? ''), 'guard')} turns it`
      : record ? record.landed ? `, and it lands${this.weight(record)}` : ', and misses' : '';
    // What came to nothing says so: "Ithil uses Soot Cloud." was all a cloud of soot told, with nothing hidden for it
    // to show (the play-structure investigation's PT-23).
    const nothing = !attack && !rest.some(e => e.type !== 'initiative' && e.type !== 'end') ? ', to no effect' : '';
    return [`${actor} uses ${ability}${target}${landed}${nothing}.`, ...more];
  }
  // An attack that fell on one of its target's images (see Images): it puts the image out, or goes through nothing.
  private static imaged(attack: Of<'attack'>): string {
    return `, and it falls on an image${attack.success ? ', which vanishes' : ' and misses it'}`;
  }
  // What a blow that landed did, by its record alone: "for 6", "to no harm" where it was dealt nothing, else nothing;
  // and where a barrier stood before its target, that it took it, or what came past it ("for 3 past your guard").
  private weight(r: BlowRecord): string {
    const guard = r.kept?.barrier ? CombatTelling.whose(this.name(r.whom), 'guard') : undefined;
    if (guard) { return r.applied ? `, for ${r.told} past ${guard}` : `, and ${guard} takes it`; }
    return r.applied ? `, for ${r.told}` : r.harms.length ? ', to no harm' : '';
  }
  private blow(kind: string, { attack, record }: Blow): string {
    const actor = this.name(attack.actor), target = this.name(attack.target);
    if (attack.image) {
      return `${actor} ${kind === 'ranged' ? 'shoots at' : 'strikes at'} ${target}${CombatTelling.imaged(attack)}.`;
    }
    const held = this.fighter(attack.actor)?.equipment?.weapon;
    // The blow's own weapon: a ghoul's claws and its bite are one routine, told each by its own.
    const own = !attack.weapon || !held || attack.weapon === held.id;
    const weapon = own ? this.weapon(attack.actor) : (attack.weaponName ?? attack.weapon.replace(/_/g, ' ')).toLowerCase();
    const natural = own ? held?.natural : attack.natural ?? !attack.weaponName;
    const how = natural ? CombatTelling.whose(actor, weapon) : actor;
    // A creature's antlers or claws are many, and miss and catch as many ("Finn's antlers misses": the cold
    // evaluation; "the risen dead's claws catches Maren": play 8).
    const many = natural && /(?<!s)s$/.test(weapon);
    if (!record.landed) {
      if (attack.deflected) { return `${natural ? how : CombatTelling.whose(actor, weapon || 'blow')} is turned aside from ${target}.`; }
      if (attack.concealed) { return `${natural ? how : CombatTelling.whose(actor, weapon || 'blow')} goes wide of ${target}, hard to make out.`; }
      if (attack.evaded) { return `${target} slips aside from ${natural ? how : CombatTelling.whose(actor, weapon || 'blow')}.`; }
      return natural ? `${how} ${many ? 'miss' : 'misses'} ${target}.`
        : `${actor} ${kind === 'ranged' ? 'shoots at' : 'strikes at'} ${target} and misses.`;
    }
    const verb = natural ? many ? 'catch' : 'catches' : attack.critical ? 'lands a telling blow on' : kind === 'ranged'
      ? 'shoots' : 'hits';
    const with_ = natural || !weapon ? '' : ` with the ${weapon}`;
    // A blow that lands and does no harm says so, not "for 0", nor nothing: "Zombie 2's claws catch Wenna." had read
    // as a hit whose number was lost (cold play 3, CL-17; a 1 on the die, a tenth turned aside, floored to nothing).
    return `${how} ${verb} ${target}${with_}${this.weight(record)}.`;
  }
  // What a creature's defenses did in the exchange: silver passing a unicorn's guard, fire stopping a troll's mending.
  private guards(events: CombatEvent[]): string[] {
    return events.filter((e): e is Harm => e.type === 'damage' || e.type === 'heal')
      .flatMap(e => DefenseTelling.said(e, this.name(e.target)));
  }
  // What followed: harm and healing not already told, conditions taken or shaken off, who fell or got away; and
  // whether each is an engine update (logged).
  private after(events: CombatEvent[], dealt: ReadonlySet<CombatEvent>, harmed: ReadonlyMap<CombatEvent, BlowRecord>):
    { text: string; logged: boolean }[] {
    return events.filter(e => !dealt.has(e) && !this.unsaid.has(e) && e.type !== 'intercept')
      .flatMap(e => {
        const record = harmed.get(e), text = record ? this.harm(e as Harm, record) : this.consequence(e);
        return text ? [{ text, logged: CombatTelling.logged(e) }] : [];
      });
  }
  // Whether what came of an event is the log's and not the flow's (ScreenEconomy): harm told by its kind, apart from
  // the blow that dealt it ("Rat 2 takes 8 slashing damage.": the fight's page and log tell each blow; the flow tells
  // who struck and who fell, OR-6306), or a gain the log keeps (a level, a count: CombatPresenter.update). By the
  // event, as consequence says it, never by the sentence's words (OR-5203).
  private static logged(e: CombatEvent): boolean {
    return e.type === 'damage' ? !!e.amount && e.modifiers?.resistance !== 1 && !!e.damageType
      && !['bleed', 'physical', 'true'].includes(e.damageType) : CombatPresenter.update(e);
  }
  // Each attack of an act, by its record (BlowRecords: its own harm, and plain harm that came of it besides, one
  // number, OR-9894), with the attack that says whose weapon and how it missed.
  private static blows(g: Group): Blow[] {
    return g.records.flatMap(record => {
      const attack = g.all[record.at];
      return record.attack && attack?.type === 'attack' ? [{ record, attack }] : [];
    });
  }
  // Harm or mending that came of no attack, told by its record: who was hurt and by how much, who recovered how much.
  // Harm that came to nothing (a save halved it away) is not told as harm; a wound bleeding is told as one (it bled
  // at its own turn's end, after whatever it did: play 8).
  private harm(e: Harm, r: BlowRecord): string | undefined {
    const who = this.name(r.whom);
    if (e.type === 'heal') { return r.healed ? `${who} recovers ${r.healed}.` : undefined; }
    if (e.modifiers?.resistance === 1) { return `${who} is not harmed by it.`; }
    if (!r.applied) { return r.kept?.barrier ? `${CombatTelling.whose(who, 'guard')} takes it.` : undefined; }
    return r.kind === 'bleed' ? `${who} bleeds, for ${r.applied}.`
      : r.kind && r.kind !== 'physical' && r.kind !== 'true' ? `${who} takes ${r.told} ${r.kind} damage.`
        : `${who} is hurt, for ${r.told}.`;
  }
  private consequence(e: CombatEvent): string | undefined {
    switch (e.type) {
      // Harm and mending are each told by their record (harm), never here: a fold of one blow is the blow's.
      case 'damage': case 'heal': return undefined;
      case 'save': return this.saved(e);
      // A call to yield, heard (see Parley): what came of it, its dice in how it fell.
      case 'check': if (e.skill !== 'intimidation') { return CombatPresenter.format(e, this.state); }
        return e.success ? 'They waver, and throw down their arms.' : 'They are not ready to give in.';
      case 'status': return this.condition(e.target, e.detail);
      case 'death': return `${this.name(e.actor)} falls.`;
      case 'defend': return `${this.name(e.actor)} stands on guard.`;
      case 'flee': return e.success ? `${this.name(e.actor)} gets away.` : `${this.name(e.actor)} tries to get away, and cannot.`;
      case 'expire': return this.words(CombatPresenter.told(e.detail, 'ends'), this.name(e.target));
      // A state its holder's own act ends (the hidden, seen as they strike) is told as it ends: Hidden had gone with
      // the blow unsaid, and Backstab stood refused "only while hidden" with nothing to say why (OR-8045). One lifted
      // by another's cure is left to the cure's own telling.
      case 'remove': return e.actor === e.target
        ? this.words(CombatPresenter.told(e.detail, 'ends'), this.name(e.target)) : undefined;
      case 'end': case 'attack': case 'action': case 'initiative': return undefined;
      case 'resist': return CombatPresenter.format(e, this.state, false);
      default: return CombatPresenter.format(e, this.state);
    }
  }
  // A condition's own words, said of whoever it is on.
  private words(own: string | undefined, name: string): string | undefined {
    return own && SecondPerson.of(own.replaceAll("{target}'s", Counted.whose(name)), '{target}', name);
  }
  // A save that held: what it held against, when the blow would have left a condition ("shrugs off the bleeding").
  private saved(e: Of<'save'>): string | undefined {
    const who = this.name(e.target), what = e.against ? ConditionSense.name(e.against).toLowerCase() : '';
    // A band's heart, half of it down (Morale.shaken): who holds, and who loses it and runs.
    if (e.kind === 'morale') { return e.success ? `${who} holds firm.` : `${who} loses heart.`; }
    // "stunned", "bleeding", "frozen" are states one is or is not in; "armor shred" is a thing one takes or shrugs off.
    const state = /(ed|en|ing)$/.test(what.split(' ')[0] ?? '');
    // What cannot bleed does not; "cannot be bleeding" (a warded vessel, round 5) is said of no one.
    if (e.immune && e.against === 'bleed') { return `${who} does not bleed.`; }
    // What cannot take a wound's infection (the dead) is not said to: "The first zombie cannot be infected." had named
    // a rule after a blow (cold play 9, GR-17).
    if (e.immune && e.against === 'infected') { return undefined; }
    if (e.immune) {
      return !what ? `${who} is untouched by it.` : /ing$/.test(what) ? `${who} is proof against ${what}.`
        // Nor is what else it is proof against named as the rules name it: "It cannot suffer armor shred" (OR-12512).
        : state ? `${who} cannot be ${what}.` : `${who} is untouched by it.`;
    }
    if (!e.success) { return undefined; }
    // What a bleeding wound may come to is said of the wound ("the second of the risen dead is not infected", after
    // its own blow on someone else, read as the blow's: play 8; the register's CMB-02).
    if (e.against === 'infected') { return `${CombatTelling.whose(who, 'wound')} stays clean.`; }
    // Not "is not bleeding", which reads as news of how they are (the cold evaluation).
    if (e.against === 'bleed') { return `${who} does not bleed from it.`; }
    // In the condition's own words where it has them: "Wenna shrugs off the armor shred" had named a rule the player
    // was never told (cold play 4, CL-48); "Wenna's armour is cut, but holds." ("does not tear" beside a hit for 9
    // had read as no harm done: OR-9894).
    const held = e.against ? CombatPresenter.told(e.against, 'held') : undefined;
    if (held) { return this.words(held, who); }
    // A state held off is said of the blow that would have laid it, as the bleeding is: "The old buck rat is not
    // stunned." had read as news when nothing was told trying to stun it (cold play 5, CL-37).
    return !what ? `${who} turns the worst of it aside.` : state ? `${who} is not ${what} by it.` : `${who} shrugs off the ${what}.`;
  }
  // Whose a blow or a wound is: "Naivara's dagger", "the wolves' bite", and of one of a band, "the bite of the second
  // of the agile cave spiders" (it had been "the second of the agile cave spiders's bite": play 9).
  static whose(name: string, thing: string): string {
    if (/^the \w+ of /i.test(name)) { return `the ${thing} of ${name.charAt(0).toLowerCase()}${name.slice(1)}`; }
    return `${Counted.whose(name)} ${thing}`;
  }
  // What befalls someone, where the condition's name is a thing rather than a state ("armor shred", "prone").
  static readonly phrases: Record<string, string> = { prone: '{t} is knocked flat.', shred: "{t}'s armour is torn open.",
    poison: '{t} is poisoned.', silence: '{t} is struck dumb.', slow: '{t} slows.', haste: '{t} quickens.',
    rage: '{t} flies into a rage.', flight: '{t} lifts into the air.', focus: '{t} steadies.', thirst: '{t} is parched.',
    doom: 'Doom settles on {t}.', agony: '{t} doubles over in agony.', fear: '{t} is afraid.', dodge: '{t} is ready to dodge.',
    infected: "{t}'s wound festers." };
  // "The boar is bleeding", in the condition's own words when it has them.
  private condition(target: string, id: string): string {
    const own = this.words(CombatPresenter.told(id, 'begins'), this.name(target));
    if (own) { return own; }
    const phrase = CombatTelling.phrases[id];
    if (phrase) { return phrase.replace(/\{t\}'s (\w+)/, (_, w: string) => CombatTelling.whose(this.name(target), w)).replace('{t}', this.name(target)); }
    const name = ConditionSense.name(id).toLowerCase();
    // A state said as one ("is insane", "is blind"), not "is under insane" (the playtest of 7 November).
    return /(ed|ing|ane|ind|eaf|ick|ble|ous|ful|ent|ant|ive|al|ic|id|y)\b/.test(name.split(' ')[0]!)
      ? `${this.name(target)} is ${name}.`
      : `${this.name(target)} is under ${name}.`;
  }
}
