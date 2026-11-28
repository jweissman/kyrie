import { execSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Recorded } from './recorded';

// The nightly's own readings (the experience gate's and the world gate's, kept by the nightly as artifacts), read from
// where `scripts/support stats --fetch` last put them (a cache, as the parse store is: never in the tree). Fetched
// only when asked; the page itself reads what is there, or the env's paths where the nightly sets them, and never the
// network.
export interface Night { run: string; at: string; values: Record<string, number> }
interface Fetched { run: string; at: string }
interface Verdict { id: string; label: string; value: number | null; ok: boolean }
export class Nightly {
  static readonly dir = join(Recorded.root, 'node_modules/.cache/kyrie-stats/nightly');
  static quality(env = process.env): Night | null {
    const tonight = Recorded.json<Record<string, number | null>>(env.QUALITY_READINGS);
    if (tonight) { return { run: 'tonight', at: new Date().toISOString().slice(0, 10), values: this.numbers(tonight) }; }
    const fetched = Recorded.json<Fetched>(join(this.dir, 'fetched.json'));
    const read = fetched && this.file('quality-readings');
    const values = read ? Recorded.json<Record<string, number | null>>(read) : null;
    return fetched && values ? { run: fetched.run, at: fetched.at, values: this.numbers(values) } : null;
  }
  // The world gate's rows, each with its verdict, as the nightly kept them.
  static quantity(): { run: string; at: string; rows: Verdict[] } | null {
    const fetched = Recorded.json<Fetched>(join(this.dir, 'fetched.json'));
    const read = fetched && this.file('quantity-readings'), kept = read ? Recorded.json<{ rows: Verdict[] }>(read) : null;
    return fetched && kept ? { run: fetched.run, at: fetched.at, rows: kept.rows } : null;
  }
  // The last nightly run on main that kept the gates' readings (of its last eight), downloaded into the cache; a word
  // on what came of it.
  static fetch(): string {
    try {
      const runs = JSON.parse(this.gh('run list --workflow nightly.yml --branch main --status completed --limit 8 '
        + '--json databaseId,createdAt')) as { databaseId: number; createdAt: string }[];
      const run = runs.find(r => this.kept(r.databaseId).length);
      if (!run) { return `the nightly's readings not fetched: none of its last ${runs.length} runs kept them`; }
      rmSync(this.dir, { recursive: true, force: true });
      mkdirSync(this.dir, { recursive: true });
      this.gh(`run download ${run.databaseId} ${this.kept(run.databaseId).map(n => `--name ${n}`).join(' ')} `
        + `--dir ${this.dir}`);
      writeFileSync(join(this.dir, 'fetched.json'), JSON.stringify({ run: String(run.databaseId),
        at: run.createdAt.slice(0, 10) }));
      return `the nightly's readings fetched from run ${run.databaseId} (${run.createdAt.slice(0, 10)})`;
    } catch (e) {
      return `the nightly's readings not fetched (${e instanceof Error ? e.message.split('\n')[0] : String(e)})`;
    }
  }
  // The gates' readings a run kept, by artifact name (quality-readings-<attempt>, quantity-readings-<attempt>).
  private static kept(run: number): string[] {
    return this.gh(`api repos/{owner}/{repo}/actions/runs/${run}/artifacts?per_page=100 --jq `
      + `'.artifacts[] | select(.expired == false) | .name'`).split('\n')
      .filter(n => /^(quality|quantity)-readings-/.test(n));
  }
  private static gh(args: string): string {
    return execSync(`gh ${args}`, { cwd: Recorded.root, stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000 }).toString();
  }
  private static file(prefix: string): string | null {
    try {
      const folder = readdirSync(this.dir).filter(d => d.startsWith(prefix)).sort().at(-1);
      if (!folder) { return null; }
      const json = readdirSync(join(this.dir, folder)).find(f => f.endsWith('.json'));
      return json ? join(this.dir, folder, json) : null;
    } catch { return null; }
  }
  private static numbers(values: Record<string, number | null>): Record<string, number> {
    return Object.fromEntries(Object.entries(values).filter((e): e is [string, number] => typeof e[1] === 'number'));
  }
}
