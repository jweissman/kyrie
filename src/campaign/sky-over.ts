import type { World } from 'kyr-lang';

// What the sky over a place is (its state): its own country's, a placed country's storm with it (NAV-08); else the
// drawn country's; else, in a world of one module, its own. Asked by its name, never as the first the world lists: once
// the country's had changed, its own stood after that of any adventure come to under a sky of its own, which was then
// told of over a town a march away (OR-10680).
export class SkyOver {
  static of(world: World, place: string | undefined): string | undefined {
    const own = place?.includes('__') ? world.one('state', `${place.slice(0, place.indexOf('__'))}__sky`) : undefined;
    return own ?? world.one('state', 'region__sky') ?? world.one('state', 'sky');
  }
}
