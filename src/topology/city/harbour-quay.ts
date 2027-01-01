import type { Structure } from 'kyr-cartographer';
import type { Laid } from '../arenas/arena-types';
import { HarbourGoods } from './harbour-goods';
import { HarbourLevels } from './harbour-levels';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// One length of a harbour's quay, laid out by what goes through it (DR-722): from a ship, by a crane, over a floor
// where all is weighed, into the mouths of the stores, and away up the cart road. Each floor over that is a place of
// its own (DR-723): a gallery before the lofts, the crane's platform, a yard where nets are dried, a walk where rope
// is made.
export class HarbourQuay {
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'harbour-quay': { floor: 0, name: 'The quay', asks: 'A ship is being unladen, and all that she has is weighed.',
      start: [28, 20], theme: 'sandstone' },
    'harbour-quay-water': { floor: -1, name: 'The fish steps', asks: 'A landing at the water, under the quay.',
      start: [41, 30], theme: 'basalt' },
    'harbour-quay-gallery': { floor: 1, name: 'The gallery', asks: 'Loft doors, hoists, and the crane\'s great wheel.',
      start: [22, 16], theme: 'manor' },
    'harbour-quay-terraces': { floor: 2, name: 'The rope-walk', asks: 'Rope is made here, from one end to the other.',
      start: [24, 5.5], theme: 'manor' },
    'harbour-quay-lookout': { floor: 3, name: 'The lookout', asks: 'The harbour master counts the sails.',
      start: [42, 6], theme: 'dusk' } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  static record(): Structure {
    const ward = new Ward([48, 42], { laid: { 0: 'setts', 1: 'boards', 2: 'boards' }, from: 1, wood: [1, 2, 3] });
    HarbourLevels.lay(ward); HarbourGoods.lay(ward);
    return ward.record({ id: 'harbour-quay', principle: 'from the ship to the cart, each step of the work in the open',
      land: 'under', theme: 'dusk' });
  }
  static laid(key: string, kind: string): Laid {
    return (this.made ??= new WardFloors(this.record(), this.floors)).laid(key, kind);
  }
}
