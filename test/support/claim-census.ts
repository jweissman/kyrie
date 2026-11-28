import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Campaign } from '../../src/campaign/campaign';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ClaimLint } from '../../src/cli/claim-lint';
import '../../src/canon/setting-install';

// The acts of every authored adventure whose claims are not written (OR-2351, see ClaimLint), each as "claim id" (a
// topic's marked "topic"), for test/claim-census.
export class ClaimCensus {
  static readonly dir = 'data/campaigns';
  static async all(): Promise<Record<string, string[]>> {
    const out: Record<string, string[]> = {};
    for (const f of readdirSync(this.dir).filter(n => n.endsWith('.campaign.json')).sort()) {
      const c = await Campaign.load(join(this.dir, f), 'campaign', NodeBundleSource.shared);
      const found = ClaimLint.census(c.module).map(x => `${x.claim} ${x.topic ? 'topic ' : ''}${x.id}`).sort();
      if (found.length) { out[f.replace('.campaign.json', '')] = found; }
    }
    return out;
  }
}
