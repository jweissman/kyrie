import { GraphWalks } from './graph-walks';
import type { Access, GraphPlace, PlaceGraph } from './place-graph';

// Who may be where in a place whose author says (realm; DR-670): a place is for the fewest of those its realms are for,
// and for anyone where it is in none. What must hold of it: nobody goes through somewhere more shut to come to
// somewhere less so, and what only a hidden way leads to is said to be secret.
export class PlaceRealms {
  static readonly access: readonly Access[] = ['public', 'guest', 'household', 'guarded', 'secret'];
  static of({ realms }: Pick<GraphPlace, 'realms'>): number {
    return (realms ?? []).reduce((most, r) => Math.max(most, this.access.indexOf(r.access)), 0);
  }
  static wrong(graph: PlaceGraph): string[] {
    if (!graph.places.some(p => p.realms)) { return []; }
    const shut = new Map(graph.places.map(p => [p.id, this.of(p)])), kinds = [...new Set(shut.values())];
    const come = new Map(kinds.map(k => [k, this.come(graph, shut, k)]));
    const wrong = graph.places.filter(p => !come.get(shut.get(p.id)!)!.has(p.id));
    return wrong.length ? this.said(graph, shut, new Set(wrong.map(p => p.id))) : [];
  }
  // Where somebody of one kind comes to by the places for them, and by hidden ways where they are let into secrets.
  private static come(graph: PlaceGraph, shut: ReadonlyMap<string, number>, kind: number): Set<string> {
    const places = graph.places.filter(p => p.id === graph.entry || shut.get(p.id)! <= kind);
    const theirs = new Set(places.map(p => p.id));
    const ways = graph.ways.filter(w => theirs.has(w.a) && theirs.has(w.b) && !w.openedAt
      && (w.opens !== 'found' || kind === this.access.length - 1));
    return new Set(new GraphWalks({ ...graph, places, ways }, true).walks(graph.entry).keys());
  }
  // The first of each that are wrong together, and what stands in the way of it.
  private static said(graph: PlaceGraph, shut: ReadonlyMap<string, number>, wrong: ReadonlySet<string>): string[] {
    const walks = new GraphWalks(graph, true).walks(graph.entry);
    return [...wrong].flatMap(id => {
      const walk = walks.get(id);
      if (!walk || wrong.has(walk.at(-1)!.from)) { return []; }
      const more = walk.map(l => l.to).find(to => shut.get(to)! > shut.get(id)!);
      const who = `${id} is ${this.access[shut.get(id)!]}, and is come to only`;
      return [more ? `${who} through ${more}, which is ${this.access[shut.get(more)!]}`
        : `${who} by a hidden way: say that it is secret`];
    });
  }
}
