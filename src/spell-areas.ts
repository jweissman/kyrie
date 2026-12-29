import type { ArenaAbility, Effect } from 'kyr-lang';
import type { BattleDraws } from './battle-draws';
import type { BattleState, Fighter } from './model';
import type { EffectContext } from './effect-context';
import { Effects } from './effects';
import { SpellTurning } from './spell-wards';
import { Dispel } from './rules/dispel';
import { Amounts } from './rules/amounts';
import { Lasting } from './rules/lasting';
import { Positions, type Zone } from './rules/positions';
import { SpellTargets } from './rules/spell-targets';
import { Targeting } from './rules/targeting';
import type { AbilityUse } from './ability-use';

interface Trigger extends Pick<EffectContext, 'resisting' | 'spellCastId' | 'storedSpell'> {
  origin: Fighter; inside: Set<string>; left: number;
}
interface ActiveArea {
  entry?: Trigger; pulse?: Trigger; ethereal: boolean; identity: string;
  ability: ArenaAbility; zone: Zone; caster: string; turn: number; remaining: number; values: Record<string, number>;
}

// A stationary burst belongs to a place in this battle. The first exposure is the cast itself.
// Later rounds take their occupants afresh, even after the original target or caster has fallen.
export class SpellAreas {
  private active: ActiveArea[] = [];
  contains(identity: string): boolean { return this.active.some(a => a.identity === identity); }
  get any(): boolean { return this.active.length > 0; }

