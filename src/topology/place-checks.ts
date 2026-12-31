import type { FormVow } from './place-forms';
import { GraphWalks } from './graph-walks';
import type { PlaceGraph } from './place-graph';
import { PlaceRealms } from './place-realms';

// Whoever goes about a place: where they stand, and which of the places its keys are at they have been to.
interface Gone { at: string; had: ReadonlySet<string> }
// A promise as it stands in the whole: its places by their ids there, and those gone on to from it.
export interface Promised extends FormVow { beyond: string[] }
// What must hold of every place drawn (OR-13782), each said in words where it does not: that whoever goes in can come
// to all of it and home again, no key being behind its own door and nobody let down where there is no way back; that
// nobody goes through a realm more shut than the one they go to (PlaceRealms); and what its author says of it: who
// cannot be walked round, what is kept in it, how many places it has.
export class PlaceChecks {
  // The most ways of having been about a place that are gone through: so many keys tried in every order are an
  // author's mistake, or want drawing a floor at a time.
  static readonly most = 50000;
  static wrong(graph: PlaceGraph, vows: readonly Promised[] = []): string[] {
    return [...this.reached(graph), ...PlaceRealms.wrong(graph), ...vows.flatMap(v => this.broken(graph, v))];
  }
  private static broken(graph: PlaceGraph, vow: Promised): string[] {
    if (vow.says === 'past') { return this.past(graph, vow); }
    return vow.says === 'kept' ? this.kept(graph, vow) : this.uneven(graph, vow);
  }
  private static uneven(graph: PlaceGraph, { places, but, least = 0, most = Infinity }: Promised): string[] {
    const n = places.length - (but ? this.of(graph, but, places).length : 0);
    return n >= least && n <= most ? []
      : [`${places[0]} has ${n} places${but ? ` beside its ${but}` : ''}, and wants ${least} to ${most}`];
  }
  // The places of a role, among some.
  private static of(graph: PlaceGraph, role: string, among: readonly string[]): string[] {
    return graph.places.filter(p => p.role === role && among.includes(p.id)).map(p => p.id);
  }
  // A graph with some of its places closed, and every way to them.
  private static without(graph: PlaceGraph, closed: readonly string[]): PlaceGraph {
    return { ...graph, places: graph.places.filter(p => !closed.includes(p.id)),
      ways: graph.ways.filter(w => !closed.includes(w.a) && !closed.includes(w.b)) };
  }
  private static reached(graph: PlaceGraph): string[] {
    const ids = new Set(graph.places.map(p => p.id)), lost = graph.ways.filter(w => w.key && !ids.has(w.key));
    if (lost.length) { return lost.map(w => `The locked way from ${w.a} to ${w.b} has its key at no place there is`); }
    const { gone, home } = this.about(graph), seen = new Set(gone.map(g => g.at));
    const stuck = new Map(gone.filter(g => !home.has(this.said(g))).map(g => [g.at, g]));
    return [...this.shut(graph, seen), ...[...stuck.values()].map(g => this.stranded(graph, g, stuck))];
  }
  // What is never come to, and of that the doors whose keys are behind them.
  private static shut(graph: PlaceGraph, seen: ReadonlySet<string>): string[] {
    const doors = graph.ways.filter(w => w.key && !seen.has(w.key) && seen.has(w.a) !== seen.has(w.b));
    if (doors.length) {
      return doors.map(w => `The locked way from ${w.a} to ${w.b} has its key at ${w.key}, which is behind it`);
    }
    const out = graph.places.map(p => p.id).filter(id => !seen.has(id));
    return out.length ? [`Nobody can come to ${out.join(', ')} from ${graph.entry}`] : [];
  }
  private static stranded(graph: PlaceGraph, { at, had }: Gone, stuck: ReadonlyMap<string, Gone>): string {
    const keys = [...new Set(graph.ways.flatMap(w => w.key ?? []))].filter(k => !had.has(k));
    const fall = graph.ways.find(w => w.oneWay && w.b === at && !stuck.has(w.a));
    return `Nobody can come back from ${at} to ${graph.entry}`
      + (keys.length ? ` without having been to ${keys.join(', ')}` : '')
      + (fall ? `: it is fallen to from ${fall.a}, and no back leads up from there` : '');
  }
  private static said({ at, had }: Gone): string { return `${at}|${[...had].sort().join()}`; }
  // Every way of having been about it, from its entry with nothing had; and which of them can still come home. A way
  // opened from one end alone is gone from there: from the other, only by whoever has been to both.
  private static about(graph: PlaceGraph): { gone: Gone[]; home: Set<string> } {
    const keys = new Set(graph.ways.map(w => w.key)), from = new Map<string, string[]>();
    const open = graph.ways.map(w => w.openedAt ? { ...w, oneWay: true } : w);
    const walks = new GraphWalks({ ...graph, ways: open }, true);
    const gone: Gone[] = [{ at: graph.entry, had: this.having(graph.entry, new Set(), keys) }];
    const seen = new Set(gone.map(g => this.said(g)));
    for (const here of gone) {
      for (const { way, to } of walks.from(here.at).filter(l => !l.way.key || here.had.has(l.way.key))) {
        const next = { at: to, had: this.having(to, here.had, keys) }, id = this.said(next);
        from.set(id, [...from.get(id) ?? [], this.said(here)]);
        if (seen.size === seen.add(id).size) { continue; }
        if (gone.push(next) > this.most) {
          throw new Error(`Too many keys to try in every order from ${graph.entry} (${way.id})`);
        }
      }
    }
    const home = new Set(gone.filter(g => g.at === graph.entry).map(g => this.said(g)));
    for (const id of home) { for (const before of from.get(id) ?? []) { home.add(before); } }
    return { gone, home };
  }
  private static having(at: string, had: ReadonlySet<string>, keys: ReadonlySet<string | undefined>):
  ReadonlySet<string> {
    return keys.has(at) && !had.has(at) ? new Set([...had, at]) : had;
  }
  // Whoever must be passed: with their place closed, neither the end of the form, nor what it goes on to, nor any
  // floor below is come to, but by a way that is hidden or goes one way.
  private static past(graph: PlaceGraph, { role, places, out, beyond }: Promised): string[] {
    const held = this.of(graph, role!, places), depth = graph.places.find(p => p.id === out)!.depth;
    if (!held.length) { return [`There is no ${role} to be passed in ${places[0]}`]; }
    if (held.includes(graph.entry)) { return []; }
    const plain = graph.ways.filter(w => w.opens !== 'found' && !w.oneWay && !w.openedAt);
    const seen = new GraphWalks(this.without({ ...graph, ways: plain }, held), true).walks(graph.entry);
    const round = [out, ...beyond, ...graph.places.filter(p => p.depth > depth).map(p => p.id)]
      .find(id => !held.includes(id) && seen.has(id));
    return round ? [`${held.join(' and ')} can be walked round: ${round} is come to by another way`] : [];
  }
  // What is kept: come to without going further down than it lies, and without passing whoever it is said it is not
  // behind.
  private static kept(graph: PlaceGraph, { role, but, places }: Promised): string[] {
    const held = this.of(graph, role!, places), by = but ? this.of(graph, but, places) : [];
    if (!held.length) { return [`There is no ${role} in ${places[0]}`]; }
    return held.flatMap(id => {
      const { depth } = graph.places.find(p => p.id === id)!;
      const below = graph.places.filter(p => p.depth > depth).map(p => p.id);
      if (this.barred(graph, id, below)) { return [`${id} is come to only from further down`]; }
      return by.length && this.barred(graph, id, [...below, ...by])
        ? [`${id} is come to only past ${by.join(' and ')}`] : [];
    });
  }
  private static barred(graph: PlaceGraph, id: string, closed: readonly string[]): boolean {
    return closed.includes(graph.entry) || !this.about(this.without(graph, closed)).gone.some(g => g.at === id);
  }
}
