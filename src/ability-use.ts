import { Metamagic } from './rules/metamagic'; import { StrikeMagic } from './rules/strike-magic';
import { WeaponMagic } from './rules/weapon-magic'; import { SpellTargets } from './rules/spell-targets';
import { ApparentTime } from './apparent-time';
import { SpellTurning } from './spell-wards';
import { Reactions } from './reactions';
import { Conditions } from './ports/conditions';
import { CompoundEffects } from './compound-effects';
import { Spellcasting } from './rules/spellcasting';
import { Effects, type EffectContext } from './effects';
import { Targeting } from './rules/targeting';
import { Positions } from './rules/positions';
import { HitDicePool } from './rules/hit-dice-pool';
import { Lasting } from './rules/lasting';
import { Chain } from './rules/chain';
import { Touch } from './rules/touch';
import { SpellResistance } from './rules/spell-resistance';
import { Images } from './rules/images';
import { ShakingOff } from './rules/shaking-off';
import { Volley } from './rules/volley';
import type { Expressions } from './rules/expressions';
import type { ArenaAbility, Effect, Save } from 'kyr-lang';
import type { Fighter } from './model';
import { Fighting, type Combatant } from './rules/fighting';
import type { HookKey } from './rules/catalog-schema';
import { Perks } from './rules/perks';
import { PerkTriggers } from './rules/perk-triggers';

// A blow as an ability strikes it: with which of the body's weapons (the one in hand, unsaid), what it adds to the
// roll, and whether the one struck is denied their Dexterity against it.
type Blow = Pick<Extract<Effect, { kind: 'attack' }>, 'with' | 'toHit' | 'unguarded'>;

