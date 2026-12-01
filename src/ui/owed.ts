import type { Campaign } from '../campaign/campaign';
import type { Change, Module, Operator, World } from 'kyr-lang';
import { Treasure } from './treasure';
import type { ItemCatalog } from '../item-catalog';

// Who has something for the company now (the owner, 7 November: the wagoner got out of the ditch would pay two coin
// to be told so, and nothing showed it; "a payoff waiting is invisible"): someone with a thing to be said to them,
// open now, that pays the company: coin or goods it counts, or a thing of worth put in its hands. Only what the world
// would do if it were said, never a guess from its words ("Walk on", said to the wagoner, is no one's payment);
// and not the tools of an errand (the key to a quarry an innkeeper hands over with the job is no reward).
export class Owed {
  static of(campaign: Campaign): Set<string> {
    return new Set(Owed.paying(campaign).map(o => o.speaker!));
  }
  // And what is to be said to them that pays: the talk leads with it, marked as the likeness is, so that the mark on
  // someone is a thing that can be said (the owner's play of 10 November: a likeness marked green, and nothing in the
  // talk that answered it).
  static topics(campaign: Campaign): string[] {
    return [...new Set(Owed.paying(campaign).map(o => o.id.replace(/\(.*$/, '')))];
  }
  static shown(campaign: Campaign): { paying?: string[] } {
    const paying = Owed.topics(campaign);
    return paying.length ? { paying } : {};
  }
  private static paying(campaign: Campaign) {
    const actor = campaign.playerActor, world = campaign.world;
    if (!actor) { return []; }
    return campaign.offered(Owed.schemas(campaign.module)).filter(o => o.topic && o.speaker
      && Owed.pays(o, actor, world, campaign.catalog));
  }
  // The topics that could pay the company, by what they do (more of something counted, a thing handed over): only
  // these grounded (OR-4881).
  private static readonly could = new WeakMap<readonly Operator[], ReadonlySet<string>>();
  private static schemas(module: Module): ReadonlySet<string> {
    let could = Owed.could.get(module.actions);
    if (!could) {
      could = new Set(module.actions.filter(a => a.topic && a.success.some(c => Owed.paid(c))).map(a => a.id));
      Owed.could.set(module.actions, could);
    }
    return could;
  }
  private static paid(c: Change): boolean {
    const name = c.call.name.replace(/^.*__/, '');
    return (c.kind === 'increase' && ['quantity', 'gifts'].includes(name)) || (c.kind === 'assert' && name === 'handed');
  }
  // Whether doing it pays the company: more of what it counts (coin, rations), so many of a kind given, or a thing
  // of worth given.
  static pays(o: Operator, actor: string, world: World, catalog: ItemCatalog): boolean {
    return o.success.some(c => Owed.gives(c, actor, world, catalog));
  }
  private static gives(c: Change, actor: string, world: World, catalog: ItemCatalog): boolean {
    const name = c.call.name.replace(/^.*__/, ''), [what, to] = c.call.args;
    if (c.kind === 'increase') {
      const more = c.value.kind !== 'number' || c.value.value > 0;
      return more && ((name === 'quantity' && what === actor) || (name === 'gifts' && to === actor));
    }
    return c.kind === 'assert' && name === 'handed' && to === actor && Owed.worth(world, catalog, what!);
  }
  // A thing given that is worth something: a treasure, or of a kind the catalog prices.
  private static worth(world: World, catalog: ItemCatalog, thing: string): boolean {
    const kind = world.module.relations.some(r => r.name === 'itemKind') ? world.one('itemKind', thing) : undefined;
    return Treasure.valuable(world, thing) || (catalog.find((kind ?? thing).replace(/^.*__/, ''))?.value ?? 0) > 0;
  }
}
