import { Effects, type EffectContext } from './effects';
import { Fighting, type WeaponProfile } from './rules/fighting';
import { Conditions } from './ports/conditions';
import type { Fighter } from './model';

// A kind's natural attack routine (a dragon's claw, claw and bite; see Species.statistics.attacks): its plain blow is
// each of them in turn, a roll each, as one action, until what it strikes at is down. The second and later strikes
// are told as strikes, not as actions of their own.
export class AttackRoutine {
  static limited(actor: Fighter): boolean {
    return actor.nonlethal === actor.hp || actor.statuses.some(s => Conditions.of(s.id)?.singleAction);
  }
  private static weapons(actor: Fighter, ability: string) {
    const routine = ability === 'melee' ? actor.equipment?.routine ?? [] : [];
    return routine.length > 1 && this.limited(actor) ? routine.slice(0, 1) : routine;
  }
  // Whoever strikes, armed with each weapon of their routine in turn: as they stand, for any other act or kind.
  static armed(actor: Fighter, ability: string): Fighter[] {
    const routine = this.weapons(actor, ability);
    return routine.length ? routine.map(weapon => ({ ...actor, equipment: { ...actor.equipment, weapon } })) : [actor];
  }
  // Two claws tear the same victim once per full routine, even if four claws land.
  static rend(actor: Fighter, target: Fighter, weapon: WeaponProfile, context: EffectContext) {
    if (weapon.rend && target.hp && actor.hp && context.rend?.actor === actor && !context.hooking) {
      const hits = (context.rend.hits.get(target.id) ?? 0) + 1;
      context.rend.hits.set(target.id, hits);
      if (hits === 2) {
        Effects.damage(target, { amount: context.expressions!.number(weapon.rend), type: weapon.type,
          tags: Fighting.tags(weapon), triggers: false }, context);
      }
    }
  }
  // perform strikes once and says whether what was struck at is down.
  static strike(actor: Fighter, ability: string, context: Pick<EffectContext, 'events' | 'rend'>,
    perform: () => boolean) {
    const history = context.events;
    const weapons = this.weapons(actor, ability), routine = weapons.length ? weapons : [undefined];
    const original = actor.equipment?.weapon;
    const rend = weapons.some(w => w.rend);
    if (rend) { context.rend = { actor, hits: new Map() }; }
    try {
      for (const [i, weapon] of routine.entries()) {
        if (weapon) { actor.equipment = { ...actor.equipment!, weapon }; }
        const start = history.length;
        const down = perform();
        if (i > 0 && history[start]?.type === 'action') { history.splice(start, 1); }
        if (down) { return; }
      }
    } finally {
      if (rend) { delete context.rend; }
      if (original && actor.equipment && routine[0]) { actor.equipment = { ...actor.equipment, weapon: original }; }
    }
  }
}
