import type { Point } from '../../plan-types';
import type { Hue } from './glass';

// What one tall window tells, down the whole height of it. Light goes out in rings of glass from one place, over a
// ground that lies in courses; and before both is what it is of, each cut laid over those before it.
export type StoryCut = readonly [hues: string, more: number, ...at: number[]];
export interface Story {
  // Where the light comes from, and the colours of the rings about it, from the nearest outward.
  light: Point; rings: readonly (readonly Hue[])[];
  // How high its ground is, how its courses lie, and their colours; and what of the light lies down the middle of it.
  ground: number; lies: 'waves' | 'furrows' | 'courses'; of: readonly Hue[]; path?: readonly Hue[];
  // Long streaks across the sky: how high, and their colours.
  clouds?: readonly number[]; cloud?: readonly Hue[];
  // The cuts: their colours, how light they are, and their corners.
  cuts: readonly StoryCut[];
  // A moon, so far across where the light is.
  moon?: number;
}
export type StoryName = 'ship' | 'ferry' | 'sower' | 'bell' | 'bees' | 'stag' | 'cup' | 'crown';

// The seven that people here would have put there. Nobody in them has a face.
export class Stories {
  static readonly all: Record<StoryName, Story> = {
    // A red sail under the moon.
    ship: { light: [-0.02, 2.24], moon: 0.235, rings: [['azure', 'cobalt', 'azure'], ['cobalt', 'cobalt', 'deep'], ['deep', 'cobalt', 'deep', 'night']],
      ground: 0.93, lies: 'waves', of: ['sea', 'deep', 'cobalt'], path: ['sky', 'horn', 'sky'], clouds: [1.72, 1.27],
      cloud: ['ruby', 'ruby', 'garnet', 'murrey'],
      cuts: [['ruby', 1.25, -0.1, 0.66, 0.1, 0.66, 0.07, 0.95, -0.05, 1, -0.1, 0.8],
        ['ruby', 1.1, 0.1, 0.66, 0.24, 0.66, 0.15, 0.93, 0.07, 0.95], ['ruby garnet', 1.3, -0.05, 1, 0.07, 0.95, 0.15, 0.93, 0.05, 1.3, -0.02, 1.3],
        ['amber', 0.8, -0.2, 0.64, 0.05, 0.64, 0.05, 0.54, -0.13, 0.54], ['amber', 0.6, 0.05, 0.64, 0.31, 0.64, 0.2, 0.54, 0.05, 0.54]] },
    // The ferryman holds his lamp up over the dark water.
    ferry: { light: [0.2, 2.12], rings: [['gold', 'horn', 'amber'], ['amber', 'murrey', 'cobalt'], ['cobalt', 'deep', 'cobalt'],
      ['deep', 'cobalt', 'night', 'deep'], ['night', 'deep', 'deep']], ground: 0.72, lies: 'waves', of: ['deep', 'night', 'sea'],
      path: ['gold', 'amber', 'horn'], cuts: [['horn', 0.5, 0.185, 0.5, 0.215, 0.5, 0.215, 2.02, 0.185, 2.02],
        ['garnet', 1.3, -0.3, 0.72, -0.1, 0.72, -0.1, 1.15, -0.25, 1.2], ['garnet murrey', 1.5, -0.1, 0.72, 0.1, 0.72, 0.03, 1.15, -0.1, 1.15],
        ['garnet', 1.7, -0.25, 1.2, -0.1, 1.15, 0.03, 1.15, 0, 1.5, -0.2, 1.5], ['ruby', 0.9, -0.05, 1.42, 0.2, 1.52, 0.2, 1.42, -0.02, 1.27],
        ['murrey', 1.6, -0.2, 1.5, 0, 1.5, 0.03, 1.66, -0.07, 1.82, -0.2, 1.72], ['horn', 0.5, -0.04, 1.54, 0.03, 1.57, 0.03, 1.68, -0.04, 1.7],
        ['amber', 0.5, -0.4, 0.8, -0.3, 0.68, 0, 0.66, 0, 0.5, -0.24, 0.5], ['amber', 0.38, 0, 0.66, 0.28, 0.68, 0.4, 0.82, 0.24, 0.5, 0, 0.5],
        ['white', 1, 0.2, 2, 0.28, 2.1, 0.2, 2.25, 0.12, 2.1]] },
    // A man goes over the furrows with his arm flung out, and the seed goes before him.
    sower: { light: [0.12, 2.42], rings: [['horn', 'gold'], ['gold', 'amber', 'gold'], ['sky', 'azure'], ['azure', 'cobalt', 'cobalt'],
      ['cobalt', 'deep', 'cobalt']], ground: 0.78, lies: 'furrows', of: ['garnet', 'murrey', 'amber', 'garnet'],
      cuts: [['deep', 1, -0.24, 0.5, -0.14, 0.5, -0.06, 1, -0.16, 1.02], ['deep', 1.3, -0.06, 1, -0.16, 1.02, -0.06, 1.1, 0.03, 1.02, 0.1, 0.56, 0.01, 0.54],
        ['white horn', 0.55, -0.2, 1, -0.02, 1, -0.04, 1.32, -0.22, 1.34], ['horn', 0.5, -0.02, 1, 0.08, 1, 0.03, 1.5, -0.04, 1.32],
        ['horn white', 0.66, -0.22, 1.34, -0.04, 1.32, 0.03, 1.5, -0.04, 1.62, -0.18, 1.6], ['horn', 0.6, 0, 1.56, 0.03, 1.46, 0.26, 1.58, 0.25, 1.65],
        ['amber', 1, -0.15, 1.62, -0.05, 1.62, -0.02, 1.76, -0.1, 1.83, -0.17, 1.75], ['ruby', 1, -0.22, 1.74, 0.02, 1.76, -0.04, 1.86, -0.16, 1.87],
        ['ruby', 0.9, -0.28, 1.08, -0.1, 1.05, -0.1, 1.22, -0.26, 1.26], ...this.seeds()] },
    // A king kneels under a hanging lamp, and has put his crown down before him.
    crown: { light: [0, 2.3], rings: [['white', 'horn', 'gold'], ['gold', 'amber', 'gold'], ['ruby', 'garnet', 'ruby'],
      ['cobalt', 'azure', 'cobalt'], ['cobalt', 'deep', 'cobalt'], ['deep', 'cobalt', 'deep', 'night']], ground: 0.5, lies: 'courses',
      of: ['murrey', 'garnet', 'deep', 'murrey'], cuts: [['horn', 0.5, -0.012, 2.5, 0.012, 2.5, 0.012, 3.1, -0.012, 3.1],
        ['amber', 1, -0.13, 2.18, 0.13, 2.18, 0.07, 2.02, -0.07, 2.02], ['white', 1.3, -0.06, 2.18, 0.06, 2.18, 0, 2.44],
        ['garnet', 1.2, -0.46, 0.46, -0.3, 0.46, -0.24, 1.04, -0.34, 0.8], ['ruby', 1.25, -0.3, 0.46, -0.1, 0.46, -0.06, 1, -0.24, 1.04],
        ['ruby', 1, -0.1, 0.46, 0.04, 0.46, 0.05, 0.84, -0.06, 1], ['murrey', 1.6, 0.04, 0.46, 0.2, 0.46, 0.18, 0.66, 0.05, 0.78],
        ['ruby garnet', 1.3, -0.24, 1.04, -0.06, 1, -0.02, 1.32, -0.16, 1.4, -0.24, 1.3], ['horn', 0.7, -0.05, 1.18, 0, 1.06, 0.2, 1.3, 0.2, 1.46, 0.14, 1.44],
        ['horn', 0.6, -0.14, 1.4, -0.03, 1.34, 0.03, 1.46, -0.01, 1.58, -0.12, 1.58], ['garnet', 1.5, -0.2, 1.36, -0.14, 1.4, -0.12, 1.58, -0.01, 1.58, -0.07, 1.68, -0.2, 1.62],
        ['white horn', 0.5, 0.2, 0.36, 0.48, 0.36, 0.48, 0.68, 0.2, 0.68], ['gold', 1, 0.22, 0.68, 0.46, 0.68, 0.48, 0.96, 0.4, 0.82, 0.34, 1, 0.28, 0.82, 0.2, 0.96]] },
    // A great bell, its rope let down over the roofs of a town.
    bell: { light: [0, 2.1], rings: [['gold', 'amber'], ['sky', 'azure', 'azure'], ['ruby', 'garnet'], ['azure', 'cobalt', 'cobalt'],
      ['cobalt', 'deep', 'cobalt'], ['deep', 'cobalt', 'deep', 'murrey']], ground: 0.42, lies: 'courses', of: ['garnet', 'murrey', 'deep'],
      cuts: [['horn', 0.5, -0.014, 0.4, 0.014, 0.4, 0.014, 1.84, -0.014, 1.84], ['amber', 0.9, -0.06, 1.72, 0.06, 1.72, 0.05, 1.86, -0.05, 1.86],
        ['gold', 0.75, -0.3, 1.86, -0.08, 1.86, -0.07, 2.2, -0.19, 2.16], ['gold horn', 1, -0.08, 1.86, 0.1, 1.86, 0.08, 2.2, -0.07, 2.2],
        ['amber gold', 0.8, 0.1, 1.86, 0.3, 1.86, 0.19, 2.16, 0.08, 2.2], ['gold', 0.9, -0.19, 2.16, 0, 2.2, 0, 2.44, -0.12, 2.38],
        ['amber', 1, 0.19, 2.16, 0, 2.2, 0, 2.44, 0.12, 2.38], ['garnet', 1.2, -0.05, 2.42, 0.05, 2.42, 0.05, 2.54, -0.05, 2.54],
        ['ruby', 1, -0.42, 0.6, -0.14, 0.6, -0.28, 0.86], ['horn', 0.28, -0.38, 0.38, -0.18, 0.38, -0.18, 0.6, -0.38, 0.6],
        ['ruby garnet', 1.1, 0.1, 0.66, 0.42, 0.66, 0.26, 0.98], ['horn', 0.24, 0.14, 0.38, 0.38, 0.38, 0.38, 0.66, 0.14, 0.66],
        ['ruby', 0.8, -0.16, 0.5, 0.12, 0.5, -0.02, 0.74], ['horn', 0.34, -0.12, 0.3, 0.08, 0.3, 0.08, 0.5, -0.12, 0.5]] },
    // The hive under the flowering bough, and the bees gone up to it.
    bees: { light: [0, 2.3], rings: [['white', 'horn', 'white'], ['leaf', 'green', 'leaf', 'white'], ['green', 'leaf', 'azure'],
      ['azure', 'cobalt', 'azure'], ['cobalt', 'cobalt', 'deep']], ground: 0.5, lies: 'courses', of: ['green', 'leaf', 'green', 'deep'],
      cuts: [['gold', 0.7, -0.27, 0.34, 0.27, 0.34, 0.28, 0.5, -0.28, 0.5], ['amber', 1.1, -0.28, 0.5, 0.28, 0.5, 0.26, 0.65, -0.26, 0.65],
        ['gold', 0.9, -0.26, 0.65, 0.26, 0.65, 0.2, 0.79, -0.2, 0.79], ['gold horn', 1, -0.2, 0.79, 0.2, 0.79, 0.09, 0.93, -0.09, 0.93],
        ['night', 0.6, -0.06, 0.34, 0.06, 0.34, 0.05, 0.46, -0.05, 0.46], ...this.flown()] },
    // The white stag stands in the ford, and his horns go up to the head of the window.
    stag: { light: [0.14, 2.1], rings: [['horn', 'sky'], ['sky', 'azure', 'sky'], ['azure', 'cobalt', 'leaf'], ['cobalt', 'green', 'cobalt'],
      ['green', 'deep', 'cobalt', 'green']], ground: 0.66, lies: 'waves', of: ['sea', 'cobalt', 'deep', 'azure'],
      cuts: [['horn', 0.42, -0.26, 0.5, -0.2, 0.5, -0.17, 0.95, -0.27, 0.95], ['horn', 0.36, -0.14, 0.5, -0.09, 0.5, -0.09, 0.95, -0.17, 0.95],
        ['horn', 0.42, 0.02, 0.5, 0.07, 0.5, 0.09, 0.95, 0, 0.95], ['horn', 0.36, 0.13, 0.55, 0.18, 0.55, 0.16, 0.95, 0.09, 0.95],
        ['white', 0.7, -0.3, 0.92, -0.08, 0.9, -0.08, 1.2, -0.3, 1.18], ['white horn', 0.85, -0.08, 0.9, 0.18, 0.92, 0.2, 1.22, -0.08, 1.2],
        ['white', 0.9, 0.02, 1.2, 0.2, 1.1, 0.22, 1.5, 0.11, 1.52], ['white horn', 0.8, 0.11, 1.5, 0.22, 1.48, 0.38, 1.44, 0.36, 1.53, 0.2, 1.62, 0.1, 1.6],
        ...this.horns()] },
    // The king, standing, puts his cup into the hands of one who kneels.
    cup: { light: [0.13, 1.42], rings: [['horn', 'gold'], ['gold', 'amber'], ['azure', 'cobalt'], ['cobalt', 'deep', 'cobalt'],
      ['cobalt', 'deep', 'murrey'], ['deep', 'cobalt', 'night']], ground: 0.46, lies: 'courses', of: ['garnet', 'horn', 'garnet', 'murrey'],
      cuts: [['ruby', 1, -0.36, 0.46, -0.16, 0.46, -0.14, 1.1, -0.3, 1.1], ['ruby garnet', 1.25, -0.16, 0.46, 0.02, 0.46, -0.03, 1.1, -0.14, 1.1],
        ['ruby', 1.35, -0.3, 1.1, -0.03, 1.1, -0.04, 1.62, -0.28, 1.66], ['horn', 0.5, -0.19, 0.46, -0.13, 0.46, -0.13, 1.64, -0.19, 1.64],
        ['garnet ruby', 1.5, -0.08, 1.6, -0.06, 1.42, 0.12, 1.4, 0.12, 1.5], ['horn', 0.6, -0.23, 1.66, -0.08, 1.64, -0.07, 1.86, -0.15, 1.9, -0.23, 1.86],
        ['gold', 1.2, -0.27, 1.84, -0.04, 1.84, 0, 2.06, -0.09, 1.94, -0.155, 2.1, -0.22, 1.94, -0.31, 2.06],
        ['leaf green', 1, 0.1, 0.46, 0.4, 0.46, 0.38, 0.8, 0.14, 0.84], ['leaf', 1.1, 0.14, 0.84, 0.38, 0.8, 0.36, 1.06, 0.2, 1.08],
        ['horn', 0.5, 0.2, 1.08, 0.34, 1.06, 0.34, 1.22, 0.26, 1.28, 0.2, 1.22], ['leaf', 0.9, 0.16, 1, 0.24, 1.02, 0.17, 1.3, 0.11, 1.26],
        ['white gold', 1.3, 0.05, 1.56, 0.21, 1.56, 0.16, 1.4, 0.1, 1.4], ['gold', 1, 0.1, 1.28, 0.16, 1.28, 0.15, 1.4, 0.11, 1.4]] },
  };
  private static seeds(): StoryCut[] {
    const at: readonly Point[] = [[0.3, 1.5], [0.33, 1.36], [0.24, 1.38], [0.3, 1.22],
      [0.35, 1.08], [0.22, 1.18], [0.27, 1.02], [0.18, 0.94]];
    return at.map(([x, y]) => ['gold', 1.2, x - 0.03, y, x, y - 0.045, x + 0.03, y, x, y + 0.045]);
  }
  private static flown(): StoryCut[] {
    const at: readonly Point[] = [[-0.17, 1.14], [0.14, 1.3], [-0.06, 1.5], [0.24, 1.62], [-0.24, 1.74], [0.05, 1.84]];
    return at.flatMap(([x, y], i): StoryCut[] => [['white', 0.7, x, y + 0.01, x - 0.1, y + 0.1, x + 0.02, y + 0.12],
      ['white', 0.5, x, y + 0.01, x + 0.1, y + 0.12, x + 0.02, y + 0.12],
      [i % 2 ? 'gold' : 'amber', 1.3, x - 0.085, y, x, y - 0.05, x + 0.085, y, x, y + 0.05]]);
  }
  private static horns(): StoryCut[] {
    const at = [[0.14, 1.58, -0.04, 1.84], [-0.04, 1.84, -0.1, 2.3], [-0.02, 1.86, -0.24, 2.04],
      [-0.07, 2.08, -0.26, 2.3], [0.17, 1.58, 0.26, 1.86], [0.26, 1.86, 0.2, 2.36], [0.26, 1.88, 0.38, 2.08],
      [0.22, 2.12, 0.33, 2.34]] as const;
    return at.map(([a, b, c, d]) => {
      const l = Math.hypot(c - a, d - b), u = (d - b) / l * 0.026, v = (a - c) / l * 0.026;
      return ['horn gold', 0.9, a - u, b - v, a + u, b + v, c + u, d + v, c - u, d - v];
    });
  }
}
