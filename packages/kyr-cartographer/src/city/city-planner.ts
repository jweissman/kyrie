import { Chance } from '../chance';
import type { Point } from '../plan-types';
import type { CastleGiven, CityBook } from './city-book';
import { CityBlocks } from './city-blocks';
import { CityCells } from './city-cells';
import { CityDoors } from './city-doors';
import { CityGreat } from './city-great';
import { CityLand } from './city-land';
import { CityNet } from './city-net';
import { CityQuarters } from './city-quarters';
import { CitySeeds } from './city-seeds';
import { CityStreets } from './city-streets';
import type { City } from './city-types';
import { CityWalls } from './city-walls';
import { CityWorks, type CityWork } from './city-work';
import { Convexes } from './convex';

// A whole city from a key, as plain values: its land and its river, its castle and its close, the great streets, the
// quarters, and then every block, plot and house of them. The same key gives the same city.
export class CityPlanner {
  constructor(private readonly book: CityBook) {}
  plan(key: string, castle: CastleGiven): City {
    const { book, book: { land: { size, river } } } = this, chance = new Chance(key), [wide, tall] = size;
    const still = wide * (0.44 + 0.12 * chance.of('still')), land = new CityLand(chance.about('land'), size, still, river.at);
    const seats = CitySeeds.seats(chance.about('seats'), book, castle, still), bank = river.half + river.quay;
    land.rises.push({ at: Convexes.middle(seats.castle), high: 15, far: 300 }, { at: Convexes.middle(seats.close), high: 5, far: 170 });
    const over = 160, reach = [-over, -tall * river.at - over, wide + over, tall * (1 - river.at) + over] as const;
    const cells = CityCells.of(CitySeeds.of(chance.about('seeds'), seats, bank, reach), reach, bank);
    const work: CityWork = { chance, book, castle, land, seats, cells, net: new CityNet(cells), half: river.half, bank,
      of: cells.map(() => ''), gates: [], main: new Map(), made: { key, size, ground: land.ground(20), water: [], bridges: [],
        ways: [], walls: [], opens: [], quarters: [], buildings: [], grown: [], stood: [] } };
    this.water(work, reach);
    CityStreets.opened(work); CityQuarters.seat(work); CityStreets.laid(work); CityWalls.all(work);
    this.castle(work);
    CityGreat.close(work, 'cathedral');
    CityBlocks.all(work, CityGreat.all(work));
    CityDoors.led(work.made);
    return work.made;
  }
  private water({ land, half, made }: CityWork, [l, , r]: readonly [number, number, number, number]): void {
    const bank = (d: number): [number, number][] => [...land.line([[l, d], [r, d]])].map(([x, y]) => [x, y]);
    made.water.push({ id: 'river', by: { pattern: 'river', from: [] }, kind: 'river',
      outline: CityWorks.round([...bank(-half), ...bank(half).reverse()]) });
  }
  private castle(work: CityWork): void {
    const { castle, seats: { gate, castle: ground }, land, made } = work, [, , , south] = castle.ground;
    const at: Point = [gate[0], gate[1] - south];
    CityGreat.stand(work, { id: 'castle', name: castle.id, quarter: 'castle', plan: castle.plan,
      by: { kind: 'castle', name: castle.name, size: [20, 2], parts: castle.parts } }, { at, turn: 0 });
    made.opens.unshift({ id: 'ward', by: { pattern: 'ward', from: ['castle'] }, kind: 'ward', paved: 'cobble',
      outline: CityWorks.round(land.round(ground)) });
    made.ways.push({ id: 'way ward', by: { pattern: 'great street', from: ['castle'] }, kind: 'street', wide: 12, paved: 'cobble',
      line: CityWorks.round(land.line([at, gate])) },
    { id: 'way about the castle', by: { pattern: 'street', from: ['castle'] }, kind: 'street', wide: 9, paved: 'cobble',
      line: CityWorks.round(land.line([...Convexes.without(ground, 7), Convexes.without(ground, 7)[0]!])) });
  }
}
