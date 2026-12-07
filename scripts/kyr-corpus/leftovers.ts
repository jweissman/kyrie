import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Module } from 'kyr-lang';
import { KyrCorpus } from './corpus';
import type { Where } from './idioms';
import { Units } from './units';

// The dead and the idle (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md, cut 4), as cheaply as it can be
// checked: a relation or measure declared and read by no module of the corpus, no template, no scene script and no word
// of the engine's TypeScript; and a rule whose condition needs a relation nothing ever makes true (no fact, no change
// of any module, no query, kind or person of that name, and no word of the engine that could write it). Both are
// statically dead: nothing plays them, whatever the walk.
interface Declared { name: string; at: string; owner: string }
interface Rule { at: string; owner: string; needs: string[]; lines: number }
export class Leftovers {
  readonly declared: Declared[] = [];
  readonly read = new Set<string>();
  readonly written = new Set<string>();
  readonly rules: Rule[] = [];
  // The words of a module the parser refused alone (an item of a kind its adventure declares elsewhere): what it
  // reads and writes is not known, so no name it says is counted dead.
  readonly refused = new Set<string>();
  takeRefused(text: string): void {
    for (const m of text.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) { this.refused.add(m[0]); }
  }
  take(module: Module, where: Where): void {
    const names = Units.names(module), sites = module.sites;
    for (const n of names.read) { this.read.add(n); }
    for (const n of names.written) { this.written.add(n); }
    for (const n of [...module.queries.map(q => q.name), ...module.kinds, ...module.entities.map(e => e.id),
      ...(module.people ?? []).map(p => p.id)]) { this.written.add(n); }
    for (const d of sites?.declared ?? []) {
      if ((d.namespace === 'relation' || d.namespace === 'measure') && !d.lowered) {
        this.declared.push({ name: d.name, at: `${where.file}:${sites!.spans[d.span]?.line ?? 0}`, owner: where.owner });
      }
    }
    for (const u of Units.of(module).filter(x => x.kind === 'rule' && !x.lowered)) {
      const needs = Units.reads(u.guard).filter(r => !r.negated && !r.compare).map(r => r.call.name);
      this.rules.push({ at: `${where.file}:${u.line}`, owner: where.owner, needs: [...new Set(needs)],
        lines: where.lineOf.get(u.line) ?? 1 });
    }
  }
  // Every word of the engine's TypeScript, the generators' templates (.kyrt, and a module's Deem templates and tables,
  // which write its facts as it is installed), the scene scripts and Mercy: a name any of them
  // says may be read or written there, so it is not counted dead.
  private static by(xs: { owner: string }[]): [string, number][] {
    const n = new Map<string, number>();
    for (const x of xs) { n.set(x.owner, (n.get(x.owner) ?? 0) + 1); }
    return [...n].sort((a, b) => b[1] - a[1]).slice(0, 12);
  }
  static engineWords(): Set<string> {
    const words = new Set<string>();
    const dirs: [string, RegExp][] = [['src', /\.ts$/], ['packages/kyr-lang/src', /\.ts$/], ['web', /\.ts$/],
      ['data', /\.(kyrt|scene|mercy)$|templates\.json$|tables\.json$/]];
    for (const [dir, ext] of dirs) {
      for (const f of KyrCorpus.files(join(KyrCorpus.root, dir), ext)) {
        for (const m of readFileSync(f, 'utf8').matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) { words.add(m[0]); }
      }
    }
    return words;
  }
  report(engine = Leftovers.engineWords()): Record<string, unknown> {
    const words = new Set([...engine, ...this.refused]);
    const unread = this.declared.filter(d => !this.read.has(d.name) && !words.has(d.name));
    const dead = this.rules.filter(r => r.needs.some(n => !this.written.has(n) && !words.has(n)));
    return {
      declared: this.declared.length, unread: unread.length, unreadOwners: Leftovers.by(unread),
      unreadExamples: unread.slice(0, 12).map(d => `${d.name} ${d.at}`),
      rules: this.rules.length, deadRules: dead.length, deadRuleLines: dead.reduce((n, r) => n + r.lines, 0),
      deadRuleOwners: Leftovers.by(dead),
      deadRuleExamples: dead.slice(0, 12).map(r => `${r.at} needs ${r.needs.filter(n => !this.written.has(n) && !words.has(n)).join(',')}`),
    };
  }
}
