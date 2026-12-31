import { type Module, type Predicate, SaidOut } from 'kyr-lang';
import type { CampaignLint } from './campaign-lint';

// The companion audit (OR-7452; the owner, 4 December: "companions should be more interesting too, and always have
// at least a few stories"): for each hireable companion of a module (one whose own words say how they join, Joins,
// or whom an act or rule makes willing to), what they have of the four a companion is owed. Advice only, never an
// error: Kyr has no form for a story, a paragon quest or an arc yet, so each is read from what the module does:
//   stories: their own topics, three at least;
//   a paragon quest: an act of theirs that opens or gives a perk;
//   a turn: an act of theirs offered only once they travel with the company (travelsWith, joinedAs, fellow);
//   an exit: their own words on leaving (Leaves), or an act or rule that sets them down from the company.
export interface CompanionHas { id: string; stories: number; paragon: boolean; turn: boolean; exit: boolean }
export class CompanionAudit {
  static readonly stories = 3;
  static run(lint: CampaignLint) {
    for (const c of this.census(lint.module)) {
      const lacks = this.lacks(c);
      if (lacks.length) {
        lint.add('advice', 'companion', `${c.id} can be hired but lacks ${lacks.join('; ')} (OR-7452)`);
      }
    }
  }
  static lacks(c: CompanionHas): string[] {
    return [...c.stories < this.stories ? [`stories (${c.stories} of their own, ${this.stories} wanted)`] : [],
      ...c.paragon ? [] : ['a paragon quest (an act of theirs that opens a perk)'],
      ...c.turn ? [] : ['a turn in their arc (an act of theirs once they travel with you)'],
      ...c.exit ? [] : ['an exit (Leaves "…", or an act that parts them from the company)']];
  }
  static census(written: Module): CompanionHas[] {
    const m = SaidOut.module(written);
    const changes = JSON.stringify([m.initial, ...(m.rules ?? []).map(r => r.effects),
      ...m.actions.map(a => [a.success, a.failure])]);
    return this.hireable(m, changes).map(id => {
      const theirs = m.actions.filter(a => a.speaker === id && !a.recalls);
      return { id, stories: theirs.filter(a => a.topic).length,
        paragon: theirs.some(a => /"name":"\w*perk\w*"/i.test(JSON.stringify(a.success))),
        turn: theirs.some(a => this.asked(a.requires).some(n => ['travelsWith', 'joinedAs', 'fellow'].includes(n))),
        exit: this.said(m, 'parting', id) || this.parts(changes, id) };
    });
  }
  // Whoever says how they join (Joins), or is made willing to by an act or rule, in the order the module names them.
  private static hireable(m: Module, changes: string): string[] {
    const known = new Set(m.entities.map(e => e.id));
    const willing = [...changes.matchAll(/"name":"willing","args":\["(\w+)"/g)].map(x => x[1]!)
      .filter(x => known.has(x));
    return [...new Set([...m.initial.filter(c => c.call.name === 'joining').map(c => c.call.args[0]!), ...willing])];
  }
  // Their own words of a kind (Joins: joining, Leaves: parting), kept as a fact of the module's initial world.
  private static said(m: Module, relation: string, id: string): boolean {
    return m.initial.some(c => c.call.name === relation && c.call.args[0] === id);
  }
  // What a condition needs to hold whichever way it holds (every topic may be asked here, or of one travelling
  // with you: that is no turn).
  private static asked(p: Predicate): string[] {
    const q = p as { kind: string; name?: string; left?: Predicate; right?: Predicate };
    if (q.kind === 'call') { return [q.name!]; }
    if (q.kind === 'and') { return [...this.asked(q.left!), ...this.asked(q.right!)]; }
    if (q.kind !== 'or') { return []; }
    const right = this.asked(q.right!);
    return this.asked(q.left!).filter(n => right.includes(n));
  }
  private static parts(changes: string, id: string): boolean {
    return [`"name":"travelsWith","args":["${id}"`, `"name":"slain","args":["${id}"`]
      .some(s => changes.includes(s));
  }
}
