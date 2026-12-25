import type { Campaign } from '../campaign/campaign';

// Where a company come to an adventure's door goes first (OR-11209; the gold follower of 24 December, P80, P126, P137:
// three leads of the town followed by the gold to the way into another country, and there no aim, no gold and no word
// of either, a row short of the country they were for).
export class FirstFolk {
  // The nearest place to its entry, by its own ways as they stand, where there is somebody to talk to; none where an
  // aim of its own already leads the company on from its door, or nobody of it can be come to.
  static of(campaign: Campaign, install: string, entry: string): string | undefined {
    const { world, module } = campaign, prefix = `${install}__`;
    if ((module.objectives ?? []).some(o => o.id.startsWith(prefix) && !!o.toward?.length && world.test(o.when))) {
      return undefined;
    }
    const folk = module.actions.flatMap(a => a.speaker?.startsWith(prefix) ? [a.speaker] : []);
    const stand = new Set(folk.map(who => world.one('at', who))), seen = new Set([entry]);
    for (const place of seen) {
      if (stand.has(place)) { return place; }
      for (const to of world.relatedTo('connects', place).map(w => w.args[2]!)) { if (to.startsWith(prefix)) { seen.add(to); } }
    }
    return undefined;
  }
}
