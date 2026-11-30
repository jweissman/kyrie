import type { BundleSource } from './bundle-source';
import { Campaign } from './campaign';
import { CanonInstall } from './canon-install';
import { CompanyChoices } from './company-choices';
import { EngineDeclarations } from './engine-declarations';
import type { Assembly } from './load-cache';
import { ModuleBundle } from './module-bundle';
import { ModuleInstallations } from './module-installations';
import { PendingPlacements } from './pending-placements';
import { StoryCasts } from './story-casts';
import type { VocabularyContext } from 'kyr-lang';
import type { InstalledInstance } from './installed-instance';
import type { ModuleDraft } from './module-namespace';
import type { CreatureGenerationContext } from '../content';

interface CampaignAssemblyRequest {
  path: string;
  seed: string;
  source: BundleSource;
  at: Assembly;
  vocabulary: VocabularyContext;
}

// A campaign made from its manifest, module by module (Campaign.load's cold path): the canon first, so that what it
// names is there before any module names it (see CanonInstall); each module checked as it is compiled; the joined
// whole, once, when the last is in.
export class CampaignAssembly {
  static async assemble({ path, seed, source, at, vocabulary }: CampaignAssemblyRequest): Promise<Campaign> {
    const manifest = await ModuleBundle.campaign(path, source, vocabulary, seed);
    const party = at.party ?? manifest.party, step = at.step;
    const canon = await CanonInstall.first(seed, source, vocabulary, manifest); let campaign: Campaign | undefined;
    // Its stories drawn apart in its order, from its country's people and those cast before them (OR-418).
    const modules = [...manifest.modules], names = await StoryCasts.drawApart(modules, { seed, source,
      among: manifest.names });
    const held = new Set<string>(); let last = modules.length - 1;
    for (const [i, request] of modules.entries()) {
      if (held.has(request.id)) { continue; }
      await step?.(i, modules.length);
      if (campaign) { await campaign.install(request, source, false, i === last); continue; }
      const chosen = { party, canonless: manifest.canon === false };
      const draft = await ModuleBundle.load(request, { seed, installed: canon?.campaign.installations,
        party: party?.length, canonless: chosen.canonless, kinds: canon?.module.catalog, vocabulary, names }, source);
      let first = CampaignAssembly.joined(canon, draft, chosen);
      // Its parts after it (ModuleExtension: the company's own module, after its country), before the campaign is made
      // of them: the company is among them.
      for (const part of modules.filter(r => r.under === request.id)) {
        const installed = first.campaign!.installations;
        first = CampaignAssembly.joined(first, await ModuleBundle.load(part, { seed, installed, host: first.module,
          party: party?.length, canonless: chosen.canonless, kinds: first.module.catalog, vocabulary, names }, source),
        chosen);
        held.add(part.id);
      }
      // The names its world holds, for what it installs after (see StoryCasts).
      if (names.length) { first.campaign!.names = names; }
      campaign = new Campaign(seed, first, vocabulary, { dated: CanonInstall.dated(manifest) });
      // What the first stages, after it (StagedSituations), joined as the rest are.
      for (const staged of draft.staged ?? []) { await campaign.install(staged, source, false, i === last); }
      // What it may hold back until the company nears it, held back, the country being in (see PendingPlacements).
      if (at.lazy && manifest.lazy?.length) {
        const pending = await PendingPlacements.hold(campaign, manifest.lazy, modules, { source, path });
        PendingPlacements.keep(campaign, pending);
        for (const r of pending.flatMap(p => p.requests)) { held.add(r.id); }
        last = modules.findLastIndex(r => !held.has(r.id));
      }
    }
    // Settled when the last is in: everyone's facts projected once (as the last is taken in, before its rules settle;
    // here again only what settling changed), and the joined whole checked.
    campaign!.refreshProjection(); ModuleInstallations.check(campaign!.module, campaign!.world);
    CanonInstall.named(campaign!, manifest); return campaign!;
  }
  // A draft joined to what is installed before it, the company chosen written into the one that declares it.
  private static joined(base: InstalledInstance | undefined, draft: ModuleDraft,
    at: { party?: CreatureGenerationContext[]; canonless: boolean }): InstalledInstance {
    const catalog = ModuleInstallations.catalogAmong(base?.module.catalog, draft.instance.module.catalog);
    if (at.party && draft.instance.campaign!.actors.some(a => a.player)) {
      CompanyChoices.apply(draft, at.party, at.canonless, catalog);
    }
    EngineDeclarations.declare(draft, catalog);
    return ModuleInstallations.prepare(base, draft, 0, false);
  }
}
