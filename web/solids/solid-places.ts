import { CourtFloor } from './court-floor';
import { court } from './court-measures';
import { CourtStair } from './court-stair';
import { CourtWalls } from './court-walls';
import { ForestDays } from './forest-days';
import { ForestLands } from './forest-lands';
import { ForestLie } from './forest-lie';
import { ForestThings } from './forest-things';
import { ForestTrees } from './forest-trees';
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
import type { SolidPlace, SolidStuff } from './solid-types';
import { Ways } from './solid-ways';
import { Solids } from './solids';
import { WendingGround } from './wending-ground';
import { WendingGrown } from './wending-grown';
import { WendingThings } from './wending-things';
import { ForestPlan } from '../../src/topology/road/forest-plan';
import { WendingPlan } from '../../src/topology/village/wending-plan';

// The places that are made of solids, by the name that an arena tells of its own.
export class SolidPlaces {
  private static readonly made = new Map<string, SolidPlace>();
  static readonly names: readonly string[] = ['quay-bay', 'palace-court', 'kings-court', 'grove-corner',
    'wending-cross',
    'forest-road'];
  // Those that the site's build lays, once, and their page has from a file (SolidFile).
  static readonly filed: readonly string[] = ['forest-road', 'grove-corner'];
  // By what one is lit, which is known before it is made, for the card to begin on its programs.
  static light(name: string): 'lamp' | 'sun' | 'days' {
    return name === 'palace-court' ? 'lamp' : name === 'forest-road' ? 'days' : 'sun';
  }
  // What each of these is made of, with whatever is loose there, known as soon: for a fight that opens in one of them.
  static readonly few: Readonly<Partial<Record<string, readonly SolidStuff[]>>> = {
    'grove-corner': ['rock', 'paving', 'wood', 'bark', 'grass', 'leaf', 'pool', 'clay'],
    'kings-court': ['dirt', 'grass', 'paving', 'wall', 'pool', 'gold', 'fall', 'leaf', 'wood', 'iron', 'pane', 'slate', 'flame',
      'clay'] };
  // And whether anything in it has leaves (Airy).
  static leafy(name: string): boolean { return name === 'grove-corner' || name === 'wending-cross'; }
  static of(name: string): SolidPlace | undefined {
    const had = this.made.get(name) ?? this.laid(name);
    if (had) { this.made.set(name, had); }
    return had;
  }
  private static laid(name: string): SolidPlace | undefined {
    return name === 'quay-bay' ? this.bay() : name === 'palace-court' ? this.court()
      : name === 'kings-court' ? this.grand() : name === 'grove-corner' ? this.corner() : name === 'wending-cross'
        ? this.village()
      : name === 'forest-road' ? this.forest() : undefined;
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
      water: -9, edge: Infinity, foot: -50, lo: [-6, -8, -1], hi: [42, 31, 22], day: true, misty: true, each: 0.5 };
  }
  // With the sun low in the west, which comes down through the crown along the rock.
  private static corner(): SolidPlace {
    const of = new Solids(), leaves = new Leafage(), lamp = Ways.unit([-0.72, 0.04, 0.58]);
    new GroveRock(of).put(); new GroveTree(of, leaves).put(); new GroveGround(of).put(); new GroveGrown(leaves).put();
    new GroveEdges(of, leaves).put(); new GroveWater(of).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp, bright: 5, water: -9, edge: Infinity, foot: -50,
      lo: [-10, -3, -1.2], hi: [32, 33, 17], day: true, each: 0.5, crown: [9, 25, 20, 1],
      falls: [grove.fall, 0.9, 15.4, 3.4],
      pools: GroveWater.pools, course: GroveWater.way, sounds: GroveWater.stones,
      airy: { leaves: leaves.cards, sheets: GroveGrown.sheets(lamp) } };
  }
  // Late in the afternoon, with the sun in the south-west, on the fronts of the chapel and the inn.
  private static village(): SolidPlace {
    const of = new Solids(), leaves = new Leafage(), { past } = WendingGround, [wide, tall] = WendingPlan.size;
    new WendingGround(of).put(); new WendingThings(of).put(); new WendingGrown(of, leaves).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp: Ways.unit([-0.66, 0.5, 0.6]), bright: 1.75, water: -9,
      edge: Infinity,
      foot: -50, lo: [-past, -past, -3], hi: [wide + past, tall + past, 14], day: true, each: 1,
      rooms: WendingThings.rooms(), round: WendingThings.round,
      airy: { leaves: leaves.cards, sheets: new Float32Array() } };
  }
  // From morning in the fields to dusk on the heath (DR-757).
  private static forest(): SolidPlace {
    const of = new Solids(), [wide, tall] = ForestPlan.size, { past } = ForestLie, days = ForestDays.all;
    new ForestLands(of).put(); new ForestThings(of).put(); new ForestTrees(of).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp: Ways.unit(days[0]!.lamp), bright: days[0]!.bright,
      water: -9,
      edge: Infinity, foot: -50, lo: [-past, -past, -4.5], hi: [wide + past, tall + past - 1, 31.5], day: true,
        each: 1.5, days,
      falls: [-99, 0.9, 15, 3] };
  }
  private static bay(): SolidPlace {
    const of = new Solids();
    new QuayStones(of).put(); new QuayTimbers(of).put(); new QuayJars(of).put(); new QuaySalt(of).put();
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp: Ways.unit([-0.55, 0.62, 0.56]), bright: 1.75,
      water: quay.water, day: true, misty: true, each: 0.5,
      edge: quay.edge, foot: quay.wall, lo: [-15, 0, -3], hi: [25, 12, 7] };
  }
}
