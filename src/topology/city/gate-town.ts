import type { Structure } from 'kyr-cartographer';
import type { Laid } from '../arenas/arena-types';
import { GateTownBuilt } from './gate-town-built';
import { GateTownWalks } from './gate-town-walks';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// The lower town's gate: one piece of the city designed by hand (DR-718). A canal comes to a basin for barges, well
// inland; the ground goes up from that by a market and a forecourt to a gate in the town's wall, and the King's Street
// goes on through it to the upper town. Over that goes a second order of ways, each of which belongs to a building: an
// old aqueduct that is a street now, a corn house over the King's Street, and a bridge of the watch's.
export class GateTown {
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'gate-town': { floor: 0,
      own: { thing: 'the mummers\' barrel', who: 'the boy who does the horse' }, name: 'The market under the gate',
      asks: 'The broad stair goes up to the gate; the King\'s Street goes out under the corn house.',
      start: [39, 39.5],
      theme: 'sandstone' },
    'gate-town-quay': { floor: -1,
      own: { thing: 'the kettle under the customs arch', who: 'a carter' }, name: 'The basin', asks: 'Black water, and the lower town over it.',
      start: [40, 51], theme: 'basalt' },
    'gate-town-court': { floor: 1,
      own: { thing: 'the clerk\'s upturned box', who: 'the clerk at patience' }, name: 'The forecourt', asks: 'Pale stone, a star, and two towers.',
      start: [39, 22], theme: 'palace' },
    'gate-town-conduit': { floor: 2,
      own: { thing: 'the fountain that does not run', who: 'a notary' }, name: 'The Conduit', asks: 'An old aqueduct with a street on it.',
      start: [48, 32.5], theme: 'dusk' },
    'gate-town-leads': { floor: 3,
      own: { thing: 'a lamp lit by day', who: 'Marshal Edric Marrick' }, name: 'The Watch Bridge', asks: 'From its south end, the barges, four floors down.',
      start: [27, 44], theme: 'institute' } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  static record(): Structure {
    const ward = new Ward([72, 88], { 0: 'setts' });
    GateTownWalks.lay(ward); GateTownBuilt.lay(ward);
    return ward.record({ id: 'gate-town', principle: 'a low town that climbs to its gate, and ways over it',
      land: 'under', theme: 'dusk' });
  }
  static laid(key: string, kind: string): Laid {
    return (this.made ??= new WardFloors(this.record(), this.floors)).laid(key, kind);
  }
}
