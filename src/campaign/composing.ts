import type { Change, Predicate, VocabularyContext } from 'kyr-lang';
import type { BundleSource } from './bundle-source';
import type { Campaign } from './campaign';
import { CanonInstall } from './canon-install';
import { HeadDrafts } from './head-drafts';
import type { Declared } from './joined-declarations';
import { ModuleBundle, type BundleRequest, type CampaignManifest } from './module-bundle';
import { ModuleInstallations } from './module-installations';
import type { ModuleDraft } from './module-namespace';
import type { OwedChecks } from './owed-checks';
import { VenturingSurveys } from './venturing-surveys';

// What a role a module fills asks of whoever fills it, as the module would come in: said here, and asked by nobody yet.
export interface Unasked {
  readonly by: string; readonly role: string; readonly entity: string; readonly asks: Predicate;
}
// One installation joined to those before it: what they declare together, what it was drawn as, the changes it makes
// as it comes in and the surveys that come of them, and what its roles ask, which only a game can answer.
export interface Step extends Declared {
  readonly request: BundleRequest; readonly draft: ModuleDraft; readonly vocabulary: VocabularyContext;
  readonly surveyed: readonly Change[]; readonly unasked: readonly Unasked[];
}
interface At {
  seed: string; source: BundleSource; vocabulary: VocabularyContext; canon?: false; names?: string[];
  party?: CampaignManifest['party']; owed?: OwedChecks;
}

// A country composed with no game begun in it (OR-13898): its modules joined one after another as they are declared,
// each a step. Nobody is made, no clock is read and no rule fires, so a step is no promise that its module comes in:
// what its roles ask is said (Unasked), and the game that enters it asks, and may refuse it (Campaign.enter).
export class Composing {
  private readonly held = ModuleInstallations.held();
  private last?: Pick<Declared, 'module' | 'definition'>;
  // country: one already made, that this goes on from (CountryCache).
  constructor(private readonly at: At, country?: Pick<Campaign, 'module' | 'tickState' | 'vocabulary'>) {
    if (!country) { return; }
    this.last = { module: country.module, definition: country.tickState.definition };
    at.vocabulary = country.vocabulary;
  }
  private get canonless(): boolean { return this.at.canon === false; }
  // The canon, before all else, where there is one.
  async canon(): Promise<Step | undefined> {
    const { seed, vocabulary, owed, source, canon } = this.at;
    const drawn = await CanonInstall.draft({ seed, vocabulary, owed }, source, canon);
    return drawn && this.joined(drawn.request, drawn.draft);
  }
  // The country's first module, with the company where it declares one, and what it stages at once.
  async first(request: BundleRequest): Promise<Step[]> {
    const { seed, source, vocabulary, names, party, owed } = this.at, kinds = this.last?.module.catalog;
    const draft = await ModuleBundle.load(request, { seed, installed: this.last?.definition.installations,
      party: party?.length, canonless: this.canonless, kinds, vocabulary, names, owed }, source);
    const step = ModuleInstallations.within(this.held, [kinds, draft.instance.module.catalog], () => {
      ModuleInstallations.declared(draft, kinds, { party, canonless: this.canonless });
      return this.joined(request, draft);
    });
    // The names its world holds, for what is joined after (see StoryCasts).
    if (names?.length) { step.definition.names = names; }
    return [step, ...await this.staged(draft)];
  }
  // A module after it, and what that stages at once (StagedSituations), each after the one that stages it.
  async next(request: BundleRequest): Promise<Step[]> {
    const { module, definition } = this.last!, { seed, source, owed } = this.at;
    const draft = await ModuleInstallations.during(this.held, module.catalog, async () => {
      const vocabulary = this.at.vocabulary.fork();
      const made = await HeadDrafts.load(request, { seed, elapsed: 0, installed: definition.installations,
        names: definition.names, canonless: this.canonless || undefined, owed, kinds: module.catalog, vocabulary,
        ...request.under ? { host: module } : {} }, module, source);
      this.at.vocabulary = vocabulary;
      ModuleInstallations.declared(made, module.catalog, { party: request.chosen, canonless: this.canonless });
      return made;
    });
    return [this.joined(request, draft), ...await this.staged(draft)];
  }
  private async staged({ staged = [] }: ModuleDraft): Promise<Step[]> {
    const steps: Step[][] = [];
    for (const r of staged.filter(s => !s.awaits)) { steps.push(await this.next(r)); }
    return steps.flat();
  }
  private joined(request: BundleRequest, draft: ModuleDraft): Step {
    const was = this.last && { module: this.last.module, campaign: this.last.definition };
    const declared = ModuleInstallations.declares(was, draft);
    const surveyed = VenturingSurveys.declared(declared.module);
    this.last = declared;
    return { ...declared, request, draft, vocabulary: this.at.vocabulary, surveyed,
      unasked: (draft.roles ?? []).flatMap(({ role, entity, conditions }) =>
        conditions.map(asks => ({ by: request.id, role, entity, asks }))) };
  }
}
