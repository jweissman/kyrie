import type { Effect } from 'kyr-lang';
import type { CombatEvent, Fighter } from '../model';
import { Effecting } from './effecting';
import { Conditions } from '../ports/conditions';

// What comes into a body by a wound (a bleeding, the poison or the disease a blow carries) does not come where the
// blow made none: the SRD's "whenever damage reduction completely negates the damage from an attack, it also negates
// most special effects that accompany the attack", and so of a guard that takes the whole of it (OR-12804: a maul a
// minstrel's guard had turned, to the last point, left him "bleeding 3" and "unhurt" in one telling). The harm of a
// kind that sets a bleeding off by itself goes by the same already (Effects.aftermath, R9-06).
export class Wounds {
  private static readonly by: ReadonlySet<string> = new Set(['bleed', 'poison', 'disease']);
  // Immunity prevents an unsaved incubation as well as the immediate injury.
  static blocked(effect: Effect, target: Fighter, events: readonly CombatEvent[]): boolean {
    if (this.none(effect, target, events)) { return true; }
    const kind = effect.kind === 'apply' && !effect.save && Conditions.of(effect.status)?.saveKind;
    return !!kind && this.by.has(kind) && Effecting.given.immune(target, kind);
  }
  // Whether the blow just landed on them, of the act under way, did them no harm, and this would have come by it.
  static none(effect: Effect, target: Fighter, events: readonly CombatEvent[]): boolean {
    if (effect.kind !== 'apply' || (!this.by.has(effect.save?.kind ?? '')
      && !this.by.has(Conditions.of(effect.status)?.saveKind ?? ''))) { return false; }
    const at = events.findLastIndex(e => e.type === 'action' || (e.type === 'attack' && e.target === target.id));
    const harms = events[at]?.type !== 'attack' ? []
      : events.slice(at).flatMap(e => e.type === 'damage' && e.target === target.id ? [e.amount] : []);
    return harms.length > 0 && harms.every(n => n <= 0);
  }
}
