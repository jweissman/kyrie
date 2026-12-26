import type { CampaignView } from '../campaign-view';
import type { Module, Predicate } from 'kyr-lang';
import { Processes } from '../process';

// Whether something that someone gave the company is still to do: an aim held that a word of their own opened (a topic
// of theirs whose doing brings about what the aim's condition asks). Leif, his job told and paid, had called "Come
// back and tell me how it goes!" after it (OR-8011).
export class Errands {
  static out(campaign: CampaignView, giver: string): boolean {
    const given = this.of(campaign.module).get(giver);
    return !!given && Processes.held(campaign).some(p => given.has(p.id));
  }
  // The aims each speaker's words open, read of a module once.
  private static readonly modules = new WeakMap<Module, Map<string, Set<string>>>();
  private static of(module: Module): Map<string, Set<string>> {
    const kept = this.modules.get(module) ?? new Map<string, Set<string>>();
    if (this.modules.has(module)) { return kept; }
    const opens = new Map<string, Set<string>>();
    for (const aim of module.objectives ?? []) {
      for (const key of this.asked(aim.when)) { (opens.get(key) ?? opens.set(key, new Set()).get(key)!).add(aim.id); }
    }
    for (const { speaker, success, parameters } of module.actions.filter(a => a.topic && a.speaker)) {
      const own = new Set((parameters ?? []).map(p => p.name));
      for (const c of success.filter(x => x.kind === 'assert')) {
        const aims = opens.get(this.key(c.call.name, c.call.args.filter(a => !own.has(a))));
        for (const id of aims ?? []) { (kept.get(speaker!) ?? kept.set(speaker!, new Set()).get(speaker!)!).add(id); }
      }
    }
    this.modules.set(module, kept);
    return kept;
  }
  // The facts a condition asks to be so, each by its name and whatever it is of but the company.
  private static asked(p: Predicate): string[] {
    return p.kind === 'and' || p.kind === 'or' ? [...this.asked(p.left), ...this.asked(p.right)]
      : p.kind === 'call' ? [this.key(p.name, p.args.filter(a => a !== 'party'))] : [];
  }
  private static key(name: string, of: readonly string[]): string { return `${name}(${of.join()})`; }
}
