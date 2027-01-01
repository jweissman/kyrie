import { FormAttacks } from './form-attacks'; import { SpellModes } from './rules/spell-modes';
import { AttackRoutine } from './attack-routine'; import { SaveOutcome } from './rules/save-outcome';
import { Metamagic } from './rules/metamagic'; import { StrikeMagic } from './rules/strike-magic';
import { Shots } from './rules/shots'; import { SpellTargets } from './rules/spell-targets';
import { ApparentTime } from './apparent-time'; import { SpellSaves } from './spell-saves';
import { SpellTurning } from './spell-wards';
import { Reactions } from './reactions';
import { Conditions } from './ports/conditions';
import { CompoundEffects } from './compound-effects';
import { SpellMemory } from './rules/spell-memory';
import { Spellcasting } from './rules/spellcasting';
import { Effects, type EffectContext } from './effects';
import { Targeting } from './rules/targeting';
import { Positions } from './rules/positions';
import { HitDicePool } from './rules/hit-dice-pool';
import { Lasting } from './rules/lasting';
import { Chain } from './rules/chain';
import { Touch } from './rules/touch'; import { SpellResistance } from './rules/spell-resistance';
import { Images } from './rules/images';
import { ShakingOff } from './rules/shaking-off';
import { Volley } from './rules/volley'; import { Wounds } from './rules/wounds';
import type { Expressions } from './rules/expressions';
import { CombatChecks } from './rules/combat-checks';
import { SavingThrows } from './rules/saving-throws';
import type { ArenaAbility, Effect } from 'kyr-lang';
import type { Fighter } from './model';
import { Fighting, type Combatant } from './rules/fighting';
import type { HookKey } from './rules/catalog-schema';
import { Perks } from './rules/perks';
import { PerkTriggers } from './rules/perk-triggers';

// A blow as an ability strikes it: with which of the body's weapons (the one in hand, unsaid), what it adds to the
// roll, and whether the one struck is denied their Dexterity against it.
type Blow = Pick<Extract<Effect, { kind: 'attack' }>, 'with' | 'toHit' | 'unguarded'>;

