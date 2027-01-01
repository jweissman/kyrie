import type { Point, Side } from './plan-types';
import type { StructureMark } from './structure-types';

// The size is the spread of a drawing on an existing floor. No part of it carries weight.
export const traces = {
  inkpaws: [4, 2], unravelling: [3, 2], clippings: [2, 2], moonstudy: [3, 2], petals: [3, 2],
  pinions: [3, 2], silvertrail: [2, 2], hobnails: [4, 2], hopscotch: [2, 4], shavings: [2, 2],
} as const;
export type Trace = keyof typeof traces;

export class Traces {
  static has(lies: string): lies is Trace { return Object.hasOwn(traces, lies); }
  // Turn about the centre, keeping the top left of the resulting box at x, y.
  static at(lies: Trace, x: number, y: number, turns: Side = 0): StructureMark {
    const [w, h] = traces[lies], a = x + (turns % 2 ? h : w), b = y + (turns % 2 ? w : h);
    const corners: Point[] = [[x, y], [a, y], [a, b], [x, b]];
    return { lies, at: [...corners.slice(turns), ...corners.slice(0, turns)] };
  }
}
