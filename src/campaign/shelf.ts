import { ModuleWriter, type World } from 'kyr-lang';

// What a trader has of a kind for sale, thing by thing: what a lot is bought from (buy_lights) and what its row is
// priced by (Sellers.shelf), one reading of it for both.
export class Shelf {
  static of(world: World, seller: string, form: string): string[] {
    return world.relatedTo('soldBy', seller).map(r => r.args[0]!)
      .filter(i => world.test(ModuleWriter.call('forSale', i)) && world.one('itemKind', i) === form);
  }
}
