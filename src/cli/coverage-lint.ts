import { KyrCoverage, type Module } from 'kyr-lang';
import type { Finding } from './kyr-lint';

// `kyrie lint`'s coverage: each Kyr file of the corpus held to the statement of what executes each field of Kyr
// (KyrCoverage; packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28), Phase 0). A field no
// entry covers is an error, as is
// one nothing executes that no row owns; one a filed row owns is advice, for the author to know it means nothing yet.
export class CoverageLint {
  static run(parsed: readonly { file: string; module: Module }[]): Finding[] {
    return parsed.flatMap(({ file, module }) => KyrCoverage.unexecuted(module).flatMap(u => !u.coverage
      ? [{ level: 'error' as const, check: 'coverage', where: file, message: `${u.field} is covered by no entry of `
        + 'packages/kyr-lang/src/kyr-coverage.json: say what executes it' }]
      : u.coverage.tier === 'unimplemented' ? [{ level: u.coverage.row ? 'advice' as const : 'error' as const,
        check: 'coverage', where: file, message: `${u.field} is executed by nothing (${u.coverage.row ?? 'no row'})` }]
        : []));
  }
}
