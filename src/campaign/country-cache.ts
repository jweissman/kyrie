import type { Campaign } from './campaign';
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
export class CountryCache {
  private readonly kept = new Map<string, Campaign>();
  static readonly most = 4;
  // Where who comes begins in a manifest's modules: its first part installed under another (ModuleExtension).
  static boundary(modules: readonly BundleRequest[]): number { return modules.findIndex(r => r.under); }
  static key(manifest: CampaignManifest, modules: readonly BundleRequest[], at: { seed: string; lazy?: boolean;
    installation: string }): string | undefined {
    const at0 = this.boundary(modules);
    if (!manifest.country || at0 < 0) { return undefined; }
    return JSON.stringify([manifest.country, at.seed, !!at.lazy, at.installation, manifest.names ?? [], manifest.start,
      manifest.lazy ?? [], manifest.calendar, manifest.night, manifest.canon, manifest.currency,
      modules.slice(0, at0)]);
  }
  // A copy of the country kept, and the ids of what it holds back; none, where this life's would hold back otherwise.
  async take(key: string, hold: (campaign: Campaign) => Promise<readonly PendingPlacement[]>):
    Promise<{ campaign: Campaign; held: Set<string> } | undefined> {
    const kept = this.kept.get(key);
    if (!kept) { return undefined; }
    if (CountryCache.ids(await hold(kept)) !== CountryCache.ids(PendingPlacements.held(kept))) { return undefined; }
    const campaign = kept.copy();
    return { campaign, held: new Set(PendingPlacements.held(campaign).flatMap(p => p.requests.map(r => r.id))) };
  }
  private static ids(held: readonly PendingPlacement[]): string { return held.map(p => p.id).join('\u0000'); }
  // The country as it stands, kept (a copy: the one given goes on to be the life's).
  keep(key: string, campaign: Campaign): void {
    this.kept.set(key, campaign.copy());
    for (const oldest of this.kept.keys()) {
      if (this.kept.size <= CountryCache.most) { break; }
      this.kept.delete(oldest);
    }
  }
  // How many countries are kept (for the specs that ask whether a start took one up).
  get size(): number { return this.kept.size; }
}
