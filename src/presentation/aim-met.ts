import type { CampaignEvent } from '../record';
import type { ActionFeedback } from './action-feedback';
import type { ExchangeLine } from './narrator';
import type { PlayerSnapshot } from './player-view';
import { FictionalTime } from '../time';
import { AimSaid } from './aim-said';

// The aim followed, met by the act just done: said to be met, and what the company follows now in its place, said
// with it (OR-10865). The sister's pin taken up had said "She went down for the heart of the vein", and the page went
// on with no aim, no gold and no word of either (impatient-presser-v3-4, P113).
export class AimMet {
  // Met where it is an aim no more and the act saw something through (a milestone's experience): an aim that lapsed,
  // or was let go of, is not said to be met.
  static of(before: PlayerSnapshot, after: PlayerSnapshot, event: Pick<CampaignEvent, 'combat'>):
    Pick<ActionFeedback, 'met'> {
    const was = before.followed, now = after.objectives ?? [];
    if (!was || now.some(o => o.id === was) || !event.combat.some(e => e.type === 'gain' && !!(e.seen ?? e.milestone))) {
      return {};
    }
    const on = now.find(o => o.id === after.followed)?.text;
    // By its first clause: the whole of it is the Book's, and the party's aside's.
    return { met: on ? { on: `${AimSaid.title(FictionalTime.prose(on))}.` } : {} };
  }
  static lines({ met }: Pick<ActionFeedback, 'met'>): ExchangeLine[] {
    return met ? [{ text: `Your aim is met.${met.on ? ` Your aim now: ${met.on}` : ''}`, kind: 'change' }] : [];
  }
}
