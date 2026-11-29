import { FeatureFiles } from './file';
import type { Moved } from './migrate';

// The migration's manifest (doc/architecture/registers-migration.json): every id it moved, where to (bugs, a feature
// file's path, or bankrupt, its reason in its status), and each run's counts, so that test/small/registers-migration
// holds that no row is lost and that the buglist took every live defect the record held. A re-run adds its own run.
// base: the revision the record was read at, for a reader with its history to check the moves against.
export interface Run { date: string; base: string; defects: number; wanted: number; bankrupt: number }
export interface Manifest { about: string; runs: Run[]; moved: Record<string, string> }

export class MigrationManifest {
  static readonly about = 'The register moved into the two registers (doc/architecture/registers.md, scripts/features/'
    + 'migrate.ts): each id moved, to "bugs" (doc/architecture/bugs.md), a feature file\'s path (a wanted scenario), '
    + 'or "bankrupt" (the archive\'s bankrupt batch, its reason in each status); each run with the live rows it found in the record, by '
    + 'where they went.';
  static read(text: string): Manifest {
    return text.trim() ? JSON.parse(text) as Manifest : { about: this.about, runs: [], moved: {} };
  }
  static add(text: string, moves: Moved[], date: string, base = ''): string {
    const m = this.read(text);
    if (!moves.length) { return text.trim() ? text : this.said(m); }
    // A run counts the ids it moves for the first time; one moved again (its record's copy the newer:
    // MigrationReconcile) is where it went before, or where it goes now.
    const fresh = moves.filter(x => !(x.id in m.moved));
    const [defects, wanted, bankrupt] = (['bugs', 'feature', 'bankrupt'] as const)
      .map(to => fresh.filter(x => x.to === to).length) as [number, number, number];
    m.runs.push({ date, base, defects, wanted, bankrupt });
    for (const x of moves) {
      m.moved[x.id] = x.to === 'bugs' ? 'bugs' : x.to === 'bankrupt' ? 'bankrupt' : this.path(x);
    }
    return this.said(m);
  }
  static path(x: Moved): string { return FeatureFiles.path(x.aspect, x.cap); }
  // One id a line, so that two runs on two branches merge by line.
  static said(m: Manifest): string {
    const moved = Object.entries(m.moved).map(([id, to]) => `  ${JSON.stringify(id)}: ${JSON.stringify(to)}`);
    return ['{', ` "about": ${JSON.stringify(m.about)},`, ' "runs": [',
      m.runs.map(r => `  ${JSON.stringify(r)}`).join(',\n'), ' ],', ' "moved": {', moved.join(',\n'), ' }', '}', '']
      .join('\n');
  }
}
