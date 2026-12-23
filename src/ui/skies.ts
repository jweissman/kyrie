import { PlaceShelter } from '../narrative/place-shelter';
import { SkyOver } from '../campaign/sky-over';
import type { World } from 'kyr-lang';

// The sky over the company (SkyOver: the running head said the first region's sunny morning in a country under snow,
// NAV-08).
export class Skies {
  // None under the ground, where there is no sky: the header had said "· sunny" in the crypt under the churchyard
  // (round 12, B, T30).
  static over(world: World, actor = 'party'): string | undefined {
    const at = world.one('at', actor);
    if (at && PlaceShelter.of({ module: world.module }, at) === 'underground') { return undefined; }
    return SkyOver.of(world, at);
  }
}
