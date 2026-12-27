import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RunnerSpeed } from '../../test/support/runner-speed';
import { AtomicFile } from '../../src/cli/atomic-file';
import { Calendar } from '../calendar';
import { QualityBands } from '../quality/bands';
import { RegisterTickets } from '../register-tickets';

// What the last runs of main say, for M22-beta's exit (scripts/health/exit.ts), kept with each run's number and day:
// whether the specs its conditions rest on passed there, and the speeds the gate and the browser read there. Until 26
// December the exit called a walk proved where its spec's file was there, passed or not, and an ordinary act in time by
// a reading three days old where main's last nightly read it over (OR-12192).
//   bun scripts/health/last-night.ts <run> [<run>…]   main's last nightly, and its push run for the specs only it runs
// A later run's word goes over an earlier one's, a spec or a speed at a time.
export interface Proof { run: string; day: string; passed: boolean }
export interface Speed { run: string; day: string; low: number; high: number }
export interface Gate { run: string; day: string; numbers: Record<string, number> }
// gate: the experience gate's numbers (scripts/quality), as its job says them.
export interface Night { proofs: Record<string, Proof>; speeds: Record<string, Speed>; gate?: Gate }
interface Job { id: number; name: string; conclusion: string }
interface Run { id: string; day: string }
type Json = Record<string, unknown>;

