#!/usr/bin/env bun
// The start broken into its stages (OR-7711): the golden walk's new life begun, its first frame told and its first
// act answered, each in a process of its own, repeated; each stage's median and p95 over the runs. The stages are
// the start's phases (Stopwatch: the world read, its people placed, the session begun) and Costs' tally within it
// (install, compile kept, bind, kits, campaign, session, screen), then the first frame and the first act.
//   scripts/machine/heavy.sh bun scripts/performance/start-stages.ts [--runs 5] [--json]
//   bun scripts/performance/start-stages.ts once        (one run, its stages as JSON: what each process prints)
//   ... --countries: the life begun into its country kept on disk (CountryCache's store, OR-7774), made first in a
//   process of its own for another company (an elf ranger), as a player's earlier life had made it
//   ... --title: the terminal's New Game, Set out now at once (from the worlds made ahead where they are)
//   ... --kept: --countries, read as the kept-country start's six stages (OR-7850): the country restored, its drawing
//   taken up, who comes installed (by its parts), the joined check, the settling and the first frame, and what is
//   left of the start outside them
//   ... --frame: begun as the page begins a life (what is near held through the first frame, PlayTool's --frame), and
//   its first frame and first act read together (OR-9361): what was held taken up between them as a press at once
//   waits for it (EngineTakeUp.soon), then the act; `to the first act, pressed at once` is the three together
import '../../src/boot/preload';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CountryCache } from '../../src/campaign/country-cache';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Costs } from '../../src/costs';
import { Stopwatch } from '../../src/stopwatch';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { EngineHost } from '../../web/engine/engine-host';
import { EngineTakeUp } from '../../web/engine/engine-take-up';
import { TerminalAhead } from '../../src/cli/terminal-ahead';

