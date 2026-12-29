import type { CampaignView } from '../campaign-view';
import { FictionalTime } from '../time';
import { PlayerView, type PlayerSnapshot } from './player-view';

export interface EndedAim { id: string; text: string; how: 'met' | 'past' }

// What the company has seen through, in the order it did, and when: the follow-up review finished a family's story
// and found nothing of it in the notes but "Nothing is asked of you yet". Whatever was worth experience when it was
// done is kept by its name ("The drover who did not come home").
export class SeenThrough {
  static of(campaign: CampaignView): string[] {
    const done = new Map<string, number>();
    for (const e of campaign.history) {
      for (const c of e.combat) {
        const name = c.type === 'gain' ? c.seen : undefined;
        if (name && !done.has(name)) { done.set(name, e.elapsed); }
      }
    }
    return [...done].map(([name, at]) => `${name.charAt(0).toUpperCase()}${name.slice(1)} — ${FictionalTime.at(at)}`);
  }
  // The aims that have ended, the latest first, as the acts' own records have them (AimsConcluded): met, or past doing.
  // Kept on the page of what the company means to do, which had dropped each without a word: a prince's deed done on
  // the first stair, and the shrine-keeper's question, taken up at her word, were on no page after
  // (careful-reader-v3-15, P124 to P128; OR-13015). One led on to its next part is that part, and is held;
  // and one put off is to come back to.
  static readonly shown = 3;
  static aims(campaign: CampaignView, view: Pick<PlayerSnapshot, 'objectives'>): EndedAim[] {
    const held = new Set((view.objectives ?? []).map(o => o.id)), out = new Map<string, EndedAim>();
    for (let i = campaign.history.length - 1; i >= 0 && out.size < this.shown; i--) {
      for (const c of campaign.history[i]!.consequences ?? []) {
        if (c.kind !== 'aim' || c.ended === 'led-on' || c.ended === 'put-off' || held.has(c.aim) || out.has(c.aim)) { continue; }
        const o = campaign.module.objectives?.find(x => x.id === c.aim);
        if (o) { out.set(c.aim, { id: c.aim, how: c.ended === 'met' ? 'met' : 'past',
          text: FictionalTime.prose(PlayerView.aim(campaign, o)) }); }
      }
    }
    return [...out.values()];
  }
}
