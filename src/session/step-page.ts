import type { Campaign, CampaignEvent } from '../campaign/campaign';
import type { Screen } from '../presentation/screen-types';
import type { PlayerSnapshot } from '../presentation/player-view';
import { Narrator } from '../presentation/narrator';
import { Narration } from '../presentation/narration';
import { ActionFeedbackView } from '../presentation/action-feedback';
import type { Taken } from './journey';

// What a step's page is: the narrator's lines, and the chapter it opened, if it opened one.
export interface Paged { page: string; chapter?: string }
// The journey a page is told on, and the step: what the company perceived before it, what came of it, its label.
export interface Telling {
  journey: { readonly campaign: Campaign; screen(): Screen; at(who: string): string | undefined; moment(): Moment };
  before: PlayerSnapshot; event: CampaignEvent; label: string;
}
type Step = Omit<Taken, 'page' | 'chapter'>;
// The world and log as a journey stands at them: what it shows is the same until either changes.
export interface Moment { world: unknown; length: number; last: unknown }
// A step as a checkpoint keeps it (Kept): plain, its page with it where it was built, or unkept where it never was.
export interface StoredStep { step: Taken | Step; unkept?: true }

// A step's page: what the page told of it, built as the step is taken, or owed until it is read (OR-9510). A journey
// whose pages are read only as they are told (Journey.pagesAre('read')) builds a step's page when it is first read,
// from the world as the step left it, and never if the world moves on first: read after that, it says it was not kept,
// never a page built of a later step's world (a command's projection is sealed before the campaign moves on, for the
// same reason: OR-9504). The page had been three fifths of an adventure's step whether or not its spec read it
// (test-monolith.md, "Where an adventure spec's step goes").
export class StepPage {
  private made?: Paged;
  private readonly moment?: Moment;
  private constructor(private readonly label: string, private readonly telling?: Telling) {
    this.moment = telling?.journey.moment();
  }
  static same(a: Moment, b: Moment): boolean {
    return a.world === b.world && a.length === b.length && a.last === b.last;
  }
  // What the page told of a step, from the world as it left it: the way there, a chapter opened, then as the stage
  // sets it: coming somewhere, the place and what has changed in it and then what happened there; staying, what
  // happened (see Narration.placeFirst).
  static told({ journey, before, event, label }: Telling): Paged {
    const campaign = journey.campaign, moved = before.location?.id !== journey.at(campaign.playerActor ?? 'party');
    const leaf = Narrator.leaf(campaign, journey.screen(),
      { event, feedback: ActionFeedbackView.read(campaign, event, before), said: label, moved });
    const lines = leaf.exchange?.lines ?? [], opening = lines.filter(l => l.kind === 'opening').map(l => l.text);
    // A speaker's turn is three sentences (SpeechOwed, OR-2103): a journey reads as a player who asks them to go on, so
    // the rest of what they say follows their turn on its page, as the page tells it at each asking.
    const happened = [...lines.filter(l => l.kind !== 'opening').map(l => l.text), ...leaf.exchange?.owed?.turns ?? []];
    const place = [...(moved ? [...leaf.situation, ...leaf.presence] : []), ...leaf.changed];
    const page = [...(leaf.journey ?? []), ...opening,
      ...Narration.placeFirst(moved, lines) ? [...place, ...happened] : [...happened, ...place]].join(' ');
    const chapter = leaf.heading?.kind === 'chapter' ? leaf.heading.title : undefined;
    return { page, ...chapter ? { chapter } : {} };
  }
  // A step whose page is owed: its page and chapter read build it.
  static owed(step: Step, telling: Telling): Taken { return new StepPage(step.label, telling).taken(step); }
  // An owed step's page, and the step without it, on the step itself (unseen by a copy).
  private static readonly own = Symbol('owed');
  private taken(step: Step): Taken {
    return Object.defineProperties({ ...step }, {
      page: { enumerable: true, get: this.page.bind(this) },
      chapter: { enumerable: true, get: this.chapter.bind(this) },
      [StepPage.own]: { value: { step, owed: this } },
    }) as Taken;
  }
  private static of(t: Taken): { step: Step; owed: StepPage } | undefined {
    return (t as unknown as Record<symbol, { step: Step; owed: StepPage } | undefined>)[StepPage.own];
  }
  private page(): string { return this.read().page; }
  private chapter(): string | undefined { return this.read().chapter; }
  private read(): Paged {
    if (this.made) { return this.made; }
    if (!this.telling || !StepPage.same(this.moment!, this.telling.journey.moment())) {
      throw new Error(`The page of [${this.label}] was not kept: this journey reads a page only before the next `
        + 'step moves the world (Journey.pagesAre(\'read\'), OR-9510); begin it with its pages kept to read one later');
    }
    return this.made = StepPage.told(this.telling!);
  }
  // A journey's steps as a checkpoint keeps them: an owed page built is kept as it was built, one never built is
  // kept unkept (not built for the checkpoint: a resumed journey reads it no more than the one it was kept from).
  static stored(taken: readonly Taken[]): StoredStep[] {
    return taken.map(t => {
      const owed = StepPage.of(t), made = owed?.owed.made;
      if (!owed) { return { step: t }; }
      return made ? { step: { ...owed.step, page: made.page, ...made.chapter ? { chapter: made.chapter } : {} } }
        : { step: owed.step, unkept: true };
    });
  }
  static restored(stored: readonly StoredStep[]): Taken[] {
    return stored.map(s => s.unkept ? new StepPage(s.step.label).taken(s.step) : s.step as Taken);
  }
}
