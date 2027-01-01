import { CourtFloor } from './court-floor';
import { court } from './court-measures';
import { CourtStair } from './court-stair';
import { CourtWalls } from './court-walls';
import { GrandFountain } from './grand-fountain';
import { GrandGardens } from './grand-gardens';
import { GrandGround } from './grand-ground';
import { GrandHouse } from './grand-house';
import { QuayJars } from './quay-jars';
import { quay } from './quay-measures';
import { QuaySalt } from './quay-salt';
import { QuayStones } from './quay-stones';
import { QuayTimbers } from './quay-timbers';
import type { SolidPlace } from './solid-types';
import { Ways } from './solid-ways';
import { Solids } from './solids';

// The places that are made of solids, by the name that an arena tells of its own.
export class SolidPlaces {
  private static readonly made = new Map<string, SolidPlace>();
  static readonly names: readonly string[] = ['quay-bay', 'palace-court', 'kings-court'];
  static of(name: string): SolidPlace | undefined {
    const had = this.made.get(name) ?? this.laid(name);
    if (had) { this.made.set(name, had); }
    return had;
  }
  private static laid(name: string): SolidPlace | undefined {
    return name === 'quay-bay' ? this.bay() : name === 'palace-court' ? this.court()
      : name === 'kings-court' ? this.grand() : undefined;
  }
  // Its water is the basin's alone, which is a solid.
  private static court(): SolidPlace {
    const of = new Solids();
    new CourtWalls(of).put(); new CourtFloor(of).put(); new CourtStair(of).put();
    const { floats, faces, bodies } = of;
    return { solids: { floats, ...faces, bodies }, lamp: court.lamp, bright: 9, water: -9, edge: Infinity,
      foot: court.wall, lo: [-2, -1, -1], hi: [21, 16, 7] };
  }
  // Towards evening, with the sun in the south-west: the front of the house has it, and the court the half of it.
  private static grand(): SolidPlace {
    const of = new Solids();
    new GrandGround(of).put(); new GrandFountain(of).put(); new GrandGardens(of).put(); new GrandHouse(of).put();
    const { floats, faces, bodies } = of;
    return { solids: { floats, ...faces, bodies }, lamp: Ways.unit([-0.62, 0.68, 0.62]), bright: 1.75, water: -9,
      edge: Infinity, foot: -50, lo: [-6, -8, -1], hi: [42, 31, 22], day: true, each: 0.5 };
  }
  private static bay(): SolidPlace {
    const of = new Solids();
    new QuayStones(of).put(); new QuayTimbers(of).put(); new QuayJars(of).put(); new QuaySalt(of).put();
    const { floats, faces, bodies } = of;
    return { solids: { floats, ...faces, bodies }, lamp: quay.lamp, bright: 7.5, water: quay.water, edge: quay.edge,
      foot: quay.wall, lo: [-7, 0, -3], hi: [17, 12, 7] };
  }
}
