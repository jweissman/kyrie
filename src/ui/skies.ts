import { PlaceShelter } from '../campaign/place-shelter';
import type { World } from 'kyr-lang';

// The sky over the company: its own country's, a placed country's storm with it (NAV-08: the running head said the
// first region's sunny morning in a country under snow); else the first region's.
export class Skies {
  // None under the ground, where there is no sky: the header had said "· sunny" in the crypt under the churchyard
  // (round 12, B, T30).
  static over(world: World, actor = 'party'): string | undefined {
    const at = world.one('at', actor);
    if (at && PlaceShelter.of({ module: world.module }, at) === 'underground') { return undefined; }
    const skies = world.related('state').filter(r => /(^|__)sky$/.test(r.args[0]!));
    const own = at?.split('__')[0];
    return (skies.find(r => r.args[0] === `${own}__sky`) ?? skies[0])?.args[1];
  }
}
