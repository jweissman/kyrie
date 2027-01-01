#!/usr/bin/env bun
// What a landing could have broken, beside what every push runs (OR-14222): in a job of its own, about two minutes, the
// specs it changed, of a minute each at most; those that name what its data names (ChangedNames), the cheapest first,
// in four fifths of the time at most; then the small ones near it that the push's own budget leaves out, the nearest
// first (SmallLane, TestFor).
// Of thirty-one tests the landings of 31 December broke, the specs nearest by their imports alone, as test:for has
// them, would have caught none, and these all but four.
//   bun run test:near                      for what differs from origin/main (or KYRIE_SINCE), as CI runs it
//   … --budget=200                         seconds of kept time to spend, in four processes
//   … --list                               which, and why, running none
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ChangedNames } from './changed-names';
import { SmallLane } from './small-lane';
import { TestFor } from './test-for';

export type Why = 'changed' | 'names what changed' | 'near it';
export interface Near { spec: string; why: Why; ms: number }
// Of a kind, which, in what order (the least first; then the cheapest), and by how much of the budget they end.
export interface Kind { why: Why; specs: readonly string[]; order?: (spec: string) => number; until: number }
export class NearLane {
  static readonly budget = 200;
  static readonly processes = 4;
  static readonly timeout = 60_000;
  // The most a changed spec may take by its kept time. One of 447 s had held six landings of 1 January for five to
  // eight minutes each, and left no time for any spec near them: a longer one is its builder's to run, by its name on
  // demand, and the night's.
  static readonly longest = 60_000;
  // Kind after kind; a changed one wherever it is no longer than that, and half the time at least is the others'.
  // left: what there was no time for.
  static choose(kinds: readonly Kind[], costs: Readonly<Record<string, number>>, budget: number):
    { run: Near[]; left: Near[] } {
    const run: Near[] = [], left: Near[] = [], seen = new Set<string>();
    let spent = 0;
    for (const { why, specs, order, until } of kinds) {
      const these = specs.filter(s => !seen.has(s))
        .map(spec => ({ near: { spec, why, ms: TestFor.cost(spec, costs) }, at: order?.(spec) ?? 0 }));
      for (const { near } of these.sort((a, b) => a.at - b.at || a.near.ms - b.near.ms
        || (a.near.spec < b.near.spec ? -1 : 1))) {
        seen.add(near.spec);
        const taken = why === 'changed' ? near.ms <= this.longest : spent + near.ms <= budget * until;
        if (taken) { spent += near.ms; }
        (taken ? run : left).push(near);
      }
      if (why === 'changed') { spent = Math.min(spent, budget / 2); }
    }
    return { run, left };
  }
  static kinds(since: string): Kind[] {
    const files = TestFor.changed(since), specs = TestFor.specs(), pushed = new Set(SmallLane.lane(files).run);
    const rest = specs.filter(s => !pushed.has(s)), small = new Set(SmallLane.specs());
    const near = TestFor.near(files, rest);
    const named = ChangedNames.of(TestFor.diff(since, 'data'));
    return [{ why: 'changed', specs: rest.filter(s => files.includes(s)), until: 1 },
      { why: 'names what changed', specs: ChangedNames.namers(named, rest), until: 4 / 5 },
      { why: 'near it', specs: rest.filter(s => small.has(s) && near.has(s)), order: near.get.bind(near) as (s: string) => number, until: 1 }];
  }
  // How many of each kind, and their seconds: "110 that name what changed (198 s)".
  static told(of: readonly Near[]): string {
    const kinds = [...new Set(of.map(n => n.why))].map(why => of.filter(n => n.why === why));
    return kinds.map(ns => `${ns.length} ${ns[0]!.why} (${Math.round(ns.reduce((n, { ms }) => n + ms, 0) / 1000)} s)`)
      .join(', ') || 'none';
  }
  // Each process keeps what a spec leaves to the next: whichever fail are run again alone, and that is believed. One
  // that fails so at the commit the change came upon too is another's to mend, and is said, not counted.
  private static async run(chosen: readonly Near[], since: string): Promise<number> {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-near-'));
    try {
      const shares = TestFor.shares(chosen.map(({ spec, ms }) => ({ spec, ms, near: 0 })), this.processes);
      const failed = (await Promise.all(shares.map((specs, i) => this.failed(specs, join(dir, `${i}.xml`))))).flat();
      const red = await this.alone([...new Set(failed)], join(dir, 'alone'));
      const before = red.length ? await this.before(red, since, dir) : [];
      const mine = red.filter(s => !before.includes(s)), said = [['only beside others', failed.filter(s => !red.includes(s))],
        ['before this too', before], ['by this', mine]] as const;
      for (const [how, specs] of said) { if (specs.length) { this.say(`Failed ${how}: ${specs.join(', ')}.`); } }
      return mine.length ? 1 : 0;
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  // Each in a process of its own, and no more of those at once than there are shares: sixteen begun together took 41 s
  // over a test of two, which was then counted as failed by its time alone (batch 84, 1 January).
  private static async alone(specs: readonly string[], report: string, cwd?: string): Promise<string[]> {
    const red: string[] = [], left = specs.map((spec, i) => ({ spec, as: `${report}-${i}.xml` }));
    await Promise.all(Array.from({ length: this.processes }, async () => {
      for (let next = left.shift(); next; next = left.shift()) {
        red.push(...await this.failed([next.spec], next.as, cwd));
      }
    }));
    return red;
  }
  // Those of these that fail at the commit it came upon: a tree of that commit by itself, and its own packages.
  private static async before(specs: readonly string[], since: string, dir: string): Promise<string[]> {
    const tree = join(dir, 'before'), there = TestFor.fork(since);
    try {
      if (!this.done('.', 'git', 'worktree', 'add', '--quiet', '--detach', tree, there)
        || !this.done(tree, 'bun', 'install', '--frozen-lockfile')) { return []; }
      return await this.alone(specs.filter(s => existsSync(join(tree, s))), join(dir, 'before'), tree);
    } finally { this.done('.', 'git', 'worktree', 'remove', '--force', tree); }
  }
  private static done(cwd: string, ...command: string[]): boolean { return Bun.spawnSync(command, { cwd }).success; }
  private static say(said: string): void {
    console.log(said);
    if (process.env['GITHUB_STEP_SUMMARY']) { appendFileSync(process.env['GITHUB_STEP_SUMMARY'], `${said}\n`); }
  }
  // The specs of these that failed; all of them where the process ended with no report.
  private static async failed(specs: readonly string[], report: string, cwd = '.'): Promise<string[]> {
    const child = Bun.spawn(['bun', 'test', '--no-isolate', `--timeout=${this.timeout}`, '--reporter=junit',
      `--reporter-outfile=${report}`, ...specs.map(s => `./${s}`)], { cwd, stdout: 'pipe', stderr: 'pipe' });
    const [out, said] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()]);
    console.log(`${out}${said}`);
    return await child.exited === 0 ? [] : this.reds(report, specs, said);
  }
  // By the process's report, and by what it said of a file that threw as it was loaded, which the report leaves out:
  // one such had all seventy specs of its share run again, each said to fail only beside others (batch 84, 1 January).
  static reds(report: string, specs: readonly string[], said = ''): string[] {
    let xml = '';
    try { xml = readFileSync(report, 'utf8'); } catch { return [...specs]; }
    const reds = new Set([...xml.matchAll(/<testsuite name="([^"]+)" file="([^"]+)"[^>]*\bfailures="([1-9]\d*)"/g)]
      .filter(m => m[1] === m[2]).map(m => m[2]!));
    let at: string | undefined;
    for (const line of said.split('\n')) {
      at = specs.find(s => line === `${s}:` || line === `::group::${s}:`) ?? at;
      if (at && line.startsWith('# Unhandled error')) { reds.add(at); }
    }
    return reds.size ? [...reds] : [...specs];
  }
  static async main(args: string[]): Promise<number> {
    const budget = Number(args.find(a => a.startsWith('--budget='))?.split('=')[1] ?? this.budget) * 1000;
    const since = process.env['KYRIE_SINCE'] ?? 'origin/main';
    const { run, left } = this.choose(this.kinds(since), SmallLane.costs(), budget);
    if (args.includes('--list')) { for (const { spec, why, ms } of run) { console.log(`${why}\t${ms}\t${spec}`); } }
    const code = args.includes('--list') || !run.length ? 0 : await this.run(run, since);
    const long = left.filter(n => n.why === 'changed').map(n => n.spec);
    this.say(`test:near: ${run.length} specs: ${this.told(run)}. Left out for time: ${this.told(left)}.`
      + (long.length ? ` Changed, and over a minute, to be run by name: ${long.join(', ')}.` : ''));
    return code;
  }
}
if (import.meta.main) { process.exit(await NearLane.main(process.argv.slice(2))); }
