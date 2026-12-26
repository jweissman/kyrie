import { execFileSync } from 'node:child_process';
import { LandingEvidence } from './evidence';

export interface CiRun { databaseId: number; event: string; status: string; conclusion: string; headSha: string }
interface Job { name: string; conclusion: string }
export type Said = 'green' | 'red' | 'running' | 'unknown';

// What CI says of one commit, for the landing queue (DR-435; .haystack's ci_status and trunk_status): its exit is 0 for
// green, 1 for red, 2 while it runs and 3 where nothing can be said, and its one line says which run it read.
// Main's own commits are read by their push, which runs the push lane. A branch's are read by the run dispatched for
// that commit, and where it changes play, every shard of the full suite must be in it (LandingEvidence.complete).
//   bun scripts/landing/ci-status.ts <sha>     bun scripts/landing/ci-status.ts --trunk
export class LandingCi {
  static readonly exits: Record<Said, number> = { green: 0, red: 1, running: 2, unknown: 3 };
  static said(sha: string, runs: readonly CiRun[], jobs: (run: CiRun) => Job[], full: boolean):
    { said: Said; run?: CiRun } {
    const own = runs.filter(r => r.headSha === sha && (r.event === 'workflow_dispatch' || r.event === 'push'));
    // The newest of them: a run started again after a red one is the one that counts.
    const run = own.sort((a, b) => b.databaseId - a.databaseId)[0];
    if (!run) { return { said: 'unknown' }; }
    if (run.status !== 'completed') { return { said: 'running', run }; }
    if (run.conclusion !== 'success') { return { said: run.conclusion === 'cancelled' ? 'unknown' : 'red', run }; }
    return { said: !full || LandingEvidence.complete(sha, run, jobs(run)) ? 'green' : 'unknown', run };
  }
  private static gh<T>(...args: string[]): T {
    return JSON.parse(execFileSync('gh', ['run', ...args], { cwd: LandingEvidence.root, encoding: 'utf8', timeout: 30000 })) as T;
  }
  private static git(...args: string[]): string {
    return execFileSync('git', ['-C', LandingEvidence.root, ...args], { encoding: 'utf8', maxBuffer: 16 << 20 }).trimEnd();
  }
  static of(ref: string): { said: Said; run?: CiRun; sha: string } {
    this.git('fetch', '-q', 'origin', 'main');
    const sha = this.git('rev-parse', '--verify', `${ref}^{commit}`);
    const files = this.git('diff', '-z', '--name-only', '--no-renames', `origin/main...${sha}`).split('\0');
    const runs = this.gh<CiRun[]>('list', '--workflow', 'ci.yml', '--commit', sha, '--limit', '10', '--json',
      'databaseId,event,status,conclusion,headSha');
    return { sha, ...this.said(sha, runs,
      run => this.gh<{ jobs: Job[] }>('view', String(run.databaseId), '--json', 'jobs').jobs, LandingEvidence.gameplay(files)) };
  }
}
if (import.meta.main) {
  try {
    const { said, run, sha } = LandingCi.of(process.argv[2] === '--trunk' ? 'origin/main' : process.argv[2] ?? '');
    console.log(`CI ${said} for ${sha.slice(0, 10)}${run ? `, run ${run.databaseId}` : ': no run of its own'}`);
    process.exit(LandingCi.exits[said]);
  } catch (error) {
    console.log(`CI could not be read: ${String(error).split('\n')[0]}`);
    process.exit(LandingCi.exits.unknown);
  }
}
