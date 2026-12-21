import { heapStats } from 'bun:jsc';
import { Caches } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { PlayTool } from '../../src/cli/play-tool';
import { Journey } from '../../src/session/journey';
import { Countries } from '../../src/world/countries';
import { AdventureHeads } from '../../src/world/adventure-heads';

// CI only. In one fresh process, add the same ordered prefixes of the corpus to the same company.
// Lower every script before the control. Keep the source files alive throughout, so their bytes are
// in both measurements. Report the cache-cleared process heap, never attribute all of it to the world.
export class Headroom {
  private static heap(): number {
    Caches.clear();
    Bun.gc(true);
    return heapStats().heapSize;
  }
  // Repeat one ordinary decision from independent copies. The copies themselves are outside the timing.
  // A start where that act is unavailable has no comparable decision reading.
  private static async wait(j: Journey): Promise<number | null> {
    const times: number[] = [];
    for (let i = 0; i < 8; i++) {
      const copy = Journey.of(j.session.copy());
      const act = copy.choices().find(c => c.command === 'wait(party)');
      if (!act) { return null; }
      const t = performance.now();
      await copy.offer(act);
      copy.choices();
      if (i) { times.push(performance.now() - t); }
    }
    return Math.round(times.sort((a, b) => a - b)[3]! * 10) / 10;
  }
  static async measure(seed: string): Promise<void> {
    const t = performance.now(), base = NodeBundleSource.shared;
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna']));
    const c = journey.session.campaign, started = performance.now();
    const startBytes = this.heap(), files: Record<string, string> = {};
    const requests = [], begin = performance.now();
    for (const country of Countries.provinces) {
      const head = await AdventureHeads.files(base, country);
      Object.assign(files, head.files);
      requests.push(AdventureHeads.request(country, head.bundle));
    }
    const source = new OverlayBundleSource(base, files);
    console.log('HEADROOM', JSON.stringify({ seed, startMs: Math.round(started - t), startBytes,
      sourceMs: Math.round(performance.now() - begin), available: requests.length }));
    let joined = 0;
    for (let i = 0; i <= requests.length; i++) {
      if (i) {
        const at = performance.now();
        await c.install(requests[i - 1]!, source, false, false);
        joined += performance.now() - at;
      }
      if (![0, 10, 30, requests.length].includes(i)) { continue; }
      const at = performance.now();
      c.refreshProjection();
      const projectionMs = Math.round(performance.now() - at), waitMs = await this.wait(journey);
      console.log('HEADROOM', JSON.stringify({ heads: i, joinedMs: Math.round(joined), projectionMs,
        waitMs, entities: c.module.entities.length, perks: c.module.entities.filter(e => e.type === 'perk').length,
        rules: c.module.rules?.length, bytes: this.heap() }));
    }
  }
}
if (import.meta.main) { await Headroom.measure(process.argv[2] ?? 's0'); }
