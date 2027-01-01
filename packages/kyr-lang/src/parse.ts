import { Deem } from 'deem';
import * as ohm from 'ohm-js';
import { Grammars } from './grammars';
import type { Change } from './module';

// it: the thing, way or person the act names; here: the place it is done in (the effect language's world targets, L1:
// doc/design/research-abilities-and-the-world-2026-11-26.md (archived: docs-prune-2026-12-28) §3.3).
export type Target = 'enemy' | 'ally' | 'self' | 'dead ally' | 'dead enemy' | 'enemies' | 'allies' | 'party' | 'all' | 'random enemy'
  | 'random enemies' | 'creature' | 'it' | 'here';
export type Amount = { kind: 'literal'; value: number } | { kind: 'deem'; expression: string };
export type Resource = 'gold' | 'experience' | 'mana' | 'slots' | 'uses';
type EffectBody =
  // A weapon attack (Orsino's attack effect): an attack roll with the actor's weapon, then its damage. Spillover
  // carries lethal excess damage on to another enemy.
  // with: struck with one of its body's own weapons instead (a lizardfolk's bite), at toHit more or less.
  | { kind: 'attack'; target: Target; spillover?: true; with?: string; toHit?: number; unguarded?: true }
  | { kind: 'damage'; amount: Amount; damageType: string; target: Target; survive?: Amount;
    divineHalf?: true; against?: { kinds: string[]; amount: Amount } }
  | { kind: 'heal'; amount: Amount; target: Target }
  // Orsino's resurrect: a fallen ally back with a share of its health (percent) or the amount, and any traits it
  // comes back with (animate dead's undead).
  | { kind: 'revive'; amount: Amount; target: Target; percent?: number; traits?: string[] }
  // Orsino's randomEffect, cycleEffects and cast: one of the effects, drawn from the seed or taken in turn; or
  // another ability performed at no cost.
  | { kind: 'random' | 'cycle'; effects: Effect[]; target: Target }
  | { kind: 'cast'; ability: string; target: Target; castingLevel?: number }
  | { kind: 'drain'; amount: Amount; damageType?: string; target: Target }
  // Energy drain (the old games' wight and wraith): levels taken from the one touched, held down until a restoration
  // lifts them (see LevelDrain).
  | { kind: 'enervate'; amount: Amount; target: Target }
  | { kind: 'defend'; target: 'self' }
  | { kind: 'flee'; target: 'self'; certain?: true }
  // duration: turns, or an expression its caster's values settle as it is laid (see Lasting).
  // amount: what it is laid with, thrown by its caster's values (see ConditionAmount).
  | { kind: 'apply'; status: string; duration: number | Amount; clock?: 'owner-turn' | 'world-time' | 'until-removed';
    target: Target; amount?: Amount; dispellable?: boolean;
    contest?: { skill: 'trip' | 'grapple'; modifier: number };
    escape?: { stat: string; difficulty: number } }
  // pattern: Orsino's removeStatus, a case-insensitive pattern over condition names ("hidden|invisible", ".*").
  | { kind: 'remove'; status: string; target: Target; pattern?: string; dispel?: true | 'greater' | 'all' }
  | { kind: 'shift'; target: Target; destination: 'press' | 'rear' | 'caster' }
  | { kind: 'dismiss'; target: Target }
  | { kind: 'kill'; target: Target; survive?: Amount; stun?: string }
  | { kind: 'gain'; amount: Amount; resource: Resource; target: Target }
  | { kind: 'learn'; ability: string; target: Target }
  // Orsino's summon: amount creatures (one when unstated) of the named species, or drawn from those `from` names, or
  // from the summoner's ancestry's companions; made at a level (first when unstated). The summoner owns them.
  | { kind: 'summon'; creature: string; target: Target; from?: string[]; roster?: string[]; byAncestry?: Record<string, string[]>;
    amount?: Amount; level?: number; duration?: number | Amount }
  | { kind: 'travel'; location: string; target: 'self' }
  // A verb of the kernel's (data/rules/probing.kyr: burning, opening, lighting…) tried on what it is aimed at, or on
  // the place ("Try opening on it.", "Try lighting here."): declared by the fantasy rules (data/rules/fantasy.kyr),
  // lowered to `tried(target, verb)`; what follows is the world's rules for the verb, never the ability's (L2, §3.3).
  | { kind: 'try'; verb: string; target: Target };
