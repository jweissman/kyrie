import type { Observation } from './module';
import { Caches } from './caches';
import type { ObservationStands } from './observation-stands';

// A module's lines at a place named, filed by their anchor and place, so that a reading finds those perceived where
// the company stands without asking of each of the country's lines whether it stands there (OR-9101: every line of
// the module had been asked, an act and a frame); those near a thing, asked of the setting each, and those at a
// variable place apart. Kept for the list of lines it was made of, as long as it was (a few lists: a module's, and
// those it is joined into), under the caches' budget.
export class ObservationPlaces {
  private static readonly kept = Caches.make<readonly Observation[], ObservationPlaces>({ name: 'observation places',
    layer: 'kyr', scope: 'process', weigh: ObservationPlaces.weight, most: 4 });
  private static weight(this: void, _all: readonly Observation[], places: ObservationPlaces): number {
    return 64 + places.n * 16;
  }
  private static readonly anchors = ['at', 'within', 'beside'] as const;
  private readonly by = new Map<string, Map<string, number[]>>();
  private readonly near: number[] = [];
  readonly variable: readonly Observation[];
  // Made again where a list made while a module is compiled has had lines added since (Discovery's found).
  private readonly n: number;
  private constructor(private readonly all: readonly Observation[]) {
    this.n = all.length;
    const variable: Observation[] = [];
    all.forEach((o, i) => {
      if (o.place.startsWith('?')) { variable.push(o); return; }
      if (o.anchor === 'near') { this.near.push(i); return; }
      const anchor = o.anchor ?? 'at', places = this.by.get(anchor) ?? new Map<string, number[]>();
      this.by.set(anchor, places);
      const at = places.get(o.place);
      if (at) { at.push(i); } else { places.set(o.place, [i]); }
    });
    this.variable = variable;
  }
  static of(all: readonly Observation[]): ObservationPlaces {
    let kept = this.kept.get(all);
    if (kept?.n !== all.length) { kept = new ObservationPlaces(all); this.kept.set(all, kept); }
    return kept;
  }
  // The lines at a place named that the company stands at by their anchor (and from where it is, where they say), in
  // the module's order: as asking each of the lines would find them.
  standing(stands: ObservationStands, here: string | undefined): Observation[] {
    const found: number[] = [];
    for (const anchor of ObservationPlaces.anchors) {
      const places = this.by.get(anchor);
      if (!places) { continue; }
      for (const place of stands.anchored(anchor)) { found.push(...places.get(place) ?? []); }
    }
    for (const i of this.near) { if (stands.at(this.all[i]!.place, 'near')) { found.push(i); } }
    return found.sort((a, b) => a - b).map(i => this.all[i]!).filter(o => !o.from || o.from === here);
  }
}
