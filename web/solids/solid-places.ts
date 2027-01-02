import { CourtFloor } from './court-floor';
import { court } from './court-measures';
import { CourtStair } from './court-stair';
import { CourtWalls } from './court-walls';
import { GrandFountain } from './grand-fountain';
import { GrandGardens } from './grand-gardens';
import { GrandGround } from './grand-ground';
import { GrandHouse } from './grand-house';
import { GroveEdges } from './grove-edges';
import { GroveGround } from './grove-ground';
import { GroveGrown } from './grove-grown';
import { grove } from './grove-measures';
import { GroveRock } from './grove-rock';
import { GroveTree } from './grove-tree';
import { GroveWater } from './grove-water';
import { Leafage } from './leafage';
import { QuayJars } from './quay-jars';
import { quay } from './quay-measures';
import { QuaySalt } from './quay-salt';
import { QuayStones } from './quay-stones';
import { QuayTimbers } from './quay-timbers';
import { AirSheets } from './air-sheets';
import { GardensRough } from './gardens-rough';
import { GardensWaters } from './gardens-waters';
import type { SolidPlace, U } from './solid-types';
import { GardenPlan } from '../../src/topology/city/garden-plan';
import { WardHouses } from './ward-houses';
import { WardRough } from './ward-rough';
import { Ways } from './solid-ways';
import { Solids } from './solids';

// The places that are made of solids, by the name that an arena tells of its own.
export class SolidPlaces {
  private static readonly made = new Map<string, SolidPlace>();
  static readonly names: readonly string[] = ['quay-bay', 'palace-court', 'kings-court', 'grove-corner',
    'kings-gardens', 'great-ward'];
  static of(name: string): SolidPlace | undefined {
    const had = this.made.get(name) ?? this.laid(name);
    if (had) { this.made.set(name, had); }
    return had;
  }
  private static laid(name: string): SolidPlace | undefined {
    return name === 'quay-bay' ? this.bay() : name === 'palace-court' ? this.court()
      : name === 'kings-court' ? this.grand() : name === 'grove-corner' ? this.corner()
        : name === 'kings-gardens' ? this.gardens() : name === 'great-ward' ? this.ward() : undefined;
  }
  // Its water is the basin's alone, which is a solid.
  private static court(): SolidPlace {
    const of = new Solids();
    new CourtWalls(of).put(); new CourtFloor(of).put(); new CourtStair(of).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp: court.lamp, bright: 9, water: -9, edge: Infinity,
      foot: court.wall, lo: [-2, -1, -1], hi: [21, 16, 7] };
  }
  // Towards evening, with the sun in the south-west: the front of the house has it, and the court the half of it.
  private static grand(): SolidPlace {
    const of = new Solids();
    new GrandGround(of).put(); new GrandFountain(of).put(); new GrandGardens(of).put(); new GrandHouse(of).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp: Ways.unit([-0.62, 0.68, 0.62]), bright: 1.75,
      water: -9, edge: Infinity, foot: -50, lo: [-6, -8, -1], hi: [42, 31, 22], day: true, each: 0.5 };
  }
  // With the sun low in the west, which comes down through the crown along the rock.
  private static corner(): SolidPlace {
    const of = this.cornered = new Solids(), leaves = new Leafage(), lamp = Ways.unit([-0.72, 0.04, 0.58]);
    new GroveRock(of).put(); new GroveTree(of, leaves).put(); new GroveGround(of).put(); new GroveGrown(leaves).put();
    new GroveEdges(of, leaves).put(); new GroveWater(of).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp, bright: 5, water: -9, edge: Infinity, foot: -50,
      lo: [-10, -3, -1.2], hi: [32, 33, 17], day: true, each: 0.5, crown: [9, 25, 20, 1],
      falls: [grove.fall, 0.9, 15.4, 3.4],
      pools: GroveWater.pools, course: GroveWater.way, sounds: GroveWater.stones,
      airy: { leaves: leaves.cards, sheets: GroveGrown.sheets(lamp) } };
  }
  // The corner of the grove, where it lies in the whole of the gardens, and all the rest in plain masses.
  private static gardens(): SolidPlace {
    const of = new Solids(), { grove: by } = GardenPlan, corner = this.corner(), { airy, lamp, bright } = corner;
    of.take(this.cornered!, by);
    new GardensRough(of).put(); new GardensWaters(of).put();
    const { floats, faces, bodies, stairs } = of, { moved } = SolidPlaces;
    return { solids: { floats, ...faces, bodies, stairs }, lamp, bright, water: -9, edge: Infinity, foot: -50,
      lo: [-10, -8, -1.2],
      hi: [142, 130, 18.8], day: true, each: 1, crown: [9 + by[0], 25, 20, 1], falls: [grove.fall + by[0], 0.9, 15.4,
        3.4],
      pools: moved(GroveWater.pools, 4, by), course: moved(GroveWater.way, 4, by),
      sounds: GroveWater.stones.map(([x, y, z]) => [x + by[0], y + by[1], z]),
      airy: { leaves: new Float32Array(moved(airy!.leaves, Leafage.wide, by)),
        sheets: new Float32Array(moved(airy!.sheets, AirSheets.wide, by)) } };
  }
  // In the forenoon, so that the fronts that one sees are in the sun.
  private static ward(): SolidPlace {
    const of = new Solids();
    new WardRough(of).put(); new WardHouses(of).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp: Ways.unit([0.55, 0.5, 0.72]), bright: 3.4, water: -9,
      edge: Infinity,
      foot: -50, lo: [-10, -20, -3], hi: [224, 196, 48], day: true, each: 1.5 };
  }
  // Places, each of so many numbers of which the first two are where it is, so far to the east and the south.
  private static moved(this: void, all: ArrayLike<number>, wide: number, [x, y]: U): number[] {
    return Array.from(all, (n, i) => i % wide === 0 ? n + x : i % wide === 1 ? n + y : n);
  }
  private static cornered: Solids | undefined;
  private static bay(): SolidPlace {
    const of = new Solids();
    new QuayStones(of).put(); new QuayTimbers(of).put(); new QuayJars(of).put(); new QuaySalt(of).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp: quay.lamp, bright: 7.5, water: quay.water,
      edge: quay.edge, foot: quay.wall, lo: [-7, 0, -3], hi: [17, 12, 7] };
  }
}
