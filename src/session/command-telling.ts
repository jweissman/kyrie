import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../campaign/campaign';
import { PlayerView, type PlayerSnapshot } from '../presentation/player-view';
import { ActionFeedbackView, type ActionFeedback } from '../presentation/action-feedback';
import type { Told } from '../presentation/narrator';
import { PlayTranscript, type Said } from './play-transcript';
import type { Entry } from '../creation/protocol';
import { PlayCensus } from '../presentation/play-census';

// What the company perceived before a command, read before the act: as a journey's leg perceives (a glimpse, which
// reads no more than the leg's ways: PlayerView.glimpse), or as any other act does.
export interface Before { seen: PlayerSnapshot; leg: boolean }

// What a client tells of a command (Commanded.telling, OR-9503): what the company perceived before it and after it,
// whether it moved, and what the player is told came of it (ActionFeedback), worked out once, from the perception read
// before the act and the world just after it. Every client (the page's host, the terminal, the runner, serve) tells
// the act from this one telling, and none reads the before and after again from the campaign for itself.
export class CommandTelling {
  private constructor(readonly event: CampaignEvent, readonly before: PlayerSnapshot, readonly after: PlayerSnapshot,
    readonly feedback: ActionFeedback) {}
  static of(campaign: CampaignView, event: CampaignEvent, before: Before): CommandTelling {
    const after = PlayerView.seen(campaign, before.leg);
    const feedback = ActionFeedbackView.read(campaign, event, before.seen, after);
    CommandTelling.filled([feedback.attempt, feedback.result], event.action);
    return new CommandTelling(event, before.seen, after, feedback);
  }
  // No act is told, nor kept in the story, by words with a slot left unfilled ("{fee(service)} coin": the owner's play
  // of 24 December, OR-9895): under test the throw is the spec's to see, in play counted and the telling kept.
  static filled(texts: readonly (string | undefined)[], command: string): void {
    const unfilled = texts.find(t => t && PlayerView.slot.test(t));
    if (unfilled) { PlayCensus.refused(new Error(`Unfilled slot in the telling of ${command}: ${unfilled}`), 'telling', command); }
  }
  // Whether the company is somewhere else after it.
  get moved(): boolean { return this.before.location?.id !== this.after.location?.id; }
  // The story's entry for it (PlayTranscript), with the client's own: its number in the story and its words for what
  // was chosen; where the company came, when, from this telling.
  entry(said: Pick<Said, 'id' | 'said' | 'move' | 'named'>): Entry {
    const at = this.after.location;
    const entry = PlayTranscript.entry(this.event, this.feedback, { ...said, moved: this.moved, place: at?.id ?? '',
      placeName: at?.name ?? '', elapsed: this.event.elapsed });
    CommandTelling.filled([entry.title, entry.said], this.event.action);
    return entry;
  }
  // The command as the narrator tells it (Narrator.leaf), echoed in the client's words for what was chosen (said).
  told(said?: string): Told {
    return { event: this.event, feedback: this.feedback, ...said === undefined ? {} : { said }, moved: this.moved };
  }
}
