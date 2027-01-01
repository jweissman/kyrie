import { CourtFloor } from './court-floor';
import { court } from './court-measures';
import { CourtStair } from './court-stair';
import { CourtWalls } from './court-walls';
import { QuayJars } from './quay-jars';
import { quay } from './quay-measures';
import { QuaySalt } from './quay-salt';
import { QuayStones } from './quay-stones';
import { QuayTimbers } from './quay-timbers';
import type { SolidPlace } from './solid-types';
import { Solids } from './solids';

// The places that are made of solids, by the name that an arena tells of its own.
export class SolidPlaces {
  private static readonly made = new Map<string, SolidPlace>();
  static readonly names: readonly string[] = ['quay-bay', 'palace-court'];
  static of(name: string): SolidPlace | undefined {
    const had = this.made.get(name) ?? this.laid(name);
    if (had) { this.made.set(name, had); }
    return had;
  }
  private static laid(name: string): SolidPlace | undefined {
    return name === 'quay-bay' ? this.bay() : name === 'palace-court' ? this.court() : undefined;
  }
  // Its water is the basin's alone, which is a solid.
  private static court(): SolidPlace {
    const of = new Solids();
    new CourtWalls(of).put(); new CourtFloor(of).put(); new CourtStair(of).put();
    const { floats, faces, bodies } = of;
    return { solids: { floats, ...faces, bodies }, lamp: court.lamp, bright: 9, water: -9, edge: Infinity, foot: court.wall,
      lo: [-2, -1, -1], hi: [21, 16, 7] };
  }
  private static bay(): SolidPlace {
    const of = new Solids();
    new QuayStones(of).put(); new QuayTimbers(of).put(); new QuayJars(of).put(); new QuaySalt(of).put();
    const { floats, faces, bodies } = of;
    return { solids: { floats, ...faces, bodies }, lamp: quay.lamp, bright: 7.5, water: quay.water, edge: quay.edge,
      foot: quay.wall, lo: [-7, 0, -3], hi: [17, 12, 7] };
  }
}