  static validate(a: ArenaAbility) {
    const d = a.spell?.zoneDuration;
    if (a.spell?.ignition && (!a.spell.onEntry || a.effects.length !== 1
      || a.effects[0]?.kind !== 'apply' || !Amounts.valid(Amounts.text(a.spell.ignition)))) {
      throw new Error('Ignition needs one entry condition and a damage roll');
    }
    if (a.spell?.onEntry) {
      if (!d || Lasting.problem(d) || a.area !== 'burst' || a.spell.sustain || a.resist || !a.effects.length
        || a.effects.some(e => e.target !== 'enemies' || !e.save || !['kill', 'apply', 'damage'].includes(e.kind)
          || e.group && (a.effects.length !== 1 || !('hitPoints' in e.group)))) {
        throw new Error('Invalid entry effect');
      }
      return;
    }
    if (d === undefined) { return; }
    if (!d || Lasting.problem(d) || a.area !== 'burst' || a.spell?.sustain || a.resist
      || !a.effects.length || !a.effects.every(e => this.repeatable(e))) {
      throw new Error('A lingering burst needs a duration and direct area effects with individual saves');
    }
  }
  private static repeatable(e: Effect): boolean {
    if ((e.target !== 'enemies' && e.target !== 'all') || e.group || e.touch || e.chain || e.when
      || e.onResist || e.hitDice || e.rolledHitDice
      || e.targetHitDice?.casterMinus !== undefined || e.save?.again || e.count) { return false; }
    return e.kind === 'damage' || (e.kind === 'apply' && !e.clock
      && (e.duration === 1 || (e.save !== undefined && !Lasting.problem(e.duration)))
      && !e.amount && !e.escape && Effects.status(e.status).lifetime === 'encounter');
  }
  read(): NonNullable<BattleState['areas']> {
    return this.active.map(({ ability, zone, remaining }) =>
      ({ spell: ability.id, name: ability.name, zone, remaining }));
  }
  // Resolve the place once per paid casting, even if every occupant is immune.
  cast(ability: ArenaAbility, caster: Fighter, context: EffectContext) {
    if (ability.spell?.zoneDuration) { this.place(ability, caster, context); return; }
    if (!this.any) { return; }
    const effect = ability.effects.find(e => e.kind === 'remove' && e.dispel);
    const gust = ability.id === 'gust_of_wind';
    const dispel = effect?.kind === 'remove' && effect.dispel;
    if (!gust && !dispel) { return; }
    const cap = dispel === 'all' ? 'all' : dispel === 'greater' ? 20 : 10;
    const at = context.fighters.find(f => f.id === context.aim?.at);
    if (!at) { return; }
    const zone = Positions.zone(at, context.fighters), plane = Targeting.ethereal(caster);
    const ended = this.active.filter(a => {
      if (a.zone !== zone || a.ethereal !== plane) { return false; }
      if (gust) {
        return a.ability.effects.some(e => e.kind === 'apply' && ['fogged', 'thick_fog', 'in_sleet'].includes(e.status));
      }
      if (cap === 'all') { return true; }
      if (['prismatic_wall', 'prismatic_sphere', 'prismatic_sphere_divine'].includes(a.ability.id)) { return false; }
      return Dispel.check({ identity: a.identity, caster: a.caster, level: a.values.castingLevel! }, context, cap);
    });
    this.active = this.active.filter(a => !ended.includes(a));
    for (const a of ended) { this.uncover(a, context); }
  }
  // Fire consumes the strands in the struck rank. Release only those held by that casting.
  // Remove the area first so its own fire cannot light it twice.
  ignite(target: Fighter, context: EffectContext) {
    if (context.spellProfile?.creaturesOnly || !context.expressions
      || !this.active.some(a => a.ability.spell?.ignition)) { return; }
    const zone = Positions.zone(target, context.fighters), plane = Targeting.ethereal(target);
    const burning = this.active.filter(a => a.zone === zone && a.ethereal === plane && a.ability.spell?.ignition);
    this.active = this.active.filter(a => !burning.includes(a));
    for (const area of burning) {
      this.release(area, context);
    }
  }
  private release(area: ActiveArea, context: EffectContext) {
    for (const f of context.fighters) {
      const held = f.statuses.find(s => s.dispelGroup === area.identity);
      if (!held) { continue; }
      held.remaining = 0;
      Effects.expire(f, s => s === held, context);
      const amount = context.expressions!.numberAt('burn:' + area.identity + ':' + f.id,
        Amounts.text(area.ability.spell!.ignition!), area.values);
      Effects.damage(f, { amount, type: 'fire', triggers: false },
        { ...context, actor: area.entry!.origin, storedSpell: true, areas: undefined });
    }
  }
  // Cover vanishes with its last source. Exposures with recovery rolls run on their own clocks.
  private uncover(a: ActiveArea, context: EffectContext) {
    const { zone, ethereal } = a;
    for (const effect of a.ability.effects) {
      if (effect.kind !== 'apply' || effect.duration !== 1 || effect.save) { continue; }
      const others = this.active.filter(b => b.zone === zone && b.ethereal === ethereal
        && b.ability.effects.some(e => e.kind === 'apply' && e.status === effect.status));
      for (const f of this.occupants(zone, a.caster, context.fighters, ethereal)) {
        if (!others.some(b => b.caster !== f.id)) { Dispel.counter(effect.status, f, context); }
      }
    }
  }
  private place(ability: ArenaAbility, caster: Fighter, context: EffectContext) {
    const aim = context.aim, at = context.fighters.find(f => f.id === aim?.at);
    if (!aim || !at) { return; }
    const values = Effects.context(caster, context.castingLevel);
    const remaining = Lasting.laid(ability.spell!.zoneDuration!, context.expressions, values);
    const zone = Positions.zone(at, context.fighters);
    // Resolve every effect against the same occupants. A death can collapse a rear into the press.
    aim.caught = this.occupants(zone, caster.id, context.fighters, Targeting.ethereal(caster));
    const entry = ability.spell?.onEntry ? this.trigger(ability, caster, aim.caught, context) : undefined;
    if (remaining > 0 && (!entry || entry.left > 0)) {
      const pulse = !entry && (ability.spell?.resistance || ability.spell?.contestLevel)
        ? this.trigger(ability, caster, aim.caught, context) : undefined;
      this.active.push({ ability, pulse, identity: context.spellCastId!, caster: caster.id, turn: context.turn,
        zone, remaining, values,
        ethereal: Targeting.ethereal(caster), ...entry && { entry } });
    }
  }
  // Reserve the same bodies as the initial cast, before a casualty can change the ranks.
  private trigger(a: ArenaAbility, caster: Fighter, caught: Fighter[], context: EffectContext): Trigger {
    const e = a.effects[0]!, group = e.group;
    const left = group && 'hitPoints' in group ? group.hitPoints - SpellTargets.pick(e, caster, context.aim!.at,
      { fighters: context.fighters, area: a.area }).reduce((sum, f) => sum + f.hp, 0) : Infinity;
    return { left, storedSpell: context.storedSpell, resisting: context.resisting, spellCastId: context.spellCastId,
      inside: new Set(caught.filter(f => Targeting.reaches(caster, f)).map(f => f.id)),
      origin: { ...caster, statuses: [...caster.statuses] } };
  }
  private arrivals(entry: Trigger, present: Fighter[], e: Effect) {
    const arrived = present.filter(f => !entry.inside.has(f.id));
    entry.inside = new Set(present.map(f => f.id));
    return arrived.filter(f => {
      if (!Targeting.eligible(e, f, entry.origin) || f.hp > entry.left) { return false; }
      entry.left -= f.hp;
      return true;
    });
  }
  private occupants(zone: Zone, caster: string, fighters: Fighter[], ethereal: boolean) {
    return fighters.filter(f => f.id !== caster && f.hp > 0 && Positions.zone(f, fighters) === zone
      && Targeting.ethereal(f) === ethereal && !Effects.modifiers(f).untargetable);
  }
  // Grant the coming round just before the ordinary decrement. Spent wards expire before the next pulse.
  renew(living: Fighter[]) {
    this.active = this.active.filter(area =>
      living.some(f => f.channel?.holding === area.identity) || --area.remaining > 0);
    // Overlapping clouds hold one recovery clock. Grant at most one extra round to each condition.
    const renewed = new Set<Fighter['statuses'][number]>();
    for (const { ability, zone, caster, entry, ethereal } of this.active) {
      if (entry && !ability.spell?.lingers) { continue; }
      for (const e of ability.effects) {
        if (e.kind !== 'apply' || (e.save && e.duration === 1)) { continue; }
        for (const f of this.occupants(zone, caster, living, ethereal)) {
          const held = f.statuses.find(s => s.id === e.status && (!entry || s.dispelGroup === entry.spellCastId));
          if (!held || renewed.has(held) || SpellTurning.ward(ability, undefined, f)
            || !Targeting.eligible(e, f)) { continue; }
          renewed.add(held);
          // A lasting exposure rolls its recovery once. The countdown starts on leaving the area.
          if (e.save) { held.remaining++; } else { held.remaining = Math.max(2, held.remaining); }
        }
      }
    }
  }
  // A new round is neither another cast nor another action. Roll the original DC against present defences.
  // An area has its own stream for each occupant, independent of initiative and of the other occupants.
  advance(context: EffectContext, round: number, draws: BattleDraws, apply: typeof AbilityUse.effectOn) {
    for (const { ability, zone, caster, turn, values, entry, pulse, ethereal } of this.active) {
      const source = entry ?? pulse;
      const present = this.occupants(zone, caster, context.fighters, ethereal);
      const occupants = entry ? this.arrivals(entry, present, ability.effects[0]!) : present;
      const tick = { ...context, spell: true, spellProfile: ability.spell, values, castingLevel: values.castingLevel!,
        ...source && { actor: source.origin, hooking: true, storedSpell: source.storedSpell,
          resisting: source.resisting, spellCastId: source.spellCastId },
        source: { id: ability.id, kind: 'ability' as const } };
      for (const f of occupants) {
        const key = `${round}:area:${turn}:${draws.of(caster)}:${ability.id}:${draws.of(f.id)}`;
        const expressions = context.expressions!.keyed(key);
        for (const e of ability.effects) {
          if (!f.hp || SpellTurning.ward(ability, source?.origin, f) || !Targeting.eligible(e, f)) { continue; }
          // Continuous cover does not lift and descend again at every round boundary.
          const held = e.kind === 'apply' && (!e.save || e.duration !== 1)
            && f.statuses.some(s => s.id === e.status);
          if (!entry && held) { continue; }
          apply(e, f, { context: { ...tick, expressions }, expressions, ability: ability.id });
        }
      }
    }
    this.active = this.active.filter(a => !a.entry || a.entry.left > 0);
    context.expressions!.keyed(`${round}:round`);
  }
}
