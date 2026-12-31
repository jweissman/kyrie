import '../../src/boot/preload';
import { Costs } from '../../src/costs';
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
  // Refuse a comparison if a larger world stops offering the control act.
  private static async decision(j: Journey, command: string) {
    const samples = [];
    for (let i = 0; i < 8; i++) {
      const copy = Journey.of(j.session.copy());
      const act = copy.choices().find(c => c.command === command);
      if (!act) { throw new Error(`The company can no longer choose ${command}`); }
      const mark = Costs.mark(), t = performance.now();
      await copy.offer(act);
      copy.choices();
      const elapsed = performance.now() - t;
      if (i) {
        const stages = Costs.since(mark);
        samples.push({ decisionMs: Math.round(elapsed * 10) / 10, resolveMs: Math.round(stages.resolve?.ms ?? 0),
          screenMs: Math.round(stages.screen?.ms ?? 0), itineraryMs: Math.round(stages.itinerary?.ms ?? 0) });
      }
    }
    // Return the stages of the median sample so that all its readings describe the same command.
    return samples.sort((a, b) => a.decisionMs - b.decisionMs)[3]!;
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
    // Choose once, before installing anything. Never substitute a different action at a later size.
    const command = journey.choices().find(a => !a.grave && !/^(go|travel|attack)\(/.test(a.command))?.command;
    if (!command) { throw new Error('No ordinary opening decision to compare'); }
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
      const projectionMs = Math.round(performance.now() - at), decision = await this.decision(journey, command);
      console.log('HEADROOM', JSON.stringify({ heads: i, joinedMs: Math.round(joined), projectionMs,
        command, ...decision, entities: c.module.entities.length, perks: c.module.entities.filter(e => e.type === 'perk').length,
        rules: c.module.rules?.length, bytes: this.heap() }));
    }
  }
}
if (import.meta.main) { await Headroom.measure(process.argv[2] ?? 's0'); }
