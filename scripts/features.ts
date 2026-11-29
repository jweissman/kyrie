#!/usr/bin/env bun
// The feature files (doc/architecture/registers.md: features as files, the buglist, the first principle of
// housekeeping). A capability's file is its executable doc: its words, then its proof.
//   bun scripts/features.ts run <capability | aspect (I…VI) | all>   run the met scenarios' specs; wanted ones pending
//   bun scripts/features.ts census [--write]   coverage by aspect, the capabilities without a representative
//                                               (--write: the ratchet, doc/architecture/feature-census.json)
//   bun scripts/features.ts migrate [--apply]  the record's live rows to the buglist, the feature files or the
//                                               bankrupt batch (re-runnable: only what is not there yet)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FeatureCoverage, type Covered } from './features/coverage';
import { FeatureFiles } from './features/file';
import { FeatureMigration } from './features/migrate';
import { MigrationReconcile } from './features/reconcile';
import { FeatureRunner } from './features/run';
import { RegisterTickets } from './register-tickets';

export class Features {
  static readonly root = RegisterTickets.root;
  static readonly census = 'doc/architecture/feature-census.json';
  // The live bugs on each capability (the buglist's capability column).
  static bugs(): Map<string, number> {
    const out = new Map<string, number>();
    for (const r of RegisterTickets.rows(RegisterTickets.text())) {
      if (r.capability && RegisterTickets.live.includes(r.state)) {
        out.set(r.capability, (out.get(r.capability) ?? 0) + 1);
      }
    }
    return out;
  }
  static covered(): Covered[] { return FeatureCoverage.covered(this.root, this.bugs()); }
  // The census said: each aspect's line, then the capabilities with no representative, each with what it holds.
  static said(covered = this.covered()): string[] {
    const aspects = FeatureCoverage.aspects(covered), lacking = covered.filter(c => !c.represented);
    return [`The feature map: ${covered.length} capabilities, ${covered.length - lacking.length} with a representative`,
      ...aspects.map(a => `  ${`${a.n} ${a.name}`.padEnd(16)} ${FeatureCoverage.said(a)}`),
      `Without a representative (${lacking.length}): a met scenario whose spec passes`,
      ...lacking.map(c => `  ${c.aspect.padEnd(4)} ${c.id.padEnd(28)} ${c.wanted} wanted · ${c.bugs} bugs`
        + `${c.failing.length ? ` · failing: ${c.failing.map(f => f.why).join('; ')}` : ''}`)];
  }
  // The ratchet written again: the capabilities it lists that still lack a representative, never one more (a
  // capability new to the map arrives with its representative); with no ratchet yet, all that lack one.
  static ratchet(covered = this.covered(), kept?: string[]): { text: string; added: string[] } {
    const lacking = covered.filter(c => !c.represented).map(c => c.id);
    const listed = kept ? lacking.filter(id => kept.includes(id)) : lacking;
    return { added: lacking.filter(id => !listed.includes(id)), text: `${JSON.stringify({ about: 'The capabilities of '
      + 'the feature map with no representative (a met scenario of its feature file whose proof holds: '
      + 'doc/architecture/registers.md), held so that the count only falls (test/small/feature-census; '
      + 'bun scripts/features.ts census --write after one finds its representative).', unrepresented: listed },
    null, 1)}\n` };
  }
  static kept(): string[] | undefined {
    const path = join(this.root, this.census);
    return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as { unrepresented: string[] }).unrepresented
      : undefined;
  }
  static run(target: string): number {
    const files = FeatureFiles.all(this.root), tree = FeatureCoverage.map(this.root);
    const aspect = tree.filter(c => c.aspect === target || FeatureFiles.aspects[c.aspect] === target).map(c => c.id);
    const chosen = target === 'all' ? files : files.filter(f => f.capability === target || aspect.includes(f.capability));
    if (!chosen.length) { console.error(`no feature file for ${target}: a capability's id, an aspect (I…VI) or all`); return 2; }
    const ran = FeatureRunner.run(this.root, chosen);
    console.log(FeatureRunner.said(ran).join('\n'));
    return ran.some(r => r.result === 'fail') ? 1 : 0;
  }
  static migrate(apply: boolean): number {
    const today = new Date().toISOString().slice(0, 10), moves = FeatureMigration.plan(today);
    for (const m of moves) { console.log(`${m.id.padEnd(9)}${m.to.padEnd(9)}${m.cap.padEnd(26)}${m.why.slice(0, 70)}`); }
    const [bugs, wanted, out] = (['bugs', 'feature', 'bankrupt'] as const).map(to => moves.filter(m => m.to === to).length);
    console.log(`${moves.length} live rows in the record: ${bugs} to the buglist, ${wanted} to feature files, `
      + `${out} bankrupt`);
    const twice = MigrationReconcile.twice(this.root);
    if (twice.length) { console.log(`in the record and a register both, the record's copy kept: ${twice.join(', ')}`); }
    if (!apply) { return 0; }
    const { files, scenarios } = FeatureMigration.apply(moves, today);
    console.log(`applied: ${files} feature files made, ${scenarios} scenarios added`);
    return 0;
  }
  static main(args: string[]): number {
    const [cmd = 'census', target = 'all'] = args.filter(a => !a.startsWith('--'));
    if (cmd === 'run') { return this.run(target); }
    if (cmd === 'migrate') { return this.migrate(args.includes('--apply')); }
    if (cmd === 'census') {
      const covered = this.covered();
      console.log(this.said(covered).join('\n'));
      if (!args.includes('--write')) { return 0; }
      const { text, added } = this.ratchet(covered, this.kept());
      writeFileSync(join(this.root, this.census), text);
      if (added.length) { console.error(`new capabilities without a representative, not listed: ${added.join(', ')}`); }
      return added.length ? 1 : 0;
    }
    console.error('bun scripts/features.ts run <capability|aspect|all> | census [--write] | migrate [--apply]');
    return 2;
  }
}

if (import.meta.main) { process.exit(Features.main(process.argv.slice(2))); }
