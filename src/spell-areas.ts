import type { ArenaAbility, Effect } from 'kyr-lang';
import type { BattleDraws } from './battle-draws';
import type { BattleState, Fighter } from './model';
import type { EffectContext } from './effect-context';
import { Effects } from './effects';
import { SpellTurning } from './spell-wards';
import { Lasting } from './rules/lasting';
import { Positions, type Zone } from './rules/positions';
import { Targeting } from './rules/targeting';
import type { AbilityUse } from './ability-use';

interface ActiveArea {
  ability: ArenaAbility; zone: Zone; caster: string; turn: number; remaining: number; values: Record<string, number>;
}

// A stationary burst belongs to a place in this battle. The first exposure is the cast itself.
// Later rounds take their occupants afresh, even after the original target or caster has fallen.
export class SpellAreas {
  private active: ActiveArea[] = [];
  get any(): boolean { return this.active.length > 0; }

  static validate(a: ArenaAbility) {
    const d = a.spell?.zoneDuration;
    if (d === undefined) { return; }
    if (!d || Lasting.problem(d) || a.area !== 'burst' || a.spell?.sustain || a.spell?.resistance || a.resist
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
  place(ability: ArenaAbility, caster: Fighter, context: EffectContext) {
    const aim = context.aim, at = context.fighters.find(f => f.id === aim?.at);
    if (!aim || !at) { return; }
    const values = Effects.context(caster, context.castingLevel);
    const remaining = Lasting.laid(ability.spell!.zoneDuration!, context.expressions, values);
    const zone = Positions.zone(at, context.fighters);
    // Resolve every effect against the same occupants. A death can collapse a rear into the press.
    aim.caught = this.occupants(zone, caster.id, context.fighters);
    if (remaining > 0) {
      this.active.push({ ability, caster: caster.id, turn: context.turn, zone, remaining, values });
    }
  }
  private occupants(zone: Zone, caster: string, fighters: Fighter[]) {
    return fighters.filter(f => f.id !== caster && f.hp > 0 && Positions.zone(f, fighters) === zone
      && !Effects.modifiers(f).untargetable);
  }
  // Grant the coming round just before the ordinary decrement. Spent wards expire before the next pulse.
  renew(living: Fighter[]) {
    this.active = this.active.filter(area => --area.remaining > 0);
    for (const { ability, zone, caster } of this.active) {
      for (const e of ability.effects) {
        if (e.kind !== 'apply' || (e.save && e.duration === 1)) { continue; }
        for (const f of this.occupants(zone, caster, living)) {
          const held = f.statuses.find(s => s.id === e.status);
          if (!held || SpellTurning.ward(ability, undefined, f) || !Targeting.eligible(e, f)) { continue; }
          // A lasting exposure rolls its recovery once. The countdown starts on leaving the area.
          if (e.save) { held.remaining++; } else { held.remaining = Math.max(2, held.remaining); }
        }
      }
    }
  }
  // A new round is neither another cast nor another action. Roll the original DC against present defences.
  // An area has its own stream for each occupant, independent of initiative and of the other occupants.
  advance(context: EffectContext, round: number, draws: BattleDraws, apply: typeof AbilityUse.effectOn) {
    for (const { ability, zone, caster, turn, values } of this.active) {
      const occupants = this.occupants(zone, caster, context.fighters);
      const tick = { ...context, spell: true, values, castingLevel: values.castingLevel!,
        source: { id: ability.id, kind: 'ability' as const } };
      for (const f of occupants) {
        const key = `${round}:area:${turn}:${draws.of(caster)}:${ability.id}:${draws.of(f.id)}`;
        const expressions = context.expressions!.keyed(key);
        for (const e of ability.effects) {
          if (!f.hp || SpellTurning.ward(ability, undefined, f) || !Targeting.eligible(e, f)) { continue; }
          // Continuous cover does not lift and descend again at every round boundary.
          const held = e.kind === 'apply' && (!e.save || e.duration !== 1)
            && f.statuses.some(s => s.id === e.status);
          if (held) { continue; }
          apply(e, f, { context: tick, expressions, ability: ability.id });
        }
      }
    }
    context.expressions!.keyed(`${round}:round`);
  }
}
