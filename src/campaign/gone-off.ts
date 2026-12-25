import { type World, type WorldDelta, Delta, EntityIndex, KyrObservations, ModuleWriter, ObservationText,
  QueryIndex } from 'kyr-lang';
import type { ActConsequence } from '../record/act-consequence';

// Whoever goes off while the company stays where it is (OR-11382): the page had them, and the page after an hour's
// waiting had not, and all it said was "An hour passes." (34 of the observer's first findings). Read from the two
// worlds, as one led out is (LedOut): someone the company had before it, in sight, was at its place and is somewhere
// else. Where they go only if it knows the place. One of the company's own is told as it parts, one fled from a fight
// by the fight, and one struck down goes nowhere.
export class GoneOff {
  static of(delta: WorldDelta, company: string, before: World, after: World): ActConsequence[] {
    const here = before.relates('at') ? before.one('at', company) : undefined;
    if (!here || !delta.relations.has('at') || after.one('at', company) !== here || this.blind(before, company)) {
      return [];
    }
    const byId = EntityIndex.of(after.module.entities).byId;
    return Delta.facts(delta, 'at', '-').flatMap(([who, from]) => from === here && byId.get(who!)?.type === 'group'
      && after.one('at', who!) !== here && KyrObservations.noticed(before, who!, company)
      && this.holds(after, 'able', who!) && !this.ours(before, after, who!, company)
      ? [{ kind: 'gone-off' as const, who: who!, name: ObservationText.label(before, who!),
        ...this.place(after, who!, company), handled: 'told' as const }] : []);
  }
  private static place(after: World, who: string, company: string): { place?: string } {
    const place = after.one('at', who);
    return place && after.relates('been') && this.holds(after, 'been', company, place)
      ? { place: ObservationText.label(after, place) } : {};
  }
  private static ours(before: World, after: World, who: string, company: string): boolean {
    return ['travelsWith', 'memberOf', 'following'].some(r => [before, after].some(w => w.relates(r)
      && this.holds(w, r, who, company)));
  }
  // Nobody is seen to go in the dark.
  private static blind(w: World, company: string): boolean {
    return !!QueryIndex.of(w.module, 'benighted') && this.holds(w, 'benighted', company);
  }
  private static holds(w: World, relation: string, ...args: string[]): boolean {
    return w.test(ModuleWriter.call(relation, ...args));
  }
}
