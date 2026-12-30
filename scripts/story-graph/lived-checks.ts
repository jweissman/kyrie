import { ActionIdentities, type Operator } from 'kyr-lang';
import { Clauses } from './clauses';
import type { PlayedLife, TakenAct } from './played-life';
import { Signposts } from './signposts';
import { Solver } from './solver';
import type { StoryGraph } from './story-graph';
import { Unmet } from './unmet';

// Something a life came to that its world's graph says none can: a fault of the graph, as the life was lived.
export interface Miss { kind: 'place' | 'act' | 'fact'; id: string; why: string }
// Of one kind of thing, three counts of three things, never one of them for another. possible: not shown to be beyond
// the company (rolls, hours and purses taken as they would have to be). signposted: of those, told of or named
// somewhere it may be before it comes there (Signposts), whether or not anybody heard. met: come to in the lives read.
export interface Counted { possible: number; signposted?: number; met: number }

// A graph held to lives lived in its world (DR-612, OR-13683). The other way about is no fault: what is reached in the
// graph and in no life is only not shown otherwise.
export class LivedChecks {
  private readonly acts: ReadonlyMap<string, Operator>;
  private readonly fired: ReadonlyMap<string, boolean>;
  private readonly unmet: Unmet;
  constructor(private readonly graph: StoryGraph) {
    this.acts = new Map(graph.world.module.actions.map(a => [
      a.identity ? ActionIdentities.key(a.identity) : a.id, a]));
    this.fired = new Map([...graph.clauses().values()].map(({ clause, fired }) => [clause.id, fired]));
    this.unmet = new Unmet(graph.reaching);
  }
  misses(life: PlayedLife): Miss[] {
    const { reached, reaching } = this.graph;
    return [
      ...[...life.places].filter(p => !reached.has(p)).map(id => ({ kind: 'place' as const, id, why: 'the graph comes to it by no way' })),
      ...[...life.learnt].filter(f => !reaching.knows(f)).map(id => ({ kind: 'fact' as const, id, why: 'nothing the graph reaches teaches it' })),
      ...[...life.acts.values()].flatMap(a => {
        const why = this.never(a);
        return why ? [{ kind: 'act' as const, id: a.said, why }] : [];
      })];
  }
  // Why the graph has it that an act taken could not be: it has no such act, never comes to it, or not of these things.
  private never({ identity, given }: TakenAct): string | undefined {
    const act = this.acts.get(ActionIdentities.key(identity)), player = this.graph.reaching.player;
    if (!act) { return 'its world declares no such act'; }
    const fired = this.fired.get(Clauses.named(act, player));
    if (fired === undefined) { return 'the graph leaves it out'; }
    if (!fired) { return `the graph never comes to it: ${this.unmet.of(act.requires).join('; ')}`; }
    const bound = Solver.renamed(act.requires, a => given[a] ?? a);
    return this.graph.reaching.may(bound) ? undefined : `not of these: ${this.unmet.of(bound).join('; ')}`;
  }
  counts(lives: readonly PlayedLife[]): Record<'place' | 'wonder' | 'act' | 'fact', Counted> {
    const { graph } = this, signs = new Signposts(graph), start = graph.start();
    const acts = new Set(lives.flatMap(l => [...l.acts.values()].map(a => ActionIdentities.key(a.identity))));
    const places = [...graph.nodes.values()].filter(n => n.kind === 'place' && n.reached).map(n => n.id);
    const wonders = graph.wonders().flatMap(w => w.at && graph.reached.has(w.at) ? [{ id: w.id, at: w.at }] : []);
    const touched = LivedChecks.all(lives, 'touched'), { player } = graph.reaching;
    return {
      place: { possible: places.length, signposted: places.filter(p => p !== start && signs.told(p, p)).length,
        met: LivedChecks.all(lives, 'places').size },
      wonder: { possible: wonders.length, signposted: wonders.filter(w => signs.told(w.id, w.at)).length,
        met: wonders.filter(w => touched.has(w.id)).length },
      act: { possible: [...this.acts.values()].filter(a => this.fired.get(Clauses.named(a, player))).length,
        met: acts.size },
      fact: { possible: graph.world.module.entities.filter(e => e.type === 'fact' && graph.reaching.knows(e.id)).length,
        met: LivedChecks.all(lives, 'learnt').size },
    };
  }
  private static all(lives: readonly PlayedLife[], of: 'places' | 'learnt' | 'touched'): Set<string> {
    return new Set(lives.flatMap(l => [...l[of]]));
  }
}
