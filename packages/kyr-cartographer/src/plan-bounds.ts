import type { Box, FloorPlan } from './plan-types';

// The least box about all that is open of a plan, in squares.
export class PlanBounds {
  static of({ width, floor, leaving, shapes }: FloorPlan): Box {
    let [left, top, right, foot] = [Infinity, Infinity, -Infinity, -Infinity];
    const open = floor.flatMap((lying, s): Box[] => lying ? [[s % width, Math.floor(s / width), 1, 1]] : []);
    for (const [x, y, w, h] of [...open, ...leaving.map(l => l.at)]) {
      left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x + w); foot = Math.max(foot, y + h);
    }
    // Raised ground is drawn as far up the page as it is lifted.
    for (const { outline, lift } of shapes?.tiers ?? []) {
      for (const [x, y] of outline) {
        left = Math.min(left, Math.floor(x)); top = Math.min(top, Math.floor(y - lift));
        right = Math.max(right, Math.ceil(x)); foot = Math.max(foot, Math.ceil(y - lift));
      }
    }
    return right < left ? [0, 0, 1, 1] : [left, top, right - left, foot - top];
  }
}