// A save names either an attribute (a Kyr attribute save) or an Orsino save category such as breath or will.
// again: what it lays is saved against again on each turn its holder loses to it (see ShakingOff). lesser: a success
// lays what it lays all the same, for so many rounds (the SRD's partial: Cause Fear's one round shaken).
export type Save = { stat?: string; kind?: string; difficulty: Amount; success?: 'negate' | 'half'; again?: true;
  lesser?: number; lesserStatus?: string; harm?: { amount: Amount; damageType: string }; leaveOne?: true };
// onResist: what a resisted spell save does to this damage. targetTrait: the effect only touches creatures with that
// trait. targetWithoutTrait spares those bearing the trait. count: distinct living enemies drawn by
// 'random enemies' (Orsino's randomEnemies), all of them if there are fewer. hitDice: how many Hit Dice
// it affects,
// the fewest first (the SRD's Sleep's four: see HitDicePool). chain: a harm that leaps from the one it is aimed at to
// as many other foes, each struck once, each taking that share of what the first took (see Chain). touch: it falls
// only on one a touch attack lands on, melee or ranged, rolled before it (the SRD's touch spells: see Touch).
// triggers: false, its harm's kind sets off none of the conditions that kind triggers (Orsino's acid burn), as the
// SRD's harm does not.
// lowering: the world change a declared verb lowers to (OR-1332), its target still the role word it was aimed at
// (`tried(it, opening)`), which each reader binds in its own context: what the forecast and the world read of it.
export type Effect = EffectBody & { during?: [number, number]; when?: string; save?: Save; onResist?: 'half' | 'negate'; targetTrait?: string;
  targetArmor?: string; targetWithoutTrait?: string; targetWithoutRace?: string; lowering?: Change;
  count?: Amount; splitVolley?: true; hitDice?: number; rolledHitDice?: Amount;
  // Choose the first creature and fill the remaining places in its zone. An area supplies its own group.
  group?: { creaturesPerLevel: number } | { levelsPerCreature: number; plusCaster?: true; plusPrimary?: true }
    | { limit: number }
    | { hitPoints: number } | { hitDicePerLevel: number; atLeastOne?: true }
    | { all: true; acrossRanks?: true; divideDuration?: true };
  targetHitDice?: { min?: number; max?: number; casterMinus?: number };
  targetHp?: { min?: number; max?: number }; targetWithoutStatus?: string;
  chain?: { count: Amount; ratio: number }; touch?: 'melee' | 'ranged';
  triggers?: false };
export interface ArenaAbility {
  id: string; name: string; effects: Effect[]; cost?: number; cooldown?: number;
  description?: string;
  // A spell spends a slot and is gated by its level; a technique with a level is gated the same way.
  // Allies willingly accept a beneficial spell. Other creatures can still save and use spell resistance.
  spell?: { tradition: 'arcane' | 'divine'; level: number; descriptors?: string[]; instantaneous?: true;
    field?: { delivery: string;
      duration: 'permanent' | 'instant' | number | { roundsPerLevel: number } | { levelsPerUse: number } };
    disbelief?: true; concentrate?: true; shadow?: 20 | 60 | 80; centered?: true; bargain?: true;
    school?: string; domain?: string; domainOnly?: true; subschool?: string;
    repeatTarget?: true; contestLevel?: true;
    sustain?: number | Amount;
    creaturesOnly?: true; willingAllies?: true; resistance?: boolean; ignition?: Amount;
    onEntry?: true; lingers?: true; zoneDuration?: number | Amount;
    // How far it reaches: by the SRD's words, or in feet (data/catalog/spell-ranges.json; SpellRange).
    range?: 'touch' | 'personal' | 'close' | 'medium' | 'long' | number };
  level?: number;
  resist?: { kind: string; difficulty: Amount };
  // orEnemy: conditions of the one aimed at, any of which serves as well as the user's own status does.
  requires?: { status?: string; orEnemy?: string[]; notStatus?: string; interceptWeapon?: true };
  // Wound up for a turn before it lands; a creature stunned in between loses it.
  windup?: string;
  // How often a day it can be used, until a night's rest (a dragon breathes three times a day).
  uses?: number;
  // The shape of what it lets loose where it is aimed, catching friend and foe alike (see Positions).
  area?: Area;
  // Its doing is the world's, said by the Kyr act that invokes it: never offered in a fight (Ability.world).
  world?: true;
}
export type Area = 'burst' | 'cone' | 'line';

