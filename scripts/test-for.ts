#!/usr/bin/env bun
// The specs for a change, for the inner loop (OR-8706): those that import what changed, the specs of its component, and
// those further off, nearest first and cheapest first among the equally near, until a budget of kept time is spent.
// Nearly every source file is reached by nearly every spec, so "all it reaches" is the suite (scripts/test-changed.ts):
// what is left is said, and is the landing gate's and CI's, which this replaces nothing of.
//   bun run test:for                       the specs for what differs from origin/main, here and uncommitted
//   bun run test:for combat                a component's (scripts/components.ts), or a file's
//   … --budget=90                          seconds of kept time to spend (default 20, in three processes: a wait of
//                                          some twenty seconds, DR-412; a spec changed always runs)
//   … --list                               which, and why, running none
//   … --times                              the times of the specs that had none kept written to test/timings.json
import { Glob } from 'bun';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { Components } from './components';
import { CorpusReaders } from './corpus-readers';
import { ImportGraph } from './import-graph';
import { TestWorkers } from './test-workers';
import { TimingsFromCi } from './timings-from-ci';

interface Timings { version: number; files: Record<string, number> }
export interface Chosen { spec: string; near: number; ms: number }
export class TestFor {
  // What a spec costs by its kept time; one with none is reckoned dear, but a small one (one of forty-seven seconds had
  // stood among a component's quickest).
  static cost(spec: string, kept: Record<string, number>): number {
    return kept[spec] ?? (/^(test\/small|packages)\//.test(spec) ? 1000 : 30000);
  }
  static specs(): string[] {
    const held = Object.keys((JSON.parse(readFileSync('test/quarantine.json', 'utf8')) as { files: object }).files);
    return ['test', 'packages/kyr-lang/test', 'packages/kyr-cartographer/test'].flatMap(dir => [...new Glob(`${dir}/**/*.test.ts`).scanSync('.')])
      .filter(spec => !/-(browser|images)\.test\.ts$/.test(spec) && spec !== 'test/adventures.test.ts')
      .filter(spec => !held.includes(spec)).sort();
  }
  static timings(): Timings { return JSON.parse(readFileSync('test/timings.json', 'utf8')) as Timings; }
  // A small spec's time in a process already warm, as it is run here and by test:small (scripts/small-lane.ts --keep).
  // Kept apart from the suite's, which are cold: the two rank the small specs differently (0.79, 25 December).
  static readonly ledger = 'test/small-warm.json';
  static warm(): Record<string, number> {
    if (!existsSync(this.ledger)) { return {}; }
    return (JSON.parse(readFileSync(this.ledger, 'utf8')) as { files: Record<string, number> }).files;
  }
  static changed(since: string): string[] {
    return [...new Set([...this.git('diff', '--name-only', '--no-renames', this.fork(since)),
      ...this.git('ls-files', '--others', '--exclude-standard')])];
  }
  // What changed in a folder since, line by line.
  static diff(since: string, folder: string): string {
    return this.git('diff', '--unified=0', '--no-renames', this.fork(since), '--', folder).join('\n');
  }
  static fork(since: string): string {
    // A checkout of one commit alone (CI's) has none before it in common: the commit named is then what it came upon.
    // Neither to be had is an error: that lane had asked after its changes for five days and been told of none.
    const [fork] = [...this.git('merge-base', since, 'HEAD'), ...this.git('rev-parse', '--verify', `${since}^{commit}`)];
    if (!fork) { throw new Error(`what changed since ${since} cannot be told: it is not here`); }
    return fork;
  }
  private static git(...args: string[]): string[] {
    return Bun.spawnSync(['git', ...args]).stdout.toString().split('\n').filter(Boolean);
  }
  // How near each spec stands to the change: 0 changed itself, 1 it imports what changed, 1.5 it imports the component,
  // then by the imports between. Data is read as the game runs, so that no import shows it: a spec that names a changed
  // file by its path is at 1, one that reads every file of its kind at 1.2 (CorpusReaders), by the name alone (horizon:
  // ['inhabitants'], an adventure's folder) at 1.5.
  static near(files: readonly string[], specs: readonly string[]): Map<string, number> {
    const code = files.filter(file => /\.tsx?$/.test(file)), far = ImportGraph.distances(specs, new Set(code));
    const parts = new Set(code.map(file => Components.of(file)).filter(name => name !== undefined));
    const own = new Set([...parts].flatMap(name => Components.files(name)));
    const data = files.filter(file => /^(data|test\/fixtures|web)\//.test(file) && !/\.tsx?$/.test(file));
    const names = [...new Set(data.flatMap(file => [basename(dirname(file)), basename(file).replace(/\..*$/, '')]))]
      .filter(name => name.length > 3 && !this.common.has(name)).flatMap(name => [`'${name}'`, `/${name}/`, `/${name}'`]);
    const readers = new Set(CorpusReaders.of(files, specs));
    return new Map(specs.map((spec): [string, number] => {
      const text = data.length ? readFileSync(spec, 'utf8') : '';
      return [spec, Math.min(far.get(spec) ?? Infinity, data.some(file => text.includes(file)) ? 1 : Infinity,
        readers.has(spec) ? 1.2 : Infinity,
        ImportGraph.deps(spec).some(dep => own.has(dep)) || names.some(name => text.includes(name)) ? 1.5 : Infinity)];
    }).filter(([, near]) => near < Infinity));
  }
  private static readonly common = new Set(['adventures', 'catalog', 'data', 'fixtures', 'generation', 'opening',
    'openings', 'rules', 'traces']);
  static choose(near: Map<string, number>, kept: Record<string, number>, budget: number): Chosen[] {
    let left = budget;
    return [...near].map(([spec, at]) => ({ spec, near: at, ms: this.cost(spec, kept) }))
      .sort((a, b) => a.near - b.near || a.ms - b.ms || (a.spec < b.spec ? -1 : 1))
      .filter(({ near: at, ms }) => at === 0 || ms <= left && (left -= ms) >= 0);
  }
  // Three processes side by side, each kept warm from file to file, as test:small has them: a hundred quick specs each
  // in a world of its own had spent two thirds of their time booting (110 s against 61, measured). A failure that is
  // one spec's leaving to another is so of this run alone: the spec by itself says.
  // boot: another bunfig than the repository's (scripts/combat-alone.ts); times: the times read of it kept.
  static async run(chosen: Chosen[], { times, boot }: { times?: boolean; boot?: string } = {}): Promise<number> {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-for-')), shares = this.shares(chosen, TestWorkers.allowed(3, 1.6));
    try {
      const codes = await Promise.all(shares.map(async (specs, i) => {
        const child = Bun.spawn(['bun', ...boot ? [`--config=${boot}`] : [], 'test', '--no-isolate', '--timeout=20000', '--reporter=junit',
          `--reporter-outfile=${join(dir, `${i}.xml`)}`, ...specs.map(spec => `./${spec}`)],
        { stdout: 'pipe', stderr: 'pipe' });
        const [out, said] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()]);
        console.log(`${out}${said}`);
        return child.exited;
      }));
      if (times) { this.keep(shares.map((_, i) => join(dir, `${i}.xml`)).filter(report => existsSync(report))); }
      return codes.find(code => code !== 0) ?? 0;
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  static shares(chosen: Chosen[], many: number): string[][] {
    const shares = Array.from({ length: many }, () => ({ ms: 0, specs: [] as string[] }));
    for (const { spec, ms } of [...chosen].sort((a, b) => b.ms - a.ms)) {
      const least = shares.reduce((a, b) => b.ms < a.ms ? b : a);
      least.ms += ms;
      least.specs.push(spec);
    }
    return shares.map(share => share.specs).filter(specs => specs.length);
  }
  private static keep(reports: string[]): void {
    const read = new Map(reports.flatMap(report => [...TimingsFromCi.times(readFileSync(report, 'utf8'))]));
    const { timings, changed } = TimingsFromCi.merge(this.timings(), read, false);
    writeFileSync('test/timings.json', `${JSON.stringify(timings, null, 2)}\n`);
    console.log(`${changed} specs timed that had no time kept (test/timings.json)`);
  }
  private static flag(args: string[], name: string): string | undefined {
    return args.find(arg => arg.startsWith(`--${name}=`))?.split('=')[1];
  }
  static async main(args: string[]): Promise<number> {
    const named = args.filter(arg => !arg.startsWith('--')), parts = Object.keys(Components.paths);
    const wrong = named.filter(name => !parts.includes(name) && !existsSync(name));
    if (wrong.length) { console.error(`no component nor file: ${wrong.join(', ')} (${parts.join(', ')})`); return 2; }
    const files = named.length ? named.flatMap(name => parts.includes(name) ? Components.files(name) : [name])
      : this.changed(this.flag(args, 'since') ?? 'origin/main');
    const near = this.near(files, this.specs());
    const kept = { ...this.timings().files, ...this.warm() };
    const chosen = this.choose(near, kept, Number(this.flag(args, 'budget') ?? 20) * 1000);
    if (args.includes('--list')) {
      for (const { spec, near: at, ms } of chosen) { console.log(`${at}\t${(ms / 1000).toFixed(1)} s\t${spec}`); }
    }
    const spent = chosen.reduce((sum, { ms }) => sum + ms, 0) / 1000;
    const of = [...new Set(files.map(file => Components.of(file)).filter(name => name !== undefined))];
    console.log(`${files.length} files (${of.join(', ') || 'no component'}): ${chosen.length} specs, ${spent.toFixed(0)} s`
      + ` kept; ${near.size - chosen.length} further off left to the gate and CI`);
    if (args.includes('--list') || !chosen.length) { return 0; }
    return this.run(chosen, { times: args.includes('--times') });
  }
}
if (import.meta.main) { process.exit(await TestFor.main(process.argv.slice(2))); }
