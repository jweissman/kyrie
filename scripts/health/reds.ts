#!/usr/bin/env bun
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// What a red night says of itself (OR-13332): for each red job of a run, the first thing that failed in it and what it
// said, whether that had failed the night before, and the cheapest spec that fails for the same reason, or that there
// is none; and how many more failed there. It had been read by hand every morning, a log at a time.
//   bun scripts/health/reds.ts <run> [--before=<run>] [--keep=<file>]   any run that has ended, or its jobs that have
// The night says it at its own end (.github/workflows/lanes.yml), on the run's page; the night before is main's last
// nightly but this one where none is named.
export interface Red { what: string; file?: string; said: string }
export interface RedJob { name: string; reds: Red[] }
interface Job { databaseId: number; name: string; conclusion: string }
type Kept = Record<string, number>;

export class Reds {
  static readonly root = join(import.meta.dir, '../..');
  // A spec over this is no cheap way to see what is wrong: the push's own limit (the owner, 24 November).
  static readonly cheap = 10_000;
  static lines(log: string): string[] {
    // eslint-disable-next-line no-control-regex
    return log.split('\n').map(l => l.replace(/^\uFEFF?\d{4}-\S+Z /, '').replace(/\x1b\[[0-9;]*m/g, '').trimEnd());
  }
  // Everything that failed in a job's log, once each, in the order it did: its specs, and the gates' rows not held
  // ("| Continuity census breaches | 1 | 0 | **no** | mage 1 |"); of a job with neither, what stopped it.
  static of(log: string): Red[] {
    const lines = this.lines(log), out: Red[] = [];
    let file: string | undefined, from = 0, columns: string[] = [];
    for (const [i, l] of lines.entries()) {
      const at = /^(?:##\[group\])?((?:test|packages|data)\/\S+\.test\.tsx?):$/.exec(l)?.[1];
      if (at) { file = at; from = i; }
      // The runner says every failure again at its end, under no file.
      if (/^\s*\d+ tests? failed:/.test(l)) { file = undefined; }
      const [, how, name] = /^\((pass|fail)\) (.*?)(?: \[[\d.]+ms\])?$/.exec(l) ?? [];
      if (how === 'fail' && !out.some(r => r.what === name)) {
        out.push({ what: name!, ...file ? { file } : {}, said: this.why(lines.slice(from, i)) });
      }
      if (how) { from = i; }
      // A file that fails as it loads has no spec to name (succession-witnesses, two nights "the job itself").
      if (file && l === '# Unhandled error between tests') {
        out.push({ what: `${file.replace(/^.*\/|\.test\.tsx?$/g, '')} does not load`, file, said: this.unloaded(lines.slice(i)) });
      }
      if (/^\| (Measure|Reading) \| /.test(l)) { columns = this.cells(l); }
      if (l.includes('| **no** |')) { out.push(this.row(this.cells(l), columns)); }
      const less = /^- (.+): (\S+), kept (\S+)$/.exec(l);
      if (less) { out.push({ what: less[1]!, said: `${less[2]} against ${less[3]}` }); }
    }
    return out.length ? out : [{ what: 'the job itself', said: this.stopped(lines) }];
  }
  private static cells(l: string): string[] { return l.replace(/^\| | \|$/g, '').split(' | ').map(x => x.trim()); }
  // A gate's row, by what its table calls its columns: what it read, what it is held to, and its note.
  private static row(cells: string[], columns: string[]): Red {
    const [now, held, note] = [/^Now$/, /^(Held|Baseline|Kept)$/, /^Note$/].map(c =>
      cells[columns.findIndex(x => c.test(x))]?.replace(/^… to /, 'at most ') ?? '');
    return { what: cells[0]!, said: this.short(`${now} against ${held}${note ? `; ${note}` : ''}`) };
  }
  private static short(said: string): string { return said.length > 220 ? `${said.slice(0, 219)}…` : said; }
  // Why a spec failed, by its last error: what was thrown, or what was expected and what came.
  private static why(lines: string[]): string {
    const at = lines.findLastIndex(l => /^\s*(error|\w*Error|TimeoutError): /.test(l));
    if (at < 0) { return lines.some(l => /timed out after/.test(l)) ? 'it ran out of time' : 'it said nothing'; }
    const said = lines[at]!.trim().replace(/^error: /, ''), rest = lines.slice(at + 1);
    const until = rest.findIndex(l => /^\s+at |^##\[/.test(l)), of = until < 0 ? rest : rest.slice(0, until);
    const differs = of.filter(l => /^[-+]\s*\S/.test(l) && !/^[-+] (Expected|Received) +[-+]/.test(l)
      || /^(Expected|Received)\b.*: /.test(l)).map(l => l.replace(/\s+/g, ' ').replace(/,? *$/, ''));
    return this.short(/^expect\(/.test(said) && differs.length ? differs.slice(0, 4).join(' ') : said);
  }
  private static unloaded(lines: string[]): string {
    const until = lines.findIndex(l => /^\s+at |^##\[/.test(l));
    return this.why(until < 0 ? lines : lines.slice(0, until));
  }
  // A job with nothing failed in it: its runner's word where it was stopped, or the last thing it said.
  private static stopped(lines: string[]): string {
    const told = lines.filter(l => l.startsWith('##[error]')).map(l => l.slice(9).trim()).filter(Boolean);
    const lost = told.find(l => /signal|lost communication|exceeded|canceled/.test(l));
    const until = lines.findLastIndex(l => /^##\[error\]Process completed/.test(l));
    const last = lines.slice(0, Math.max(until, 0)).findLast(l => l.trim() && !/^(error: script |##\[)/.test(l));
    return this.short(lost ?? last?.trim() ?? told[0] ?? 'no log was kept: its runner was lost');
  }
  // The same reason, whatever its numbers: a reading moves from night to night.
  static same(a: Red, b: Red): boolean {
    return this.plain(a) === this.plain(b)
      && !/^(it (ran out of time|said nothing)|Expected: [<>]?=? ?n Received: n)$/.test(this.plain(a));
  }
  private static plain(r: Red): string { return r.said.replace(/\d+(\.\d+)?/g, 'n'); }
  // The cheapest spec of the night that fails for the same reason, itself among them, where it is cheap at all.
  static cheapest(red: Red, all: readonly Red[], kept: Kept): string | undefined {
    if (!red.file) { return undefined; }
    return [red, ...all.filter(r => r.file && this.same(red, r))].map(r => r.file!)
      .filter(f => (kept[f] ?? Infinity) <= this.cheap).sort((a, b) => kept[a]! - kept[b]!)[0];
  }
  static told(jobs: readonly RedJob[], before: ReadonlySet<string> | undefined, kept: Kept): string[] {
    const all = jobs.flatMap(j => j.reds);
    return jobs.map(({ name, reds: [red, ...more] }) => {
      const again = !before ? '' : before.has(red!.what) ? ' It failed the night before too.' : ' New tonight.';
      const cheap = this.cheapest(red!, all, kept), itself = cheap === red!.file;
      const by = !red!.file ? '' : cheap ? ` The cheapest spec that shows it: ${itself ? 'this one' : cheap} (${
        (kept[cheap]! / 1000).toFixed(1)} s).` : ' No cheap spec shows it.';
      return `- **${name}**: ${red!.file ? `${red!.file}, ` : ''}${red!.what}: ${red!.said.replace(/\.$/, '')}.${again}${by}${
        more.length ? ` And ${more.length} more: ${more.slice(0, 3).map(r => r.what).join('; ')}${
          more.length > 3 ? '…' : ''}.` : ''}`;
    });
  }
  static kept(): Kept {
    return Object.assign({}, ...['test/timings.json', 'test/browser-timings.json', 'test/small-warm.json'].map(p =>
      (JSON.parse(readFileSync(join(this.root, p), 'utf8')) as { files: Kept }).files)) as Kept;
  }
  private static gh(...args: string[]): string {
    return execFileSync('gh', args, { cwd: this.root, encoding: 'utf8', maxBuffer: 1 << 29,
      stdio: ['ignore', 'pipe', 'ignore'] });
  }
  // The red jobs of a run that have ended, the one that reads them all aside; a log GitHub has none of is said lost.
  static read(id: string, running?: string[]): RedJob[] {
    const { jobs } = JSON.parse(this.gh('run', 'view', id, '--json', 'jobs')) as { jobs: Job[] };
    running?.push(...jobs.filter(j => !j.conclusion && !/what was red$/.test(j.name)).map(j => j.name));
    return jobs.filter(j => ['failure', 'timed_out'].includes(j.conclusion) && !/the funnel$/.test(j.name))
      .map(j => ({ name: j.name.replace(/^(night|lanes) \/ /, ''), reds: this.of(this.log(j.databaseId)) }));
  }
  private static log(job: number): string {
    try { return this.gh('api', '--allow-escape-sequences', `repos/{owner}/{repo}/actions/jobs/${job}/logs`); }
    catch { return ''; }
  }
  private static nightBefore(id: string): string | undefined {
    const runs = JSON.parse(this.gh('run', 'list', '-w', 'nightly.yml', '-b', 'main', '-L', '10', '--json',
      'databaseId,status')) as { databaseId: number; status: string }[];
    return runs.filter(r => r.status === 'completed' && r.databaseId < Number(id)).map(r => String(r.databaseId))[0];
  }
  static run(args: string[]): number {
    const id = args.find(a => /^\d+$/.test(a));
    if (!id) { console.error('which run? bun scripts/health/reds.ts <run> [--before=<run>]'); return 1; }
    const before = args.find(a => a.startsWith('--before='))?.slice(9) ?? this.nightBefore(id);
    const running: string[] = [], jobs = this.read(id, running);
    const was = before ? new Set(this.read(before).flatMap(j => j.reds.map(r => r.what))) : undefined;
    const out = [`## What was red (run ${id}${before ? `, beside ${before}` : ''})`, '',
      ...jobs.length ? this.told(jobs, was, this.kept()) : ['Nothing.'],
      ...running.length ? [`Still running: ${running.length} of its jobs.`] : []];
    console.log(out.join('\n'));
    // Kept for the health screen (scripts/health/now.ts), in the shape it reads.
    const keep = args.find(a => a.startsWith('--keep='))?.slice(7);
    if (keep) { writeFileSync(keep, JSON.stringify({ jobs })); }
    if (process.env.GITHUB_STEP_SUMMARY) { appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${out.join('\n')}\n`); }
    return 0;
  }
}
if (import.meta.main) { process.exit(Reds.run(process.argv.slice(2))); }
