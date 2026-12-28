import { type Call, type Module, type Operator, type Predicate, type World, type WorldDelta, Delta, EntityIndex,
  KyrObservations, ModuleWriter, ObservationText, QueryIndex } from 'kyr-lang';
import type { ActConsequence } from '../record/act-consequence';

// Whoever goes off while the company stays where it is (OR-11382): the page had them, and the page after an hour's
// waiting had not, and all it said was "An hour passes." (34 of the observer's first findings). Read from the two
// worlds, as one led out is (LedOut): someone the company had before it, in sight, was at its place and is somewhere
// else. Where they go only if it knows the place. One of the company's own is told as it parts, one fled from a fight
// by the fight, and one struck down goes nowhere. A thing that stands somewhere else is gone, whatever kind of
// thing it is (thing: the offal cart at Wrayford, which is no item, and the dead laid in it, which are scenery, gone
// in an hour's waiting with no word of it), and whatever was seen lying in it with it (holding: the company's own pole,
// laid in that cart); one somebody has now is in their hands, and stands nowhere.
export class GoneOff {
  private static readonly things: ReadonlySet<string> = new Set(['item', 'thing', 'scenery']);
  static of(delta: WorldDelta, company: string, before: World, after: World): ActConsequence[] {
    const here = before.relates('at') ? before.one('at', company) : undefined;
    if (!here || !delta.relations.has('at') || after.one('at', company) !== here || this.blind(before, company)) {
      return [];
    }
    const byId = EntityIndex.of(after.module.entities).byId;
    return Delta.facts(delta, 'at', '-').flatMap(([who, from]) => {
      const thing = this.things.has(byId.get(who!)?.type ?? ''), to = after.one('at', who!);
      return from === here && to !== here && KyrObservations.noticed(before, who!, company)
        && (thing ? !!to : byId.get(who!)?.type === 'group' && this.holds(after, 'able', who!))
        && !this.ours(before, after, who!, company)
        ? [{ kind: 'gone-off' as const, who: who!, name: ObservationText.label(before, who!), ...thing ? { thing: true as const } : {},
          ...this.place(after, who!, company), ...thing ? this.holding(before, after, who!, company) : {},
          handled: 'told' as const }] : [];
    });
  }
  // Whether whoever is gone was sent off by a rule that says nothing and waits on what the act itself wrote: the act's
  // own words have told their going ("He is gone into the bracken before the whistle comes again"), and a second
  // farewell stood under the first (OR-12951). A rule that waits on the hour is no part of the act.
  static sent(module: Module, writes: Operator['success'], gone: ActConsequence): boolean {
    const who = 'who' in gone ? gone.who : undefined;
    return !!who && (module.rules ?? []).some(r => !r.say
      && r.effects.some(e => e.call.name === 'at' && this.same(e.call.args[0]!, who))
      && this.waits(r.when).some(w => writes.some(({ kind, call }) => w.held === (kind !== 'retract')
        && w.call.name === call.name && w.call.args.every((x, i) => this.same(x, call.args[i])))));
  }
  private static same(said: string, id: string | undefined): boolean { return said.startsWith('?') || said === id; }
  private static waits(p: Predicate, held = true): { call: Call; held: boolean }[] {
    return p.kind === 'and' || p.kind === 'or' ? [...this.waits(p.left, held), ...this.waits(p.right, held)]
      : p.kind === 'not' ? this.waits(p.value, !held) : p.kind === 'call' ? [{ call: p, held }] : [];
  }
  private static holding(before: World, after: World, box: string, company: string): { holding?: string[] } {
    if (!before.relates('inside') || this.holds(before, 'shut', box)) { return {}; }
    const within = before.relatedTo('inside', box).map(f => f.args[0]!)
      .filter(x => this.holds(after, 'inside', x, box) && KyrObservations.noticed(before, x, company));
    return within.length ? { holding: within.map(x => ObservationText.label(before, x)) } : {};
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
