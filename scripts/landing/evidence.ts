import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

interface Run { databaseId: number; conclusion: string; headSha: string }

// What the queue says of last night before it lands anything (entry.sh). A landing waits on the gate and the push's
// three jobs and on nothing else (DR-521), so what the whole suite and every measure found is the nightly's: read here,
// and a warning only, to keep the way open for its repair.
export class LandingEvidence {
  static readonly root = join(import.meta.dir, '../..');
  static said(run: Run | undefined): string | null {
    if (!run) { return 'Warning: cannot read the last completed scheduled nightly on main.'; }
    return run.conclusion === 'success' ? null
      : `Warning: main's last scheduled nightly ${run.databaseId} at ${run.headSha.slice(0, 9)} ended in `
        + `${run.conclusion}. Read its failed stages: a red nightly is a red main, mended the same morning.`;
  }
  static night(): string | null {
    try {
      const [run] = JSON.parse(execFileSync('gh', ['run', 'list', '--workflow', 'nightly.yml', '--branch', 'main',
        '--event', 'schedule', '--status', 'completed', '--limit', '1', '--json', 'databaseId,headSha,conclusion'],
      { cwd: this.root, encoding: 'utf8', timeout: 30000 })) as Run[];
      return this.said(run);
    } catch { return this.said(undefined); }
  }
}
if (import.meta.main) {
  const said = LandingEvidence.night();
  if (said) { console.warn(said); }
}
