import { expect } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Campaign } from '../../src/campaign/campaign';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Consequence } from 'kyr-lang';
import '../../src/canon/setting-install';

// The acts and topics of every authored adventure that change nothing anything else asks after (AU-56, see
// Consequence), each as "work: why id" (an act's id, or a topic's marked "topic"), for test/small/inert-acts.
export class InertCensus {
  static readonly dir = 'data/campaigns';
  // The corpus read in parts, each its own spec file (test/inert-acts-corpus-<k>.test.ts), so that CI's shards take
  // them apart: read whole, the sixty campaigns had grown to 35 s alone and 70 to 90 s beside the other files of a
  // shard, at the 90 s its timeout allows (the nightly of 9 December, 48257748641: timed out).
  static readonly parts = 4;
  static campaigns(): string[] {
    return readdirSync(this.dir).filter(n => n.endsWith('.campaign.json')).sort();
  }
  // Part k of the parts: every parts-th campaign from the k-th, by name.
  static async all(part?: number): Promise<Record<string, string[]>> {
    const out: Record<string, string[]> = {};
    for (const f of this.campaigns().filter((_, i) => part === undefined || i % this.parts === part)) {
      const c = await Campaign.load(join(this.dir, f), 'campaign', NodeBundleSource.shared);
      out[f.replace('.campaign.json', '')] = Consequence.census(c.module)
        .map(x => `${x.topic ? 'topic' : 'act'} ${x.why} ${x.id}`).sort();
    }
    return out;
  }
  // Part k held to the baseline (test/small/inert-acts.baseline.json), which can only fall: none added to its works,
  // and one mended leaves it; and, in the first part, no work kept there that is no campaign now.
  static async held(part: number): Promise<void> {
    const kept = (JSON.parse(readFileSync('test/small/inert-acts.baseline.json', 'utf8')) as
      { works: Record<string, string[]> }).works;
    const now = await this.all(part);
    for (const work of Object.keys(now)) {
      const was = kept[work] ?? [], is = now[work] ?? [];
      expect([work, is.filter(x => !was.includes(x))]).toEqual([work, []]);
      expect([work, was.filter(x => !is.includes(x))]).toEqual([work, []]);
    }
    if (part === 0) {
      const works = new Set(this.campaigns().map(f => f.replace('.campaign.json', '')));
      expect(Object.keys(kept).filter(w => !works.has(w) && kept[w]!.length)).toEqual([]);
    }
  }
}