// source: where it is written, told as a line and a column only when it cannot be read (counting the lines of every
// sentence read had been an eighth of reading the catalog's).
type UnboundVerb = { kind: 'verb'; text: string; source: ohm.Interval; target: 'self';
  when?: string; save?: Save; onResist?: 'half' | 'negate'; targetTrait?: string; targetWithoutTrait?: string };
type AbilityForm = Effect | UnboundVerb;
export type VerbResolver = (text: string) => Effect;
type Ast = AbilityForm | AbilityForm[] | Amount;
type AstNode = ohm.Node & { ast(): Ast };

export class AbilityParser {
  private static readonly attributes = ['strength', 'dexterity', 'constitution', 'wisdom', 'intelligence', 'charisma'];
  private static made?: ohm.Semantics;
  private static get semantics(): ohm.Semantics {
    return AbilityParser.made ??= Grammars.effect.createSemantics().addOperation<Ast>('ast', {
      Program: AbilityParser.Program,
      Statement: AbilityParser.Statement,
      Conditional: AbilityParser.Conditional,
      Defend: AbilityParser.Defend,
      Apply: AbilityParser.Apply,
      Remove_one: AbilityParser.Remove,
      Remove_any: AbilityParser.RemoveAny,
      Dispel: AbilityParser.Dispel,
      Drain: AbilityParser.Drain,
      DrainLevel: AbilityParser.DrainLevel,
      Revive: AbilityParser.Revive,
      Flee: AbilityParser.Flee,
      Summon: AbilityParser.Summon,
      Travel: AbilityParser.Travel,
      Cast: AbilityParser.Cast,
      VerbCall: AbilityParser.VerbCall,
      expression: AbilityParser.expression,
      integer: AbilityParser.integer,
    });
  }

