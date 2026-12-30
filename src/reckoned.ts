import { Caches, type Amount, type ArenaAbility } from 'kyr-lang';
import { AbilityUse } from './ability-use';
import { Content } from './content';
import { Effects } from './effects';
import type { BattleState, Fighter } from './model';
import { Quarry } from './quarry';
import { AbilityIndex } from './rules/ability-index';
import { Expressions } from './rules/expressions';

// A blow or a call gathered against a side: by whom, and what it is worth to undo it. at: whom of the side a blow is
// aimed at (none for a call).
export interface Threat { foe: Fighter; worth: number; at?: Fighter }
// What a fighter's harm and mending come to, its dice at their mean, their least or their most, as it stands: for one
// choice of the tactics', which weighs dozens of commands by the same few amounts and asked each of them again for
// every one (OR-10492). Made for a choice and let go with it, since what a fighter is moves with every act.
export class Reckoned {
  private static minimumRoll(count: number): number { return count; }
  private static maximumRoll(count: number, sides: number): number { return count * sides; }
  private static averageRoll(count: number, sides: number): number { return count * (sides + 1) / 2; }
  private static readonly maximum = new Expressions('tactics-maximum', { roll: Reckoned.maximumRoll });
  private static readonly minimum = new Expressions('tactics-minimum', { roll: Reckoned.minimumRoll });
  private static readonly average = new Expressions('tactics-average', { roll: Reckoned.averageRoll });
  private static weighed(key: string): number { return 2 * Caches.text(key) + 64; }
  // An expression with its dice written out at their mean, or at their most, by which and the expression.
  private static readonly texts = Caches.make<string, Amount>({ name: 'amounts with their dice written out',
    layer: 'runtime', scope: 'process', weigh: Reckoned.weighed, most: 1000 });
  private readonly meant = new Map<string, number>();
  private readonly most = new Map<string, number>();
  private readonly fewest = new Map<string, number>();
  private readonly blows = new Map<string, { lands: number; harm: number }>();
  private read?: Record<string, number>;
  private prey?: { of: string | undefined };
  private threats?: readonly Threat[];
  private waiting?: readonly ArenaAbility[];
  private catalog?: AbilityIndex;
  constructor(readonly actor: Fighter) {}
  private get context(): Record<string, number> { return this.read ??= Effects.context(this.actor); }
  // What a heal mends on the average, its dice at their mean at the actor's values (a cure of one point mends one: a
  // hurt vitalist had spent every turn on its one-point cantrip, srd-proving-cases.md case 51), or a harm does.
  mean(amount: Amount): number {
    return this.once(this.meant, amount, () => Reckoned.average.harm(Reckoned.written('mean', amount,
      (n, d) => n * (d + 1) / 2, text => `round(${text})`), this.context));
  }
  // The most an amount comes to: its dice at their highest (3d6 is eighteen).
  highest(amount: Amount): number {
    return this.once(this.most, amount, () => Reckoned.maximum.harm(Reckoned.written('most', amount,
      (n, d) => n * d, text => text), this.context));
  }
  // And the least: its dice at their lowest (3d6 is three).
  least(amount: Amount): number {
    return this.once(this.fewest, amount, () => Reckoned.minimum.harm(Reckoned.written('least', amount,
      n => n, text => text), this.context));
  }
  // Whom its kind would go for (Quarry.of), and what is gathered against its side (HeavyBlow.answers), as the fight
  // stands: the same whichever of its commands is weighed, and worked out again for each of them (OR-8587).
  quarry(state: BattleState): string | undefined { return (this.prey ??= { of: Quarry.of(state, this.actor) }).of; }
  against(reckon: () => readonly Threat[]): readonly Threat[] { return this.threats ??= reckon(); }
  // One of the catalog's abilities (Content.ability), the catalog asked for once a choice.
  ability(id: string): ArenaAbility | undefined {
    return (this.catalog ??= AbilityIndex.of(Content.abilities)).byId.get(id)?.a;
  }
  // Those of its abilities that wait on a condition, and are rested.
  get techniques(): readonly ArenaAbility[] {
    return this.waiting ??= this.actor.abilities.flatMap(id => {
      const a = this.ability(id);
      return a?.requires && !this.actor.cooldowns?.[id] ? [a] : [];
    });
  }
  // Whether what an effect waits on holds of the actor (Effect's when); or, with facts beside its values, a leaning.
  holds(condition: string, facts?: Record<string, number>): boolean {
    return Reckoned.average.condition(condition, facts ? { ...this.context, ...facts } : this.context);
  }
  // How much of what one has left the actor's own blow takes on the average, by the chance that it lands.
  blow(target: Fighter): number {
    const { lands, harm } = this.odds(target);
    return lands * Math.min(1, harm / target.hp);
  }
  // The chance that the actor's own blow lands.
  lands(target: Fighter): number { return this.odds(target).lands; }
  // What the actor's own blow does one it lands on, on the average.
  harm(target: Fighter): number { return this.odds(target).harm; }
  private odds(target: Fighter): { lands: number; harm: number } {
    let odds = this.blows.get(target.id);
    if (!odds) {
      const dice = Effects.combatant(this.actor).weapon.damage;
      this.blows.set(target.id, odds = AbilityUse.odds(this.actor, target, this.mean({ kind: 'deem', expression: dice })));
    }
    return odds;
  }
  private once(kept: Map<string, number>, amount: Amount, reckon: () => number): number {
    const key = amount.kind === 'literal' ? `=${amount.value}` : amount.expression;
    let value = kept.get(key);
    if (value === undefined) { kept.set(key, value = reckon()); }
    return value;
  }
  private static written(as: 'mean' | 'most' | 'least', amount: Amount, die: (n: number, d: number) => number,
    whole: (text: string) => string): Amount {
    if (amount.kind === 'literal') { return amount; }
    const key = `${as}:${amount.expression}`;
    let out = Reckoned.texts.get(key);
    if (!out) {
      const text = amount.expression.replace(/(\d*)d(\d+)/g, (_, n: string, d: string) => `(${die(Number(n || 1), Number(d))})`);
      Reckoned.texts.set(key, out = { kind: 'deem', expression: whole(text) });
    }
    return out;
  }
}
