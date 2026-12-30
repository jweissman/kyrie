import { ModuleWriter, type Predicate } from 'kyr-lang';
import { Signposts } from './signposts';
import type { Finding } from './story-checks';
import type { StoryGraph } from './story-graph';

// What is asked of a world's wonders. Violet is the colour of a marvel in view, on the act that meets it
// (Leaves.marvel): from the place before it nothing is ever violet, as no reach or sensing of a wonder is told the
// page (Perception.sensed), so that is not asked here. What is: that violet can be drawn where it stands; and that
// something tells of it, or so much as names it, somewhere the company may be without having passed through its room.
export class WonderChecks {
  private readonly signposts: Signposts;
  constructor(private readonly graph: StoryGraph) { this.signposts = new Signposts(graph); }
  all(): Finding[] {
    return this.graph.wonders().filter(w => this.graph.own(w.id)).flatMap(({ id, at }): Finding[] => {
      if (!at || !this.graph.reached.has(at)) {
        return [{ check: 'wonder', id, why: at ? `${at} is never come to` : 'it stands nowhere' }];
      }
      return [...this.met(id) ? [] : [{ check: 'unmet' as const, id, why: 'no change, probe or act of its own is ever open' }],
        ...this.signposts.told(id, at) ? [] : [{ check: 'unsigned' as const, id, why: `no line, word or aim before ${at} is of it` }]];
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
}
