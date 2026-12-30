import { ModuleWriter, type Objective, type Predicate } from 'kyr-lang';
import { ProcessNaming } from '../../src/process/process-names';
import { Blocked, type Cause } from './blocked';
import type { StoryGraph } from './story-graph';
import { WonderChecks } from './wonder-checks';

// One thing the graph shows wrong: which check, of what declaration, and why. outside: it waits only on how this world
// was made, or on what a module not here may bring (Blocked).
export interface Finding { check: Check; id: string; why: string; outside?: boolean }
export type Check = keyof typeof StoryChecks.kinds;

// The checks made over a story graph. Each says only what cannot be (Reaching): what it does not name is not shown
// to be sound. The shared rules' own declarations, which no one world uses all of, are never named: only a
// module's own (tale__thing).
export class StoryChecks {
  static readonly kinds = {
    place: 'a place with a way to it that no play comes to',
    aim: 'an aim nothing ever sets',
    knowledge: 'knowledge that something waits on, or is written to teach, and nothing ever teaches',
    act: 'an act or a question that can never be taken',
    beat: 'a rule or a line that teaches, which can never come',
    behind: 'a thing whose opener is behind it',
    wonder: 'a wonder in a place no play comes to',
    unmet: 'a wonder with nothing that meets it, so that violet is never drawn',
    unsigned: 'a wonder nothing tells of, or names, anywhere but where it stands',
    nowhere: 'an aim toward nothing the company can come to, so that no gold leads by it',
    endless: 'an aim that, once set, nothing ends',
  } as const;
  private readonly blocked: Blocked;
  // Every place come to, and every area with one in it.
  private areas?: ReadonlySet<string>;
  // Questions asked once more, which are the question's own to answer for (Operator.recalls).
  private readonly again: ReadonlySet<string>;
  constructor(private readonly graph: StoryGraph) {
    this.blocked = new Blocked(graph.reaching);
    this.again = new Set(graph.world.module.actions.filter(a => a.recalls).map(a => a.id));
  }
  all(): Finding[] {
    return [...this.places(), ...this.aims(), ...this.knowledge(), ...this.clauses(),
      ...new WonderChecks(this.graph).all()];
  }
  private own(id: string): boolean { return id.includes('__') && this.graph.own(id); }
  private places(): Finding[] {
    const { places, reached } = this.graph;
    const ways = new Map(places.ways.flatMap(w => [[w.b, w.a], [w.a, w.b]] as const));
    return places.places.filter(p => this.own(p.id) && !reached.has(p.id) && ways.has(p.id))
      .map(p => ({ check: 'place', id: p.id, why: `its way from ${ways.get(p.id)} is never open to the company` }));
  }
  private aims(): Finding[] {
    return this.graph.aims().filter(a => this.own(a.id)).flatMap((a): Finding[] => {
      const never = this.never(a.when);
      if (never.length) { return [this.blockedBy('aim', a.id, never)]; }
      return [...this.leads(a) ? [] : [{ check: 'nowhere' as const, id: a.id, why: this.names(a) }],
        ...this.ends(a) ? [] : [this.blockedBy('endless', a.id, a.until ? this.never(a.until)
          : [{ is: 'never', said: 'an end to what sets it, which nothing gives' }])]];
    });
  }
  private never(when: Predicate): Cause[] { return this.blocked.of(when); }
  // What an aim leads by, as the page reads it (ProcessNaming): its toward, or what its words name.
  private named(a: Objective): string[] {
    return a.toward?.length ? a.toward : [...ProcessNaming.said(this.graph.world.module, a)];
  }
  private names(a: Objective): string {
    const all = this.named(a);
    return all.length ? `it is toward ${all.join(', ')}, which the company never comes to` : 'it names no one and nowhere';
  }
  private leads(a: Objective): boolean {
    const { reaching: r, reached } = this.graph, nesting = r.solver.nesting;
    const areas = this.areas ??= new Set([...reached].flatMap(p => nesting.of(p)));
    return this.named(a).some(id => areas.has(id) || r.type(id) === 'itemkind' || id === r.player
      || r.may({ kind: 'and', left: ModuleWriter.call('at', id, '?p'), right: ModuleWriter.call('at', r.player, '?p') })
      || r.may(ModuleWriter.call('ownedItem', id, '?m')));
  }
  private ends(a: Objective): boolean {
    const r = this.graph.reaching;
    return a.until ? r.may(a.until) : r.may({ kind: 'not', value: a.when });
  }
  private knowledge(): Finding[] {
    const taught = new Map<string, boolean>(), { reaching: r } = this.graph;
    for (const { clause, fired } of this.graph.clauses().values()) {
      for (const g of clause.gives.filter(x => x.name === 'knows' && x.args[0] === r.player && this.own(x.args[1]!))) {
        taught.set(g.args[1]!, fired || !!taught.get(g.args[1]!));
      }
    }
    return [...taught].filter(([f, fired]) => !fired && !r.knows(f)).map(([f]) =>
      this.blockedBy('knowledge', f, this.never(ModuleWriter.call('knows', r.player, f))));
  }
  private clauses(): Finding[] {
    return [...this.graph.clauses().values()].filter(({ clause: c, fired }) => !fired && this.own(c.of)
      && !this.again.has(c.of) && !(c.when.kind === 'boolean' && !c.when.value) && c.kind !== 'engine').flatMap(({ clause: c }): Finding[] => {
      const never = this.never(c.when), act = c.kind === 'act' || c.kind === 'topic';
      // Written never to be taken by itself (`Requires false`, as each way of answering a put question is lowered).
      if (never.some(x => x.said === 'false') || !act && !c.gives.some(g => g.name === 'knows')) { return []; }
      return [this.blockedBy(act ? 'act' : 'beat', c.id, never)];
    });
  }
  private blockedBy(check: Check, id: string, all: readonly Cause[]): Finding {
    const worst = all.filter(c => c.is !== 'outside'), told = (worst.length ? worst : all).map(c => c.said).join('; ');
    const why = `waits on ${told}`;
    return worst.length ? { check: worst.some(c => c.is === 'behind') ? 'behind' : check, id, why }
      : { check, id, why, outside: true };
  }
}
