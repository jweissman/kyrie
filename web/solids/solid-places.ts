import { QuayJars } from './quay-jars';
import { quay } from './quay-measures';
import { QuayStones } from './quay-stones';
import { QuayTimbers } from './quay-timbers';
import type { SolidPlace } from './solid-types';
import { Solids } from './solids';

// The places that are made of solids, by the name that an arena tells of its own.
export class SolidPlaces {
  private static readonly made = new Map<string, SolidPlace>();
  static readonly names: readonly string[] = ['quay-bay'];
  static of(name: string): SolidPlace | undefined {
    const had = this.made.get(name) ?? (name === 'quay-bay' ? this.bay() : undefined);
    if (had) { this.made.set(name, had); }
    return had;
  }
  private static bay(): SolidPlace {
    const of = new Solids();
    new QuayStones(of).put(); new QuayTimbers(of).put(); new QuayJars(of).put();
    const { floats, faces, bodies } = of;
    return { solids: { floats, ...faces, bodies }, lamp: quay.lamp, bright: 7.5, water: quay.water, edge: quay.edge,
      lo: [-2, 0, -3], hi: [16, 12, 7] };
  }
}
