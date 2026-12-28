import type { BundleSource } from './bundle-source';
import type { Campaign } from './campaign';
import { ModuleBundle, type BundleRequest } from './module-bundle';
import { EventDelta } from '../record/event-delta';
import { Perceptions } from './perceptions';
import { FoundRoles } from './found-roles';
import { OneStory } from './one-story';

// The stories staged that something must happen for (Stage … at … when …; OR-10481): each kept with the game from when
// the module that stages it is installed, and brought into the world after the command that makes what it waits for
// so, as part of that command, whose result says it (CommandResult.brought). It comes in once and stays; undone with
// the command, it waits again. One whose condition holds as the world begins is there from its first frame.
// A story held back as if it had always been there is another thing (PendingPlacements): this one was not.
export class AwaitedStagings {
  // What comes of a command in a world that ends at its edges (a session's Expander): the stories what has happened
  // brings in, read from where the world is. A world that goes on has more (Frontier).
  constructor(private readonly source: BundleSource) {}
  expand(campaign: Campaign): Promise<void> { return AwaitedStagings.begin(campaign, this.source); }
  // Of what a module stages, what is installed at once; the rest wait.
  static now(campaign: Campaign, { staged = [] }: { staged?: BundleRequest[] }, source: BundleSource): BundleRequest[] {
    const waiting = staged.filter(r => r.awaits);
    if (waiting.length) {
      const { current } = campaign.tickState;
      // Its path by its identity, so that a game kept holds none of the machine it was played on.
      current.awaited = [...current.awaited ?? [], ...waiting.map(r => (
        { ...r, bundle: source.identity?.(r.bundle) ?? r.bundle }))];
    }
    return staged.filter(r => !r.awaits);
  }
  static waiting(campaign: Campaign): readonly BundleRequest[] { return campaign.tickState.current.awaited ?? []; }
  // Those whose condition holds now, in the order they were staged; one that another's coming makes so, after it. One
  // that leaves a role to be found (FoundRoles) waits until somebody fits it; and what somebody brings up of a company
  // that has stopped waits for its next act where this one has told a story, or brought one such in (OneStory).
  static async begin(campaign: Campaign, source: BundleSource): Promise<void> {
    let told = OneStory.told(campaign.result?.kept.perceptions);
    for (let begun = false; ; begun = true) {
      const due = this.due(campaign, told);
      told ||= due.some(d => OneStory.idle(campaign.world, d.r.awaits));
      if (!due.length) { if (begun) { this.noticed(campaign); } return; }
      const { current } = campaign.tickState, left = current.awaited!.filter(r => !due.some(d => d.r === r));
      if (left.length) { current.awaited = left; } else { delete current.awaited; }
      for (const [i, { filled }] of due.entries()) {
        const request = { ...filled, bundle: this.found(filled, source) };
        delete request.awaits;
        await campaign.install(request, source, false, i === due.length - 1);
      }
    }
  }
  // Those that come in now, at most one of them brought up by somebody at leisure, and none where a story is told.
  private static due(campaign: Campaign, told: boolean) {
    let leisure = !told;
    return this.waiting(campaign).flatMap(r => {
      const filled = leisure || !OneStory.idle(campaign.world, r.awaits) ? FoundRoles.begun(campaign, r) : undefined;
      if (!filled) { return []; }
      leisure &&= !OneStory.idle(campaign.world, r.awaits);
      return [{ r, filled }];
    });
  }
  // Read ahead while the player reads (Frontier.prepare), so that the command that brings one in pays its join alone.
  static async prepare(campaign: Campaign, source: BundleSource): Promise<void> {
    for (const r of this.waiting(campaign)) {
      await ModuleBundle.prepare(campaign.vocabulary, this.found(r, source), source);
    }
  }
  private static found({ bundle }: BundleRequest, source: BundleSource): string {
    return source.resolve(bundle);
  }
  // What the company sees of it where it stands, seen and learned by the command that brought it in, as it would have
  // been had it been there when the company came.
  private static noticed(campaign: Campaign) {
    const { result, world } = campaign;
    if (!result) { return; }
    const { perceptions, noted } = Perceptions.settle(campaign, { before: world, after: world, happenings: [] });
    if (campaign.world !== world) { campaign.refreshProjection(); }
    const kept = result.kept, had = kept.perceptions ?? [];
    const fresh = (perceptions ?? []).filter(p => !had.some(h => h.kind === p.kind && h.id === p.id));
    if (!fresh.length && !noted.changes.length) { return; }
    result.keep({ ...kept, ...EventDelta.said(EventDelta.of(kept), noted), perceptions: [...had, ...fresh] });
  }
}
