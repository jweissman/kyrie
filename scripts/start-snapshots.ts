#!/usr/bin/env bun
// Worlds made ahead (StartSnapshots, OR-2710): each default start drawn once and its game kept, before its first frame,
// under the engine's content hash; and a start taken up from one, timed as a new process takes it.
//   bun scripts/start-snapshots.ts make [--dir <dir>] [--only <name>]   (each start in a process of its own)
//   bun scripts/start-snapshots.ts time [<name>] [--rounds 3]            (a fresh process each: taken up, first frame)
//   bun scripts/start-snapshots.ts taken golden [--dir <dir>] [--first]  (one, in this process, as JSON: the gate's)
// The defaults are the gate's golden walk and the reference worlds as the terminal begins them (StartSnapshotPlan).
import '../src/boot/preload';
import { join } from 'node:path';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { StartSnapshotFiles } from '../src/cli/start-snapshot-files';
import { StartSnapshots } from '../src/session/start-snapshots';
import { AsMeant } from '../test/support/as-meant';
import { GoldenWalk } from '../test/support/golden-walk';

export interface Taken { take: number; frame: number; between?: number; first?: number }

export class StartSnapshotPlan {
  // Each start made ahead, by name: the arguments `kyrie play` is given for it (--earned and the like are done after
  // the start and are not of it: PlayTool.ask; it is made without them).
  static readonly starts: Record<string, string[]> = {
    golden: GoldenWalk.args(),
    s0: ['--world', 's0', '--as', 'human/warrior/Wenna'],
    a1: ['--world', 'a1', '--as', 'human/warrior/Wenna'],
    iscoed: ['--world', 'iscoed', '--as', 'human/warrior/Wenna'],
  };
  static flag(args: string[], name: string): string | undefined {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  }
  // One start drawn and kept, in this process.
  static async made(name: string, dir?: string): Promise<number> {
    const store = StartSnapshotFiles.open(process.cwd(), dir);
    const o = { ...PlayTool.parse(this.starts[name]!), earned: false };
    const t0 = performance.now(), { journey } = await PlayTool.start(o);
    const drawn = performance.now() - t0, key = await StartSnapshots.keep(PlayTool.ask(o), journey.session, store);
    console.log(`made ${name}: drawn ${Math.round(drawn)} ms, kept ${Math.round(performance.now() - t0 - drawn)} ms `
      + `as ${key}`);
    return 0;
  }
  // One start taken up, in this process, and its first frame told: what each took; and, first, the golden walk's first
  // line answered after it (the gate's first act from a world made ahead).
  static async taken(name: string, dir?: string, first = false): Promise<Taken> {
    StartSnapshots.store = StartSnapshotFiles.open(process.cwd(), dir);
    const t0 = performance.now(), { journey } = await PlayTool.start(PlayTool.parse(this.starts[name]!));
    const t1 = performance.now(), r = new Runner(journey.session);
    r.said();
    // What it holds through the first frame (kept as made, PendingPlacements.soon) taken up between frames, as the
    // page's host takes it up while the player reads, timed apart.
    const t2 = performance.now();
    if (first) { await journey.session.soon(); }
    const t3 = performance.now();
    if (first) { await AsMeant.ask(r, GoldenWalk.lines()[0]!); }
    return { take: Math.round(t1 - t0), frame: Math.round(t2 - t1),
      ...first ? { between: Math.round(t3 - t2), first: Math.round(performance.now() - t3) } : {} };
  }
  // One start taken up in a process of its own, as a player's new process takes it.
  static spawned(name: string, args: string[]): Taken {
    const r = Bun.spawnSync(['bun', join(import.meta.dir, 'start-snapshots.ts'), 'taken', name, ...args],
      { stderr: 'inherit' });
    if (r.exitCode) { throw new Error(`start-snapshots taken ${name} failed (${r.exitCode})`); }
    return JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as Taken;
  }
  static each(args: string[]): string[] {
    const only = this.flag(args, '--only') ?? args.find((a, i) => i > 0 && !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
    return only ? [only] : Object.keys(this.starts);
  }
  static async main(args: string[]): Promise<number> {
    const [mode] = args, dir = this.flag(args, '--dir');
    if (mode === 'one') { return this.made(args[1]!, dir); }
    if (mode === 'taken') {
      console.log(JSON.stringify(await this.taken(args[1]!, dir, args.includes('--first'))));
      return 0;
    }
    const self = join(import.meta.dir, 'start-snapshots.ts'), rest = dir ? ['--dir', dir] : [];
    for (const name of this.each(args)) {
      if (mode === 'make') {
        const r = Bun.spawnSync(['bun', self, 'one', name, ...rest], { stdout: 'inherit', stderr: 'inherit' });
        if (r.exitCode) { return r.exitCode; }
        continue;
      }
      const rounds = Number(this.flag(args, '--rounds') ?? 3), times: Taken[] = [];
      for (let i = 0; i < rounds; i++) {
        times.push(this.spawned(name, [...rest, ...name === 'golden' ? ['--first'] : []]));
      }
      console.log(`${name}: ${times.map(t => `taken ${t.take} ms, first frame ${t.frame} ms`
        + `${t.first === undefined ? '' : `, first act ${t.first} ms`}`).join(' · ')}`);
    }
    return 0;
  }
}
if (import.meta.main) { process.exit(await StartSnapshotPlan.main(process.argv.slice(2))); }
