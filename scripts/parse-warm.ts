#!/usr/bin/env bun
// The parse store warmed whole (OR-8230): CI's one job that saves it (ci.yml's parse) reads what the suite's shards
// read, so that the store a run restores holds every text, never only what the first job to finish happened to parse
// (the lint job had saved a store with next to nothing in it, under the key every later run then hit exactly, and the
// shards parsed cold behind a cache hit). Every authored campaign assembled, and each default start the gate and the
// reference worlds begin (StartSnapshotPlan), so that the generated country's templates are read too.
//   bun scripts/parse-warm.ts
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Campaign } from '../src/campaign/campaign';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayTool } from '../src/cli/play-tool';
import { StartSnapshotPlan } from './start-snapshots';
import '../src/canon/setting-install';

export class ParseWarm {
  static async main(): Promise<number> {
    const t0 = performance.now(), dir = 'data/campaigns';
    const campaigns = readdirSync(dir).filter(n => n.endsWith('.campaign.json')).sort();
    for (const f of campaigns) { await Campaign.load(join(dir, f), 'campaign', NodeBundleSource.shared); }
    const t1 = performance.now();
    for (const args of Object.values(StartSnapshotPlan.starts)) {
      await PlayTool.start({ ...PlayTool.parse(args), earned: false });
    }
    console.log(`parse store warmed: ${campaigns.length} campaigns ${Math.round(t1 - t0)} ms, `
      + `${Object.keys(StartSnapshotPlan.starts).length} starts ${Math.round(performance.now() - t1)} ms`);
    return 0;
  }
}
if (import.meta.main) { process.exit(await ParseWarm.main()); }