  static Program(statements: ohm.Node): AbilityForm[] {
    const effects: AbilityForm[] = [];
    for (const statement of statements.children) {
      effects.push((statement as AstNode).ast() as AbilityForm);
    }
    return effects;
  }
  static Statement(statement: ohm.Node, save: ohm.Node, outcomes: ohm.Node, _dot: ohm.Node): AbilityForm {
    const effect = (statement as AstNode).ast() as AbilityForm;
    if (save.children[0]) {
      const node = save.children[0];
      effect.save = AbilityParser.saving(node.children[1]!, node.children[4]!);
    }
    for (const outcome of outcomes.children) { AbilityParser.outcome(effect, outcome); }
    return effect;
  }
  private static verdict(n: ohm.Node): 'half' | 'negate' { return n.sourceString === 'halves' ? 'half' : 'negate'; }
  private static saving(name: ohm.Node, difficulty: ohm.Node): Save {
    const id = name.sourceString;
    return { ...AbilityParser.attributes.includes(id) ? { stat: id } : { kind: id },
      difficulty: (difficulty as AstNode).ast() as Amount };
  }
  // What a save that succeeds does ("; a dexterity save against 15 halves it."), what resisting does ("; resisting
  // halves it."): the SRD's half damage on a save, Orsino's onResist (OR-1320, OR-1321); and on whom alone it falls
  // ("; only on undead or construct."), Orsino's targetTrait (OR-1322).
  private static outcome(effect: AbilityForm, outcome: ohm.Node): void {
    const node = outcome.ctorName === 'Outcome' ? outcome.children[0]! : outcome;
    if (node.ctorName === 'Outcome_resisted') { effect.onResist = AbilityParser.verdict(node.children[2]!); return; }
    if (node.ctorName === 'Outcome_excluded') { effect.targetWithoutTrait = node.children[3]!.sourceString; return; }
    if (node.ctorName === 'Outcome_only') {
      effect.targetTrait = [node.children[3]!, ...node.children[5]!.children].map(n => n.sourceString).join('|');
      return;
    }
    if (effect.save) { throw new Error('A statement saves once: "unless" or "; a … save", not both'); }
    const saving = AbilityParser.saving(node.children[2]!, node.children[5]!);
    effect.save = { ...saving, success: AbilityParser.verdict(node.children[6]!) };
  }
  static Conditional(_if: ohm.Node, expression: ohm.Node, _comma: ohm.Node, action: ohm.Node): AbilityForm {
    const effect = (action as AstNode).ast() as AbilityForm;
    const condition = ((expression as AstNode).ast() as { expression: string }).expression;
    effect.when = effect.when ? `(${condition}) && (${effect.when})` : condition;
    return effect;
  }
  static Defend(_word: ohm.Node): Effect { return { kind: 'defend', target: 'self' }; }
  static Apply(
    _apply: ohm.Node,
    status: ohm.Node,
    _to: ohm.Node,
    target: ohm.Node,
    _for: ohm.Node,
    duration: ohm.Node,
    span: ohm.Node,
  ): Effect {
    // "for 3 turns" counts the owner's turns in a fight; "for 1 hour" runs on the world clock, six watches an hour.
    const hours = span.sourceString.startsWith('hour');
    return { kind: 'apply', status: status.sourceString, target: target.sourceString as Target,
      duration: Number(duration.sourceString) * (hours ? 6 : 1), ...(hours ? { clock: 'world-time' as const } : {}) };
  }
  static Remove(_remove: ohm.Node, status: ohm.Node, _from: ohm.Node, target: ohm.Node): Effect {
    return { kind: 'remove', status: status.sourceString, target: target.sourceString as Target };
  }
  // Any of the states named, each as its name reads ("Remove any of \"poison\", \"diseased\" from ally."): Orsino's
  // pattern, lifting whichever of them its holder has (OR-1323).
  static RemoveAny(_remove: ohm.Node, _any: ohm.Node, _of: ohm.Node, first: ohm.Node, _commas: ohm.Node, rest: ohm.Node,
    _from: ohm.Node, target: ohm.Node): Effect {
    const names = [first, ...rest.children].map(n => JSON.parse(n.sourceString) as string);
    return { kind: 'remove', status: '', target: target.sourceString as Target, pattern: names.join('|') };
  }
  static Dispel(_dispel: ohm.Node, _spells: ohm.Node, _from: ohm.Node, target: ohm.Node): Effect {
    return { kind: 'remove', status: '', target: target.sourceString as Target, pattern: '.*', dispel: true };
  }
  static Drain(_drain: ohm.Node, amount: ohm.Node, _health: ohm.Node, _from: ohm.Node, target: ohm.Node): Effect {
    return { kind: 'drain', amount: (amount as AstNode).ast() as Amount, target: target.sourceString as Target };
  }
  static DrainLevel(_drain: ohm.Node, amount: ohm.Node, _levels: ohm.Node, _from: ohm.Node, target: ohm.Node): Effect {
    return { kind: 'enervate', amount: (amount as AstNode).ast() as Amount, target: target.sourceString as Target };
  }
  static Revive(_revive: ohm.Node, target: ohm.Node, _with: ohm.Node, amount: ohm.Node, _health: ohm.Node): Effect {
    return { kind: 'revive', amount: (amount as AstNode).ast() as Amount, target: target.sourceString as Target };
  }
  static Flee(_flee: ohm.Node): Effect { return { kind: 'flee', target: 'self' }; }
  static Summon(_summon: ohm.Node, creature: ohm.Node, _for: ohm.Node, target: ohm.Node): Effect {
    return { kind: 'summon', creature: creature.sourceString, target: target.sourceString as Target };
  }
  static Travel(_travel: ohm.Node, _to: ohm.Node, location: ohm.Node): Effect {
    return { kind: 'travel', location: location.sourceString, target: 'self' };
  }
  // Another ability performed at no cost (a scroll of fireball read, a wand of magic missile pointed).
  static Cast(_cast: ohm.Node, ability: ohm.Node, _on: ohm.Node, target: ohm.Node): Effect {
    return { kind: 'cast', ability: ability.sourceString, target: target.sourceString as Target };
  }
  static VerbCall(this: ohm.Node, _head: ohm.Node, _words: ohm.Node): UnboundVerb {
    return { kind: 'verb', text: this.sourceString, source: this.source, target: 'self' };
  }
  static expression(_open: ohm.Node, content: ohm.Node, _close: ohm.Node): Amount {
    return { kind: 'deem', expression: content.sourceString.trim() };
  }
  static integer(this: ohm.Node, _digits: ohm.Node): Amount {
    return { kind: 'literal', value: Number(this.sourceString) };
  }

