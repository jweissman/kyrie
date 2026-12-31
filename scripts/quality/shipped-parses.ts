#!/usr/bin/env bun
import '../../src/boot/preload';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Earned, ParseCache, type Module } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import type { AheadIndex } from '../../web/engine/first-kept';
import { EngineAhead } from '../../web/engine/engine-ahead';
import { EngineTakeUp } from '../../web/engine/engine-take-up';
import { PackedLines } from '../../web/engine/packed-lines';
import { ParsePack } from '../../web/engine/parse-pack';

// The start as the page ships it (the lead, 19 December; OR-7850). The page's build parses what every new world asks
// (the shared rules, the kits and situations as written, their templates' shapes) and ships it beside the engine
// (ParsePack, scripts/site-snapshots.ts), so that a player's first start reads it and never parses cold. The gate's
// start had been read in a process with no pack and, on CI, nothing parsed kept: parsing that no player pays (a sixth
// of the start: 4670 ms without, 4100 with, CI's quality job 49692412084), which a cut to what the start does could
// not move and a cut to the build could; what it leaves parsed is the country's own module. Its reading was unsound
// as a reading of the player's start (AGENTS.md: a measure is fixed where its reading is unsound), so the gate's start
// and first act are read with the pack the page loads, made as the page's build makes it, asked after what the process
// keeps itself (as the page asks it after what the browser keeps); and the start with no pack and nothing parsed kept
// (a process of its own from an empty store, a new machine's terminal) is read beside it as a row reported, never a
// gate (QualityBands.reported), so that what parsing costs stays seen.
//   bun scripts/quality/shipped-parses.ts packless   (one start with no pack, in this process, as JSON: the gate's row)
export class ShippedParses {
  static readonly kept = 'node_modules/.cache/kyrie-pack';
  // The pack as the page's build makes it: scripts/site-snapshots.ts whole over its pool of seeds, a process each, from
  // nothing parsed (a store of their own, as the Pages build's checkout has none), into a directory let go after. Kept
  // by the engine's content hash, so that a machine makes it once for each state of the tree (CI's job, every time).
  static built(root = process.cwd()): PackedLines<Module> {
    const content = StartSnapshotFiles.hash(root), file = join(root, this.kept, `${content}.json`);
    if (!existsSync(file)) {
      const dir = mkdtempSync(join(tmpdir(), 'kyrie-pack-'));
      try {
        const made = Bun.spawnSync(['bun', join(root, 'scripts/site-snapshots.ts'), join(dir, 'snapshots')],
          { cwd: root, env: { ...process.env, KYRIE_PARSE_DIR: join(dir, 'parses') }, stdout: 'ignore',
            stderr: 'inherit' });
        if (made.exitCode) { throw new Error(`site-snapshots failed (${made.exitCode})`); }
        const store = StartSnapshotFiles.plain(join(dir, 'snapshots'), content);
        const index = JSON.parse(store.readNow(EngineAhead.indexKey) ?? '{}') as Partial<AheadIndex>;
        const text = index.parses ? store.readNow(index.parses) : undefined;
        if (!text) { throw new Error('the build made no pack'); }
        mkdirSync(join(root, this.kept), { recursive: true });
        writeFileSync(file, text);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }
    return PackedLines.of<Module>(readFileSync(file, 'utf8'));
  }
  // The pack asked after the store this process keeps, as the page's engine asks it (ParsePack.ready); and how to put
  // the store back.
  static given(pack: PackedLines<Module>): () => void {
    const store = ParseCache.store;
    ParseCache.store = new ParsePack(store, pack);
    return this.restored.bind(this, store);
  }
  private static restored(store: typeof ParseCache.store): void { ParseCache.store = store; }
  // The start with no pack, in a process of its own from nothing parsed (KYRIE_PARSE_DIR, a directory let go after):
  // the walk's start (--frame) to its first frame, and its first line answered, what it held through the first frame
  // taken up between, uncounted, as the walk reads them (WalkTimings).
  static spawned(root = process.cwd()): { start: number; first: number } {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-packless-'));
    try {
      const r = Bun.spawnSync(['bun', join(root, 'scripts/quality/shipped-parses.ts'), 'packless'],
        { cwd: root, env: { ...process.env, KYRIE_PARSE_DIR: dir }, stderr: 'inherit' });
      if (r.exitCode) { throw new Error(`the packless start failed (${r.exitCode})`); }
      return JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as { start: number; first: number };
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  static async packless(): Promise<{ start: number; first: number }> {
    const t0 = performance.now(), o = PlayTool.parse(GoldenWalk.args());
    const { journey } = await PlayTool.start({ ...o, earned: false, frame: true });
    Earned.grant(journey.session.campaign);
    const r = new Runner(journey.session);
    r.said();
    const start = performance.now() - t0;
    await journey.session.soon();
    EngineTakeUp.read(journey.session);
    const t1 = performance.now();
    await AsMeant.ask(r, GoldenWalk.lines()[0]!);
    return { start: Math.round(start), first: Math.round(start + performance.now() - t1) };
  }
}
if (import.meta.main && process.argv[2] === 'packless') {
  console.log(JSON.stringify(await ShippedParses.packless()));
  process.exit(0);
}
