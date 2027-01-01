import { SpellTurning } from '../spell-wards';
import { SpellModes } from '../rules/spell-modes';
import { Metamagic } from '../rules/metamagic';
import { SpellTargets } from '../rules/spell-targets';
import { RuleConstants } from '../ports/rule-constants';
import { Spellcasting } from '../rules/spellcasting';
import { MechanicsText } from '../presentation/mechanics-text'; import { ConditionMarks } from '../presentation/condition-marks';
import { Narration, type Tidied } from '../presentation/narration';
import { LineMoments } from '../presentation/line-moments';
import { Effects } from '../effects';
import { Content } from '../content';
import { Conditions as ConditionSense } from '../ports/conditions';
import type { Battle } from '../battle';
import { Fighting } from '../rules/fighting';
import { AbilityUse } from '../ability-use';
import { HarmAhead } from '../harm-ahead';
import { Reckoned } from '../reckoned'; import { Summoning } from '../summoning';
import { Volley } from '../rules/volley';
import { HitDicePool } from '../rules/hit-dice-pool'; import { GreatFoe } from '../rules/great-foe';
import { Touch } from '../rules/touch';
import { Targeting } from '../rules/targeting';
import { Images } from '../rules/images';
import { Pools, type Stands } from '../rules/pools';
import type { BattleState, CombatEvent, Fighter } from '../model';
import { type ArenaAbility, ItemNames, SecondPerson } from 'kyr-lang';
import { CombatChoices } from './combat-choices'; import { FightAnswers } from './fight-answers'; import { FightIdle } from './fight-idle';
import { Unusable } from './unusable';
import { CombatPresenter } from '../presentation/combat-presenter';
import { CombatTelling } from './combat-telling';
import { Tactics } from '../tactics';
import { Positions } from '../rules/positions';
import { DangerSense } from '../presentation/danger-sense'; import { FightStakes } from '../presentation/fight-stakes';
import { Figures } from '../figures'; import { FoeLore } from './foe-lore';
import { KindDefenses } from '../kind-defenses';
import { RoundsTold } from './rounds-told';
import { ItemCatalog } from '../item-catalog';
import type { CombatantRow, CombatScreen } from '../presentation/screen-types';
import { PresentationResources, type Face } from '../ports/presentation-resources';
import { FightChange } from '../fight-change'; import { Hurt } from '../presentation/hurt';
import { FightRecord } from './fight-record';
import { FightThreshold } from '../presentation/fight-threshold'; import { SparedReading } from '../presentation/spared-reading'; import { FightFates } from '../presentation/fight-fates';

