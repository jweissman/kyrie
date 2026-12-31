import type { Module } from 'kyr-lang';
import { HostNames } from './host-names';

type Lists = Pick<Module, 'kinds' | 'entities' | 'relations' | 'measures' | 'queries'>;
interface Item { list: keyof Lists; id: string; said: unknown }

// The header of a part that says only a little of its host (a narrator's ruling, compiled into whatever world the
// company stands in): what it names, what those name in turn, and what they lie in, whosever they are; the host's by
// the names its own files wrote, everyone else's by the world's. A country's places lie in Imbar and are of kinds its
// own shelves of rules declare, and a story's lie in the country, none of which a header of the host's own holds
// (OR-13846).
export class LentNames {
  static header(host: Module, scope: string, own: Module, at: { rules: Module; globals: readonly string[] }):
    { lists: Lists; lent: Set<string> } {
    const local = new HostNames(scope), known = this.items(host, local), lent = new Set<string>();
    const apart = new Set([...this.items(at.rules, local).keys(), ...this.items(own, local).keys()]);
    const taken = new Set<string>(), words = [...at.globals, ...this.words(own)];
    for (let key = words.pop(); key !== undefined; key = words.pop()) {
      for (const list of this.lists) {
        const named = `${list} ${key}`, item = known.get(named);
        if (!item || taken.has(named) || apart.has(named)) { continue; }
        taken.add(named);
        for (const word of this.words(local.of(item.said))) { words.push(word); }
        if (!local.owns(item.id)) { lent.add(item.id); }
      }
    }
    return { lent, lists: local.of({ kinds: host.kinds.filter(k => taken.has(`kinds ${local.name(k)}`)),
      entities: host.entities.filter(e => taken.has(`entities ${local.name(e.id)}`)),
      relations: host.relations.filter(f => taken.has(`relations ${local.name(f.name)}`)),
      measures: host.measures.filter(f => taken.has(`measures ${local.name(f.name)}`)),
      queries: host.queries.filter(q => taken.has(`queries ${local.name(q.name)}`)) }) };
  }
  private static readonly lists = ['kinds', 'entities', 'relations', 'measures', 'queries'] as const;
  private static items(m: Module, local: HostNames): Map<string, Item> {
    const items = this.lists.flatMap(list => (m[list] as (string | { id?: string; name: string })[]).map(x => {
      const id = typeof x === 'string' ? x : list === 'entities' ? x.id! : x.name;
      return [`${list} ${local.name(id)}`, { list, id, said: typeof x === 'string' ? [] : x }] as const;
    }));
    return new Map(items);
  }
  // Every single word said anywhere in it: a name, wherever something is called by it.
  private static words(x: unknown): string[] {
    if (typeof x === 'string') { return /^\w+$/.test(x) ? [x] : []; }
    return x && typeof x === 'object' ? Object.values(x).flatMap(y => this.words(y)) : [];
  }
}
