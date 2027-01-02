import { ForestPlan } from '../../src/topology/road/forest-plan';
import type { Day } from './solid-types';

// The light of each of the five countries of the forest road (DR-757): early in the fields, with the sun before one's
// face; before noon in the beeches; noon over the ravine; late among the pines; and dusk on the heath, with the sun
// behind, on whatever one is coming to.
export class ForestDays {
  private static readonly lights: readonly Omit<Day, 'to'>[] = [
    { lamp: [0.82, 0.42, 0.44], bright: 1.45, ink: [1, 0.78, 0.5], sky: [0.5, 0.6, 0.86], crown: 0.05 },
    { lamp: [0.5, 0.5, 0.78], bright: 1.5, ink: [1, 0.9, 0.68], sky: [0.5, 0.64, 0.84], crown: 0.85 },
    { lamp: [0.06, 0.55, 0.95], bright: 1.6, ink: [1, 0.95, 0.84], sky: [0.5, 0.66, 0.95], crown: 0.45 },
    { lamp: [-0.62, 0.5, 0.56], bright: 1.5, ink: [1, 0.76, 0.46], sky: [0.5, 0.6, 0.92], crown: 0.6 },
    { lamp: [-0.86, 0.36, 0.25], bright: 1.5, ink: [1, 0.5, 0.24], sky: [0.5, 0.45, 0.78], crown: 0 }];
  static get all(): readonly Day[] {
    return ForestPlan.countries.map(({ to }, i) => ({ to, ...this.lights[i]! }));
  }
}
