import { type Objective, type Predicate, ModuleWriter } from 'kyr-lang';
import type { ProcessPart, ProcessSource } from './process-view';

// What an aim is made of, and what it counts, read of its condition and the module's rules as they are written.
export class ProcessParts {
  // An aim held until a milestone is achieved (its condition says `not achieved(M)`) is made of what that milestone's
  // own rule asks be achieved first, each a milestone of its own, done or not as the world has it (the First Aims: the
  // workings explored, someone to go with, Dun Rìerdan learnt of; OR-468). An aim with no such milestone has none.
  static of({ world: w, module }: ProcessSource, aim: Objective): ProcessPart[] {
    for (const m of this.waited(aim.when)) {
      const rule = (module.rules ?? []).find(r => r.effects.some(e => e.kind === 'assert' && e.call.name === 'achieved'
        && e.call.args[0] === m));
      const parts = rule ? this.asked(rule.when).filter(p => p !== m) : [];
      if (parts.length) { return parts.map(id => ({ id, done: w.test(ModuleWriter.call('achieved', id)) })); }
    }
    return [];
  }
  // The milestones a condition holds only while they are not achieved; and those it asks be achieved.
  private static waited(p: Predicate): string[] {
    if (p.kind === 'and' || p.kind === 'or') { return [...this.waited(p.left), ...this.waited(p.right)]; }
    return p.kind === 'not' ? this.milestone(p.value) : [];
  }
  private static asked(p: Predicate): string[] {
    if (p.kind === 'and' || p.kind === 'or') { return [...this.asked(p.left), ...this.asked(p.right)]; }
    return this.milestone(p);
  }
  private static milestone(p: Predicate): string[] { return p.kind === 'call' && p.name === 'achieved' ? [p.args[0]!] : []; }
  // What the condition counts toward a number while it holds (a measure < n, or <= n), under its ands.
  static counted(p: Predicate): ReadonlySet<string> {
    if (p.kind === 'and') { return new Set([...this.counted(p.left), ...this.counted(p.right)]); }
    return p.kind === 'compare' && ['<', '<='].includes(p.operator) && p.left.kind === 'call'
      && p.right.kind === 'number' ? new Set([p.left.name]) : new Set();
  }
}
