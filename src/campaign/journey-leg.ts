import type { CampaignEvent } from './campaign-types';

// A leg of a journey after its first: one decision of the player's, however many commands (LedUnchosen; OR-10390).
// Known as its command is carried (Crossing.travelling), and marked on the record's own entry as it is kept, before it
// is final, so that every client's journey is marked alike (the mark had been set on what each client gave Travel back:
// the page's host gave the record's own entry, a session's own journey a copy, whose mark no reader saw). By a symbol,
// so that it is never written, sent or copied.
export class JourneyLeg {
  private static readonly key: unique symbol = Symbol('kyrie.journey-leg');
  static mark(event: CampaignEvent): CampaignEvent { return Object.assign(event, { [this.key]: true }); }
  static is(event: CampaignEvent): boolean { return this.key in event; }
}
