import { ModuleWriter, type Predicate } from 'kyr-lang';
import { Agenda } from './agenda';
import type { Clause } from './clauses';
import type { Finding } from './story-checks';
import { Spoken } from './spoken';
import type { StoryGraph } from './story-graph';

// What is asked of a world's wonders. Violet is the colour of a marvel in view, on the act that meets it
// (Leaves.marvel): from the place before it nothing is ever violet, as no reach or sensing of a wonder is told the
// page (Perception.sensed), so that is not asked here. What is: that violet can be drawn where it stands; and that
// something tells of it, or so much as names it, somewhere the company may be without having passed through its room.
export class WonderChecks {
  private readonly spoken: Spoken;
  constructor(private readonly graph: StoryGraph) {
    this.spoken = new Spoken(graph.world.module, graph.reaching.player);
  }
  all(): Finding[] {
    return this.graph.wonders().filter(w => this.graph.own(w.id)).flatMap(({ id, at }): Finding[] => {
      if (!at || !this.graph.reached.has(at)) {
        return [{ check: 'wonder', id, why: at ? `${at} is never come to` : 'it stands nowhere' }];
      }
      return [...this.met(id) ? [] : [{ check: 'unmet' as const, id, why: 'no change, probe or act of its own is ever open' }],
        ...this.told(id, at) ? [] : [{ check: 'unsigned' as const, id, why: `no line, word or aim before ${at} is of it` }]];
    });
  }
  // Whether something meets it (Leaves.marvel): a change of its own that may come about, a probe it is suited to (a
  // look only where something answers it: LookAnswers), or an act that names it.
  private met(id: string): boolean {
    const r = this.graph.reaching;
    const changes = new Set(this.graph.initially('changeOf').filter(([, of]) => of === id).map(([c]) => c!));
    return this.graph.initially('changeTo').some(([c, to]) => changes.has(c!) && r.may(ModuleWriter.call('state', id, to!)))
      || this.graph.initially('suits').some(([of, how]) => of === id && (!/looking$/.test(how!)
        || this.graph.initially('answers').some(([one, by]) => one === id && by === how)))
      || r.clauses.some(c => c.kind === 'act' && r.fired.has(c) && WonderChecks.names(c.when, id));
  }
  private static names(p: Predicate, id: string): boolean {
    return p.kind === 'call' ? p.args.includes(id) : p.kind === 'not' ? this.names(p.value, id)
      : (p.kind === 'and' || p.kind === 'or') && (this.names(p.left, id) || this.names(p.right, id));
  }
  // Whether anything before it is of it: a line, a topic or a rule that teaches a fact leading to it or its room,
  // told where the company may be with the room itself shut to it; an aim toward either; or, failing those, words
  // said anywhere else that name it or its room.
  private told(id: string, at: string): boolean {
    const r = this.graph.reaching, before = this.without(at), of = new Set([id, at]);
    const facts = new Set(this.graph.initially('leadsTo').filter(([, to]) => of.has(to!)).map(([f]) => f!));
    return r.clauses.some(c => r.fired.has(c) && c.gives.some(g => g.name === 'knows' && facts.has(g.args[1]!))
      && this.heard(c, before))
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
