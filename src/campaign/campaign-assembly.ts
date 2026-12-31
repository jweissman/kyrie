import { HeadDrafts } from './head-drafts';
import type { BundleSource } from './bundle-source';
import { Campaign } from './campaign';
import { CanonInstall } from './canon-install';
import { CompanyChoices } from './company-choices';
import { EngineDeclarations } from './engine-declarations';
import type { Assembly } from './load-cache';
import { ModuleBundle, type BundleRequest, type CampaignManifest } from './module-bundle';
import { CountryCache } from './country-cache';
import { Costs } from '../costs';
import { Installed } from '../ports/installed';
import { ModuleInstallations } from './module-installations';
import { OwnInstallation } from './own-installation';
import { OwedChecks } from './owed-checks';
import { AwaitedStagings } from './awaited-stagings';
import { PendingPlacements } from './pending-placements';
import { JoinOrder } from './join-order';
import { StoryCasts } from './story-casts';
import { CampaignTick } from './campaign-tick';
import { BegunRules } from './begun-rules';
import type { VocabularyContext, World } from 'kyr-lang';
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
// whole, once, when the last is in. Or, where the page's worker asks it, all of it after the first frame (OwedChecks).
export class CampaignAssembly {
  static async assemble({ path, seed, source, at, vocabulary }: CampaignAssemblyRequest): Promise<Campaign> {
    const manifest = await ModuleBundle.campaign(path, source, vocabulary, seed);
    const party = at.party ?? manifest.party, step = at.step;
    // Its stories drawn apart in its order, from its country's people and those cast before them (OR-418).
    const modules = [...manifest.modules], names = await StoryCasts.drawApart(modules, { seed, source,
      among: manifest.names });
    // The country made before for another life, taken up; else made, and kept as who comes is installed into it.
    // (Kept by its player's starts, where it is given them: at.countries.)
    const owed = at.owes ? new OwedChecks() : undefined, countries = at.countries;
    const key = countries && CountryCache.key(manifest, modules,
      { seed, lazy: at.lazy, installation: Installed.current().id });
    const holding = { lazy: at.lazy, manifest, modules, source, path };
    const kept = key ? await Costs.timed('country', () => countries!.take(key, c => this.hold(c, holding)))
      : undefined;
    const made = CountryCache.boundary(modules);
    let campaign = kept?.campaign; if (campaign) { OwedChecks.taken(campaign, owed); }
    const held = kept?.held ?? new Set<string>();
    let last = this.last(modules, held);
    for (const [i, request] of modules.entries()) {
      // One held back, where it would have been installed (JoinOrder): taken up, it joins there.
      const slot = held.has(request.id) && !(kept && i < made);
      if (slot) { campaign!.joins.slot(request.id, i, JoinOrder.joined(campaign!)); }
      if (held.has(request.id) || (kept && i < made)) { continue; }
      if (key && i === made && !kept) { this.checked(campaign!); countries!.keep(key, campaign!); }
      await step?.(i, modules.length);
      // The heads of its adventures, at the first of them, at once (HeadDrafts).
      if (campaign && request.head) {
        if (!modules[i - 1]?.head) { await campaign.install(HeadDrafts.request(modules), source, false, false); }
        continue;
      }
      if (campaign) {
        await Costs.timed('company', () => campaign!.install({ ...request, ...party ? { chosen: party } : {} }, source,
          false, i === last));
        continue;
      }
      campaign = await this.country(request, { seed, source, vocabulary, manifest, names, party, last: i === last,
        owed });
      PendingPlacements.mayWait(campaign, PendingPlacements.offered(manifest), modules,
        { start: manifest.start, frame: at.lazy === 'frame' });
      // What it may hold back until the company nears it, held back, the country being in (see PendingPlacements).
      if (at.lazy && PendingPlacements.offered(manifest).length) {
        const pending = await this.hold(campaign, holding);
        PendingPlacements.keep(campaign, pending);
        for (const r of pending.flatMap(p => p.requests)) { held.add(r.id); }
        last = this.last(modules, held);
      }
    }
    PendingPlacements.declared(campaign!);
    // The last held back, everyone projected and settled after what would have come before it (JoinOrder).
    if (last < 0) { campaign!.refreshProjection(); Costs.time('rules settled', () => CampaignTick.settle(campaign!)); }
    // Settled when the last is in: everyone's facts projected once (as the last is taken in, before its rules settle;
    // here again only what settling changed), and the joined whole checked. Then begun: its rules fired once, before
    // anyone acts (begin), and what they changed projected (timed with the settling).
    campaign!.within(() => {
      Costs.time('settle', () => campaign!.refreshProjection());
      if (!campaign!.owed) {
        Costs.time('joined', () => ModuleInstallations.check(campaign!.module, campaign!.world));
      }
      Costs.time('settle', () => { this.begin(campaign!); campaign!.refreshProjection(); });
    });
    CanonInstall.named(campaign!, manifest);
    // What it holds through the first frame that the first frame reads, taken up before it (PendingPlacements.framed).
    if (at.lazy === 'frame') { await campaign!.within(() => PendingPlacements.framed(campaign!, source)); }
    await AwaitedStagings.begin(campaign!, source);
    return campaign!;
  }
  // The last installed, when everyone is projected and settled: where the last of all is held back, none.
  private static last(modules: readonly BundleRequest[], held: ReadonlySet<string>): number {
    return held.has(modules.at(-1)!.id) ? -1 : modules.length - 1;
  }
  // A game begun, its rules fired once before anyone acts, as a watch fires them: a module begins in the world its
  // Initially changes make, its rules then fired (packages/kyr-lang/doc/reference/semantics.md; OR-7975). A price made
  // dear, a lock's lockwork found, a fate already met holds from the first, not from after the first act. Only those
  // that fire as a game begins (BegunRules): one that says something waits for the first watch (OR-8030).
  private static begin(campaign: Campaign) {
    const before = campaign.world;
    CampaignTick.rules(campaign, [], before, { rules: (campaign.module.rules ?? []).filter(r => BegunRules.fires(r)) });
    CampaignAssembly.begun?.(before);
  }
  // Whoever watches a game begin (the reference beside the runtime, test/support/kyr-oracle): the world it began in,
  // before its rules. Unset in play.
  static begun?: (before: World) => void;
  // A country made to be kept, checked whole as it is kept, so that every life set out into it (and this one) is
  // checked after for what joins it alone (JoinedCheck: the same refusals; OR-7850). One that will not check alone is
  // left to the joined whole's check, as before. None is checked now of a life whose checks are owed (OwedChecks).
  private static checked(country: Campaign) {
    if (country.owed) { return; }
    try {
      Costs.time('joined', () => ModuleInstallations.check(country.module, country.world));
    } catch { /* checked whole when the last is in */ }
  }
  // What a country holds back until the company nears it, held by where the company begins (see PendingPlacements).
  private static hold(campaign: Campaign, at: { lazy?: boolean | 'frame'; manifest: CampaignManifest;
    modules: BundleRequest[]; source: BundleSource; path: string }) {
    const lazy = at.lazy ? PendingPlacements.offered(at.manifest) : [];
    return lazy.length ? PendingPlacements.hold(campaign, lazy, at.modules, { source: at.source, path: at.path,
      start: at.manifest.start, frame: at.lazy === 'frame' }) : Promise.resolve([]);
  }
  // The campaign made of the canon and its first module, and what that stages after it.
  private static async country(request: BundleRequest, at: { seed: string; source: BundleSource;
    vocabulary: VocabularyContext; manifest: CampaignManifest; names: string[]; party?: CreatureGenerationContext[];
    last: boolean; owed?: OwedChecks }): Promise<Campaign> {
    const { seed, source, vocabulary, manifest, names, owed } = at;
    const canon = await CanonInstall.first({ seed, vocabulary, owed }, source, manifest);
    const chosen = { party: at.party, canonless: manifest.canon === false };
    const draft = await ModuleBundle.load(request, { seed, installed: canon?.campaign.installations,
      party: at.party?.length, canonless: chosen.canonless, kinds: canon?.module.catalog, vocabulary, names, owed },
    source);
    // Its company chosen, and the campaign made, within the installation it runs within: its modules' callings laid
    // over the process's (OwnInstallation).
    const campaign = Costs.time('made', () => Installed.within(OwnInstallation.of(Installed.current(),
      canon?.module.catalog, draft.instance.module.catalog), () => {
      const first = CampaignAssembly.joined(canon, draft, chosen);
      // The names its world holds, for what it installs after (see StoryCasts).
      if (names.length) { first.campaign!.names = names; }
      return new Campaign(seed, first, vocabulary, { dated: CanonInstall.dated(manifest) });
    }));
    campaign.owed = owed;
    // What the first stages, after it (StagedSituations), joined as the rest are.
    for (const r of AwaitedStagings.now(campaign, draft, source)) {
      await campaign.install(r, source, false, at.last);
    }
    return campaign;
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
