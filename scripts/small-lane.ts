#!/usr/bin/env bun
// test:small, held to a budget (DR-412). The specs of test/small and the packages were bounded file by file and never
// together, so that every pin written made every later check dearer: the 198 files of 18 to 25 December, fifteen in a
// hundred, had brought twenty-eight in a hundred of its time. Here the cheapest run first, by the time each takes in a
// process already warm (test/small-warm.json), until the budget is spent; before them, out of the same budget, those
// changed since main (or since KYRIE_SINCE, the commit a push came upon: ci.yml), those that read a kind of file that
// was changed (CorpusReaders), and those not yet measured. Those left out are counted in the last line, and are the
// night's, which runs every one (--all, in parts; lanes.yml).
//   bun run test:small                 the budget's worth
//   bun run test:small:all             every one; --part=k/m the k-th of m parts, for the night's jobs
//   … --list                           which, and in which process, running none
//   … --junit=<dir>                    each process's times written there
//   bun scripts/small-lane.ts --keep=<dir>     those times taken into the ledger
//   bun scripts/small-lane.ts --time [spec …]  each spec with no time yet, and each named, timed here (OR-13306)
import { Glob } from 'bun';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { CorpusReaders } from './corpus-readers';
import { TestFor } from './test-for';
import { TimingsFromCi } from './timings-from-ci';

