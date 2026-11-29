#!/usr/bin/env bun
// The worlds the page's New Game draws first, made ahead for the site (EngineAhead, OR-2711): for each seed of the
// pool, the country as creation reads it and the start Set out now asks, drawn by the page's own engine (EngineStarts)
// and kept beside the engine's script under the content hash the build wrote in, with the index the worker reads.
//   bun scripts/site-snapshots.ts <dir> [--seeds a,b,c]   (each seed in a process of its own)
// The pool: the first seeds FreshSeeds takes of a fixed draw, so that every build makes the same worlds.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/canon/setting-install';
import '../src/paintings/presentation-install';
import { StartSnapshotFiles } from '../src/cli/start-snapshot-files';
import { StartSnapshots } from '../src/session/start-snapshots';
import { FreshSeeds } from '../src/world/fresh-seeds';
import { Creation } from '../web/engine/creation';
import { EngineAhead, type AheadIndex } from '../web/engine/engine-ahead';
import { EngineCreation } from '../web/engine/engine-creation';
import { EngineStarts } from '../web/engine/engine-starts';

export class SiteSnapshots {
  static readonly pool = 4;
  // The seeds made ahead: syllables drawn from a fixed sequence, as the title draws them (FirstChoice.seed), taken by
  // FreshSeeds as a new life's seed is.
  static seeds(n = this.pool): string[] {
    const out: string[] = [];
    for (let i = 0; out.length < n && i < 64; i++) {
      let draws = 0;
      const seed = FreshSeeds.seed(() => this.drawn(`${i}:${draws++}`));
      if (!out.includes(seed)) { out.push(seed); }
    }
    return out;
  }
  private static drawn(at: string): string {
    const h = StartSnapshots.hash(`ahead ${at}`);
    return [...h.slice(0, 4)].map((c, i) => 'bcdfghjklmnprstvwz'[(c.charCodeAt(0) + i) % 18]!
      + 'aeiou'[(c.charCodeAt(0) >> 1) % 5]!).join('');
  }
  // One seed made ahead, in this process: its setting, and its Set out now start; what its index entry is.
  static async made(seed: string, dir: string): Promise<AheadIndex['seeds'][string]> {
    const store = StartSnapshotFiles.plain(dir, StartSnapshotFiles.hash(process.cwd()));
    const creation = new Creation(), made = new EngineCreation(), starts = new EngineStarts(creation, () => undefined);
    const setting = await creation.generate(seed), settingKey = StartSnapshots.key(EngineAhead.settingAsk(seed),
      store.content);
    await store.write(settingKey, JSON.stringify(setting));
    made.begun(setting, { campaign: Creation.generated, seed });
    const r = made.rolled(), session = await starts.made(r);
    const key = (await StartSnapshots.keep(EngineAhead.ask(EngineStarts.key(r)), session, store))!;
    return { setting: settingKey, starts: [key] };
  }
  static async main(args: string[]): Promise<number> {
    const dir = args[0];
    if (!dir) { console.log('usage: bun scripts/site-snapshots.ts <dir> [--seeds a,b]'); return 1; }
    if (args[1] === 'one') { console.log(JSON.stringify(await this.made(args[2]!, dir))); return 0; }
    const i = args.indexOf('--seeds'), seeds = i >= 0 ? args[i + 1]!.split(',') : this.seeds();
    const index: AheadIndex = { content: StartSnapshotFiles.hash(process.cwd()), seeds: {} };
    for (const seed of seeds) {
      const t = performance.now();
      const r = Bun.spawnSync(['bun', import.meta.path, dir, 'one', seed], { stderr: 'inherit' });
      if (r.exitCode) { return r.exitCode; }
      index.seeds[seed] = JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as AheadIndex['seeds'][string];
      console.log(`made ahead ${seed} in ${Math.round(performance.now() - t)} ms`);
    }
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${EngineAhead.indexKey}.json`), JSON.stringify(index));
    return 0;
  }
}
if (import.meta.main) { process.exit(await SiteSnapshots.main(process.argv.slice(2))); }
