import type { ArenaAbility, Area, Effect } from 'kyr-lang';
import { AbilityIndex } from './ability-index';
import { Repertoire } from './repertoire';
import { SummonChoices } from './summon-choices';

// What an ability is, read of its effects once and not at every look at it: every fighter's every turn asks all of
// these of everything it could do, a forecast's trials a million times over, and an ability never changes.
// of: the summons it is one kind called by, if it is.
// area: the shape it covers, its own or that of the area it casts (a scroll of fireball).
// aiming: the effects that say whom it can be aimed at (in a burst the first harm may reach more than what rides on it:
// it is aimed at a place, and who stands there is asked after).
// lays: the conditions it lays on an ally; brings: it summons or travels; calls: a blow gathered that summons.
// pool, grouped: its first effect that so many Hit Dice bound, and its first on a group.
// ranged, kinds: whether every effect has a limit of whom it reaches, or a kind.
export class AbilityShape {
  private static readonly kept = new WeakMap<object, AbilityShape>();
  readonly of?: string; readonly area?: Area; readonly aiming: ArenaAbility['effects'];
  readonly lays: readonly string[]; readonly brings: boolean; readonly calls: boolean;
  readonly pool?: Effect; readonly grouped?: Effect; readonly ranged: boolean; readonly kinds: boolean;
  private constructor(a: Pick<ArenaAbility, 'id' | 'effects' | 'area'> & Partial<ArenaAbility>) {
    const { effects } = a, summons = effects.some(e => e.kind === 'summon');
    this.of = SummonChoices.base(a.id); this.area = AbilityShape.covers(a);
    this.aiming = a.spell?.centered || (this.area && effects.every(e => AbilityShape.spread(e))) ? [] : effects;
    this.lays = effects.flatMap(e => e.kind === 'apply' && e.target === 'ally' ? [e.status] : []);
    this.brings = summons || effects.some(e => e.kind === 'travel'); this.calls = summons && !!a.windup;
    this.pool = effects.find(e => e.hitDice !== undefined); this.grouped = effects.find(e => !!e.group);
    this.ranged = effects.length > 0 && effects.every(e => AbilityShape.within(e));
    this.kinds = effects.length > 0 && effects.every(e => AbilityShape.within(e)
      || !!(e.targetTrait ?? e.targetWithoutTrait ?? e.targetWithoutRace));
  }
  static of(a: Pick<ArenaAbility, 'id' | 'effects' | 'area'>): AbilityShape {
    let shape = this.kept.get(a);
    if (!shape) { this.kept.set(a, shape = new AbilityShape(a)); }
    return shape;
  }
  private static within(e: Effect): boolean {
    return !!(e.targetHitDice ?? e.targetHp ?? e.targetWithoutStatus);
  }
  // Whether an effect falls on whoever the area catches, rather than on whom it names (the one it aims at, itself).
  static spread(effect: Effect): boolean { return ['enemies', 'random enemies', 'all'].includes(effect.target); }
  private static covers(a: Pick<ArenaAbility, 'id' | 'effects' | 'area'>): Area | undefined {
    if (a.area) { return a.area; }
    const cast = a.effects.find(e => e.kind === 'cast');
    const inner = cast?.kind === 'cast' && cast.ability !== a.id
      ? AbilityIndex.find(Repertoire.given.abilities(), cast.ability) : undefined;
    return inner ? this.of(inner).area : undefined;
  }
}