// Encounter projection for the game screen. Abilities and targets come from Battle.legalCommands only. Who is in the
// fight is called as the company knows them (called, from BandNames): "the agile bone hound", as the place and the
// account afterwards call it, never "the second of the agile bone hounds"; told apart ("Agile bone hound 2") where one
// is picked out, on a card, as a target, in what a foe means to do and in the round's order (CombatModel.told), and
// never in the telling. The company's own are shown by their portraits, and a foe who is someone by
// their own likeness (faces, by id: CompanyPortraits, Portraits.foes), where they have one; a creature by its kind's
// painting.
interface FightViewOptions { said?: ReadonlyMap<string, string>; quick?: boolean; moving?: boolean }
export class CombatModel {
  // said: the words each of the company is spoken of in (he, she, they), where the world says them (see Barks).
  // quick: the standing as it is known now (DangerSense.known), never played out here; the host's, which reckons it
  // after the frame has gone (OR-1351).
  static build(battle: Battle, called?: ReadonlyMap<string, string>, faces?: ReadonlyMap<string, Face>,
    { said, quick = false, moving = false }: FightViewOptions = {}): CombatScreen {
    const standing = battle.opening || battle.state.outcome ? undefined
      : quick ? DangerSense.known(battle).reckoning : DangerSense.of(battle);
    const moment = battle.opening && !battle.state.outcome
      ? quick && battle.activeTime ? DangerSense.known(battle).reckoning : DangerSense.of(battle) : undefined;
    const state = this.called(battle.state, called), actor = state.combatants.find(f => f.id === state.actor);
    const ours = !!actor && battle.playerControls(actor.id);
    const choices = ours && !state.outcome ? CombatChoices.offered(battle) : [];
    const told = this.told(battle, state), yielded = this.yielded(battle), great = GreatFoe.among(battle);
    const rows = state.combatants.map(f => [f.team, this.row(battle.catalog, f, state, { told, great: great.has(f.id),
      face: this.face(battle, f, faces), yielded: yielded.has(f.id), double: battle.doubles?.has(f.id) })] as const);
    const side = Map.groupBy(rows, ([team]) => team === 'fighters'), foes = (side.get(false) ?? []).map(([, row]) => row);
    const known = actor && new Reckoned(actor);
    const answers = new Map(choices.map(c => [c.ability.id, FightAnswers.of(state, actor!, c.ability)]));
    const screen: CombatScreen = {
      turn: state.turn, actor: state.actor, actorName: actor?.name ?? '', ours, outcome: state.outcome,
      ...state.you ? { you: state.you } : {}, ...state.outcome ? {} : { whose: battle.company && !battle.company.direct
        ? 'Give the company its orders' : this.whose(state, actor?.name ?? '', ours) },
      ...battle.company ? { company: { direct: battle.company.direct, order: battle.company.order } } : {},
      ...foes.length && foes.every(f => f.face) ? { stage: 'portraits' as const } : {}, layout: 'field' as const,
      foes, allies: (side.get(true) ?? []).map(([, row]) => row),
      abilities: choices.map(c => ({ id: c.ability.id, name: this.named(c.ability, actor),
        ...this.words(c.ability, actor), cost: c.ability.cost ?? 0,
        cooldown: c.ability.cooldown ?? 0, scope: c.scope,
        ...this.gist(c.ability, actor),
        ...FightAnswers.said(answers.get(c.ability.id)!), ...Figures.row(state, actor!, c),
        rank: Math.max(...c.commands.map(command => Tactics.score(state, command))), ...FightIdle.row(state, c),
        ...(c.ability.spell ? { spell: { level: Metamagic.slot(c.ability),
          ready: actor ? Spellcasting.casts(actor, c.ability) : 0 } } : {}),
        targets: c.requiresTarget ? c.commands.map(cmd => ({
          ...this.target(c.ability, known!, cmd.target!, { state, told }),
          ...FightAnswers.broken(answers.get(c.ability.id)!, cmd.target!, c.why) })) : [],
        ...c.ability.effects.some(e => e.kind === 'flee') ? { odds: battle.flight() } : {},
        ...c.ability.id === 'demand' && actor ? { odds: battle.parley() } : {},
        ...actor?.stock?.[c.ability.id] ? { carried: actor.stock[c.ability.id]!.length } : {} })),
      ...ours && !state.outcome && (!battle.company || battle.company.direct) ? this.unavailable(battle, actor!) : {},
      ...moment ? { moment: battle.opening, reckoned: moment.text } : {},
      ...SparedReading.shown(moment ?? standing),
      ...standing ? { standing } : {},
      ...this.grind(battle, ours, standing?.danger),
      ...this.lore(battle),
      // Who is still to act this round: not those who have fallen since it began (play 8's "then the second of the
      // risen dead", down).
      order: (state.order ?? []).filter((id, i) => !i || state.combatants.some(f => f.id === id && f.hp > 0))
        .map(id => id === state.you ? 'You' : told.get(id) ?? id),
      laws: [...new Set(state.combatants.flatMap(f => f.statuses.map(s => s.id)).filter(id => ConditionSense.law(id)))]
        .map(id => ({ name: ConditionSense.name(id), text: ConditionSense.exact(id)!.description }))
        .concat(this.areas(state)),
      log: battle.events.map(e => this.line(e, state)).filter(line => !!line).slice(-40),
      round: RoundsTold.reached(battle), head: RoundsTold.head(RoundsTold.reached(battle)),
      exchanges: this.exchanged(battle, called, said),
      ...state.outcome ? { cost: this.cost(battle.events, state),
        ...battle.rehearsed ? { rehearsed: true as const } : {} } : {},
    };
    return this.engaged(battle, state, screen, { moving, told });
  }
  private static engaged(battle: Battle, state: BattleState, screen: CombatScreen,
    { moving, told }: { moving: boolean; told: ReadonlyMap<string, string> }): CombatScreen {
    if (state.clock && !state.outcome) {
      screen.time = { ...this.tempo(battle, state, screen, told), ...moving ? { running: true } : {} }; return screen;
    }
    const threshold = FightThreshold.of(screen, state);
    return threshold ? { ...screen, threshold } : screen;
  }
  // A feat sets a minimum slot. Say the actual price when only a higher one remains.
  private static words(a: ArenaAbility, actor?: Fighter) {
    const index = actor && (Metamagic.form(a.id) || SpellModes.price(a.id))
      ? Spellcasting.slotFor(actor, a) : undefined;
    const told = index === undefined ? undefined : { slot: index + 1 };
    const price = told ? MechanicsText.slot(told.slot) : MechanicsText.price(a), xp = SpellModes.price(a.id);
    return { text: MechanicsText.full(a, actor && Effects.context(actor), told), price: xp ? price + ' + ' + xp + ' XP' : price };
  }
  private static areas(state: BattleState) {
    const rows = new Map<string, number[]>();
    for (const { name, zone, remaining } of state.areas ?? []) {
      const where = zone === 'press' ? 'the press' : zone === 'fighters' ? 'your rear' : 'their rear';
      const key = name + ' in ' + where;
      rows.set(key, [...rows.get(key) ?? [], remaining]);
    }
    return Array.from(rows, ([name, turns]) => ({ name,
      text: turns.map(n => n === 1 ? 'Last round' : n + ' rounds left').join(', ') + '.' }));
  }
  private static tempo(battle: Battle, state: BattleState, screen: CombatScreen,
    told: ReadonlyMap<string, string>): NonNullable<CombatScreen['time']> {
    const move = battle.chosen(battle.company?.standing ?? 'strike'), ability = battle.repertoire.find(a => a.id === move.ability);
    const target = state.combatants.find(f => f.id === move.target);
    const threat = (state.order ?? []).map(id => screen.foes.find(f => f.id === id && f.intent)).find(f => f);
    const name = ability ? this.named(ability, state.combatants.find(f => f.id === state.actor)) : move.ability;
    return { beat: state.clock!.tick, full: state.clock!.full, move: name,
      ...target && target.id !== state.actor ? { mark: target.id === state.you ? 'you' : told.get(target.id) ?? target.name } : {},
      ...threat ? { threat: threat.id } : {} };
  }
  // The face of whoever is in it: their own; of one of the company's doubles, whose double they are, turned about as a
  // glass shows them (in "the one where I know exactly what their faces should be" they had been empty boxes:
  // returner-v3-3, P167; OR-12265); a creature's, its kind's; else a stranger's.
  private static face({ catalog, doubles }: Battle, f: Fighter, faces?: ReadonlyMap<string, Face>): Face | undefined {
    const own = faces?.get(f.id), whose = faces?.get(doubles?.get(f.id) ?? '');
    return own ?? (whose ? { ...whose, mirrored: true }
      : PresentationResources.creaturePortraits().face(catalog, f.raceId, f.variations) ?? this.stranger(f, faces));
  }
  // The face of one of a people who came at a foe's call (Summoning.calls), whom the world holds nowhere: of their
  // people and calling, as the company's own are, and nobody's here already; none where nobody here has one.
  private static stranger(f: Fighter, faces?: ReadonlyMap<string, Face>): Face | undefined {
    return !f.summoner || !f.classId || !faces?.size ? undefined : PresentationResources.companyPortraits()
      .stranger({ id: f.id, raceId: f.raceId, classId: f.classId }, new Set([...faces.values()].map(face => face.id)));
  }
  // The fight's telling as shown, kept (FightRecord): a fight met after another in the same command goes on from that
  // one's telling whole, its last blows among it, its rounds counted on (RoundsTold.before, OR-10210), so that what
  // was shown only grows, across the command's fights, for every client.
  private static exchanged(battle: Battle, called?: ReadonlyMap<string, string>, said?: ReadonlyMap<string, string>):
    CombatScreen['exchanges'] {
    const earlier = battle.previous ? this.exchanged(battle.previous.battle, called, said) : [];
    const state = this.called(battle.state, called), before = RoundsTold.before(battle);
    // Coin and experience a blow of a rehearsal would have won are not told: nobody has them after it (DR-482, DR-507).
    const events = !battle.rehearsed ? battle.events
      : battle.events.filter(e => e.type !== 'gain' || !['gold', 'experience'].includes(e.detail));
    const own = CombatTelling.exchanges(events, state, said).map(t => ({ ...t, round: t.round + before,
      ...t.struck ? { struck: this.struck(t.struck, state) } : {} }));
    return FightRecord.kept(battle, [...earlier, ...RoundsTold.onset(battle), ...own].map((t, n) => ({ ...t, n })));
  }
  // What the fight cost each of the company, from its record (FightChange), never a client's memory of how they stood.
  static cost(events: readonly CombatEvent[], state: BattleState): string[] {
    const ours = state.combatants.filter(f => f.team === 'fighters'), changed = FightChange.of(events, ours);
    return ours.map(f => Hurt.cost(changed.get(f.id)!, f.id === state.you ? { ...f, name: 'You' } : f));
  }
  // Who an exchange hurt, and whether heavily: a quarter of their health or more at a blow, or felled (OR-3052); and
  // whether it felled them.
  private static struck(struck: { id: string; amount: number; hp: number }[], state: BattleState):
    { id: string; amount: number; heavy?: boolean; felled?: boolean }[] {
    return struck.map(s => {
      const most = state.combatants.find(f => f.id === s.id)?.maxHp ?? 0;
      return { id: s.id, amount: s.amount, ...s.hp <= 0 || (most > 0 && s.amount * 4 >= most) ? { heavy: true } : {},
        ...s.hp <= 0 ? { felled: true } : {} };
    });
  }
  // A fight the company's blows barely bite, said in its own turn (see FightTurn).
  private static grind(battle: Battle, ours: boolean, danger?: string): Pick<CombatScreen, 'grind'> {
    const grind = ours && !battle.state.outcome ? Tactics.turned(battle.events, battle.state.combatants, danger)
      : undefined;
    return grind ? { grind } : {};
  }
  // In the fight's first round, what the company's skills tell of the kinds it faces (OR-1432: FoeLore).
  private static lore(battle: Battle): Pick<CombatScreen, 'known'> {
    if (battle.state.outcome || battle.events.filter(e => e.type === 'initiative').length > 1) { return {}; }
    const known = FoeLore.told(battle.catalog, DangerSense.fighters(battle).ours,
      battle.state.combatants.filter(f => f.team !== 'fighters' && f.hp > 0));
    return known.length ? { known } : {};
  }
  // What the one acting knows and cannot use now, by its name, and why (see Unusable).
  private static unavailable(battle: Battle, actor: Fighter): Pick<CombatScreen, 'unavailable'> {
    const by = new Map(battle.repertoire.map(a => [a.id, a]));
    const out = Unusable.of(battle, actor).map(u => ({ id: u.id, name: this.named(by.get(u.id)!, actor), why: u.why,
      ...by.get(u.id)?.spell ? { spell: true as const } : {},
      ...actor.stock?.[u.id] ? { carried: true as const } : {} }));
    return out.length ? { unavailable: out } : {};
  }
  // What a technique does besides a blow, for its card; a spell is told by its own preview, and running by its odds.
  private static gist(ability: ArenaAbility, actor?: Fighter): { gist?: string } {
    if (ability.spell || ability.effects.some(e => e.kind === 'flee')) { return {}; }
    const gist = MechanicsText.gist(ability, actor && Effects.context(actor));
    return gist ? { gist } : {};
  }
  // Each of those called alike told apart, "Beetle 1", "Beetle 2", and one called as no other is, as called: by
  // everyone who came to the fight, in the order they stood in as it began, so that each keeps one name through it,
  // whoever falls, runs or is called to it (OR-11490).
  static told(battle: Battle, { combatants, departed = [] }: BattleState): Map<string, string> {
    const alike = new Map<string, string[]>(), stood = new Map([...battle.upright].map((id, i) => [id, i]));
    const fighters = [...combatants, ...departed]
      .sort((a, b) => (stood.get(a.id) ?? stood.size) - (stood.get(b.id) ?? stood.size));
    for (const f of fighters) { alike.set(f.name.toLowerCase(), [...alike.get(f.name.toLowerCase()) ?? [], f.id]); }
    return new Map(fighters.map(f => {
      const ids = alike.get(f.name.toLowerCase())!, bare = f.name.replace(/^(the|a|an|one of the) /i, '');
      return [f.id, ids.length > 1 ? `${bare.charAt(0).toUpperCase()}${bare.slice(1)} ${ids.indexOf(f.id) + 1}` : f.name];
    }));
  }
  private static called(state: BattleState, called?: ReadonlyMap<string, string>): BattleState {
    if (!called) { return state; }
    return { ...state, combatants: state.combatants.map(f => ({ ...f, name: called.get(f.id) ?? f.name })),
      ...state.departed ? { departed: state.departed.map(f => ({ ...f, name: called.get(f.id) ?? f.name })) } : {} };
  }
  // A fight that has ended, as its page holds it until the player goes on: how each side stands, and what the
  // command told after each of its fights ended, before another began (the end, and the experience gained).
  static ended(battle: Battle, told: CombatEvent[], { called, faces, said }: { called?: ReadonlyMap<string, string>;
    faces?: ReadonlyMap<string, Face>; said?: ReadonlyMap<string, string> } = {}): CombatScreen {
    const fights: Tidied[][] = [], state = this.called(battle.state, called);
    let over = false;
    for (const e of this.summed(told)) {
      if (e.type === 'end') { fights.push([]); }
      over = e.type === 'end' || (over && e.type !== 'initiative');
      const line = over && e.type !== 'action' ? CombatPresenter.format(e, state) : '';
      // Each with what it gained, so that several who each gain the same are said once (Narration.gain).
      if (line) { fights.at(-1)!.push({ text: line, ...LineMoments.moment(e, state), ...Narration.gain(e, state) }); }
    }
    // Each fight's told apart: two in one command had been told by the first's end alone, and their gains joined as one
    // ("Tam, Wenna Hale, Tam and Wenna Hale each gain 165 experience", OR-10309).
    const fates = FightFates.left(told, FightFates.of(state)).told;
    const after = [...fights.flatMap(lines => [...new Set(Narration.tidy(lines))]), ...fates ? [fates] : []];
    const built = this.build(battle, called, faces, { said });
    // What it cost is what the command's fights cost (told: each fight's record, the one fought last among them), as
    // it ends (impatient-presser-v3-3, P100-P106: Wenna's second wind against the slump, 7 to 13, said "unhurt" at the
    // end of the blasting charge's fight that followed it; OR-10301).
    const { cost, ...rest } = built, ended = told.findLast(e => e.type === 'end');
    // Won "without a wound", it cost nothing, and is not said over again a name at a time (OR-13462).
    const spent = cost && !(ended?.type === 'end' && ended.unhurt && !FightChange.wounded(told, battle.view.combatants
      .filter(f => f.team === 'fighters').map(f => f.id)));
    return { ...rest, after, ...spent ? { cost: this.cost(told, battle.state) } : {} };
  }
  // One fight's experience told once, though it is paid in two parts, for those who fell and for those who yielded
  // (Overcome.award): "each gain 22 experience" and "each gain 165 experience" had stood one under the other with no
  // word of why, over a page that said 187 (impatient-presser-v3-4, P15; OR-10883).
  private static summed(told: CombatEvent[]): CombatEvent[] {
    const out: CombatEvent[] = [];
    for (const e of told) {
      const last = out.findLastIndex(x => x.type === 'end');
      const i = e.type === 'gain' && e.detail === 'experience' && last >= 0 ? out.findIndex((x, n) => n > last
        && x.type === 'gain' && x.detail === 'experience' && x.target === e.target) : -1;
      const was = out[i];
      if (was?.type !== 'gain' || e.type !== 'gain') { out.push(e); continue; }
      out[i] = { ...was, amount: (was.amount ?? 0) + (e.amount ?? 0) };
    }
    return out;
  }
  // Who was beaten in a bout and yielded (Morale.yielded): left a little life, beaten all the same, and said so on
  // their card rather than as hurt (the owner's playtest, 13 December: "the 'defeated' enemy still shows positive hp",
  // OR-8422).
  private static yielded(battle: Battle): Set<string> {
    return new Set(battle.record.flatMap(e => e.type === 'revive' && e.detail === 'yields' ? [e.target] : []));
  }
  private static row(catalog: ItemCatalog, f: BattleState['combatants'][number], state: BattleState,
    { face, told, yielded, double, great }: { face?: Face | undefined; told: ReadonlyMap<string, string>;
      yielded?: boolean; double?: boolean | undefined; great?: boolean }): CombatantRow {
    const apart = told.get(f.id), meter = state.clock?.fighters.find(m => m.id === f.id);
    return { id: f.id, name: f.name, ...apart && apart !== f.name ? { told: apart } : {},
      ...meter ? { readiness: { points: meter.points, full: state.clock!.full, role: meter.role } } : {},
      line: double ? '' : this.what(catalog, f), hp: f.hp, maxHp: f.maxHp,
      mana: f.mana, maxMana: f.maxMana, ...(f.maxSlots ? { slots: [...f.slots ?? []], maxSlots: [...f.maxSlots] } : {}),
      // Nothing of the fallen: what they were under is over.
      statuses: f.hp > 0 ? ConditionMarks.of(f.statuses, Effects.context(f)) : [],
      ...this.stands(f), acting: f.id === state.actor,
      down: f.hp === 0, ...yielded ? { yielded: true as const } : {}, ...great ? { great } : {},
      ...face ? { face } : {}, ...f.team === 'fighters' ? {} : this.reading(f, state, told), ...double ? {} : FoeLore.figure(f) };
  }
  // What they are, in a line: their people and their calling ("human warrior"), and of the company's their level, which
  // is not known of a foe; nothing where their name has said it ("the banshee", "Pernel's double").
  private static what(catalog: ItemCatalog, f: Fighter): string {
    const race = (Content.race(catalog, f.raceId)?.name ?? f.raceId).toLowerCase();
    const kit = f.classId && Content.classes[f.classId as keyof typeof Content.classes];
    const klass = f.classId && (kit ? kit.name : f.classId).toLowerCase();
    if (!klass) { return f.name.toLowerCase().includes(race) ? '' : race; }
    return [...f.team === 'fighters' ? [`level ${f.level}`] : [], race, klass].join(' ');
  }
  // What stands before anyone's hit points that a client draws beside them (Pools), either side's: a guard's barrier,
  // and temporary hit points; an absorption is the boon that lays it.
  private static stands(f: Fighter): Stands {
    const barrier = Pools.standing(f.statuses, 'barrier'), temporary = Pools.standing(f.statuses, 'temporary');
    return { ...barrier ? { barrier } : {}, ...temporary ? { temporary } : {} };
  }
  // What the company can read off a foe: what it means to do this round, and what it shrugs off or fears.
  private static reading(f: Fighter, state: BattleState, told: ReadonlyMap<string, string>): Pick<CombatantRow, 'intent' | 'harm' | 'defenses'> {
    const intent = this.intent(f, state, told), defenses = this.defenses(f);
    return { ...intent ?? {}, ...defenses ? { defenses } : {} };
  }
  // The blow a foe declared as the round began, one it starts winding up, or a wound-up blow about to land. A foe
  // that has acted this round shows only a blow it is still winding up.
  private static intent(f: Fighter, state: BattleState, told: ReadonlyMap<string, string>):
    { intent: string; harm?: string } | undefined {
    const pending = (state.order ?? []).includes(f.id), shown = pending ? state.intents?.[f.id] : f.windup;
    // Over, no foe means anything more: the losing company's three banshees had each said "wait" under their names on
    // the frame that ended the fight (the contact sheet of 2 December, fight-1202).
    if (!shown || f.hp === 0 || state.outcome) { return undefined; }
    const ability = Content.ability(shown.ability);
    const name = ability ? this.named(ability, f) : shown.ability;
    const target = shown.target && shown.target !== f.id ? ` → ${shown.target === state.you ? 'you' : told.get(shown.target) ?? shown.target}` : '';
    const whom = state.combatants.find(x => x.id === shown.target);
    const harm = ability && whom && HarmAhead.of(ability, new Reckoned(f), whom);
    // A call is aimed at nobody, and is said as what it is about to do (Summoning.calls).
    if (ability && Summoning.calls(ability)) { return { intent: `about to ${name.toLowerCase()}` }; }
    const does = !pending ? 'winding up ' : f.windup ? 'lands ' : ability?.windup ? 'winds up ' : '';
    return { intent: `${does}${name}${target}`, ...harm ? { harm: FightStakes.harm(harm) } : {} };
  }
  private static defenses(f: Fighter): string {
    const r = Effects.modifiers(f).resistances ?? {}, all = Object.entries(r);
    return ([['immune to', all.filter(([, v]) => v >= 1)], ['resists', all.filter(([, v]) => v > 0 && v < 1)],
      ['vulnerable to', all.filter(([, v]) => v < 0)]] as const)
      .filter(([, kinds]) => kinds.length).map(([verb, kinds]) => `${verb} ${kinds.map(([k]) => k).join(', ')}`)
      .join(' · ');
  }
  // A target as an ability would meet it: its name, and whether it is immune to, resists or is vulnerable to the
  // damage the ability deals.
  private static target(ability: ArenaAbility, known: Reckoned, id: string,
    { state, told }: { state: BattleState; told: ReadonlyMap<string, string> }) {
    const { actor } = known, aimed = state.combatants.find(f => f.id === id);
    // Whoever stands in front of them is whom it finds, and is reckoned on (OR-11143).
    const guard = AbilityUse.guard(ability, actor, id, state.combatants), target = guard ?? aimed;
    const effects = target && Targeting.wounds(ability.effects)
      ? ability.effects.filter(e => Targeting.eligible(e, target)) : ability.effects;
    const types = effects.flatMap(e => e.kind === 'damage' || e.kind === 'drain' ? [e.damageType ?? 'necrotic']
      : e.kind === 'attack' ? [actor.equipment.weapon.type] : []);
    const defender = target && Effects.modifiers(target), physical = RuleConstants.physicalDamage;
    const strongest = (defender ? types.map(t => Fighting.mitigate(0, KindDefenses.met(t), { bonus: 0, defender,
      physical }).resistance)
      : []).sort((a, b) => Math.abs(b) - Math.abs(a))[0] ?? 0;
    const ward = target && SpellTurning.ward(ability, actor, target);
    const against = ward ? 'blocked by ' + ward : strongest >= 1 ? 'immune' : strongest > 0 ? 'resists' : strongest < 0 ? 'vulnerable' : '';
    const blow = target && ability.effects.find(e => e.kind === 'attack');
    const met = blow && AbilityUse.meeting(actor, target, blow);
    const struck = met?.attacker ? Fighting.chance(met.attacker, met.defender)
      : target && Touch.chance(effects, actor, target);
    // An attack falls on its target, not an image of it, one time in as many as there are and it (see Images).
    const odds = struck === undefined || !target ? struck : struck * Images.share(actor, target);
    // An area is aimed at a place, and says whom it would catch there, friend or foe.
    const area = target && Positions.area(ability);
    // A fixed pool names the recipients. A rolled pool shows eligible creatures before the roll.
    const pool = ability.effects.find(e => e.hitDice !== undefined || e.rolledHitDice);
    const group = ability.effects.find(e => e.group);
    const picked = group ? SpellTargets.pick(group, actor, id, {
      fighters: state.combatants, area, level: actor.innateSpells?.[ability.id]?.castingLevel })
      : area ? Positions.caught(actor, id, area, state.combatants).filter(f => Targeting.reaches(actor, f)) : undefined;
    const where = area ? Positions.where(Positions.zone(target, state.combatants), actor) + ': ' : '';
    const focus = !!Volley.burst(effects, area) || !!(group?.group && 'hitPoints' in group.group);
    const caught = picked && (HitDicePool.bands(effects) ? HitDicePool.preview(effects, picked, actor)
      : pool ? HitDicePool.candidates(pool, picked, actor) : picked);
    const name = caught ? where + caught.map(f => {
      const who = f.id === state.you ? 'you' : told.get(f.id) ?? f.name;
      return focus && f.id === id ? who + ' (aim)' : who;
    }).join(', ') : told.get(id) ?? aimed?.name ?? id;
    const harm = target && HarmAhead.of(ability, known, target);
    return { id, name, ...guard ? { meets: told.get(guard.id) ?? guard.name } : {}, ...against ? { against } : {},
      ...odds !== undefined ? { odds } : {}, ...harm ? { harm } : {} };
  }
  // Whose turn it is, as the fight's head says it (OR-10998): what is done, and to whom, is said of the one who plays
  // as "you", as their blows are told; their card alone is called by their name, as every card is.
  private static whose(state: BattleState, name: string, ours: boolean): string {
    return state.actor === state.you ? 'Your turn' : ours ? `${name}'s turn` : `${name} acts`;
  }
  // Readable consequences first; the dice arithmetic stays available in the developer chronicle.
  static line(e: CombatEvent, state: BattleState): string {
    const line = SecondPerson.worded(this.said(e, state));
    return line && line.charAt(0).toUpperCase() + line.slice(1);
  }
  private static said(e: CombatEvent, state: BattleState): string {
    if (e.type === 'attack') {
      const verb = e.success ? e.critical ? 'critically hits' : 'hits' : e.evaded ? 'is evaded by' : 'misses';
      const what = `${e.image ? 'an image of ' : ''}${CombatPresenter.called(state, e.target)}`;
      return `${CombatPresenter.called(state, e.actor)} ${verb} ${what} (rolled ${e.die}, needed ${e.need}).`;
    }
    if (e.type === 'initiative') { return `The order: ${e.order.map(o => CombatPresenter.called(state, o.id)).join(', ')}.`; }
    if (e.type === 'damage') {
      const kind = e.damageType ? ` ${e.damageType}` : '';
      const resistance = e.modifiers?.resistance ?? 0;
      if (resistance === 1) { return `${CombatPresenter.called(state, e.target)} is immune to${kind} damage → ${e.hp} HP.`; }
      const defense = resistance > 0 ? `; resists ${Math.round(resistance * 100)}%`
        : resistance < 0 ? `; vulnerable +${Math.round(-resistance * 100)}%` : '';
      const adjustment = `${e.modifiers?.critical ? `; critical ×${e.modifiers.critical}` : ''}`
        + `${e.modifiers?.halfSave ? '; save halves' : ''}`
        // A killing blow is told by its weight; the roll beyond what was left is said, not lost.
        + `${e.hp === 0 && !resistance && e.rolled > e.amount ? `; ${e.amount} was all it had left` : ''}`;
      return `${CombatPresenter.called(state, e.target)} takes ${e.amount}${kind} damage (roll ${e.rolled}${adjustment}${defense}) → ${e.hp} HP.`;
    }
    if (e.type === 'heal') { return `${CombatPresenter.called(state, e.target)} recovers ${e.amount} → ${e.hp} HP.`; }
    if (e.type === 'save') {
      const against = e.kind && e.kind !== e.stat ? ` the ${e.kind} save` : '';
      return `${CombatPresenter.called(state, e.target)} ${e.success ? 'resists' : 'fails to resist'}${against} (${e.stat ?? 'save'} ${e.rolled} vs ${e.difficulty}).`;
    }
    if (e.type === 'action' && e.source?.kind !== 'trap') { return this.act(e.command, state); }
    return CombatPresenter.format(e, state);
  }
  // What someone did, as a sentence: "Nell strikes at Nettle with the dagger", "Hulda uses Cleave on Gristle".
  private static act(command: { actor: string; ability: string; target?: string }, state: BattleState): string {
    const actor = state.combatants.find(f => f.id === command.actor);
    const name = CombatPresenter.called(state, command.actor);
    const target = command.target && command.target !== command.actor ? CombatPresenter.called(state, command.target) : '';
    const weapon = this.weapon(actor);
    if (command.ability === 'melee') { return `${name} strikes at ${target}${weapon ? ` with the ${weapon}` : ''}`; }
    if (command.ability === 'ranged') { return `${name} shoots at ${target}${weapon ? ` with the ${weapon}` : ''}`; }
    const carried = ItemCatalog.fought(actor ?? {}, command.ability)?.name;
    const ability = carried ? ItemNames.called(carried) : Content.ability(command.ability)?.name
      ?? command.ability;
    return `${name} uses ${ability}${target ? ` on ${target}` : ''}`;
  }
  private static weapon(f?: Fighter): string {
    const w = f?.equipment?.weapon;
    return w && !w.natural ? w.name.toLowerCase() : '';
  }
  // The plain attacks are named for the weapon in hand.
  private static named(ability: { id: string; name: string }, actor?: Fighter): string {
    const weapon = this.weapon(actor), natural = actor?.equipment?.weapon?.natural ? actor.equipment.weapon.name : '';
    // A beast's own weapon is its attack: Bite, Claws.
    if (natural && ability.id === 'melee') { return natural.charAt(0).toUpperCase() + natural.slice(1); }
    // Something carried to use up is used: "Use alchemist's fire", "Use a healing potion".
    if (actor?.stock?.[ability.id]) { return `Use ${ItemNames.called(ability.name)}`; }
    if (SpellModes.has(ability.id) && SpellModes.label(ability) !== ability.name) { return SpellModes.label(ability); }
    if (ability.id === 'wish') { return 'Wish · Polar Ray'; }
    if (ability.id === 'limited_wish') { return 'Limited Wish · Disintegrate'; }
    if (!weapon) { return ability.name; }
    return ability.id === 'melee' ? `Strike with the ${weapon}` : ability.id === 'ranged' ? `Shoot with the ${weapon}` : ability.name;
  }
}
