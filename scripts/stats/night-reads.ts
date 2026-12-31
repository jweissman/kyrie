import { execFile, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { Recorded } from './recorded';

// The nightlies' kept readings, each run's downloaded once into the cache beside the stats' own.
export interface NightRead { day: string; run: number; values: Record<string, number> }
export interface NightRun { databaseId: number; createdAt: string; headSha: string; conclusion: string }
export class NightReads {
  static readonly dir = join(Recorded.root, 'node_modules/.cache/kyrie-stats/nights');
  static readonly asked = (n: number): string => 'run list --workflow nightly.yml --branch main --event schedule '
    + `--status completed --limit ${n} --json databaseId,createdAt,headSha,conclusion`;
  static runs(n: number): NightRun[] { return JSON.parse(this.gh(this.asked(n))) as NightRun[]; }
  static last(n: number): NightRead[] { return this.read(this.runs(n)); }
  // The jobs of a run that has ended, asked for once.
  static async jobs(run: number): Promise<{ name: string; conclusion: string }[]> {
    const at = join(this.dir, '../jobs', `${run}.json`);
    if (!existsSync(at)) {
      const said = JSON.parse(await promisify(execFile)('gh', ['run', 'view', String(run), '--json', 'jobs'], { cwd: Recorded.root,
        maxBuffer: 1 << 26 }).then(r => r.stdout)) as { jobs: { name: string; conclusion: string }[] };
      mkdirSync(dirname(at), { recursive: true });
      writeFileSync(at, JSON.stringify(said.jobs.map(({ name, conclusion }) => ({ name, conclusion }))));
    }
    return JSON.parse(readFileSync(at, 'utf8')) as { name: string; conclusion: string }[];
  }
  // The nights of the runs GitHub listed, the oldest first.
  static read(runs: readonly NightRun[]): NightRead[] {
    return [...runs].reverse()
      .map(r => ({ day: r.createdAt.slice(0, 10), run: r.databaseId, values: this.of(r.databaseId) }))
      .filter(r => Object.keys(r.values).length);
  }
  // The nights not yet here, all asked for at once: some three seconds each, and one after another 48 for sixteen.
  static async fetched(runs: readonly NightRun[]): Promise<void> {
    const away = runs.map(r => join(this.dir, String(r.databaseId))).filter(at => !existsSync(at));
    if (away.length > 1) { console.error(`reading ${away.length} nights, this once: some ten seconds…`); }
    else if (away.length) { console.error('reading last night, this once: some three seconds…'); }
    await Promise.all(away.map(async at => {
      mkdirSync(at, { recursive: true });
      await promisify(execFile)('gh', ['run', 'download', basename(at), '--pattern', '*-readings-*', '--dir', at],
        { cwd: Recorded.root, timeout: 60_000 }).catch(() => '');
    }));
  }
  private static of(run: number): Record<string, number> {
    const at = join(this.dir, String(run));
    if (!existsSync(at)) {
      mkdirSync(at, { recursive: true });
      try { this.gh(`run download ${run} --pattern *-readings-* --dir ${at}`); } catch { return {}; }
    }
    const out: Record<string, number> = {};
    for (const f of readdirSync(at, { recursive: true }).map(String).filter(f => f.endsWith('.json')).sort()) {
      const kept = JSON.parse(readFileSync(join(at, f), 'utf8')) as Record<string, number | null>
        | { rows: { id: string; value: number | null }[] };
      const pairs = Array.isArray(kept.rows) ? kept.rows.map(r => [r.id, r.value] as const) : Object.entries(kept);
      for (const [k, v] of pairs) { if (typeof v === 'number') { out[k] = v; } }
    }
    return out;
  }
  private static gh(args: string): string {
    return execSync(`gh ${args.replace(/\*\S*/, "'$&'")}`, { cwd: Recorded.root, stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 60000 }).toString();
  }
}
