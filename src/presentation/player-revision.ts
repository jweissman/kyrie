import type { CampaignView } from '../campaign-view';
import type { Focus, Conversation } from '../session/focus';
import { CampaignReading } from './campaign-reading';
import { type Operator, WorldMemo, WorldReads } from 'kyr-lang';

// What the session holds of the player's view apart from the world (the sixth review's second step, 28 November): what
// the company attends to (the place and its page, or someone talked with, their page and whether their wares are open)
// and the conversation under way. The session's own, never a world fact (SessionFocus); one value for as long as none
// of it changes, a new one whenever any does, so that it is compared by identity.
export interface SessionViewState { focus: Focus; conversation?: Conversation }
// The question the engine is asking the player now: the activity it is of (the place, a talk, a fight, the end) and
// the focus it is asked from. A client chooses which of the nodes supplied is open, never which of these is asked.
export interface EngineQuestion { kind: 'place' | 'talk' | 'opening' | 'fight' | 'ended'; focus: Focus }
// Whatever holds a campaign's session view (PlaySession's SessionFocus), read where the revision is taken.
export interface SessionHolder { readonly state: SessionViewState }

// One player revision (the sixth review, 28 November: "one authoritative player model"): the campaign as the player
// reads it (CampaignReading), the question the engine is asking now (EngineQuestion) and the session's view state
// (SessionViewState). A changed question is a new revision even where the world is unchanged: turning to someone, a
// page of the place turned, a talk's wares opened, a fight begun or the game ended. What is read of the campaign alone
// (the rows, what is perceived, what is withheld) is kept with the campaign's reading, across revisions of the
// question (reading); what turns on the question too is kept with the revision (asked). Which fold is visibly open is
// the renderer's; what question is active and what belongs to it is the engine's.
export class PlayerRevision {
  private static readonly kept = new WeakMap<CampaignView, PlayerRevision>();
  private static readonly held = new WeakMap<CampaignView, SessionHolder>();
  // Off (a spec's oracle): every reading worked out afresh, as if no revision were kept.
  static keeping = true;
  private static readonly placed: SessionViewState = Object.freeze({ focus: Object.freeze({ kind: 'place' as const }) });
  private static readonly parts = new WorldMemo<unknown>();
  // A part that turns on the world alone, worked out once for each world, whatever question is asked and whichever aim
  // is followed; what it read noted again wherever it is used again (WorldMemo), so that a page's part kept from one
  // world to the next is kept by what it read, not by everything.
  static once<T>({ campaign }: Pick<PlayerRevision, 'campaign'>, part: string, read: () => T): T {
    return this.parts.of(campaign.world, part, read) as T;
  }
  private readonly asks = new Map<string, unknown>();
  private constructor(readonly read: CampaignReading, readonly question: EngineQuestion,
    readonly session: SessionViewState) {}
  get campaign(): CampaignView { return this.read.campaign; }
  get world(): CampaignView['world'] { return this.read.world; }
  get offered(): readonly Operator[] { return this.read.offered; }
  // The session whose view of this campaign a revision reads (PlaySession): one a campaign.
  static attend(campaign: CampaignView, holder: SessionHolder): void { this.held.set(campaign, holder); }
  // The revision of the campaign as it is now: the one kept while neither its campaign's reading nor the question nor
  // the session's view has changed, else a new one.
  static of(campaign: CampaignView): PlayerRevision {
    const read = CampaignReading.of(campaign, this.keeping);
    const session = this.held.get(campaign)?.state ?? this.placed, kept = this.kept.get(campaign);
    const kind = this.kind(campaign, session.focus);
    if (kept && this.keeping && kept.read === read && kept.session === session && kept.question.kind === kind) {
      return kept;
    }
    const now = new PlayerRevision(read, Object.freeze({ kind, focus: session.focus }), session);
    this.kept.set(campaign, now);
    return now;
  }
  private static kind(campaign: CampaignView, focus: Focus): EngineQuestion['kind'] {
    return !campaign.running ? 'ended' : campaign.fighting ? 'fight' : focus.kind;
  }
  // What a reader derives from the campaign as this revision reads it, worked out once for its campaign's reading
  // (kept across revisions of the question): its name says what it is and whose.
  reading<T>(name: string, derive: () => T): T { return this.read.reading(name, derive); }
  // The same, of what the campaign's reading is read with (a screen of it, the command told from), by their identity.
  keyed<T>(name: string, by: readonly unknown[], derive: () => T): T { return this.read.keyed(name, by, derive); }
  // What a reader derives from this revision's question as well (a talk's rows, the place's page): worked out once
  // for this revision, and again for the next question. Used again inside a reading under way, read there as
  // everything is (see CampaignReading).
  asked<T>(name: string, derive: () => T): T {
    if (!this.asks.has(name)) { this.asks.set(name, derive()); return this.asks.get(name) as T; }
    WorldReads.all();
    return this.asks.get(name) as T;
  }
}