  static parse(id: string, name: string, text: string, resolve?: VerbResolver): ArenaAbility {
    const forms = AbilityParser.forms(id, text);
    const effects = forms.map(form => AbilityParser.resolve(form, resolve));
    for (const effect of effects) { AbilityParser.check(id, effect); }
    return { id, name, effects };
  }
  static syntax(id: string, text: string): void {
    for (const form of AbilityParser.forms(id, text)) { AbilityParser.check(id, form); }
  }
  private static forms(id: string, text: string): AbilityForm[] {
    const match = Grammars.effect.match(text, 'Program');
    if (match.failed()) { throw new Error(`Invalid ability ${id}: ${match.message}`); }
    return AbilityParser.semantics(match).ast() as AbilityForm[];
  }
  private static check(id: string, effect: AbilityForm): void {
    if (effect.when && Deem.grammar.match(effect.when).failed()) { throw new Error('Invalid condition'); }
    const amounts = ['amount' in effect ? effect.amount : undefined, effect.save?.difficulty];
    for (const amount of amounts) {
      if (!amount) { continue; }
      if (amount.kind === 'literal' && !Number.isSafeInteger(amount.value)) {
        throw new Error(`Unsafe numeric literal in ${id}`);
      }
      if (amount.kind === 'deem' && Deem.grammar.match(amount.expression).failed()) {
        throw new Error(`Invalid Deem expression in ${id}: ${amount.expression}`);
      }
    }
  }
  private static where(form: UnboundVerb): string {
    const at = form.source.getLineAndColumn();
    return `Line ${at.lineNum}, col ${at.colNum}`;
  }
  private static resolve(form: AbilityForm, resolve?: VerbResolver): Effect {
    if (form.kind !== 'verb') { return form; }
    if (!resolve) { throw new Error(`${AbilityParser.where(form)}: No vocabulary for ${form.text}`); }
    let effect: Effect;
    try { effect = resolve(form.text); }
    catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`${AbilityParser.where(form)}: ${message}`, { cause: error });
    }
    return { ...effect, ...form.when ? { when: form.when } : {}, ...form.save ? { save: form.save } : {},
      ...form.onResist ? { onResist: form.onResist } : {},
      ...form.targetWithoutTrait ? { targetWithoutTrait: form.targetWithoutTrait } : {},
      ...form.targetTrait ? { targetTrait: form.targetTrait } : {} };
  }
}

export const parseAbility = AbilityParser.parse;
