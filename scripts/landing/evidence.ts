import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { Layers } from '../layers';

interface Run { databaseId: number; conclusion: string; headSha: string }
interface Job { name: string; conclusion: string }

// The push suite leaves slow world proofs out. Check each submitted branch before the queue
// expands it into commits for stacking. Only the dispatch for that revision can cover the change.
export class LandingEvidence {
  static readonly root = join(import.meta.dir, '../..');
  static gameplay(paths: string[]): boolean {
    return paths.some(p => {
      // Includes scene scripts, personae and Mercy vocabulary as well as Kyr modules and tables.
      if (p.startsWith('data/')) { return !p.endsWith('.md'); }
      if (!p.endsWith('.ts') || p.endsWith('.d.ts')) { return false; }
      const layer = Layers.of(p);
      return layer === 'player' || layer === 'runtime' || layer === 'lang'
        || /^(src\/(world|canon|blows)|web\/(engine|reader))\//.test(p);
    });
  }
  static complete(sha: string, run: Run, jobs: Job[]): boolean {
    if (run.headSha !== sha || run.conclusion !== 'success') { return false; }
    const suite = jobs.filter(j => j.name.startsWith('suite '));
    const names = new Set(suite.filter(j => j.conclusion === 'success').map(j => j.name));
    return suite.length > 0 && suite.every((_, i) => names.has(`suite ${i + 1}/${suite.length}`));
  }
  private static git(...args: string[]): string {
    return execFileSync('git', ['-C', this.root, ...args], { encoding: 'utf8', maxBuffer: 16 << 20 }).trimEnd();
  }
  private static gh<T>(...args: string[]): T {
    return JSON.parse(execFileSync('gh', ['run', ...args], { cwd: this.root, encoding: 'utf8', timeout: 30000 }));
  }
  static night(): void {
    try {
      const [run] = this.gh<Run[]>('list', '--workflow', 'nightly.yml', '--branch', 'main', '--event', 'schedule',
        '--status', 'completed', '--limit', '1', '--json', 'databaseId,headSha,conclusion');
      if (run?.conclusion === 'success') { return; }
      if (run) {
        console.warn(`Warning: main's last scheduled nightly ${run.databaseId} at ${run.headSha.slice(0, 9)} ended in `
          + `${run.conclusion}. Check its failed stages before attributing a failure to this branch.`);
        return;
      }
    } catch { /* A missing reading is advisory too. */ }
    console.warn('Warning: cannot read the last completed scheduled nightly on main.');
  }
  static checked(ref: string): boolean {
    if (!/^[0-9a-f]{4,40}$/i.test(ref)) { throw new Error(`Expected a commit id, got ${ref}`); }
    const sha = this.git('rev-parse', '--verify', `${ref}^{commit}`);
    const files = this.git('diff', '-z', '--name-only', '--no-renames', `origin/main...${sha}`).split('\0');
    if (!this.gameplay(files)) { return true; }
    const [run] = this.gh<Run[]>('list', '--workflow', 'ci.yml', '--commit', sha, '--event', 'workflow_dispatch',
      '--limit', '1', '--json', 'databaseId,headSha,conclusion');
    if (run?.conclusion === 'success' && this.complete(sha, run,
      this.gh<{ jobs: Job[] }>('view', String(run.databaseId), '--json', 'jobs').jobs)) {
      console.log(`Full suite passed for ${sha.slice(0, 9)} in run ${run.databaseId}.`);
      return true;
    }
    console.error(`Gameplay change ${sha} needs a green full suite. `
      + (run ? `Check run ${run.databaseId}.` : 'Run gh workflow run ci.yml --ref <branch> on that commit.'));
    return false;
  }
}
if (import.meta.main) {
  LandingEvidence.night();
  const refs = process.argv.slice(2);
  if (!refs.length || !refs.every(r => LandingEvidence.checked(r))) { process.exit(1); }
}
