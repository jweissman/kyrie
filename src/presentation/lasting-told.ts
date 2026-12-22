import { Delta } from 'kyr-lang';
import { EventDelta } from '../campaign/event-delta';
import type { CampaignEvent } from '../campaign/campaign-types';
import type { ActConsequence, Condition } from '../campaign/act-consequences';

// What came on with an act and lasts, told after the rest of its telling, by every client (Narrator.leaf): weariness
// come on (A Winter in Carth's friction 14: not in the middle of a scene) and hunger, and each gone again, by the act's
// own consequences (ActConsequences); and the world map earned (Earned: a map of the land come into the company's
// hands), said as the find it is, once, as it is earned: a lead's talk had handed one over unsaid, and the owner,
// granted the map, could not tell why (the playtest of 24 December, OR-9746). An earning granted outside play
// (Earned.grant: the oracle's, a spec's earned stage) is no act's, and is not told.
type Line = { text: string; kind: 'event'; consequences?: ActConsequence[] };
export class LastingTold {
  // Weariness come on, said to one as to one ("The company is weary" for one traveller was the M16 free play's).
  static weary(one: boolean): string {
    return one ? 'It is a long time since you slept. You are weary, and will fight the worse for it until you sleep.'
      : 'It is a long time since anyone slept. The company is weary, and will fight the worse for it until it sleeps.';
  }
  static hungry(one: boolean): string {
    return one ? 'There is nothing left to eat. You are hungry, and will fight the worse for it until you eat.'
      : 'There is nothing left to eat. The company is hungry, and will fight the worse for it until it eats.';
  }
  static readonly mapped = 'You have a map of the land now. The country round about can be read on it.';
  // Whether a consequence is one of what lasts, the company's own.
  static lasts(c: Condition): boolean { return ['weary', 'hungry'].includes(c.condition); }
  // who: the player's company; one: whether it is one.
  static lines(event: CampaignEvent, who: string | undefined, one: boolean): Line[] {
    const kind = 'event' as const, all = [...event.prelude?.consequences ?? [], ...event.consequences ?? []]
      .flatMap(c => c.kind === 'condition' && this.lasts(c) && c.who === who ? [c] : []);
    const come = all.filter(c => c.gained), gone = all.filter(c => !c.gained);
    const past = [...new Set(gone.map(c => c.condition))].join(' or ');
    return [...come.map(c => ({ text: c.condition === 'weary' ? this.weary(one) : this.hungry(one), kind,
      consequences: [c] })),
    ...gone.length ? [{ text: `${one ? 'You are' : 'The company is'} no longer ${past}.`, kind, consequences: gone }]
      : [],
    ...Delta.has(EventDelta.of(event), '+', 'earned', [who ?? '', 'the_map'])
      ? [{ text: LastingTold.mapped, kind }] : []];
  }
}
