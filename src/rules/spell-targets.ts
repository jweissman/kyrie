import type { EffectContext } from '../effect-context';
import type { Expressions } from './expressions';
import type { Area, Effect } from 'kyr-lang';
import type { Fighter } from '../model';
import { ActorValues } from './actor-values';
import { CastingLevel } from './casting-level';
import { Effecting } from './effecting';
import { Lasting } from './lasting';
import { Positions } from './positions';
import { Targeting } from './targeting';

interface Among { fighters: Fighter[]; area?: Area | undefined; level?: number | undefined }
// One choice of a primary target. A thirty-foot group shares a battle zone. A spread uses the
// usual area, including friends. Filter before counting so a deaf witness costs no place in a wail.
export class SpellTargets {
  static validate(e: Effect) {
    if (e.kind === 'shift' && (!['press', 'rear', 'caster'].includes(e.destination)
      || !['ally', 'creature'].includes(e.target) || !e.group
      || (e.destination === 'caster' && e.target !== 'ally'))) { throw new Error('Invalid rank change'); }
    const g = e.group;
    if (!g) { return; }
    const scaled = 'hitDicePerLevel' in g ? g.hitDicePerLevel : 'creaturesPerLevel' in g ? g.creaturesPerLevel
      : 'levelsPerCreature' in g ? g.levelsPerCreature : 'limit' in g ? g.limit : 'hitPoints' in g ? g.hitPoints : 0;
    if (['all', 'hitPoints', 'creaturesPerLevel', 'hitDicePerLevel', 'levelsPerCreature', 'limit'].filter(k => k in g).length !== 1
      || e.chain || e.count || e.hitDice !== undefined || !['ally', 'creature', 'enemy', 'enemies'].includes(e.target)
      || ('all' in g ? g.all !== true : !Number.isSafeInteger(scaled) || scaled < 1)
      || ('levelsPerCreature' in g && g.plusCaster && (g.plusPrimary || e.target !== 'ally'))
      || ('divideDuration' in g && (g.divideDuration !== true || e.kind !== 'apply'))
      || ('hitPoints' in g && e.target !== 'enemies') || ('hitDicePerLevel' in g && e.target !== 'enemy')) {
      throw new Error('Invalid spell group');
    }
  }
  // Apportion one spell clock before resistance. Any watches left over go to the chosen creature first.
  static share(effect: Effect, targets: Fighter[], target: Fighter, context: EffectContext): Effect {
    if (effect.kind !== 'apply' || !effect.group || !('divideDuration' in effect.group)
      || targets.length < 2 || !context.actor) { return effect; }
    const level = context.castingLevel ?? CastingLevel.of(context.actor, ActorValues.hitDice(context.actor));
    const total = Lasting.at(effect.duration, level);
    const each = Math.floor(total / targets.length), left = total % targets.length;
    return { ...effect, duration: each + Number(targets.indexOf(target) < left) };
  }
  // Whom a grouped spell can be aimed at, of these. One chosen in no area is a place of its own in the group, so who
  // is fit for it is asked once and not again for each it might be aimed at.
  static aims(effect: Effect, actor: Fighter, targets: readonly Fighter[], at: Among): readonly Fighter[] {
    const g = effect.group!;
    if (at.area || effect.target === 'enemies' || 'hitPoints' in g || 'hitDicePerLevel' in g
      || ('levelsPerCreature' in g && g.plusCaster)) {
      return targets.filter(t => this.pick(effect, actor, t.id, at).length > 0);
    }
    const fit = this.fit(effect, actor, Targeting.candidates(effect.target, actor, at.fighters), at);
    return targets.filter(t => fit.includes(t));
  }
  private static fit(effect: Effect, actor: Fighter, available: Fighter[], { fighters, level }: Among): Fighter[] {
    return available.filter(f => Targeting.eligible(effect, f, actor, level)
      && (effect.kind !== 'shift' || Positions.canShift(effect, actor, f, fighters)));
  }
  static pick(effect: Effect, actor: Fighter, aim: string, { fighters, area, level }: Among) {
    const g = effect.group!;
    // An allied burst starts with its caster and fills from that rank, including the caster in the limit.
    const ward = area === 'burst' && effect.target === 'ally';
    if (ward && aim !== actor.id) { return []; }
    const anchored = area === 'burst' && effect.target === 'creature' && 'all' in g;
    const available = area && !ward && !anchored ? Positions.caught(actor, aim, area, fighters)
      .filter(f => !Effecting.given.modifiers(f).untargetable)
      : Targeting.candidates(effect.target, actor, fighters);
    const eligible = this.fit(effect, actor, available, { fighters, level });
    // Within a rank the chosen trigger is closest. Skip bodies too large for the remaining pool.
    if ('hitPoints' in g) {
      let left = g.hitPoints;
      return eligible.sort((a, b) => Number(b.id === aim) - Number(a.id === aim)).filter(f => {
        if (f.hp > left) { return false; }
        left -= f.hp;
        return true;
      });
    }
    if ('all' in g && effect.target === 'enemies') { return eligible; }
    const caster = level ?? CastingLevel.of(actor, ActorValues.hitDice(actor));
    // All in the same burst are equally close. Break ties in encounter order.
    const limit = 'creaturesPerLevel' in g ? caster * g.creaturesPerLevel
      // A low-level power still affects its primary target. Extra companions round down.
      : 'levelsPerCreature' in g ? this.companions(caster, g)
      : 'limit' in g ? g.limit : undefined;
    if ('levelsPerCreature' in g && g.plusCaster) {
      const party = eligible.filter(f => f !== actor).sort((a, b) => Number(b.id === aim) - Number(a.id === aim));
      return [...party.slice(0, limit), actor];
    }
    if (area && !ward && limit !== undefined) { return eligible.slice(0, limit); }
    const first = eligible.find(f => f.id === aim);
    if (!first) { return []; }
    const zone = Positions.zone(first, fighters);
    // An unwilling primary still costs a place. Never automatically give the boon to another foe.
    const wide = 'all' in g && g.acrossRanks;
    const others = eligible.filter(f => f !== first && (wide || Positions.zone(f, fighters) === zone)
      && (effect.target !== 'creature' || f.team === actor.team));
    if ('all' in g) { return [first, ...others]; }
    if (!('hitDicePerLevel' in g)) { return [first, ...others].slice(0, limit); }
    // After the chosen creature take the lightest first. Resistances and saves never refund a place.
    let left = caster * g.hitDicePerLevel - ActorValues.hitDice(first);
    if (left < 0) { return g.atLeastOne ? [first] : []; }
    const selected = [first];
    for (const next of others.sort((a, b) => ActorValues.hitDice(a) - ActorValues.hitDice(b))) {
      left -= ActorValues.hitDice(next);
      if (left < 0) { break; }
      selected.push(next);
    }
    return selected;
  }
  private static companions(level: number,
    group: { levelsPerCreature: number; plusPrimary?: true; plusCaster?: true }) {
    const n = Math.floor(level / group.levelsPerCreature);
    return group.plusPrimary ? 1 + n : group.plusCaster ? n : Math.max(1, n);
  }
  // Orsino's randomEnemies: distinct living enemies, as many as the count (one for a random enemy), from the seed.
  static draw(effect: Effect, candidates: Fighter[], expressions: Expressions,
    context: EffectContext): Fighter[] {
    const values = context.actor ? Effecting.given.context(context.actor, context.castingLevel) : context.values ?? {};
    const n = effect.target === 'random enemy' ? 1
      : Math.max(0, expressions.amount(effect.count ?? { kind: 'literal', value: 1 }, values));
    const pool = [...candidates], picked: Fighter[] = [];
    while (picked.length < Math.min(n, candidates.length)) {
      picked.push(...pool.splice(expressions.number(`1d${pool.length}`) - 1, 1));
    }
    return picked;
  }
  // Positive and negative energy share a single pool of recipients per casting.
  static audience(effects: Effect[], context: EffectContext): EffectContext {
    const actor = context.actor, fighters = context.recipients ?? context.fighters;
    if (!actor || Targeting.selected(effects[0]!.target)) { return context; }
    // Mass Heal has no count limit. Mass cures and inflictions share one allowance across both sides.
    if (Targeting.positive(effects) && effects.some(e => e.kind === 'remove')) { return context; }
    const limit = Effecting.given.context(actor, context.castingLevel).castingLevel!;
    const eligible = new Set(effects.flatMap(e => Targeting.candidates(e.target, actor, fighters)
      .filter(f => Targeting.eligible(e, f, actor))));
    return { ...context, recipients: fighters.filter(f => eligible.has(f)).slice(0, limit) };
  }
  // What is thrown for an effect on a target; nothing for one that has no amount of its own to throw.
  static dice(effect: Effect, target: Fighter) {
    if (effect.kind === 'damage' || effect.kind === 'drain') { return this.damage(effect, target); }
    return 'amount' in effect && effect.kind !== 'summon' && effect.kind !== 'apply' ? effect.amount : undefined;
  }
  static damage(effect: Extract<Effect, { kind: 'damage' | 'drain' }>, target: Fighter) {
    const variant = effect.kind === 'damage' && effect.against;
    return variant && variant.kinds.some(k => target.raceId === k || target.variations?.includes(k)
      || Targeting.bears(target, k)) ? variant.amount : effect.amount;
  }
}
