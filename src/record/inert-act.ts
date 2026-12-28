import type { CampaignEvent } from './command-event';
import { EventDelta } from './event-delta';

// An act that did nothing: offered, taken, and of it nothing written to the world (not a minute of the clock), nothing
// said, no fight fought, nothing perceived happening. Every act the player is offered does something told, or says why
// it cannot (careful-reader-v3-5, OR-10200: "Every act does something told, or is not offered"). Read by values, never
// by words: the act's committed changes, its response, its fights and what the company perceived of it (the place's
// own standing observations, read again after any act, are not something the act did). The command's lifecycle marks
// such an act's receipt (CommandCoordinator.transact), and the telling's contract counts it (ToldContract: inert).
export class InertAct {
  // OR-10216. An audit candidate, never grounds on its own to refuse an act. A check that failed
  // can still say only words. Binding an actor or serving an incident does not establish progress.
  // Keep commands with only the ordinary passage of time apart for review (waiting can be intended).
  static words(event: CampaignEvent): 'alone' | 'clock' | undefined {
    if (event.combat.length || event.cut || event.lineage?.advanced?.length || event.lineage?.resolved?.length) {
      return undefined;
    }
    // The talk that its last answer ended (TalkOver) is nothing done: to take leave of somebody is.
    const left = event.action.startsWith('take_leave'), changes = EventDelta.of(event).changes
      .filter(c => left || c.sign !== '-' || c.name !== 'addressed');
    if (changes.some(c => !this.clock.has(c.name))) { return undefined; }
    const said = event.response?.trim() || event.voiced?.some(v => v.text.trim())
      || event.perceptions?.some(p => p.kind !== 'observation' && p.text.trim());
    return said ? changes.length ? 'clock' : 'alone' : undefined;
  }
  private static readonly clock = new Set(['untilTurn', 'dice', 'watch', 'untilDark', 'untilMorning', 'untilLight',
    'hour', 'nightCount', 'day', 'dayDice', 'season', 'lingered']);

  static of(event: Pick<CampaignEvent, 'changes' | 'response' | 'combat' | 'perceptions' | 'voiced' | 'cut'>): boolean {
    return !EventDelta.of(event).changes.length && !event.response?.trim() && !event.combat.length && !event.cut
      && !(event.voiced ?? []).length && !(event.perceptions ?? []).some(p => p.kind !== 'observation');
  }
}
