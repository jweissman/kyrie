import { PlaceFacts } from './place-facts';
import { EntityIndex } from './entity-index';
import type { Call, Predicate, WorldDefinition } from './world-definition';

// Relations the world computes rather than keeps, each a test of what is bound that binds nothing: two parties are
// distinct when they are not the same one, and someone or something is within an area when it is in a place of it,
// however deep ("anywhere in Mrs Cherrett's lodgings" was written room by room: the Banns at Hessel's friction 13); a
// place is within an area it is, or is a place of (the Grand Tour's 11: "a room of the Collegium" had held of no room).
// One sees what is seen by it: anything not seen only by some (Person … Seen when), or one whose condition holds with
// the one looking as its viewer. The rules ask it: the lights in the dome, seen only after dark, had warned the company
// off and come on at mid-afternoon (OR-8041).
export class ComputedRelations {
  static readonly names: ReadonlySet<string> = new Set(['distinct', 'within', 'sees', 'samePlane']);
  static has(name: string): boolean { return this.names.has(name); }
  static test(world: { module: WorldDefinition; one(name: string, first: string): string | undefined;
    test?(p: Predicate, bindings?: Record<string, string>): boolean }, call: Call): boolean {
    const [first, second] = call.args as [string, string];
    if (call.name === 'distinct') { return first !== second; }
    if (call.name === 'sees') {
      const seen = world.module.seen?.[second];
      return !seen || !!world.test?.(seen, { '?viewer': first });
    }
    const byId = EntityIndex.of(world.module.entities).byId;
    if (call.name === 'samePlane') {
      const find = byId.get.bind(byId);
      const plane = PlaceFacts.ancestry(find, first).find(p => p.space?.kind === 'plane');
      return !!plane && PlaceFacts.ancestry(find, second).some(p => p.id === plane.id);
    }
    const start = byId.get(first)?.type === 'place' ? first : world.one('at', first);
    for (let p = start; p; p = byId.get(p)?.space?.parent) { if (p === second) { return true; } }
    return false;
  }
  // What a sight reads: what every condition of being seen reads (see Reads).
  static sights(module: WorldDefinition): Predicate[] { return Object.values(module.seen ?? {}); }
}
