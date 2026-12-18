import type { CampaignEvent } from './campaign-types';
import { EventDelta } from './event-delta';

// An act that did nothing: offered, taken, and of it nothing written to the world (not a minute of the clock), nothing
// said, no fight fought, nothing perceived happening. Every act the player is offered does something told, or says why
// it cannot (careful-reader-v3-5, OR-10200: "Every act does something told, or is not offered"). Read by values, never
// by words: the act's committed changes, its response, its fights and what the company perceived of it (the place's
// own standing observations, read again after any act, are not something the act did). The command's lifecycle marks
// such an act's receipt (CommandCoordinator.transact), and the telling's contract counts it (ToldContract: inert).
export class InertAct {
  static of(event: Pick<CampaignEvent, 'changes' | 'response' | 'combat' | 'perceptions' | 'voiced' | 'cut'>): boolean {
    return !EventDelta.of(event).changes.length && !event.response?.trim() && !event.combat.length && !event.cut
      && !(event.voiced ?? []).length && !(event.perceptions ?? []).some(p => p.kind !== 'observation');
  }
}
