import type { EffectContext } from '../effect-context';
import type { Expressions } from './expressions';
import { Amounts } from './amounts';
import { Effecting } from './effecting';
import { Targeting } from './targeting';
import { Positions } from './positions';
import { Caches, type Area, type Effect } from 'kyr-lang';
import type { Fighter } from '../model';

// A harm with a count aimed at one chosen foe is a volley (Magic Missile: rules/magic-missile.md): so many separate
// blows, each thrown, dealt, resisted and told on its own, every one at the chosen foe; one still to come when it falls
// passes to the next foe standing, in the order the fight lists them, so a replay allocates alike. A harm without a
// count, or aimed at many, is one application as before.
export class Volley {
  static of(effect: Effect): boolean {
    return effect.kind === 'damage' && (effect.target === 'enemy' || effect.target === 'self') && !!effect.count;
  }
  static canSplit(e: Effect, actor: Fighter, fighters: Fighter[]) {
    return this.visible(e, actor, fighters).length >= 2 && this.several(e, Effecting.given.context(actor));
  }
  // Whether it throws two blows or more, as a rule. Asked at every look at what its caster could do, and a count read
  // by the grammar each time: kept by the level it is cast at, which is all that a count reads.
  private static weigh(key: string): number { return Caches.text(key) + 8; }
  private static readonly counts = Caches.make<string, boolean>({ name: 'volleys of two blows or more',
    layer: 'runtime', scope: 'process', weigh: Volley.weigh, most: 1024 });
  private static several(e: Effect, values: Record<string, number>): boolean {
    const text = Amounts.text(e.count!), level = values.castingLevel;
    if (level === undefined || /#(?!castingLevel\b)/.test(text)) { return Amounts.mean(text, values) >= 2; }
    const key = `${level} ${text}`;
    let had = this.counts.peek(key);
    if (had === undefined) { this.counts.set(key, had = Amounts.mean(text, values) >= 2); }
    return had;
  }
  private static visible(e: Effect, actor: Fighter, fighters: Fighter[]) {
    return Targeting.candidates('enemy', actor, fighters).filter(f =>
      Targeting.reaches(actor, f, e) && Targeting.eligible(e, f, actor));
  }
  // Who each blow of the volley falls on, as they are about to be dealt: the chosen foe, or the next standing.
  static next(chosen: Fighter, fighters: Fighter[]): Fighter | undefined {
    if (chosen.hp > 0) { return chosen; }
    return fighters.find(f => f.team === chosen.team && f.hp > 0);
  }
  // Whom a volley lands on (Volley), each of its blows as it is about to be dealt: the chosen foe until it falls and
  // then the next standing, read one blow at a time, after the last landed.
  static *targets(effect: Effect, targets: Fighter[], expressions: Expressions, context: EffectContext) {
    for (const aimed of targets) {
      const blows = expressions.amount(effect.count!, Effecting.given.context(context.actor!, context.castingLevel));
      const second = effect.splitVolley && this.visible(effect, context.actor!, context.fighters)
        .find(f => f.id !== aimed.id);
      for (let n = 0; n < blows; n++) {
        if (effect.splitVolley) {
          const chosen = second && n % 2 ? second : aimed;
          if (chosen.hp > 0) { yield chosen; }
          continue;
        }
        if (effect.target === 'self' && aimed.hp <= 0) { return; }
        const target = Volley.next(aimed, context.fighters);
        if (!target) { return; }
        yield target;
      }
    }
  }
  // A volley of ranged touches followed by a burst. All shots keep the same point of aim,
  // even if the first kills its target or collapses the front rank.
  static burst(effects: readonly Effect[], area?: Area) {
    const [shot, blast] = effects;
    if (area === 'burst' && effects.length === 2 && shot?.kind === 'damage' && shot.target === 'enemy'
      && shot.touch === 'ranged' && shot.count && blast?.kind === 'damage' && blast.target === 'enemies'
      && blast.save?.success === 'half') { return { shot, blast, count: shot.count }; }
    return;
  }
  static explode({ shot, blast, count }: NonNullable<ReturnType<typeof Volley.burst>>, actor: Fighter,
    context: EffectContext, strike: (effect: Effect, target: Fighter) => boolean) {
    const aim = context.aim!.at;
    const caught = Positions.caught(actor, aim, 'burst', context.fighters)
      .filter(f => Targeting.reaches(actor, f) && !Effecting.given.modifiers(f).untargetable);
    const primary = caught.find(f => f.id === aim);
    const shots = context.expressions!.amount(count, Effecting.given.context(actor, context.castingLevel));
    const direct = { ...blast };
    delete direct.save;
    for (let i = 0; i < shots; i++) {
      const hit = primary && primary.hp > 0 && strike(shot, primary);
      for (const f of caught) {
        if (f.hp > 0) { strike(hit && f === primary ? direct : blast, f); }
      }
    }
  }
}