export interface Lane { run: string[]; left: string[] }
export class SmallLane {
  // Milliseconds of the ledger's time (a CI runner's), over all the processes together: under a minute's wait on the
  // owner's machine with three heavy runs at once, where the same specs take some three times as long (25 December).
  static readonly budget = 50_000;
  static readonly processes = 3;
  // Those that read every file of a kind, so that any edit may break them and no list of what changed names them: run
  // each time, a second of the ledger between them. A read of words unclassed had passed the push and stood on main for
  // the night (place-rest, 30 December).
  static readonly watchers = ['engine-word-reads', 'no-flash', 'doc-links', 'rules-apart']
    .map(name => `test/small/${name}.test.ts`);
  static specs(): string[] {
    const quarantine = JSON.parse(readFileSync('test/quarantine.json', 'utf8')) as { files: object };
    const held = new Set(Object.keys(quarantine.files));
    return ['test/small', 'packages'].flatMap(dir => [...new Glob(`${dir}/**/*.test.ts`).scanSync('.')])
      .filter(spec => /^(test\/small|packages\/[^/]+\/test)\//.test(spec) && !held.has(spec)).sort();
  }
  // A quick spec of the suite's that reads what was changed comes too: under this many kept milliseconds, of which this
  // many are its process's start, here made once for them all.
  static readonly quick = 1500;
  static readonly boot = 500;
  static costs(): Record<string, number> {
    const cold = Object.entries(TestFor.timings().files).map(([s, ms]) => [s, Math.max(50, ms - this.boot)]);
    return { ...Object.fromEntries(cold) as Record<string, number>, ...TestFor.warm() };
  }
  // Always, whatever they cost, those named and those not measured, at the budget's charge; then the cheapest until it
  // is spent, with half of it theirs however much was changed.
  static choose(specs: readonly string[], warm: Readonly<Record<string, number>>, always: ReadonlySet<string>,
    budget: number): Lane {
    const sure = specs.filter(s => always.has(s) || warm[s] === undefined), run = new Set(sure);
    let spent = Math.min(sure.reduce((n, s) => n + (warm[s] ?? 0), 0), budget / 2);
    for (const s of specs.filter(x => !run.has(x)).sort((a, b) => warm[a]! - warm[b]! || (a < b ? -1 : 1))) {
      if (spent + warm[s]! > budget) { break; }
      spent += warm[s]!;
      run.add(s);
    }
    return { run: specs.filter(s => run.has(s)), left: specs.filter(s => !run.has(s)) };
  }
  // What a push that changed these runs, and what it leaves.
  static lane(files: readonly string[]): Lane {
    const always = new Set([...this.watchers, ...this.touched(files)]);
    return this.choose([...new Set([...this.specs(), ...always])], this.costs(), always, this.budget);
  }
  // Those every push runs, whatever it changed: the half of the budget that is always the cheapest's.
  static pushed(): string[] {
    return this.choose(this.specs(), this.costs(), new Set(this.watchers), this.budget / 2).run;
  }
  // The specs that were changed, and those that read what was.
  static touched(files: readonly string[], all = TestFor.specs()): string[] {
    const cold = TestFor.timings().files, small = new Set(this.specs());
    const read = new Set([...files, ...CorpusReaders.of(files, all)]);
    return all.filter(s => read.has(s) && (small.has(s) || cold[s]! < this.quick));
  }
  // One not yet measured is reckoned a second.
  private static sum(specs: readonly string[], warm: Readonly<Record<string, number>>): number {
    return specs.reduce((n, s) => n + (warm[s] ?? 1000), 0);
  }
  // A family's specs (mill-round, mill-water) in one process, where the world the first builds is warm for the rest;
  // the dearest family first, each to the process with the least to do. One too dear for a share of it is broken up.
  static dealt(specs: readonly string[], warm: Readonly<Record<string, number>>, into: number): string[][] {
    const share = this.sum(specs, warm) / into / 2, families = new Map<string, string[]>();
    for (const s of specs) {
      const name = `${s.startsWith('packages') ? 'p/' : ''}${/^[a-z0-9]+/.exec(basename(s))?.[0] ?? s}`;
      families.set(name, [...families.get(name) ?? [], s]);
    }
    const groups = [...families.values()].flatMap(f => this.sum(f, warm) > share ? f.map(s => [s]) : [f])
      .sort((a, b) => this.sum(b, warm) - this.sum(a, warm));
    const out = Array.from({ length: into }, (): string[] => []), load = out.map(() => 0);
    for (const g of groups) {
      const least = load.indexOf(Math.min(...load));
      out[least]!.push(...g);
      load[least]! += this.sum(g, warm);
    }
    return out.map(x => x.sort());
  }
  // Each spec's time from a run's reports, over what was kept before: only specs there are, in their order. A runner is
  // slower than the last by up to half, so what it read is first brought to the ledger's pace, by the middle one of the
  // specs both have timed: what then stands dearer is a spec grown dearer.
  static kept(was: Readonly<Record<string, number>>, reports: readonly string[],
    specs: readonly string[]): Record<string, number> {
    const now = new Map(Object.entries(was)), read = reports.flatMap(xml => [...TimingsFromCi.times(xml)]);
    const paces = read.flatMap(([file, ms]) => ms && was[file]! >= 100 ? [was[file]! / ms] : []).sort((a, b) => a - b);
    const pace = paces[Math.floor(paces.length / 2)] ?? 1;
    for (const [file, ms] of read) { now.set(file, Math.round(ms * pace)); }
    return Object.fromEntries(specs.filter(s => now.has(s)).map(s => [s, now.get(s)!]));
  }
  // The whole of them, in the ledger's seconds: a ratchet (ratchets.json: small.whole), so that a dear spec is paid for
  // by another made cheaper, CI running every one.
  static whole(warm = TestFor.warm()): number {
    return Math.round(Object.values(warm).reduce((n, ms) => n + ms, 0) / 1000);
  }
  // What a landing lowers that ratchet to: the sum and two seconds over, so that a mend that comes after the seconds
  // saved brings a spec of its own (DR-708); never above what is held already, and a sum over it as it is, refused.
  static held(was: number, whole = this.whole()): number { return whole > was ? whole : Math.min(was, whole + 2); }
  private static said(lane: Lane, warm: Readonly<Record<string, number>>): string {
    const [run, left] = [lane.run, lane.left].map(specs => Math.round(this.sum(specs, warm) / 1000));
    return `test:small: ${lane.run.length} specs, ${run} s of the ledger's${lane.left.length
      ? `; ${lane.left.length} dearer left to CI, ${left} s (bun run test:small:all)` : ''}`;
  }
  private static async one(specs: string[], n: number, junit?: string): Promise<number> {
    if (!specs.length) { return 0; }
    const report = junit ? ['--reporter=junit', `--reporter-outfile=${join(junit, `small-${n}.xml`)}`] : [];
    const p = Bun.spawn(['bun', 'test', '--no-isolate', '--timeout', '20000', ...report, ...specs.map(s => `./${s}`)],
      { stdout: 'pipe', stderr: 'pipe' });
    const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
    const code = await p.exited;
    // Written whole before the lane ends: a failure's own lines had been lost with the pipe, its spec unnamed.
    await Bun.write(Bun.stdout, `${err}${out}`);
    return code;
  }
  private static reports(from: string): string[] {
    return readdirSync(from, { recursive: true }).map(String).filter(f => f.endsWith('.xml'))
      .map(f => readFileSync(join(from, f), 'utf8'));
  }
  private static keep(files: Readonly<Record<string, number>>): number {
    const about = 'The time each small spec takes in a process already warm, in milliseconds '
      + '(scripts/small-lane.ts --keep): the order test:small spends its budget in.';
    writeFileSync(TestFor.ledger, `${JSON.stringify({ about, files }, null, 2)}\n`);
    console.log(`${TestFor.ledger}: ${Object.keys(files).length} of ${this.specs().length} specs`);
    return 0;
  }
  // The specs a new one is timed beside: this many of those with a time, spread over them all, so that the process is
  // warm and their times say this machine's pace.
  static readonly beside = 30;
  static among(specs: readonly string[], warm: Readonly<Record<string, number>>): string[] {
    const timed = specs.filter(s => (warm[s] ?? 0) >= 100), every = Math.ceil(timed.length / this.beside);
    return timed.filter((_, i) => i % every === 0);
  }
  // Those with no time, and those named (made cheaper, their old time no longer theirs), run after them; only theirs
  // are kept, the rest as they were, and none of a spec gone.
  private static async time(named: ReadonlySet<string>): Promise<number> {
    const warm = Object.fromEntries(Object.entries(TestFor.warm()).filter(([s]) => !named.has(s)));
    const specs = this.specs(), fresh = specs.filter(s => warm[s] === undefined);
    if (!fresh.length) { return this.keep(this.kept(warm, [], specs)); }
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-small-'));
    try {
      const code = await this.one([...this.among(specs, warm), ...fresh], 1, dir);
      const now = Object.entries(this.kept(warm, this.reports(dir), specs));
      return code || this.keep(Object.fromEntries(now.map(([s, ms]) => [s, warm[s] ?? ms])));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  private static since(): string { return process.env['KYRIE_SINCE'] ?? 'origin/main'; }
  static async main(args: string[]): Promise<number> {
    const [from, junit, part] = ['keep', 'junit', 'part']
      .map(name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3));
    if (from) { return this.keep(this.kept(TestFor.warm(), this.reports(from), this.specs())); }
    if (args.includes('--time')) { return this.time(new Set(args.filter(a => a.endsWith('.test.ts')))); }
    const whole = args.includes('--all'), list = args.includes('--list'), warm = this.costs();
    const [k, of] = (part ?? '1/1').split('/').map(Number) as [number, number];
    const lane = whole ? { run: this.specs(), left: [] } : this.lane(TestFor.changed(this.since()));
    const shards = this.dealt(this.dealt(lane.run, warm, of)[k - 1]!, warm, this.processes);
    if (list) { shards.forEach((x, i) => x.forEach(s => console.log(`${i + 1}\t${warm[s] ?? '?'}\t${s}`))); }
    if (junit) { mkdirSync(junit, { recursive: true }); }
    const codes = list ? [] : await Promise.all(shards.map((x, i) => this.one(x, i + 1, junit)));
    console.log(this.said(lane, warm));
    return codes.find(c => c !== 0) ?? 0;
  }
}
if (import.meta.main) { process.exit(await SmallLane.main(process.argv.slice(2))); }
