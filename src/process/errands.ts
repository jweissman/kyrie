import type { Module, Predicate } from 'kyr-lang';
import { ProcessMemo } from './process-memo';

// The aims each speaker's own words open, read of a module once: a topic of theirs whose doing brings about what the
// aim's condition asks (Processes.given).
export class Errands {
  static of(module: Module): ReadonlyMap<string, ReadonlySet<string>> {
    return ProcessMemo.of(module, 'errands', () => this.read(module));
  }
  private static read(module: Module): Map<string, Set<string>> {
    const opens = new Map<string, Set<string>>(), given = new Map<string, Set<string>>();
    for (const aim of module.objectives ?? []) {
      for (const key of this.asked(aim.when)) { (opens.get(key) ?? opens.set(key, new Set()).get(key)!).add(aim.id); }
    }
    for (const { speaker, success, parameters } of module.actions.filter(a => a.topic && a.speaker)) {
      const own = new Set((parameters ?? []).map(p => p.name));
      for (const c of success.filter(x => x.kind === 'assert')) {
        const aims = opens.get(this.key(c.call.name, c.call.args.filter(a => !own.has(a))));
        for (const id of aims ?? []) { (given.get(speaker!) ?? given.set(speaker!, new Set()).get(speaker!)!).add(id); }
      }
    }
    return given;
  }
  // The facts a condition asks to be so, each by its name and whatever it is of but the company.
  private static asked(p: Predicate): string[] {
    return p.kind === 'and' || p.kind === 'or' ? [...this.asked(p.left), ...this.asked(p.right)]
      : p.kind === 'call' ? [this.key(p.name, p.args.filter(a => a !== 'party'))] : [];
  }
  private static key(name: string, of: readonly string[]): string { return `${name}(${of.join()})`; }
}
