#!/usr/bin/env bun
// What the adventures' heads (AdventureHeads, OR-9821) cost a start: a new life on a drawn world begun with them and
// without them, turn about, each in a process of its own, so that what else the machine is doing falls on both alike;
// each stage's median, the heap held once collected, with the process's caches and with them let go, and what a
// decision takes after (OR-10620: with them, within a tenth of without), read two ways:
//   decision   the first act offered that goes nowhere, and what may be done next, on copies of the game: each copy
//              is a world nothing has been read of yet, as the first decision after one is restored;
//   turn       thirty acts played one after another on the one game, as a player plays them (a move each third, and
//              otherwise whatever is offered that was not done before): their median, their sum, and the heap after.
// The thirty are the same acts with the heads and without, or it says where they part.
//   scripts/machine/heavy.sh bun scripts/performance/heads-start.ts [--runs 4] [--world s0] [--cold]
//   bun scripts/performance/heads-start.ts once with|without [world]   (one start, its reading as JSON)
// --cold: each into a parse store of its own, empty.
import { spawnSync } from 'node:child_process';
import { gcAndSweep, heapStats } from 'bun:jsc';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Caches } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Journey } from '../../src/session/journey';
import { Costs, type Stage } from '../../src/costs';
import { HeadDrafts } from '../../src/campaign/head-drafts';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import { AdventureHeads } from '../../src/world/adventure-heads';

type Reading = Record<string, number>;
interface Once { reading: Reading; walked: string[] }
export class HeadsStart {
  static readonly stages: readonly Stage[] = ['world', 'install', 'compiled kept', 'parse', 'parse kept', 'bind',
    'prepare', 'populate', 'settle', 'joined', 'campaign'];
  private static content(this: void): string { return StartSnapshotFiles.hash(process.cwd()); }
  private static async mb(): Promise<number> {
    await Bun.sleep(1); gcAndSweep(); return heapStats().heapSize / 1024 / 1024;
  }
  static async once(heads: boolean, world: string): Promise<Once> {
    AdventureHeads.drawing = heads; HeadDrafts.content = HeadsStart.content;
    const mark = Costs.mark(), began = performance.now();
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', world, '--as', 'human/warrior/Wenna']));
    const start = performance.now() - began, spent = Costs.since(mark), held = await this.mb();
    Caches.clear();
    const after = await this.mb(), { module, installations } = journey.session.campaign;
    const decision = await this.decision(journey), { walked, took } = await this.walk(journey);
    return { walked, reading: { start, ...Object.fromEntries(this.stages.map(s => [`· ${s}`, spent[s]?.ms ?? 0])),
      'heap MB': held, 'heap MB, caches let go': after, entities: module.entities.length,
      installations: installations.length, decision, turn: this.median(took),
      'turns, all': took.reduce((a, b) => a + b, 0), 'heap MB, after them': await this.mb() } };
  }
  private static async decision(journey: Journey): Promise<number> {
    const command = journey.choices().find(c => !c.grave && !/^(attack|go|travel)\(/.test(c.command))!.command;
    const took: number[] = [];
    for (let i = 0; i < 9; i++) {
      const copy = Journey.of(journey.session.copy()), act = copy.choices().find(c => c.command === command)!;
      const began = performance.now();
      await copy.offer(act); copy.choices(); took.push(performance.now() - began);
    }
    return this.median(took);
  }
  // Acts played in place, one after another: what was done, and how long each took with what may be done next.
  private static async walk(journey: Journey, turns = 30): Promise<{ walked: string[]; took: number[] }> {
    const walked: string[] = [], took: number[] = [];
    for (let i = 0; i < turns; i++) {
      const fresh = journey.choices().filter(c => !c.grave && !/^(attack|flee|end)/.test(c.command)
        && !walked.includes(c.command));
      const act = fresh.find(c => /^(go|travel)\(/.test(c.command) === (i % 3 === 2)) ?? fresh[0];
      if (!act) { break; }
      const began = performance.now();
      await journey.offer(act); journey.choices(); took.push(performance.now() - began); walked.push(act.command);
    }
    return { walked, took };
  }
  private static median(all: number[]): number { return [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)]!; }
  private static read(heads: boolean, world: string, cold: boolean): Once {
    const dir = cold ? mkdtempSync(join(tmpdir(), 'heads-start-')) : undefined;
    try {
      const run = spawnSync('bun', [import.meta.path, 'once', heads ? 'with' : 'without', world],
        { encoding: 'utf8', env: { ...process.env, ...dir ? { KYRIE_PARSE_DIR: dir } : {} } });
      const line = run.stdout.split('\n').find(l => l.startsWith('{'));
      if (!line) { throw new Error(run.stderr); }
      return JSON.parse(line) as Once;
    } finally { if (dir) { rmSync(dir, { recursive: true, force: true }); } }
  }
  private static flag(args: string[], name: string, or: string): string {
    return args.includes(name) ? args[args.indexOf(name) + 1]! : or;
  }
  static main(args: string[]): void {
    const world = this.flag(args, '--world', 's0'), cold = args.includes('--cold');
    const runs = Number(this.flag(args, '--runs', cold ? '1' : '4'));
    // The first of each warms the store, and is not counted.
    if (!cold) { this.read(false, world, false); this.read(true, world, false); }
    const without: Once[] = [], given: Once[] = [];
    for (let i = 0; i < runs; i++) {
      for (const heads of i % 2 ? [true, false] : [false, true]) {
        (heads ? given : without).push(this.read(heads, world, cold));
      }
    }
    console.log(`${world}, ${cold ? 'cold' : 'warm'}, ${runs} of each`.padEnd(28), '   without      with    more');
    for (const k of Object.keys(without[0]!.reading)) {
      const [a, b] = [without, given].map(all => this.median(all.map(r => r.reading[k]!))) as [number, number];
      console.log(k.padEnd(28), ...[a, b, b - a].map(n => n.toFixed(k.startsWith('heap') ? 1 : 0).padStart(9)));
    }
    const [a, b] = [without[0]!.walked, given[0]!.walked], part = a.findIndex((c, i) => c !== b[i]);
    console.log(part < 0 ? `the same ${a.length} acts` : `the acts part at ${part + 1}: ${a[part]}, with ${b[part]}`);
  }
}
if (import.meta.main) {
  const [first, ...rest] = process.argv.slice(2);
  if (first === 'once') { console.log(JSON.stringify(await HeadsStart.once(rest[0] === 'with', rest[1] ?? 's0'))); }
  else { HeadsStart.main(process.argv.slice(2)); }
}