export type Stages = Record<string, number>;
export class StartStages {
  // Costs' stages read within the start (each includes those within it: an install its parses).
  // Into a country kept (OR-7850): its drawing taken, its kits placed, the country taken up, who comes installed, the
  // facts settled and the joined whole checked.
  static readonly tallied = ['install', 'compiled kept', 'parse', 'parse kept', 'creature', 'region', 'bind', 'kits',
    'world', 'drawing', 'placed', 'country', 'company', 'settle', 'joined', 'campaign', 'session', 'screen', 'leaf', 'menu', 'observe', 'rows',
    'prepare', 'populate', 'project', 'rules settled'] as const;
  // The take-up between frames by its parts (OR-9363): its installs (their load, joined, placed in the world's order,
  // populated), one projection and settling, the catch-up and the names placed.
  static readonly taking = ['install', 'parse', 'parse kept', 'compiled kept', 'bind', 'prepare', 'populate', 'join',
    'project', 'rules settled', 'caught up', 'names placed', 'expand', 'digest', 'screen', 'observe'] as const;
  // The kept-country start's stages, each from what one start tallied (OR-7850); who comes installed by its parts
  // (its modules loaded and compiled, their creatures made, joined to the world, placed, projected and settled).
  static cost(s: Stages, k: string): number { return s[`cost: ${k}`] ?? 0; }
  static kept(s: Stages): Stages {
    const c = StartStages.cost.bind(StartStages, s), company = c('company');
    const parts = { load: c('install'), creatures: c('creature'), prepare: c('prepare'), populate: c('populate'),
      project: c('project'), 'rules settled': c('rules settled') };
    const counted = c('install') + c('prepare') + c('populate') + c('project') + c('rules settled');
    const named = { '1 restore': c('country'), '2 drawing': c('world'), '3 company install': company,
      '4 joined check': c('joined'), '5 settle': c('settle'), '6 first frame': s['first frame told'] ?? 0 };
    const sum = Object.values(named).reduce((a, b) => a + b, 0);
    return { ...Object.fromEntries(Object.entries(named).map(([k, v]) => [`kept ${k}`, v])),
      ...Object.fromEntries(Object.entries(parts).map(([k, v]) => [`kept 3 · ${k}`, v])),
      'kept 3 · the rest': company - counted, 'kept: outside the six': (s['to the first frame'] ?? 0) - sum,
      'kept: to the first frame': s['to the first frame'] ?? 0 };
  }
  // One start, its stages in ms.
  static async once(countries?: string, as?: string, frame = false): Promise<Stages> {
    if (countries) { PlayTool.countries = new CountryCache(StartSnapshotFiles.open(process.cwd(), countries)); }
    const o = PlayTool.parse(GoldenWalk.args(as)), watch = new Stopwatch(undefined, true);
    const t0 = performance.now(), mark = Costs.mark();
    const { journey } = await PlayTool.start({ ...o, earned: false, frame }, watch);
    const started = performance.now() - t0, tally = Costs.since(mark), r = new Runner(journey.session);
    const t1 = performance.now();
    r.said();
    const framed = performance.now() - t1, t2 = performance.now(), taking = Costs.mark();
    await journey.session.soon();
    if (frame) { EngineTakeUp.read(journey.session); }
    const held = performance.now() - t2, took = Costs.since(taking), t3 = performance.now();
    await AsMeant.ask(r, GoldenWalk.lines()[0]!);
    const acted = performance.now() - t3, out: Stages = {};
    await PlayTool.countries?.written();
    for (const p of watch.phases) { out[`phase: ${p.label}`] = (out[`phase: ${p.label}`] ?? 0) + p.ms; }
    for (const s of this.tallied) { if (tally[s]) { out[`cost: ${s}`] = tally[s].ms; } }
    // What the take-up between frames cost by its parts (OR-9363).
    for (const s of this.taking) { if (frame && took[s]) { out[`take-up: ${s}`] = took[s].ms; } }
    return { ...out, 'start (PlayTool.start)': started, 'first frame told': framed, 'first act answered': acted,
      'to the first frame': started + framed, 'to the first act': started + framed + acted,
      ...frame ? { 'taken up between frames': held, 'to the first act, pressed at once': started + framed + held + acted }
        : {} };
  }
  // The terminal's title as a player meets it (TerminalPlay): New Game's seed asked, Set out now pressed at once, its
  // first frame told; from the worlds made ahead where they are (TerminalAhead).
  static async title(): Promise<Stages> {
    const ahead = TerminalAhead.open(), host = new EngineHost(() => undefined), t0 = performance.now();
    const seed = await host.handle({ kind: 'seed' }) as string;
    await host.handle({ kind: 'world', seed });
    await host.handle({ kind: 'set-out', rolled: true });
    const started = performance.now() - t0, r = new Runner(host.played!), t1 = performance.now();
    r.said();
    const framed = performance.now() - t1;
    return { [`title: set out (${ahead ? 'made ahead' : 'drawn'})`]: started, 'title: first frame told': framed,
      'title: to the first frame': started + framed };
  }
  static at(xs: number[], q: number): number {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
  }
  static runs(n: number, how = 'once', extra: string[] = []): Stages[] {
    return Array.from({ length: n }, () => {
      const p = spawnSync('bun', [import.meta.path, how, ...extra], { encoding: 'utf8', maxBuffer: 1 << 26 });
      const line = p.stdout.split('\n').reverse().find(l => l.startsWith('{'));
      if (!line) { throw new Error(`a run printed no stages: ${p.stderr.slice(-2000)}`); }
      return JSON.parse(line) as Stages;
    });
  }
  static table(runs: Stages[]): string {
    const keys = [...new Set(runs.flatMap(r => Object.keys(r)))];
    return keys.map(k => {
      const xs = runs.map(r => r[k] ?? 0);
      return `${k.padEnd(44)} ${this.at(xs, 0.5).toFixed(0).padStart(6)} ${this.at(xs, 0.95).toFixed(0).padStart(6)}`;
    }).join('\n');
  }
}

if (import.meta.main) {
  const a = process.argv.slice(2);
  if (a[0] === 'once' || a[0] === 'title') {
    const frame = a.includes('--frame'), rest = a.filter(x => x !== '--frame');
    console.log(JSON.stringify(await (a[0] === 'once' ? StartStages.once(rest[1] || undefined, rest[2] || undefined, frame)
      : StartStages.title())));
    process.exit(0);
  }
  const i = a.indexOf('--runs'), n = i >= 0 ? Number(a[i + 1]) : 5;
  const dir = a.includes('--countries') || a.includes('--kept') ? mkdtempSync(join(tmpdir(), 'kyrie-countries-')) : undefined;
  if (dir) { StartStages.runs(1, 'once', [dir, 'elf/ranger/Bera']); }
  const all = a.includes('--title') ? StartStages.runs(n, 'title')
    : StartStages.runs(n, 'once', [dir ?? '', ...a.includes('--frame') ? ['', '--frame'] : []]);
  const runs = a.includes('--kept') ? all.map(r => StartStages.kept(r)) : all;
  if (dir) { rmSync(dir, { recursive: true, force: true }); }
  console.log(a.includes('--json') ? JSON.stringify(runs) : `${'stage'.padEnd(44)} ${'p50'.padStart(6)} ${
    'p95'.padStart(6)}\n${StartStages.table(runs)}`);
}
