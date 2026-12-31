import type { CampaignView } from '../campaign-view';
import type { CampaignEvent } from '../record';
import { FictionalTime } from '../time';
import { Voice } from './voice';
import { Editor } from './editor';
import type { Voiced } from './telling';

// What someone answers, against the record of what has been told: each answer given is kept (CampaignEvent.voiced,
// kind answer), and one asked for again and given word for word as it was within the last day, nothing it bears on
// changed since, is told as given again (data/voice/answer.json), not again in full: what it said is in the Notes.
// Asking again had given the same answer word for word each time (the boredom census, BO-10: Honoria's tea-shop,
// Hulda's work). An answer that has changed (a larder's days, counted again) is told as it is, as is one with something
// else told beside it now (whoever says who is about says others at another hour, in the same first words: OR-13291),
// and as is one that is no answer but somebody's coming along or staying: asked on again a second time in a day, a
// companion had said "As I said" (OR-13997).
export class Answers {
  static readonly rested = 24 * 60 / FictionalTime.minutesPerTick;
  static tell(campaign: CampaignView, event: CampaignEvent, used: Set<string>): Voiced[] {
    const speaker = event.speaker, text = event.response;
    if (!speaker || !text || event.result !== 'success' || event.combat.length) { return []; }
    const id = `answer.${speaker}`, before = campaign.history.findLast(e => e !== event && e.elapsed <= event.elapsed
      && e.elapsed > event.elapsed - this.rested && (e.voiced ?? []).some(v => v.id === id && v.text === text)
      && this.beside(event).every(t => this.beside(e).includes(t)));
    const told: Voiced = { id, kind: 'answer', actor: speaker, text };
    if (!before || this.moved(campaign, event, speaker)) { return [told]; }
    const line = Editor.choose(Voice.fitting('answer-again', {}), `${campaign.readout.seed}:${event.elapsed}:again`, used);
    if (!line) { return [told]; }
    Editor.said(used, line.id);
    // Kept as the answer it was, so that a third asking is reckoned from it, and as what was told in its place.
    return [told, { id: line.id, kind: 'answer-again', actor: speaker, ...line.speech ? { delivery: 'speech' } : {},
      text: Voice.render(line.text, { actor: Editor.called(campaign, speaker), many: false }) }];
  }
  private static moved(campaign: CampaignView, event: CampaignEvent, who: string): boolean {
    return campaign.changed(event).changes.some(c => c.name === 'travelsWith' && c.args[0] === who);
  }
  // What the world's rules told with it.
  private static beside(event: CampaignEvent): string[] {
    return (event.perceptions ?? []).filter(p => p.kind === 'event').map(p => p.text);
  }
  // An answer given again, as it is told in place of the answer (see ActionFeedbackView).
  static told(event: CampaignEvent): string | undefined {
    return event.voiced?.find(v => v.kind === 'answer-again')?.text;
  }
}
