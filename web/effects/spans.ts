import type { Box, Point } from './effect-types';

// The ends of a row of numbers, and the box about a line, told one by one: an outline may have more corners than one
// call can be given.
export class Spans {
  static least(all: readonly number[]): number { return all.reduce((a, b) => Math.min(a, b), Infinity); }
  static most(all: readonly number[]): number { return all.reduce((a, b) => Math.max(a, b), -Infinity); }
  static box(line: readonly Point[]): Box {
    const [xs, ys] = [line.map(p => p[0]), line.map(p => p[1])];
    return [Spans.least(xs), Spans.least(ys), Spans.most(xs), Spans.most(ys)];
  }
}
