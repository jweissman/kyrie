import { ModuleWriter } from 'kyr-lang';
import { Agenda } from './agenda';
import type { Clause } from './clauses';
import { Spoken } from './spoken';
import type { StoryGraph } from './story-graph';

// Whether a thing, or a place, is told of or named anywhere the company may be before it has come to it.
export class Signposts {
  private readonly spoken: Spoken;
  constructor(private readonly graph: StoryGraph) {
    this.spoken = new Spoken(graph.world.module, graph.reaching.player);
  }
  // Whether anything before it is of it: a line, a topic or a rule that teaches a fact leading to it or its room,
  // told where the company may be with the room itself shut to it; an aim toward either; or, failing those, words
  // said anywhere else that name it or its room.
  told(id: string, at: string): boolean {
    const r = this.graph.reaching, of = new Set([id, at]);
    const facts = new Set(this.graph.initially('leadsTo').filter(([, to]) => of.has(to!)).map(([f]) => f!));
    const tell = facts.size ? r.clauses.filter(c => r.fired.has(c)
      && c.gives.some(g => g.name === 'knows' && facts.has(g.args[1]!))) : [], before = tell.length ? this.without(at) : new Set<string>();
    return tell.some(c => this.heard(c, before))
      || this.graph.aims().some(a => a.toward?.some(t => of.has(t)) && r.may(a.when))
      || this.spoken.names(id, at, [id, at].map(x => this.graph.entities.get(x)?.name ?? ''));
  }
  // Whether a clause may come about in one of these places: taken so where it names nowhere.
  private heard(c: Clause, places: ReadonlySet<string>): boolean {
    const r = this.graph.reaching, player = r.player;
    const where = Agenda.conjuncts(c.when).flatMap(p => p.kind === 'call' && p.name === 'at' ? [p.args] : []);
    const named = where.filter(([who, p]) => who === player && !p!.startsWith('?')).map(([, p]) => p!);
    const beside = where.filter(([who]) => who !== player && !/^[?*]/.test(who!)).map(([who]) => who!);
    return named.every(p => places.has(p)) && beside.every(who => [...places].some(p =>
      r.may(ModuleWriter.call('at', who, p))));
  }
  // The places come to with this one left out.
  private without(shut: string): Set<string> {
    const { places, reached } = this.graph, next = new Map<string, string[]>();
    for (const { a, b, oneWay } of places.ways) {
      next.set(a, [...next.get(a) ?? [], b]);
      if (!oneWay) { next.set(b, [...next.get(b) ?? [], a]); }
    }
    const seen = new Set([this.graph.start()].filter(p => p !== shut)), queue = [...seen];
    for (let p = queue.pop(); p; p = queue.pop()) {
      for (const n of next.get(p) ?? []) {
        if (n !== shut && reached.has(n) && !seen.has(n)) { seen.add(n); queue.push(n); }
      }
    }
    return seen;
  }
}
