// The words of what comes on with an act and lasts, told after the rest of its telling, by every client
// (ToldConsequences.lasting): weariness come on (A Winter in Carth's friction 14: not in the middle of a scene) and
// hunger, and each gone again; and the world map earned (Earned: a map of the land come into the company's hands),
// said as the find it is, once, as it is earned: a lead's talk had handed one over unsaid, and the owner, granted the
// map, could not tell why (the playtest of 24 December, OR-9746). An earning granted outside play (Earned.grant: the
// oracle's, a spec's earned stage) is no act's, and is not told.
// one: whether the company is one, said to one as to one ("The company is weary" for one traveller was the M16 free
// play's).
export class LastingTold {
  static readonly mapped = 'You have a map of the land now. The country round about can be read on it.';
  // Whether a condition is one of what lasts, the company's own.
  static lasts(condition: string): boolean { return ['weary', 'hungry'].includes(condition); }
  static come(condition: string, one: boolean): string { return condition === 'weary' ? this.weary(one) : this.hungry(one); }
  static gone(conditions: readonly string[], one: boolean): string {
    return `${one ? 'You are' : 'The company is'} no longer ${[...new Set(conditions)].join(' or ')}.`;
  }
  static weary(one: boolean): string {
    return one ? 'It is a long time since you slept. You are weary, and will fight the worse for it until you sleep.'
      : 'It is a long time since anyone slept. The company is weary, and will fight the worse for it until it sleeps.';
  }
  static hungry(one: boolean): string {
    return one ? 'There is nothing left to eat. You are hungry, and will fight the worse for it until you eat.'
      : 'There is nothing left to eat. The company is hungry, and will fight the worse for it until it eats.';
  }
}