export class AbilityUse {
  static readonly weapon = ['melee', 'ranged'];
  // What an act may do with nobody it falls on.
  private static readonly aimless: ReadonlySet<Effect['kind']> = new Set(['defend', 'flee', 'travel']);
  // Category saves follow Orsino's handleSave: d20 (with allRolls) + the category's attribute modifier + level +
  // saveVersus<Category> + saveVersusAll ≥ DC; immunity succeeds; a fourth success in one category fails. Attribute
  // saves (a Kyr hazard's "dexterity save") add the attribute modifier and saveVersusAll.
  static save(roll: { save: Save; target: Fighter; difficulty: number }, expressions: Expressions,
    context: EffectContext) {
    const { save, target, difficulty } = roll;
    if (save.kind) { return Effects.save(target, save.kind, difficulty, { ...context, expressions }); }
    const actor = context.actor?.id ?? Effects.sourceId(context), turn = context.turn;
    const stat = Effects.scores(target)[save.stat as keyof ReturnType<typeof Effects.scores>];
    if (stat === undefined) { throw new Error(`Unknown saving stat ${save.stat}`); }
    const die = Fighting.d20(() => expressions.number('1d20'), Effects.modifiers(target));
    const modifier = Fighting.statMod(stat) + Effects.saveModifier(target);
    const total = die + modifier, success = total >= difficulty;
    context.events.push({ type: 'save', turn, actor, target: target.id, rolled: total, die, modifier, stat: save.stat,
      difficulty, success });
    return success;
  }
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
    const actor = context.actor;
    if (effect.group && actor) {
      return SpellTargets.pick(effect, actor, targetId, { fighters: context.recipients ?? context.fighters,
        area: context.aim?.area, level: context.castingLevel });
    }
    const candidates = actor ? Targeting.candidates(effect.target, actor, context.recipients ?? context.fighters)
      : context.recipients!.filter(f => effect.target === 'dead ally' ? f.hp === 0 : f.hp > 0);
    // An area falls on whoever stands where it reaches, friend or foe, not on whom its words name (see Positions).
    const chosen = context.aim && actor && Positions.spread(effect)
      ? context.aim.caught ?? Positions.caught(actor, context.aim.at, context.aim.area, context.fighters)
      : effect.target === 'random enemy' || effect.target === 'random enemies'
      ? context.drawn ??= SpellTargets.draw(effect, candidates, expressions, context)
      : Targeting.selected(effect.target) ? candidates.filter(f => f.id === targetId) : candidates;
    const chained = actor && effect.chain
      ? Chain.targets(effect, chosen, { actor, context, expressions }) : chosen;
    const eligible = chained.filter(f => Targeting.eligible(effect, f, actor, context.castingLevel));
    return HitDicePool.held(effect, eligible);
  }
  private static conditionMet(effect: Effect, actor: Fighter | undefined, context: EffectContext,
    expressions: Expressions): boolean {
    return !effect.when || expressions.condition(effect.when,
      actor ? Effects.context(actor, context.castingLevel) : context.values ?? {});
  }
  private static spend(actor: Fighter, ability: ArenaAbility, target: string) {
    const prior = actor.channel?.spell === ability.id ? actor.channel : undefined;
    if (prior?.targets.includes(target)) { throw new Error('Already targeted in this casting'); }
    if (!prior) { Spellcasting.spend(actor, ability); }
    delete actor.channel;
    const remaining = (prior?.remaining ?? ability.spell?.sustain ?? 1) - 1;
    if (remaining > 0) {
      actor.channel = { spell: ability.id, targets: [...prior?.targets ?? [], target], remaining };
    }
    // Not again this turn, or for its cooldown after; but a weapon strikes as often as its bearer has actions.
    if (ability.cooldown || !AbilityUse.weapon.includes(ability.id)) {
      // A creature's innate spell, with no slot to spend, rests twice its level in turns before it is cast again.
      const rests = ability.spell && actor.innate?.includes(ability.id) ? ability.spell.level * 2 : 0;
      actor.cooldowns[Metamagic.original(ability.id)] = Math.max(ability.cooldown ?? 0, rests) + 1;
    }
  }
  private static woundTargets(effects: Effect[], context: EffectContext): EffectContext {
    const actor = context.actor, fighters = context.recipients ?? context.fighters;
    if (!actor || effects[0]!.target === 'enemy') { return context; }
    const limit = Effects.context(actor, context.castingLevel).castingLevel!;
    const eligible = new Set(effects.flatMap(e => Targeting.candidates(e.target, actor, fighters)
      .filter(f => Targeting.eligible(e, f))));
    return { ...context, recipients: fighters.filter(f => eligible.has(f)).slice(0, limit) };
  }
  // Ability.perform: pay, give each target of an offensive spell its resist save, then resolve the effects in order;
  // the first effect that succeeds on no target ends the ability (a missed attack, a saved debuff).
  static perform(ability: ArenaAbility, chosenId: string, expressions: Expressions, context: EffectContext) {
    AbilityUse.validate(ability, context);
    // Split audiences share a single spell and slot. A touch selects one branch. A mass casting has one
    // allowance of creatures across both sides, in encounter order, before any save or resistance roll.
    const split = Targeting.wounds(ability.effects);
    if (split) { context = AbilityUse.woundTargets(ability.effects, context); }
    const actor = context.actor, outer = context.drawn, aimed = context.aim, area = actor && Positions.area(ability);
    const priorSpell = context.spell, priorCastId = context.spellCastId;
    const laid = context.applies, resisting = context.resisting; context.applies = AbilityUse.lays(ability.effects);
    context.drawn = undefined; context.aim = area ? { area, at: chosenId } : undefined;
    const targetId = (actor && AbilityUse.guard(ability, actor, chosenId, context.fighters)?.id) ?? chosenId;
    context.expressions = expressions; context.hook ??= AbilityUse.hooks.bind(AbilityUse);
    const effects = ability.effects.filter(effect => AbilityUse.conditionMet(effect, actor, context, expressions));
    // An ability with no effects (Orsino's wait), or whose conditions all fail, resolves without touching anyone.
    if (effects.length && effects.every(e => !AbilityUse.targets(e, targetId, expressions, context).length
      && !['defend', 'flee', 'travel'].includes(e.kind))) { throw new Error('No eligible ability target'); }
    if (actor && !context.free) { AbilityUse.spend(actor, ability, chosenId); }
    if (actor && ability.spell?.zoneDuration) { context.areas?.place(ability, actor, context); }
    context.spell = !!ability.spell;
    context.spellCastId = ability.spell
      ? `${priorCastId ?? context.turn}:${actor?.id ?? context.source?.id ?? 'source'}:${ability.id}:${context.events.length}`
      : undefined;
    context.resisting = ability.spell?.resistance ? new Map() : undefined;
    context.events.push({ type: 'action', turn: context.turn,
      command: { actor: actor?.id ?? Effects.sourceId(context), ability: ability.id, target: chosenId },
      source: context.source ?? { id: actor!.id, kind: 'ability' } });
    if (targetId !== chosenId) {
      context.events.push({ type: 'intercept', turn: context.turn, actor: targetId, target: chosenId });
    }
    const turned = SpellTurning.resolve(ability, targetId, context);
    const landed = turned === ability ? effects
      : turned.effects.filter(e => AbilityUse.conditionMet(e, actor, context, expressions));
    const resisted = AbilityUse.resisted({ ability, effects: landed, targetId, expressions, context,
      area: !!area || turned !== ability });
    let applied = 0, failed = 0;
    const touched = new Set<string>(), alive = new Set(context.fighters.filter(f => f.hp > 0).map(f => f.id));
    for (const [i, effect] of landed.entries()) {
      const targets = AbilityUse.targets(effect, targetId, expressions, context);
      let success = ['defend', 'flee', 'travel'].includes(effect.kind) && !targets.length;
      if (success) { Effects.apply(effect, actor!, 0, context); }
      const struck = Volley.of(effect) && actor ? AbilityUse.volley(effect, targets, expressions, context) : targets;
      for (const target of struck) {
        touched.add(target.id);
        const took = AbilityUse.effectOn(effect, target, { expressions, context, resisted: resisted.has(target.id),
          ability: Metamagic.original(ability.id) });
        if (took) { success = true; applied++; }
        if (took !== 'full') { failed++; }
      }
      // What follows a blow that missed is not done, unless it is a blow of the body's own (a bite after the blade:
      // the SRD's full attack, each blow its own roll).
      const next = landed[i + 1];
      if (!success && !split && !this.independent(effect, next)) { break; }
    }
    if (applied) { PerkTriggers.after(ability, actor, alive, context); }
    context.spell = priorSpell; context.spellCastId = priorCastId;
    if (!actor || !ApparentTime.held(actor)) { Reactions.cast(ability, actor, context); }
    context.drawn = outer; context.aim = aimed; context.applies = laid;
    context.spell = priorSpell; context.spellCastId = priorCastId; context.resisting = resisting;
    return { outcome: applied ? failed ? 'partial' as const : 'success' as const : 'failure' as const,
      actor: actor?.id, source: context.source?.id ?? actor!.id, targets: [...touched], mana: ability.cost ?? 0 };
  }
  private static pay(actor: Fighter, ability: ArenaAbility) {
    Spellcasting.spend(actor, ability);
    // Not again this turn, or for its cooldown after; but a weapon strikes as often as its bearer has actions.
    if (!ability.cooldown && AbilityUse.weapon.includes(ability.id)) { return; }
    // A creature's innate spell, with no slot to spend, rests twice its level in turns before it is cast again.
    const rests = ability.spell && actor.innate?.includes(ability.id) ? ability.spell.level * 2 : 0;
    actor.cooldowns[ability.id] = Math.max(ability.cooldown ?? 0, rests) + 1;
  }
  private static independent(effect: Effect, next?: Effect): boolean {
    return !!(effect.targetHitDice || effect.targetHp || effect.targetWithoutStatus || (next?.kind === 'attack' && next.with));
  }
  private static resisted(options: { ability: ArenaAbility; effects: Effect[]; targetId: string;
    expressions: Expressions; context: EffectContext; area: boolean }): Set<string> {
    const { ability, effects, targetId, expressions, context, area } = options;
    const resisted = new Set<string>(), actor = context.actor;
    if (ability.resist && actor) {
      const dc = expressions.amount(ability.resist.difficulty, Effects.context(actor, context.castingLevel));
      const touched = new Set(effects.flatMap(e => AbilityUse.targets(e, targetId, expressions, context)));
      for (const target of [...touched].filter(t => area || t.team !== actor.team)) {
        if (!SpellResistance.overcomes(target, context)) { continue; }
        if (Effects.save(target, ability.resist.kind, dc, context)) { resisted.add(target.id); }
      }
    }
    return resisted;
  }
  // Whom a volley lands on (Volley), each of its blows as it is about to be dealt: the chosen foe until it falls and
  // then the next standing, read one blow at a time, after the last landed. Any other effect lands on its targets once.
  private static *volley(effect: Effect, targets: Fighter[], expressions: Expressions, context: EffectContext) {
    for (const aimed of targets) {
      const blows = expressions.amount(effect.count!, Effects.context(context.actor!, context.castingLevel));
      for (let n = 0; n < blows; n++) {
        if (effect.target === 'self' && aimed.hp <= 0) { return; }
        const target = Volley.next(aimed, context.fighters);
        if (!target) { return; }
        yield target;
      }
    }
  }
  // A blow aimed at one enemy who is guarded strikes the guard instead, while the guard stands and can act: who, if
  // anyone, stands in its way. What cannot touch the guard goes by them (a ray that harms the dead alone, past a living
  // guard, to the corpse behind).
  static guard(ability: ArenaAbility, actor: Fighter, targetId: string, fighters: readonly Fighter[]):
    Fighter | undefined {
    const target = ability.effects.some(e => e.target === 'enemy' && !e.group) ? fighters.find(f => f.id === targetId) : undefined;
    if (!target || target.team === actor.team) { return undefined; }
    return target.statuses.filter(s => s.by && Conditions.of(s.id)?.guard)
      .map(s => fighters.find(f => f.id === s.by))
      .find(g => g && g.id !== target.id && g.hp > 0 && g.team === target.team
        && !g.statuses.some(s => Effects.skips(s.id))
        && ability.effects.some(e => e.target === 'enemy' && Targeting.eligible(e, g)));
  }
  private static partial(effect: Effect, target: Fighter, { context, expressions }: {
    context: EffectContext; expressions: Expressions }, values: Record<string, number>) {
    if (effect.kind === 'apply' && effect.save?.lesser) {
      Effects.apply({ ...effect, duration: effect.save.lesser }, target, 0, context);
      return true;
    }
    if (effect.kind === 'damage' && effect.survive) {
      Effects.apply(effect, target, expressions.harm(effect.survive, values), context);
      return true;
    }
    if (effect.kind !== 'kill' || !effect.survive) { return false; }
    Effects.damage(target, { amount: expressions.harm(effect.survive, values), type: 'untyped' }, context);
    if (effect.stun) {
      Effects.condition({ kind: 'apply', target: 'enemy', status: effect.stun, duration: 1 }, target, context);
    }
    return true;
  }
  private static dice(effect: Effect, target: Fighter) {
    if (effect.kind === 'damage' || effect.kind === 'drain') { return SpellTargets.damage(effect, target); }
    return 'amount' in effect && effect.kind !== 'summon' && effect.kind !== 'apply' ? effect.amount : undefined;
  }
  // One effect on one target (Ability.handleSingleEffect): whether it took hold fully, partly (halved by a save or a
  // resisted spell), or not at all.
  static effectOn(effect: Effect, target: Fighter, options: {
    expressions: Expressions; context: EffectContext; resisted?: boolean; ability?: string;
  }): 'full' | 'partial' | false {
    const { expressions, context } = options, actor = context.actor;
    if (target.hp === 0 && effect.kind !== 'revive') { return false; }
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
    if (effect.kind === 'apply' && effect.save && options.resisted) { return false; }
    let took: 'full' | 'partial' = 'full';
    const values = actor ? Effects.context(actor, context.castingLevel) : context.values ?? {};
    // A perk can make one ability hit harder (a thieves' guild's backstab).
    const harms = effect.kind === 'damage' || effect.kind === 'drain';
    const harder = actor && options.ability && harms ? Perks.abilityDamage(actor.traits, options.ability) : 1;
    // Never less than nothing (Expressions.harm): a cure by one of little Wisdom had thrown mid-fight (OR-10530).
    const dice = AbilityUse.dice(effect, target);
    const roll = dice ? Math.floor(expressions.harm(dice, values) * harder) : 0;
    const rolled = Chain.amount(effect, roll, target, context);
    let amount = rolled, landed = effect;
    if (options.resisted && effect.onResist) {
      if (effect.onResist === 'negate') { return false; }
      if (effect.kind === 'apply') {
        const duration = Math.floor(Lasting.laid(effect.duration, expressions, values) / 2);
        if (!duration) { return false; }
        landed = { ...effect, duration };
      }
      amount = Math.floor(amount / 2); took = 'partial';
    }
    if (effect.save) {
      const difficulty = expressions.amount(effect.save.difficulty, values);
      if (AbilityUse.save({ save: effect.save, target, difficulty }, expressions, context)) {
        // A partial save's lesser hold (see SaveOutcome), never on whoever is proof against it.
        const proof = !!effect.save.kind && Effects.immune(target, effect.save.kind);
        if (!proof && AbilityUse.partial(effect, target, options, values)) { return 'partial'; }
        if (effect.save.success !== 'half') { return false; }
        amount = Math.floor(amount / 2); took = 'partial';
      }
    }
    const sourceBound = effect.kind === 'apply' && Effects.status(effect.status).stacking === 'source-refresh';
    const effectContext = WeaponMagic.binds(effect) ? WeaponMagic.bound(context, target)
      : sourceBound && actor && !context.source ? { ...context,
        source: { id: `${actor.id}:${options.ability ?? 'hook'}`, kind: 'ability' as const } } : context;
    const start = context.events.length, protect = took === 'partial' && effect.save?.leaveOne;
    Effects.apply(protect ? { ...landed, leaveOne: true } : landed, target, amount, effectContext);
    ShakingOff.mark(effect, target, actor, { expressions, castingLevel: context.castingLevel });
    // Orsino's onHeal: the healer's own statuses answer its healing (a healer marked for judgment burns).
    if (effect.kind === 'heal' && actor) { AbilityUse.hooks(actor, 'onHeal', target, context); }
    if (took === 'partial' && harms) {
      const hit = context.events.slice(start).find(e => e.type === 'damage');
      if (hit?.type === 'damage' && hit.modifiers) { hit.modifiers.halfSave = true; hit.rolled = rolled; }
    }
    return took;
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
    if (!attacker.weapon.missile) { StrikeMagic.answer(target, actor, context); }
    AbilityUse.hooks(actor, 'onAttackHit', target, context);
    AbilityUse.ride(actor, target, attacker.weapon.onHit, context);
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
  static hooks(holder: Fighter, key: HookKey, subject: Fighter, context: EffectContext) {
    const effects = context.hooking ? [] : Effects.hooks(holder, key);
    if (!effects.length) { return; }
    const inner: EffectContext = { ...context, actor: holder, hooking: true };
    for (const effect of effects) {
      const target = effect.target === 'self' ? holder : subject;
      if (target.hp === 0 || holder.hp === 0 || !Targeting.eligible(effect, target)) { continue; }
      if (!AbilityUse.effectOn(effect, target, { expressions: context.expressions!, context: inner })) { break; }
    }
  }
}
