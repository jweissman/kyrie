import type { World } from 'kyr-lang';

// What the sky over a place is (its state): its own country's, a placed country's storm with it (NAV-08); else the
// drawn country's; else, in a world with neither, the only one there is. Asked by its name, never as the first the
// world lists: an adventure under a sky of its own has it in the world from the start (AdventureHeads), and once the
// country's had changed it stood first, over a town a march away.
export class SkyOver {
  static of(world: World, place: string | undefined): string | undefined {
    const skies = world.related('state').filter(r => /(^|__)sky$/.test(r.args[0]!));
    const by = new Map(skies.map(r => [r.args[0], r.args[1]]));
    return by.get(`${place?.split('__')[0]}__sky`) ?? by.get('region__sky') ?? skies[0]?.args[1];
  }
}
