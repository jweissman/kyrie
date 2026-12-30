import { KeyedReads, Reads, Stamps, type Call, type Module, type Predicate } from 'kyr-lang';
import type { Clause } from './clauses';
import { FactStore } from './fact-store';

// A clause to be asked again, and of what: of everything (whole), or only of what is new to one of the facts it asks
// for outright (news). names: what its effects are written by; seen: each set of them it has been found to hold for.
export interface Waiting {
  readonly clause: Clause; readonly names: readonly string[]; readonly seen: Set<string>;
  readonly asks: ReadonlyMap<string, readonly Call[]>; done: boolean; whole: boolean; news: Call[];
}
// Which clauses are to be asked again as each new thing comes to hold, or may cease to: filed by what they read, in the
// language's own keys (KeyedReads). Where the company may go next comes first, then the rest in the order they were
// woken, so that a clause woken many times over is asked once for them all.
export class Agenda {
  private readonly readers = new Map<string, Waiting[]>();
  private readonly named = new Map<string, Set<Waiting>>();
  private readonly first = new Set<Waiting>();
  private readonly rest = new Set<Waiting>();
  constructor(private readonly module: Module, private readonly player: string,
    private readonly open: ReadonlySet<string>) {}
  static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
  file(clause: Clause): void {
    const names = [...new Set([...clause.gives, ...clause.takes].flatMap(c => c.args.filter(a => a.startsWith('?'))))];
    const w: Waiting = { clause, names, seen: new Set(), asks: this.asks(clause.when), done: false, whole: true,
      news: [] };
    for (const key of KeyedReads.of(this.module, clause.when)) {
      const list = this.readers.get(key), name = KeyedReads.named(key);
      if (list) { list.push(w); } else { this.readers.set(key, [w]); }
      this.named.set(name, (this.named.get(name) ?? new Set()).add(w));
    }
    this.rest.add(w);
  }
  // The facts a condition asks for outright, by relation: those of a relation it reads in no other way (in a query,
  // under a not, in one side of an or), of which what is new is all that need be asked again.
  private asks(when: Predicate): ReadonlyMap<string, readonly Call[]> {
    const outright = new Map<string, Call[]>(), other: Predicate[] = [];
    const queries = new Set(this.module.queries.map(q => q.name));
    for (const p of Agenda.conjuncts(when)) {
      if (p.kind !== 'call' || queries.has(p.name) || this.open.has(p.name)) { other.push(p); continue; }
      outright.set(p.name, [...outright.get(p.name) ?? [], p]);
    }
    for (const name of Reads.names(this.module, other)) { outright.delete(name); }
    return outright;
  }
  // gone: it may be so no longer; else it may come to be so.
  wake(call: Call, gone = false): void {
    const [a, b] = call.args;
    if (FactStore.wild(a) || FactStore.wild(b)) {
      for (const w of this.named.get(call.name) ?? []) { this.add(w, call, gone); }
      return;
    }
    const keys = [call.name, ...a === undefined ? [] : [Stamps.key(call.name, a)],
      ...b === undefined ? [] : [Stamps.key(call.name, b, 1)]];
    for (const key of keys) { for (const w of this.readers.get(key) ?? []) { this.add(w, call, gone); } }
  }
  private add(w: Waiting, call: Call, gone: boolean): void {
    if (w.done || w.whole) { return; }
    if (!w.asks.has(call.name)) { w.whole = true; w.news = []; this.first.delete(w); this.rest.add(w); return; }
    if (gone) { return; }
    w.news.push(call);
    if (w.clause.gives.some(g => g.name === 'at' && g.args[0] === this.player)) { this.first.add(w); } else { this.rest.add(w); }
  }
  next(): { w: Waiting; news: Call[] | undefined } | undefined {
    const from = this.first.size ? this.first : this.rest, [w] = from;
    if (!w) { return undefined; }
    from.delete(w);
    const news = w.whole ? undefined : w.news;
    w.whole = false; w.news = [];
    return { w, news };
  }
}