export class LastNight {
  static readonly path = 'doc/architecture/mission-22/beta/last-night.json';
  static read(root = RegisterTickets.root): Night {
    const p = join(root, this.path);
    return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) as Night : { proofs: {}, speeds: {} };
  }
  // A job's log as its lines, without the runner's clock and colours.
  static lines(log: string): string[] {
    // eslint-disable-next-line no-control-regex
    return log.split('\n').map(l => l.replace(/^\S+Z /, '').replace(/\x1b\[[0-9;]*m/g, '').trimEnd());
  }
  // Each spec file a log ran, and whether all of it passed. What the runner says again at its end is under no file.
  static specs(log: string): Map<string, boolean> {
    const out = new Map<string, boolean>();
    let file = '';
    for (const l of this.lines(log)) {
      const at = /^(?:##\[group\])?((?:test|packages)\/\S+\.test\.tsx?):$/.exec(l)?.[1];
      if (at) { file = at; } else if (/^\s*\d+ tests? failed:/.test(l)) { file = ''; }
      const result = /^\((pass|fail)\)/.exec(l)?.[1];
      if (file && result) { out.set(file, (out.get(file) ?? true) && result === 'pass'); }
    }
    return out;
  }
  // The speeds a log says, by the ids the exit reads them by (PerformanceSynthesis): the feel's settled p95 on a usual
  // runner, at both sizes; a returning player's starts; a world made ahead, and one drawn in the page.
  static speeds(log: string): Map<string, number[]> {
    const out = new Map<string, number[]>();
    for (const l of this.lines(log)) {
      for (const [id, ms] of this.said(l)) { out.set(id, [...out.get(id) ?? [], ...ms]); }
    }
    return out;
  }
  private static said(l: string): [string, number[]][] {
    const feel = /^FEEL \d+x\d+ (\{.*\})$/.exec(l)?.[1], back = /^PLAY RETURN \d+x\d+ (\{.*\})$/.exec(l)?.[1];
    const ahead = /^PLAY AHEAD \d+x\d+ cold p50 (\d+)/.exec(l)?.[1];
    const drawn = /^IN THE PAGE drawn (\{.*?\}) totals=/.exec(l)?.[1];
    if (feel) {
      const f = JSON.parse(feel) as { settled: { p95: number }; runner: number[] };
      return [['settled', [RunnerSpeed.steadied(f.settled.p95, f.runner)]]];
    }
    if (back) {
      const b = JSON.parse(back) as { first: { total: number }; returns: { total: number }[] };
      return [['play-first-act', [b.first, ...b.returns].map(r => r.total)]];
    }
    if (ahead) { return [['play-ahead', [Number(ahead)]]]; }
    return drawn ? [['play-drawn', [(JSON.parse(drawn) as { total: number }).total]]] : [];
  }
  // The experience gate's numbers, as its job's log says them (Quality.said): what it could not read is left out.
  static gate(log: string): Record<string, number> | undefined {
    const line = this.lines(log).find(l => l.startsWith(QualityBands.said));
    if (!line) { return undefined; }
    return Object.fromEntries(Object.entries(JSON.parse(line.slice(QualityBands.said.length)) as Json)
      .filter((e): e is [string, number] => typeof e[1] === 'number'));
  }
  // A run's logs taken in over what is kept: only the specs asked for, since a whole suite's are a thousand.
  static taken(kept: Night, run: Run, logs: readonly string[], asked: readonly string[]): Night {
    const at = { run: run.id, day: run.day }, seen = new Map<string, boolean>(), speeds = new Map<string, number[]>();
    for (const log of logs) {
      for (const [f, ok] of this.specs(log)) { seen.set(f, (seen.get(f) ?? true) && ok); }
      for (const [id, ms] of this.speeds(log)) { speeds.set(id, [...speeds.get(id) ?? [], ...ms]); }
    }
    const numbers = logs.map(l => this.gate(l)).find(Boolean), gate = numbers ? { ...at, numbers } : kept.gate;
    return { ...gate ? { gate } : {}, proofs: { ...kept.proofs, ...Object.fromEntries(asked.filter(f => seen.has(f))
      .map(f => [f, { ...at, passed: seen.get(f)! }])) },
    speeds: { ...kept.speeds, ...Object.fromEntries([...speeds].map(([id, ms]) => [id, { ...at, low: Math.min(...ms),
      high: Math.max(...ms) }])) } };
  }
  private static gh(...args: string[]): string {
    return execFileSync('gh', args, { cwd: RegisterTickets.root, encoding: 'utf8', maxBuffer: 1 << 29,
      stdio: ['ignore', 'pipe', 'inherit'] });
  }
  private static logs(id: string): string[] {
    const { jobs } = JSON.parse(this.gh('run', 'view', id, '--json', 'jobs')) as { jobs: (Job & { databaseId: number })[] };
    return jobs.filter(j => ['success', 'failure'].includes(j.conclusion)).map(j =>
      this.gh('api', '--allow-escape-sequences', `repos/{owner}/{repo}/actions/jobs/${j.databaseId}/logs`));
  }
  static run(ids: string[], asked: readonly string[]): number {
    if (!ids.length) { console.error('which runs of main? bun scripts/health/last-night.ts <run> [<run>…]'); return 1; }
    let night = this.read();
    for (const id of ids) {
      const r = JSON.parse(this.gh('run', 'view', id, '--json', 'headBranch,createdAt,status')) as Json;
      if (r.headBranch !== 'main' || r.status !== 'completed') {
        console.error(`run ${id} is ${String(r.status)}, on ${String(r.headBranch)}: only a run of main that has ended counts`);
        return 1;
      }
      night = this.taken(night, { id, day: Calendar.here(new Date(String(r.createdAt))) }, this.logs(id), asked);
    }
    AtomicFile.writeSync(join(RegisterTickets.root, this.path), `${JSON.stringify(night, null, 2)}\n`);
    for (const [f, p] of Object.entries(night.proofs)) { console.log(`${p.passed ? 'passed' : 'FAILED'} ${f} (run ${p.run}, ${p.day})`); }
    if (night.gate) { console.log(`the experience gate: run ${night.gate.run}, ${night.gate.day}`); }
    for (const [id, s] of Object.entries(night.speeds)) { console.log(`${id} ${s.low} to ${s.high} ms (run ${s.run}, ${s.day})`); }
    for (const f of asked.filter(x => !night.proofs[x])) { console.log(`not run there: ${f}`); }
    return 0;
  }
}
if (import.meta.main) {
  const { MissionExit } = await import('./exit');
  process.exit(LastNight.run(process.argv.slice(2), MissionExit.proofs));
}
