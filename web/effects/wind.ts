import type { Point } from './effect-types';

// The one wind of a place (DR-713): which way it goes over the floor, a length of one, and how many squares in a second.
// Smoke, fog, ash, leaves and water are all told this same value, so that none can go another way than the rest.
export interface Blows { way: Point; pace: number }

// How hard it blows at a place and a time, from 0 to 1. Gusts go down the wind as slow waves, a little askew, and no
// two places have the same one at once. It is a function of these alone, here for the page and in the shaders (gusts)
// alike, and never so quick that anything is seen to start.
export class Wind {
  static readonly plain: Blows = { way: [0.94, 0.34], pace: 1.1 };
  static gust({ way: [wx, wy] }: Blows, [x, y]: Point, seconds: number): number {
    const along = x * wx + y * wy, aside = y * wx - x * wy;
    return 0.5 + 0.5 * Math.sin(along * 0.16 - seconds * 0.62 + 1.3 * Math.sin(aside * 0.11 + seconds * 0.13));
  }
  // As the shaders are told it.
  static told({ way: [x, y], pace }: Blows, seconds: number): [number, number, number, number] {
    return [x, y, pace, seconds % 6400];
  }
}

// wind: which way it goes, how fast, and when it is, in seconds.
export const gusts = `uniform highp vec4 wind;
float gust(vec2 p, float t) {
  float along = dot(p, wind.xy), aside = p.y * wind.x - p.x * wind.y;
  return 0.5 + 0.5 * sin(along * 0.16 - t * 0.62 + 1.3 * sin(aside * 0.11 + t * 0.13));
}`;
