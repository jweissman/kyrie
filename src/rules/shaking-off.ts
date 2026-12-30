import { Fighting } from './fighting';
import { ActorValues } from './actor-values';
import { Conditions } from '../ports/conditions';
import type { Attribute } from './catalog-schema';
import { Effecting } from './effecting';
import type { EffectContext } from '../effect-context';
import type { Expressions } from './expressions';
import type { Effect } from 'kyr-lang';
import type { Fighter } from '../model';

// A hold shaken off (the SRD's Hold Person: "each round on its turn, the subject may attempt a new saving throw to end
// the effect"): a condition laid by a save marked `again` keeps the save and its difficulty, and its holder, on each
// turn it loses to it, saves again; a success ends it, and the turn is spent on the effort.
export class ShakingOff {
  // A pattern holds only the conditions laid by this casting. Each other clock keeps running.
  static round(living: Fighter[], context: EffectContext) {
    const held = new Set<string>();
    for (const f of living) { if (f.channel?.holding) { held.add(f.channel.holding); } }
    for (const f of living) {
      for (const s of f.statuses) {
        if (s.clock || s.waits || Conditions.of(s.id)?.braces) { continue; }
        if (s.dispelGroup && held.has(s.dispelGroup)) { continue; }
        s.remaining--;
      }
      Effecting.given.expire(f, s => !s.clock, context);
    }
  }
  // A rout can name both a summoner and a creature already removed with its owner.
  static depart(actor: Fighter, context: EffectContext): boolean {
    const at = context.fighters.indexOf(actor);
    if (at < 0) { return false; }
    context.fighters.splice(at, 1);
    this.release(actor, context);
    return true;
  }
  // A physical hold ends on death or departure. A spell hand can outlive its caster.
  static release(holder: Fighter, context: EffectContext) {
    for (const target of context.fighters) {
      if (!target.statuses.some(s => s.grapple && s.by === holder.id)) { continue; }
      for (const s of target.statuses) { if (s.grapple && s.by === holder.id) { s.remaining = 0; } }
      Effecting.given.expire(target, s => !!s.grapple && s.by === holder.id, context);
    }
  }
  static validate(effect: Effect) {
    if (effect.kind !== 'apply' || effect.escape === undefined) { return; }
    const check = effect.escape;
    if (!check || !ActorValues.attributes.includes(check.stat as Attribute)
      || !Number.isSafeInteger(check.difficulty) || check.difficulty < 1
      || effect.save?.again || effect.clock || !Conditions.skips(effect.status)) {
      throw new Error('An escape check needs a round-based hold, one attribute and a positive whole difficulty');
    }
  }
  static mark(effect: Effect, target: Fighter, actor: Fighter | undefined,
    context: { expressions: Expressions; castingLevel?: number }) {
    if (effect.kind !== 'apply' || !effect.save?.again || !effect.save.kind) { return; }
    const held = target.statuses.findLast(s => s.id === effect.status);
    if (!held) { return; }
    held.again = { kind: effect.save.kind,
      difficulty: context.expressions.amount(effect.save.difficulty,
        actor ? Effecting.given.context(actor, context.castingLevel) : {}) };
  }
  // What the world laid on one of the company (a pit's fall, a gas's sleep: Items.resolve) runs on the world's clock,
  // which stands still in a fight: one who fell half an hour before had lost every turn of the first fight after
  // (OR-11580). A fight shakes it off them: it costs their first turn there, as a foe's own would, and is over.
  static borne({ statuses }: Pick<Fighter, 'statuses'>, team: string): Fighter['statuses'] {
    return team !== 'fighters' ? statuses : statuses.map(s => {
      const { clock, ...held } = s;
      return clock === 'world-time' && Conditions.skips(s.id) ? { ...held, remaining: 1, waits: true } : s;
    });
  }
  // What takes a turn from its holder, and for how many more after this one, where that is counted in turns: told with
  // the turn lost ("You cannot act: prone, this turn only."), which had been told with no reason.
  private static lost(holder: Fighter): { held?: string; left?: number } {
    const [most] = holder.statuses.filter(s => Conditions.skips(s.id)).sort((a, b) => b.remaining - a.remaining);
    return !most ? {} : { held: most.id, ...most.clock || most.again || most.escape ? {}
      : { left: Math.max(0, most.remaining - 1) } };
  }
  private static escape(holder: Fighter, { stat, difficulty }: { stat: string; difficulty: number },
    context: EffectContext) {
    const engine = Effecting.given;
    const die = Fighting.d20(() => context.expressions!.number('1d20'), engine.modifiers(holder));
    const modifier = Fighting.statMod(engine.scores(holder)[stat as Attribute]);
    const rolled = die + modifier, success = rolled >= difficulty;
    context.events.push({ type: 'check', turn: context.turn, actor: holder.id, skill: 'escape',
      die, stat, modifier, rolled, difficulty, success });
    return success;
  }
  // The turn lost, and what took it.
  static tick(holder: Fighter, context: EffectContext): { held?: string; left?: number } {
    const lost = this.lost(holder);
    if (holder.hp <= 0) { return lost; }
    for (const s of holder.statuses) {
      if (s.escape ? this.escape(holder, s.escape, context)
        : s.again && Effecting.given.save(holder, s.again.kind, s.again.difficulty, context)) { s.remaining = 0; }
    }
    Effecting.given.expire(holder, s => !!(s.again || s.escape) && s.remaining <= 0, context);
    return lost;
  }
}
