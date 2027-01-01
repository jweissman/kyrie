import type { PlaceBook } from 'kyr-cartographer';
import type { Laid } from '../arenas/arena-types';
import { CityWards } from './city-wards';
import { WardFloors, type WardFloor } from './ward-floors';

// The first two wards made by rule (OR-14312, OR-14315): the market on the canal, and the palace's beside it under the
// castle's gate. The palace's street is as high as the market's raised walk, and one goes from the one to the other.
export class CanalAndCastle {
  // The city that they are of, and the first of their cells in it.
  private static readonly of = { city: 'city 180', at: [17, 11], size: [2, 1] } as const;
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'canal-and-castle': { floor: 1,
      own: { thing: 'the sergeant\'s ledger', who: 'Sergeant Hob Peverell' }, name: 'Under the castle gate',
      asks: 'A forecourt with the castle over it, and a market going down to the water.', start: [96, 41] },
    'canal-and-castle-quays': { floor: -1,
      own: { thing: 'an upturned handcart', who: 'the boy with the bucket' }, name: 'The basin', asks: 'A narrow quay about deep water.',
      start: [20, 29] },
    'canal-and-castle-street': { floor: 0,
      own: { thing: 'the pie stall', who: 'the boy with a pie' }, name: 'The low market', asks: 'Stalls, and one bridge over the canal.',
      start: [24, 43] },
    'canal-and-castle-high': { floor: 2,
      own: { thing: 'quartos hung on lines', who: 'Master Gabriel Gadsby' }, name: 'The high street',
      asks: 'One long street, and the market a storey under it.', start: [32, 16] },
    'canal-and-castle-wall': { floor: 3,
      own: { thing: 'an iron basket for a beacon', who: 'Lieutenant Cyprian Marchant' }, name: 'The castle wall', asks: 'A wall between two towers, over the gate.',
      start: [96, 7] } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private readonly floors: WardFloors;
  // book: what a city is made of, which whoever asks for one hands in.
  constructor(book: PlaceBook) {
    const { city, at, size } = CanalAndCastle.of;
    this.floors = new WardFloors(CityWards.city(book, city).record('canal-and-castle', at, size),
      CanalAndCastle.floors);
  }
  laid(key: string, kind: string): Laid { return this.floors.laid(key, kind); }
}