export class AbilityUse {
  static readonly weapon = Spellcasting.weapon;
  static readonly save = SavingThrows.resolve.bind(SavingThrows);
  // What an act may do with nobody it falls on.
  private static readonly aimless: ReadonlySet<Effect['kind']> = new Set(['defend', 'flee', 'travel']);
  private static readonly checked = new WeakMap<ArenaAbility, readonly string[]>();
  private static validate(ability: ArenaAbility, context: EffectContext) {
    const actor = context.actor;
    // As it is written it is checked once for the fight's repertoire (it never changes).
    if (AbilityUse.checked.get(ability) !== context.abilities) {
      if (![ability.cost ?? 0, ability.cooldown ?? 0].every(n => Number.isSafeInteger(n) && n >= 0)) {
        throw new Error('Invalid ability cost or cooldown');
      }
      ability.effects.forEach(e => Effects.validate(e, context.abilities));
      AbilityUse.checked.set(ability, context.abilities);
    }
    if (!actor && (!context.source || !context.recipients)) { throw new Error('A non-creature source needs bound recipients'); }
    if (!actor && (ability.cost || ability.effects.some(e => ['defend', 'flee', 'drain', 'summon', 'travel', 'attack']
      .includes(e.kind) || e.target === 'self'))) { throw new Error('This ability requires a creature actor'); }
    Metamagic.verify(ability.id, actor, context.free);
    if (!context.free && (actor ? !Spellcasting.affordable(actor, ability) : (ability.cost ?? 0) > 0)) {
      throw new Error(Spellcasting.needsSlot(ability) ? `No ready slot for ${ability.id}` : 'Insufficient mana');
    }
  }
  private static targets(effect: Effect, targetId: string, expressions: Expressions,
    context: EffectContext): Fighter[] {
    const actor = context.actor, all = context.recipients ?? context.fighters;
    if (effect.group && actor) {
      return SpellTargets.pick(effect, actor, targetId,
        { fighters: all, area: context.aim?.area, level: context.castingLevel });
    }
    // The one it is aimed at alone, where it falls on no other.
    const among = Targeting.selected(effect.target) ? all.filter(f => f.id === targetId) : all;
    const candidates = actor ? Targeting.candidates(effect.target, actor, among)
      : among.filter(f => effect.target === 'dead ally' ? f.hp === 0 : f.hp > 0);
    // An area falls on whoever stands where it reaches, friend or foe, not on whom its words name (see Positions).
    const chosen = context.aim && actor && Positions.spread(effect)
      ? context.aim.caught ?? Positions.caught(actor, context.aim.at, context.aim.area, context.fighters)
      : effect.target === 'random enemy' || effect.target === 'random enemies'
      ? context.drawn ??= SpellTargets.draw(effect, candidates, expressions, context)
      : candidates;
    const chained = actor && effect.chain
      ? Chain.targets(effect, chosen, { actor, context, expressions }) : chosen;
    return HitDicePool.held(effect, chained.filter(f => Targeting.eligible(effect, f, actor, context.castingLevel)));
  }
  private static conditionMet(effect: Effect, actor: Fighter | undefined, context: EffectContext,
    expressions: Expressions): boolean {
    return !effect.when || expressions.condition(effect.when,
      actor ? Effects.context(actor, context.castingLevel) : context.values ?? {});
  }
  private static begin(ability: ArenaAbility, chosenId: string, context: EffectContext): boolean {
    const actor = context.actor;
    const checks = actor?.channel?.spell === ability.id && !context.free ? actor.channel.resistance : undefined;
    if (actor && !context.free) { Spellcasting.commit(actor, ability, chosenId); }
    const check = actor && CombatChecks.casting(actor, ability, context);
    context.spell = !!ability.spell; context.spellProfile = ability.spell;
    context.spellCastId = ability.spell
      ? `${context.spellCastId ?? context.turn}:${actor?.id ?? context.source?.id ?? 'source'}:${ability.id}:${context.events.length}`
      : undefined;
    context.resisting = ability.spell?.resistance ? new Map(Object.entries(checks ?? {})) : undefined;
    if (actor && context.resisting && Targeting.wounds(ability.effects)) {
      for (const f of Targeting.candidates('ally', actor, context.fighters)) { context.resisting.set(f.id, true); }
    }
    if (actor && context.aim && (!check || check.success)) {
      context.areas?.cast(ability, actor, context);
    }
    context.events.push({ type: 'action', turn: context.turn,
      command: { actor: actor?.id ?? Effects.sourceId(context), ability: ability.id, target: chosenId },
      source: context.source ?? { id: actor!.id, kind: 'ability' } });
    if (check) { context.events.push(check); }
    if (check && !check.success) {
      delete actor!.channel;
      return false;
    }
    return true;
  }
  // Ability.perform: pay, give each target of an offensive spell its resist save, then resolve the effects in order;
  // the first effect that succeeds on no target ends the ability (a missed attack, a saved debuff).
  static perform(ability: ArenaAbility, chosenId: string, expressions: Expressions, context: EffectContext) {
    AbilityUse.validate(ability, context);
    if (SpellModes.change(ability.id)) { return FormAttacks.change(ability, chosenId, context); }
    const result = this.use(ability, chosenId, expressions, context);
    if (result.outcome === 'success' && ability.spell) {
      FormAttacks.source(context.actor, Metamagic.original(ability.id));
    }
    return result;
  }
  private static use(ability: ArenaAbility, chosenId: string, expressions: Expressions, context: EffectContext) {
    const power = !context.free && context.actor?.innateSpells?.[ability.id];
    if (power) { context = { ...context, castingLevel: power.castingLevel }; }
    // Split audiences share a single spell and slot. A touch selects one branch. A mass casting has one
    // allowance of creatures across both sides, in encounter order, before any save or resistance roll.
    const split = Targeting.wounds(ability.effects);
    if (split) { context = SpellTargets.audience(ability.effects, context); }
    const { actor, drawn: outer, aim: aimed } = context, area = actor && Positions.area(ability);
    const { spell, spellCastId, spellProfile, applies: laid, resisting } = context;
    context.applies = AbilityUse.lays(ability.effects);
    context.drawn = undefined; context.aim = area ? { area, at: chosenId } : undefined;
    const targetId = (actor && AbilityUse.guard(ability, actor, chosenId, context.fighters)?.id) ?? chosenId;
    context.expressions = expressions; context.hook ??= AbilityUse.hooks.bind(AbilityUse);
    const active = Spellcasting.sequence(actor, ability);
    const effects = !active.some(e => e.when) ? active
      : active.filter(e => AbilityUse.conditionMet(e, actor, context, expressions));
    // An ability with no effects (Orsino's wait), or whose conditions all fail, resolves without touching anyone.
    const first = effects[0] && AbilityUse.targets(effects[0], targetId, expressions, context);
    if (first && !ability.spell?.centered && effects.every((e, i) => !(i ? this.targets(e, targetId, expressions,
      context) : first).length && !this.aimless.has(e.kind))) { throw new Error('No eligible ability target'); }
    const level = SpellTurning.level(ability, context);
    if (!this.begin(ability, chosenId, context)) {
      Object.assign(context, { spell, spellCastId, spellProfile });
      context.drawn = outer; context.aim = aimed; context.applies = laid; context.resisting = resisting;
      return { outcome: 'failure' as const, actor: actor!.id, source: context.source?.id ?? actor!.id,
        targets: [], mana: ability.cost ?? 0 };
    }
    if (targetId !== chosenId) {
      context.events.push({ type: 'intercept', turn: context.turn, actor: targetId, target: chosenId });
    }
    if (actor && ability.spell && !context.free) { SpellMemory.record(actor, ability.id, Metamagic.slot(ability)); }
    const prior = context.spellSaves;
    context.spellSaves = undefined;
    const turned = SpellTurning.resolve(ability, targetId, context, { level, effects }), whole = turned === ability;
    const landed = whole ? effects : turned.effects.filter(e => this.conditionMet(e, actor, context, expressions));
    const resisted = AbilityUse.resisted({ ability, effects: landed, targetId, expressions, context,
      area: !!area || !whole }); let applied = 0, failed = 0;
    const touched = new Set<string>(), blocked = new Set<string>(), alive = context.fighters.filter(f => f.hp > 0);
    this.resolve({ landed, first, whole, targetId, expressions, context, actor, split },
      Shots.striking(ability, context, (effect, target) => {
      if (!SpellTurning.admitted(ability, target, context, blocked)) { return false; }
      touched.add(target.id);
      const took = !Wounds.none(effect, target, context.events) && AbilityUse.effectOn(effect, target, {
        expressions, context, resisted: resisted.has(target.id), ability: Metamagic.original(ability.id) });
      if (took) { applied++; }
      if (took !== 'full') { failed++; }
      return !!took;
    }));
    context.spellSaves = prior;
    Spellcasting.channel(ability, context);
    if (applied) { PerkTriggers.after(ability, actor, alive, context); }
    const completed = context.spellCastId;
    Object.assign(context, { spell, spellCastId, spellProfile });
    if (!actor || !ApparentTime.held(actor)) { Reactions.cast(ability, actor, context, completed); }
    context.drawn = outer; context.aim = aimed; context.applies = laid; context.resisting = resisting;
    // These spells give control back to the battle after a successful casting check.
    return { outcome: applied || ability.id === Spellcasting.maintain || ability.id === 'celerity' ? failed ? 'partial' as const : 'success' as const : 'failure' as const,
      actor: actor?.id, source: context.source?.id ?? actor!.id, targets: [...touched], mana: ability.cost ?? 0 };
  }
  private static resolve({ landed, first, whole, targetId, expressions, context, actor, split }: {
    landed: Effect[]; first: Fighter[] | undefined; whole: boolean; targetId: string; expressions: Expressions;
    context: EffectContext; actor: Fighter | undefined; split: boolean;
  }, strike: (effect: Effect, target: Fighter) => boolean) {
    const burst = Volley.burst(landed, context.aim?.area);
    if (burst && actor) { return Volley.explode(burst, actor, context, strike); }
    HitDicePool.reserve(landed, context);
    for (const [i, effect] of landed.entries()) {
      // The first falls on whom it was found to: but a chain is thrown for again as it leaps, one turned back falls on
      // another, and a cloud on whoever it was laid over.
      const targets = first && whole && !i && !effect.chain && !context.aim?.caught ? first
        : AbilityUse.targets(effect, targetId, expressions, context);
      let success = !targets.length && AbilityUse.aimless.has(effect.kind);
      if (success) { Effects.apply(effect, actor!, 0, context); }
      for (const target of AbilityUse.struck(effect, targets, expressions, context)) {
        if (strike(SpellTargets.share(effect, targets, target, context), target)) { success = true; }
      }
      // What follows a blow that missed is not done, unless it is a blow of the body's own (a bite after the blade:
      // the SRD's full attack, each blow its own roll).
      if (!success && !split && !context.spellProfile?.onEntry
        && !SaveOutcome.independent(effect, landed[i + 1])) { break; }
    }
  }
  private static resisted(options: { ability: ArenaAbility; effects: Effect[]; targetId: string;
    expressions: Expressions; context: EffectContext; area: boolean }): Set<string> {
    const { ability, effects, targetId, expressions, context, area } = options;
    const resisted = new Set<string>(), actor = context.actor;
    if (ability.resist && actor) {
      const dc = expressions.amount(ability.resist.difficulty, Effects.context(actor, context.castingLevel));
      const touched = new Set(effects.flatMap(e => AbilityUse.targets(e, targetId, expressions, context)));
      for (const target of [...touched].filter(t => t.team !== actor.team || (area && !ability.spell?.willingAllies))) {
        if (SpellTurning.ward(ability, actor, target) || !SpellResistance.overcomes(target, context)) { continue; }
        if (context.spellSaves?.get(ability.resist) ?? SavingThrows.direct(target, ability.resist.kind, dc, context)) {
          resisted.add(target.id);
          if (!Effects.immune(target, ability.resist.kind)) { SpellSaves.saved(target, context); }
        }
      }
    }
    if (area && ability.spell?.willingAllies) { SpellTurning.bearer(ability, targetId, context, resisted); }
    return resisted;
  }
  // Whom an effect strikes, of those it falls on: as many as the Hit Dice thrown for it hold, each once; or a volley's.
  private static struck(effect: Effect, targets: Fighter[], expressions: Expressions, context: EffectContext) {
    const held = context.aim?.caught ? targets : HitDicePool.roll(effect, targets, context);
    return Volley.of(effect) && context.actor ? Volley.targets(effect, held, expressions, context) : held;
  }
  // A blow aimed at one enemy who is guarded strikes the guard instead, while the guard stands and can act: who, if
  // anyone, stands in its way. What cannot touch the guard goes by them (a ray that harms the dead alone, past a living
  // guard, to the corpse behind), as does a blow whose striker cannot see them (OR-13633).
  static guard(ability: ArenaAbility, actor: Fighter, targetId: string, fighters: readonly Fighter[]):
    Fighter | undefined {
    if (Volley.burst(ability.effects, ability.area)) { return; }
    const target = ability.effects.some(e => e.target === 'enemy' && !e.group)
      ? fighters.find(f => f.id === targetId) : undefined;
    if (!target || target.team === actor.team) { return undefined; }
    return target.statuses.filter(s => s.by && Conditions.of(s.id)?.guard)
      .map(s => fighters.find(f => f.id === s.by))
      .find(g => g && g.id !== target.id && g.hp > 0 && g.team === target.team
        && !g.statuses.some(s => Effects.skips(s.id)) && Targeting.candidates('enemy', actor, [g]).length > 0
        && ability.effects.some(e => e.target === 'enemy' && Targeting.eligible(e, g)));
  }
  // One effect on one target (Ability.handleSingleEffect): whether it took hold fully, partly (halved by a save or a
  // resisted spell), or not at all.
  static effectOn(effect: Effect, target: Fighter, options: {
    expressions: Expressions; context: EffectContext; resisted?: boolean; ability?: string;
  }): 'full' | 'partial' | false {
    const { expressions, context } = options, actor = context.actor;
    if (!Targeting.reachable(effect, target, actor)) { return false; }
    if (actor && !context.hooking && target.team !== actor.team) {
      Reactions.provoke(actor, () => Reactions.keys(options.ability, effect), context);
      if (actor.hp === 0) { return false; }
    }
    if (effect.kind === 'attack') { return AbilityUse.attack(actor!, target, context, effect) && 'full'; }
    // A touch spell falls only where its touch lands (see Touch).
    if (!Touch.lands(effect, actor, target, context)) { return false; }
    // A spell that allows spell resistance falls only on one whose resistance it gets past (see SpellResistance).
    if (!SpellResistance.overcomes(target, context)) { return false; }
    if (effect.kind === 'random' || effect.kind === 'cycle') { return CompoundEffects.one(effect, target, options); }
    if (effect.kind === 'cast') { return CompoundEffects.cast(effect, target, options); }
    if (effect.kind === 'apply' && !StrikeMagic.canApply(effect, target, context, options.resisted)) { return false; }
    let took: 'full' | 'partial' = 'full';
    // A perk can make one ability hit harder (a thieves' guild's backstab).
    const harms = effect.kind === 'damage' || effect.kind === 'drain';
    const harder = actor && options.ability && harms ? Perks.abilityDamage(actor.traits, options.ability) : 1;
    // Never less than nothing (Expressions.harm): a cure by one of little Wisdom had thrown mid-fight (OR-10530).
    const dice = SpellTargets.dice(effect, target);
    const values = actor ? Effects.context(actor, context.castingLevel) : context.values ?? {};
    const roll = dice ? Math.floor(expressions.harm(dice, values) * harder) : 0;
    const rolled = Chain.amount(effect, roll, target, context), pct = options.resisted && context.spellProfile?.shadow;
    let amount = pct ? Math.floor(rolled * pct / 100) : rolled, landed = effect;
    if (options.resisted && effect.onResist) {
      if (effect.onResist === 'negate') { return false; }
      if (effect.kind === 'apply') {
        const duration = Math.floor(Lasting.laid(effect.duration, expressions, values) / 2);
        if (!duration) { return false; }
        landed = { ...effect, duration };
      }
      amount = Math.floor(amount / 2); took = 'partial';
    }
    if (effect.save && SpellSaves.succeeds(effect.save, target, options, values)) {
      const proof = !!effect.save.kind && Effects.immune(target, effect.save.kind);
      if (!proof && SpellSaves.partial(effect, target, options, values)) { return 'partial'; }
      if (effect.save.success !== 'half') { return false; }
      amount = Math.floor(amount / 2); took = 'partial';
    }
    const effectContext = StrikeMagic.source(effect, target, context, options.ability);
    const start = context.events.length, protect = took === 'partial' && effect.save?.leaveOne;
    Effects.apply(protect ? { ...landed, leaveOne: true } : landed, target, amount, effectContext);
    ShakingOff.mark(effect, target, actor, { expressions, castingLevel: context.castingLevel });
    // Orsino's onHeal: the healer's own statuses answer its healing (a healer marked for judgment burns).
    if (effect.kind === 'heal' && actor) { AbilityUse.hooks(actor, 'onHeal', target, context); }
    if (harms && actor) { AbilityUse.hooks(actor, 'onHarm', target, context); }
    if (took === 'partial' && harms) {
      const hit = context.events.slice(start).find(e => e.type === 'damage');
      if (hit?.type === 'damage' && hit.modifiers) { hit.modifiers.halfSave = true; hit.rolled = rolled; }
    }
    return effect.kind === 'summon' && !context.events.slice(start).some(e => e.type === 'summon') ? false : took;
  }
  // Fighting.attack and Commands.handleAttack: the attack roll with the actor's weapon, its damage, and the hooks of
  // attacking (onAttack), hitting (onAttackHit) and being missed (onMissReceived). A spillover attack that kills
  // carries its excess on to another living enemy, chosen from the seeded stream (Orsino uses Math.random).
  static attack(actor: Fighter, target: Fighter, context: EffectContext,
    effect: Blow & { spillover?: true } = {}): boolean {
    const spillover = effect.spillover === true, expressions = context.expressions!;
    AbilityUse.hooks(actor, 'onAttack', actor, context);
    if (actor.hp === 0 || target.hp === 0) { return false; }
    const { attacker, defender } = AbilityUse.meeting(actor, target, effect);
    if (!attacker) { return false; }
    if (Images.intercepted(actor, target, context, attacker.weapon.missile === true)) {
      AbilityUse.hooks(actor, 'onAttackResolved', target, context);
      return false;
    }
    const roll = Fighting.attack(attacker, defender, () => expressions.number('1d20'),
      () => expressions.number('1d100'));
    context.events.push({ type: 'attack', turn: context.turn, actor: actor.id, target: target.id, die: roll.die,
      need: roll.need, toHit: roll.toHit, armorClass: roll.armorClass, weapon: attacker.weapon.id,
      weaponName: attacker.weapon.name, natural: attacker.weapon.natural ?? false,
      success: roll.success, critical: roll.critical, ...roll.evasion?.evaded ? { evaded: true } : {},
      ...roll.concealment?.missed ? { concealed: true,
        ...roll.concealment.rangedWard ? { deflected: true } : {} } : {} });
    if (!roll.success) {
      AbilityUse.hooks(target, 'onMissReceived', actor, context);
      AbilityUse.hooks(actor, 'onAttackResolved', target, context);
      return false;
    }
    const rolled = expressions.number(attacker.weapon.damage, () => Effects.context(actor, context.castingLevel));
    const melee = Effects.dice(attacker.modifiers.bonusMeleeDamage, context, actor);
    const damage = Fighting.weaponDamage(attacker, rolled, roll.critical, melee), before = target.hp;
    Effects.damage(target, { amount: damage.amount, type: attacker.weapon.type, critical: damage.critical,
      tags: Fighting.tags(attacker.weapon),
      ...attacker.weapon.damageBonus !== undefined ? { least: true } : {},
      ...attacker.weapon.triggers === false ? { triggers: false as const } : {} },
      { ...context, actor, applies: AbilityUse.lays(attacker.weapon.onHit ?? []) });
    if (!attacker.weapon.missile) { StrikeMagic.answer(target, actor, context, attacker.weapon.disruption); }
    AbilityUse.hooks(actor, 'onAttackHit', target, context);
    AbilityUse.ride(actor, target, attacker.weapon.onHit, context);
    if (attacker.weapon.rend) { AttackRoutine.rend(actor, target, attacker.weapon, context); }
    AbilityUse.hooks(actor, 'onAttackResolved', target, context);
    if (spillover && target.hp === 0 && damage.amount > before) {
      AbilityUse.spill(actor, damage.amount - before, attacker.weapon.type, context);
    }
    return true;
  }
  // What a blow is struck with: the weapon in hand, or one of the body's own that the effect names (a bite), at what
  // the effect adds to its roll (a lesser blow's -2); none, where the body has no such weapon.
  private static striking(c: Combatant, actor: Fighter, effect: Blow): Combatant | undefined {
    const weapon = effect.with ? actor.equipment?.bodied?.find(w => w.id === effect.with) : c.weapon;
    const toHit = (c.modifiers.toHit ?? 0) + (effect.toHit ?? 0);
    return weapon && (effect.with || effect.toHit) ? { ...c, weapon, modifiers: { ...c.modifiers, toHit } }
      : weapon && c;
  }
  // The two a blow has to do with: who strikes it (none, without the weapon it names), and the one struck, who has no
  // Dexterity to turn it with where they never saw it coming (unguarded: the SRD's denied their Dexterity bonus).
  static meeting(actor: Fighter, target: Fighter, effect: Blow): { attacker?: Combatant; defender: Combatant } {
    const attacker = this.striking(Effects.combatant(actor), actor, effect), defender = Effects.combatant(target);
    return { ...attacker ? { attacker } : {}, defender: effect.unguarded
      ? { ...defender, dexterity: Math.min(10, defender.dexterity) } : defender };
  }
  static touchChance(effect: Effect, actor: Fighter, target: Fighter): number {
    return Touch.chance([effect], actor, target) ?? 1;
  }
  // The same blow judged ahead (Tactics): the chance a d20 meets what it needs, and what a roll of the weapon comes to.
  static odds(actor: Fighter, target: Fighter, rolled: number): { lands: number; harm: number } {
    const attacker = Effects.combatant(actor);
    const need = Fighting.attack(attacker, Effects.combatant(target), () => 10).need;
    return { lands: Math.min(0.95, Math.max(0.05, (21 - need) / 20)),
      harm: Fighting.weaponDamage(attacker, rolled, false).amount };
  }
  // A roll of the weapon at its worst for whoever it lands on: a critical's addition and all (Fighting.weaponDamage).
  static heaviest(actor: Fighter, rolled: number): number {
    return Fighting.weaponDamage(Effects.combatant(actor), rolled, true).amount;
  }
  // The conditions a list of effects lays on itself, by their canonical ids.
  static lays(effects: readonly Effect[]): ReadonlySet<string> {
    return effects.some(e => e.kind === 'apply')
      ? new Set(effects.flatMap(e => e.kind === 'apply' ? [Conditions.resolve(e.status)] : [])) : AbilityUse.nothing;
  }
  private static readonly nothing: ReadonlySet<string> = new Set();
  // What the blow that landed carries (its kind's riders: the SRD adaptation briefing, §4): each on what it struck, as
  // the attack's own consequence, after its harm and only on a hit; saved against as the rider says.
  private static ride(actor: Fighter, target: Fighter, riders: Effect[] | undefined, context: EffectContext) {
    if (!riders?.length) { return; }
    const inner: EffectContext = { ...context, actor, hooking: true };
    for (const rider of riders) {
      if (target.hp === 0 || actor.hp === 0) { return; }
      if (Wounds.blocked(rider, target, context.events)) { continue; }
      AbilityUse.effectOn(rider, target, { expressions: context.expressions!, context: inner });
    }
  }
  private static spill(actor: Fighter, excess: number, type: string, context: EffectContext) {
    let remaining = excess;
    let others = context.fighters.filter(f => f.team !== actor.team && f.hp > 0);
    while (others.length && remaining > 0) {
      const next = others[context.expressions!.number(`1d${others.length}`) - 1]!;
      const hp = next.hp;
      Effects.damage(next, { amount: remaining, type }, { ...context, actor });
      if (next.hp > 0 || remaining <= hp) { break; }
      remaining -= hp; others = others.filter(f => f !== next);
    }
  }
  // A lapsing condition's effects (Orsino's onExpire): its holder acts them out, on itself or as they aim.
  static lapse(holder: Fighter, effects: Effect[], context: EffectContext) {
    const inner: EffectContext = { ...context, actor: holder, hooking: true, drawn: undefined };
    for (const effect of effects) {
      if (holder.hp === 0) { break; }
      if (!AbilityUse.effectOn(effect, holder, { expressions: context.expressions!, context: inner })) { break; }
    }
  }
  // A status or item hook: each effect touches the holder (target self) or the hook's subject (the creature hit, the
  // attacker who missed, or the holder itself for onAttack). Hooks do not trigger further hooks.
  static hooks(holder: Fighter, key: HookKey, subject: Fighter, context: EffectContext & { exceptGroup?: string }) {
    const effects = context.hooking ? [] : Effects.hooks(holder, key, context.exceptGroup);
    if (effects.length) { AbilityUse.follow(holder, effects, subject, context); }
  }
  // Effects that follow on what their holder has done or had done to it, on itself or on the other it was done with.
  static follow(holder: Fighter, effects: readonly Effect[], subject: Fighter, context: EffectContext) {
    const inner: EffectContext = { ...context, actor: holder, hooking: true };
    for (const effect of effects) {
      const target = effect.target === 'self' ? holder : subject;
      if (target.hp === 0 || holder.hp === 0 || !Targeting.eligible(effect, target)) { continue; }
      if (!AbilityUse.effectOn(effect, target, { expressions: context.expressions!, context: inner })) { break; }
    }
  }
}
