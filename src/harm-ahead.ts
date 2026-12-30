import { SpellTurning } from './spell-wards';
import { SpellTargets } from './rules/spell-targets';
import type { ArenaAbility, Effect } from 'kyr-lang';
import { AbilityUse } from './ability-use';
import { AttackRoutine } from './attack-routine';
import { Effects } from './effects';
import { KindDefenses, type Hit } from './kind-defenses';
import type { Fighter } from './model';
import type { Reckoned } from './reckoned';
import { Amounts } from './rules/amounts';
import { Fighting } from './rules/fighting';
import type { Dice } from './rules/modifiers';
import { Perks } from './rules/perks';
import { Volley } from './rules/volley';

export type Harm = [least: number, most: number];
type Blow = Extract<Effect, { kind: 'attack' }>;
type Dealt = Extract<Effect, { kind: 'damage' | 'drain' }>;
type End = 'least' | 'highest';
// One harm of an act: what it costs at either end, and whether it falls wherever the blow before it did.
interface Part { harm: Harm; sure: boolean }
// A blow and what follows from it. own: struck whether the blow before it landed or not (a bite after the blade).
interface Struck { parts: Part[]; own: boolean }

// What an act will likely cost the one foe it is aimed at, before it is chosen and with no die thrown (OR-11182, the
// owner's "a projection of how much damage an attack is likely to cause"): the least and the most of it, its dice at
// their lowest and at their highest, through that foe's own defenses (immunity, resistance, reduction), as
// Effects.damage would deal it.
// - It is what a blow that lands does: a miss, or a save that throws the whole of it off, costs nothing, and the row's
//   odds say how likely that is. A save that only halves it is in the least; a telling blow's more is not in the most.
// - Of several blows the least is one landing alone, the most all of them.
// - What stands before the foe's hit points (Pools) is not taken off it: a client draws the barrier beside it.
export class HarmAhead {
  // known: the striker's dice as reckoned for the row's page, one reading for all its acts and foes.
  static of(ability: ArenaAbility, known: Reckoned, target: Fighter): Harm | undefined {
    if (known.actor.team === target.team || target.hp === 0
      || SpellTurning.ward(ability, known.actor, target)) { return undefined; }
    const [first, ...rest] = new HarmAhead(ability, known, target).struck();
    if (!first) { return undefined; }
    const all = [first, ...rest].flatMap(s => s.parts);
    const alone = [first, ...rest.filter(s => s.own)].map(s => HarmAhead.alone(s.parts));
    return [HarmAhead.fewest(alone), all.reduce((n, p) => n + p.harm[1], 0)];
  }
  // The least of one blow landed: what surely follows from it, or where all of it hangs on a save, the least of that.
  private static alone(parts: readonly Part[]): number {
    const sure = parts.filter(p => p.sure);
    return sure.length ? sure.reduce((n, p) => n + p.harm[0], 0) : this.fewest(parts.map(p => p.harm[0]));
  }
  private static fewest(all: readonly number[]): number { return all.reduce((a, b) => Math.min(a, b), Infinity); }
  private readonly actor: Fighter;
  private constructor(private readonly ability: ArenaAbility, private readonly known: Reckoned,
    private readonly target: Fighter) { this.actor = known.actor; }
  private struck(): Struck[] {
    const out: Struck[] = [], { ability, known } = this;
    for (const e of ability.effects) {
      if (!HarmAhead.aimed.has(e.target) || (e.when && !known.holds(e.when))) { continue; }
      if (e.kind === 'attack') {
        // A kind's routine is each of its weapons, a roll each (AttackRoutine).
        for (const [i, armed] of AttackRoutine.armed(this.actor, ability.id).entries()) {
          const parts = this.blow(e, armed);
          if (parts.length) { out.push({ parts, own: i > 0 || !!e.with }); }
        }
      } else if (HarmAhead.deals(e)) {
        const last = out.at(-1), dealt = this.dealt(e);
        if (last) { last.parts = [...last.parts, ...dealt]; } else { out.push({ parts: dealt, own: false }); }
      }
    }
    return out;
  }
  // The targets that take in the one aimed at: one drawn at random may be another.
  private static readonly aimed = new Set<Effect['target']>(['enemy', 'enemies', 'all', 'creature']);
  private static deals(e: Effect): e is Dealt { return e.kind === 'damage' || e.kind === 'drain'; }
  // A weapon's blow (AbilityUse.attack), and the harm its bearer's hooks and its own riders add where it lands.
  private blow(effect: Blow, armed: Fighter): Part[] {
    const { attacker } = AbilityUse.meeting(armed, this.target, effect);
    if (!attacker) { return []; }
    const { weapon, modifiers } = attacker, dice = Amounts.of(weapon.damage);
    const harm = this.ends(end => this.through({ amount: Fighting.weaponDamage(attacker, this.known[end](dice), false,
      this.dice(modifiers.bonusMeleeDamage, end)).amount, type: weapon.type, tags: Fighting.tags(weapon),
    ...weapon.damageBonus !== undefined ? { least: true as const } : {} }, end));
    return [{ harm, sure: true }, ...[...Effects.hooks(this.actor, 'onAttackHit'), ...weapon.onHit ?? []]
      .filter(e => e.target !== 'self').filter(HarmAhead.deals).flatMap(e => this.dealt(e))];
  }
  // A harm dealt of itself, once or as a volley, halved at the least where a save halves it.
  private dealt(e: Dealt): Part[] {
    const harder = Perks.abilityDamage(this.actor.traits, this.ability.id);
    const halves = Number(e.save?.success === 'half') + Number(!!this.ability.resist && e.onResist === 'half');
    const sure = !e.touch && (!e.save || e.save.success === 'half') && !(this.ability.resist && e.onResist === 'negate');
    const harm = this.ends(end => {
      let amount = Math.floor(this.known[end](SpellTargets.damage(e, this.target)) * harder);
      for (let i = 0; i < halves && end === 'least'; i++) { amount = Math.floor(amount / 2); }
      const through = this.through(KindDefenses.blow(e, amount, e.kind === 'drain' ? 'necrotic' : undefined), end);
      return e.save?.leaveOne && end === 'least' ? Math.min(through, this.target.hp - 1) : through;
    });
    const burst = Volley.burst(this.ability.effects, this.ability.area);
    const times = burst ? this.known.highest(burst.count) : Volley.of(e) ? this.known.highest(e.count!) : 1;
    return Array.from({ length: e.splitVolley ? Math.ceil(times / 2) : times }, () => ({ harm, sure }));
  }
  private ends(of: (end: End) => number): Harm { return [of('least'), of('highest')]; }
  // Through the foe's defenses (Effects.damage): the striker's own bonus added, a guard's dice at their most for the
  // least harm and at their least for the most, and the share the foe throws back taken off.
  private through(hit: Hit, end: End): number {
    const spell = !!this.ability.spell, own = Effects.modifiers(this.actor);
    const bonus = this.dice(own.bonusDamage, end) + (spell ? own.bonusSpellDamage ?? 0 : 0);
    const { amount } = KindDefenses.through(this.target, { ...hit, bonus }, spell,
      text => this.known[end === 'least' ? 'highest' : 'least']({ kind: 'deem', expression: text }));
    const back = hit.type === 'true' ? 0 : Effects.modifiers(this.target).reflectDamagePercent ?? 0;
    return Math.floor(amount * (1 - back));
  }
  private dice(value: Dice | undefined, end: End): number {
    return typeof value === 'string' ? this.known[end](Amounts.of(value)) : value ?? 0;
  }
}
