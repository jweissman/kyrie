import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ModuleParser } from '../../src/lang/module-parser';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import type { Module, Predicate } from '../../src/lang/module';

// A conversion proved: each file read before (as git has it at a revision) and after, as a module, and the two the
// same module but for the latch, which is the only thing a conversion renames. A Rule's hand latch and the one
// `once` keeps (its id and _once) are each taken out of its condition, its changes and the module's relations, and
// every condition read as the list of what it ands; then the modules are compared whole.
export interface Latched { file: string; rule: string; latch: string; once: boolean }
export class KyrVerify {
  private static all(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.all(p.left), ...this.all(p.right)] : [p];
  }
  private static isLatch(p: Predicate, name: string) {
    return p.kind === 'not' && p.value.kind === 'call' && p.value.name === name;
  }
  // The module as a text to compare, its latches taken out and its conditions flattened.
  static normal(m: Module, drop: { rule: string; latch: string }[]): string {
    const copy = structuredClone(m), names = new Set(drop.map(d => d.latch));
    // Where each declaration is written (its sites, a semantic record's span) moves with the lines taken out.
    delete copy.sites;
    copy.relations = copy.relations.filter(r => !names.has(r.name));
    for (const r of copy.rules ?? []) {
      const mine = drop.filter(d => d.rule === r.id).map(d => d.latch);
      const when = this.all(r.when).filter(p => !mine.some(n => this.isLatch(p, n))
        && !(p.kind === 'boolean' && p.value));
      (r as unknown as { when: unknown }).when = { kind: 'all', when };
      r.effects = r.effects.filter(c => !(c.kind === 'assert' && mine.includes(c.call.name) && !c.when));
    }
    return JSON.stringify(copy, (k, v: unknown) => (k === 'span' ? undefined : v));
  }
  static read(text: string): Module { return ModuleParser.parseWithin(CanonVocabulary.context(), text); }
  // Each file's conversion, against its text at `rev`: '' where it is the same module, else why not.
  static file(file: string, latched: Latched[], rev = 'HEAD', root = '.'): string {
    const before = execFileSync('git', ['-C', root, 'show', `${rev}:${file}`], { encoding: 'utf8' });
    const after = readFileSync(`${root}/${file}`, 'utf8');
    let a: Module, b: Module;
    try { a = this.read(before); } catch { return 'unparsed alone'; }
    try { b = this.read(after); } catch (e) { return `refused after: ${(e as Error).message.split('\n')[0]}`; }
    // Every latch, since a declaration may be in a file other than its rule's.
    const mine = latched;
    const was = this.normal(a, mine), now = this.normal(b, mine.filter(l => l.once)
      .map(l => ({ rule: l.rule, latch: `${l.rule}_once` })));
    return was === now ? '' : 'differs';
  }
}
