import type { Act } from './screen-types';
import type { Choice } from './choice-list';

// What an act is, what it is done to and where it goes, carried onto the choice drawn for it whole: a field copied one
// by one had been left behind (Act.binds, mend-binds-1226), and every reader of the choice had read nothing.
export class ChoiceKind {
  static leaves(acts: Act[]): Act[] {
    return acts.flatMap(a => a.children ? this.leaves(a.children) : [a]);
  }
  static longest(acts: Act[]): number { return Math.max(0, ...this.leaves(acts).map(a => a.minutes ?? 0)); }
  static readonly waits = new Set(['wait', 'wait_hour', 'wait_for_light', 'wait_for_dark', 'wait_watch']);
  // Those called by how long they last ("Wait an hour", "Rest six hours"), whose time is not said beside them again
  // (OR-11686).
  static readonly spans = new Set(['wait_hour', 'rest']);
  // The turning of the day, the time lens's: the waits, a night's or six hours' rest, and the half hour the night sky
  // is watched for.
  static readonly time = new Set([...this.waits, 'rest', 'rest_unfed', 'camp', 'watch_sky']);
  // Care of the company's own, though its action binds the place it is taken at (roles.kyr's hour, OR-11095): it
  // stands with the wounds tended one by one, not among what is done at the place. So does a lesson of one of them to
  // another (OR-13261), offered wherever they stood, a row of the place for each lesson and each of them.
  static readonly care = new Set(['see_to_hurts', 'teach_companion']);
  static of(a: Act): Pick<Choice, 'does' | 'targets' | 'binds' | 'to' | 'offTrail'> {
    return { ...a.offTrail ? { offTrail: true } : {}, ...a.does ? { does: a.does } : {},
      ...a.targets ? { targets: a.targets } : {},
      ...a.binds ? { binds: a.binds } : {}, ...a.to ? { to: a.to } : {} };
  }
}
