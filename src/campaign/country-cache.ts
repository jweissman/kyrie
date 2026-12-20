import { JoinOrder } from './join-order';
import { TextHash } from 'kyr-lang';
import { Campaign, type CampaignSave } from './campaign';
import { JoinedCheck } from './joined-check';
import type { BundleRequest, CampaignManifest } from './module-bundle';
import { PendingPlacements, type PendingPlacement } from './pending-placements';

// The countries one player's starts come into, each made once and kept, for every life after it that comes into the
// same country (OR-4543, OR-4544): the campaign as it stands with the country's modules installed and what it holds
// back held, and none of who comes. A life whose manifest names the same country (its `country`: what its files are, as
// its assembler wrote them) takes a copy of it and installs who comes into the copy (the company's part, the start's
// modules, the kits), as a campaign assembled whole installs them into the country it has just made. Kept by
// everything the country's assembly reads: its files, its seed, its requests as drawn apart, the names its stories are
// drawn apart from, where the company begins (what is held back is held by it) and the rules it is played under; and
// taken only where what it holds back is what this life's would be (nothing the rest import of it held back:
// PendingPlacements).
// Kept by whoever starts lives (a page's engine: EngineStarts), never by the process: a start given none is made
// whole. What a country reads that is not in its key (public content a spec changes in place, a writer's mode) cannot
// reach a start that did not ask for the same keeping (seam-1130's CI: a country kept by one spec was taken up by the
// next, its scrivener painted by the order the specs ran in).
// Kept on disk as well where a store is given (OR-7774: StartSnapshotFiles, under the tree's content hash): the country
// as saved, read back by the next process whose life comes into it, so that a life made at creation is not the country
// composed again (some two seconds). Only a cache: one that will not read is made again.
export interface CountryStore {
  readonly content: string;
  read(key: string): Promise<string | undefined>;
  // Read at once (a country's lines are written synchronously: CountryWritings).
  readNow?(key: string): string | undefined;
  write?(key: string, text: string): Promise<void>;
}
export class CountryCache {
  private readonly kept = new Map<string, Campaign>();
  private readonly writing: Promise<unknown>[] = [];
  static readonly most = 4;
  constructor(readonly store?: CountryStore) {}
  private file(key: string): string { return `${this.store!.content}-country-${TextHash.of(key)}`; }
  // Where who comes begins in a manifest's modules: its first part installed under another (ModuleExtension).
  static boundary(modules: readonly BundleRequest[]): number { return modules.findIndex(r => r.under); }
  static key(manifest: CampaignManifest, modules: readonly BundleRequest[], at: { seed: string; lazy?: boolean | 'frame';
    installation: string }): string | undefined {
    const at0 = this.boundary(modules);
    if (!manifest.country || at0 < 0) { return undefined; }
    const lazy = at.lazy === 'frame' ? 'frame' : !!at.lazy;
    return JSON.stringify([manifest.country, at.seed, lazy, at.installation, manifest.names ?? [], manifest.start,
      PendingPlacements.offered(manifest), manifest.calendar, manifest.night, manifest.canon, manifest.currency,
      modules.slice(0, at0)]);
  }
  // A copy of the country kept, and the ids of what it holds back; none, where this life's would hold back otherwise.
  async take(key: string, hold: (campaign: Campaign) => Promise<readonly PendingPlacement[]>):
    Promise<{ campaign: Campaign; held: Set<string> } | undefined> {
    const kept = this.kept.get(key) ?? await this.read(key);
    if (!kept) { return undefined; }
    if (CountryCache.ids(await hold(kept)) !== CountryCache.ids(PendingPlacements.held(kept))) { return undefined; }
    const campaign = kept.copy();
    return { campaign, held: new Set(PendingPlacements.held(campaign).flatMap(p => p.requests.map(r => r.id))) };
  }
  private static ids(held: readonly PendingPlacement[]): string { return held.map(p => p.id).join('\u0000'); }
  // The country read back from the store, where it was kept for this very key; none where it will not read.
  private async read(key: string): Promise<Campaign | undefined> {
    const text = this.store && await this.store.read(this.file(key)).catch(() => undefined);
    if (!text) { return undefined; }
    try {
      const kept = JSON.parse(text) as { key: string; save: CampaignSave; checked?: boolean; projected?: string[];
        records: CampaignSave['module']['semantic'] | null };
      if (kept.key !== key || (kept.records !== null && !Array.isArray(kept.records))) { return undefined; }
      // Read compiler output from this content-keyed cache before installing the rest of the modules.
      if (kept.records) { kept.save.module.semantic = kept.records; }
      // Settled as its projection stood: those it had read, its kits' people not (OR-8418).
      const campaign = Campaign.restore(kept.save, { owned: true, trusted: true, settled: true,
        ...kept.projected ? { projected: kept.projected } : {} });
      if (kept.checked) { JoinedCheck.vouched(campaign.module); }
      this.kept.set(key, campaign);
      return campaign;
    } catch { return undefined; }
  }
  // The country as it stands, kept (a copy: the one given goes on to be the life's); written to the store too, and
  // whether it was checked whole (JoinedCheck), so that the life restored from it is checked for what joins it.
  keep(key: string, campaign: Campaign): void {
    this.kept.set(key, campaign.copy());
    if (this.store?.write) {
      const save = campaign.save(true);
      const text = JSON.stringify({ key, save, checked: JoinedCheck.held(campaign.module),
        projected: campaign.projected, records: JoinOrder.compiled(campaign, save.joins) });
      this.writing.push(this.store.write(this.file(key), text).catch(() => undefined));
    }
    for (const oldest of this.kept.keys()) {
      if (this.kept.size <= CountryCache.most) { break; }
      this.kept.delete(oldest);
    }
  }
  // A write to the store under way, waited for by written().
  writes(writing: Promise<void>): void { this.writing.push(writing.catch(() => undefined)); }
  // Every country kept written to the store.
  async written(): Promise<void> { await Promise.all(this.writing); }
  // How many countries are kept (for the specs that ask whether a start took one up).
  get size(): number { return this.kept.size; }
}
