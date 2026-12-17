import { Delta, type WorldDelta } from 'kyr-lang';

// What came on with an act and lasts, told after the rest of its telling, by every client (Narrator.leaf): weariness
// come on (A Winter in Carth's friction 14: not in the middle of a scene), and the world map earned (Earned: a map of
// the land come into the company's hands), said as the find it is, once, as it is earned: a lead's talk had handed one
// over unsaid, and the owner, granted the map, could not tell why (the playtest of 24 December, OR-9746). An earning
// granted outside play (Earned.grant: the oracle's, a spec's earned stage) is no act's, and is not told.
export class LastingTold {
  // Weariness come on, said to one as to one ("The company is weary" for one traveller was the M16 free play's).
  static weary(one: boolean): string {
    return one ? 'It is a long time since you slept. You are weary, and will fight the worse for it until you sleep.'
      : 'It is a long time since anyone slept. The company is weary, and will fight the worse for it until it sleeps.';
  }
  static readonly mapped = 'You have a map of the land now. The country round about can be read on it.';
  // delta: the act's world change, as its command carries it (EventDelta); who: the player's company; one: whether it is
  // one.
  static of(delta: WorldDelta, who: string | undefined, one: boolean): { text: string; kind: 'event' }[] {
    const kind = 'event' as const, by = who ?? '';
    return [...Delta.has(delta, '+', 'weary', [by]) ? [{ text: LastingTold.weary(one), kind }] : [],
      ...Delta.has(delta, '+', 'earned', [by, 'the_map']) ? [{ text: LastingTold.mapped, kind }] : []];
  }
}
