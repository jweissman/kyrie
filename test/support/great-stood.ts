import { PlanChecks, PlanWalked, StructurePlan, StructureStood, StructureWalked, type StandAsked, type Structure } from 'kyr-cartographer';
import patterns from '../../data/generation/prop-patterns.json';
import { PropBook, type PropTable } from '../../src/topology/prop-book';
import stands from '../../data/generation/stands.json';
import { PlaceFiles } from '../../src/cli/place-file';
import { PlaceCensus } from '../../src/topology/place-census';
import { PlaceTemplates, type PlaceDrawn } from '../../src/topology/place-templates';
import { StoodPlaces, type StandTable } from '../../src/topology/stood-places';

type As = Pick<StandAsked, 'kind' | 'land' | 'principle' | 'theme'>;

// A kind of great place as its patterns draw it, stood up as the building it is, and all that is wrong with it by every
// check there is of a building.
export class GreatStood {
  private static readonly book = new PropBook(patterns as unknown as PropTable);
  // No passage of one goes farther than this, in squares.
  static readonly far = 16;
  static readonly keys = PlaceCensus.keys;
  static drawn(kind: string): readonly PlaceDrawn[] {
    const { tables, templates, making } = PlaceFiles.read('data/generation/great-places.json');
    return PlaceCensus.of(new PlaceTemplates(tables, templates, { ...making, laid: false }), kind).drawn;
  }
  static stood({ graph }: PlaceDrawn, seed: number, as: As): Structure | undefined {
    const roles = StoodPlaces.roles(stands as unknown as StandTable, as.kind);
    return StructureStood.of(StoodPlaces.asked(graph, roles, { ...as, id: `${as.kind}_${seed}`, seed }, this.book));
  }
  static wrong(structure: Structure): string[] {
    const floors = new Set(structure.rooms.map(r => r.floor ?? 0));
    return [...StructureWalked.wrong(structure), ...[...floors].flatMap(floor => {
      const plan = StructurePlan.of(structure, { floor });
      return [...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)];
    })];
  }
  // Every one of them by every key, and what is wrong with each by its number. The land before the gate is no room.
  static all(as: As): { stood: Structure[]; wrong: string[] } {
    const stood: Structure[] = [], wrong: string[] = [];
    for (const [i, drawn] of this.drawn(as.kind).entries()) {
      const one = this.stood(drawn, i + 1, as);
      if (!one) { wrong.push(`${i} does not stand`); continue; }
      stood.push(one);
      wrong.push(...this.wrong(one).map(w => `${i}: ${w}`));
      if (one.rooms.length !== drawn.graph.places.length - 1) { wrong.push(`${i} has not all its rooms`); }
      if (this.passage(one) > this.far) { wrong.push(`${i} has a passage that goes far`); }
    }
    return { stood, wrong };
  }
  // How long the longest of its passages is, in squares.
  private static passage({ ways }: Structure): number {
    return ways.filter(w => w.kind === 'passage').reduce((most, { mouth }) => Math.max(most, mouth.reduce((n, line) => {
      const [xs, ys] = [0, 1].map(i => line.map(p => p[i as 0 | 1]).sort((a, b) => a - b));
      return n + Math.max(xs!.at(-1)! - xs![0]!, ys!.at(-1)! - ys![0]!);
    }, 0)), 0);
  }
}
