import { HallPoses } from './hall-poses';
import type { Rat } from './hall-rats';

type Draws = (this: void, rat: Rat, on: CanvasRenderingContext2D, put: readonly [number, number], unit: number) => void;
// Which of the few drawings by hand that there are of a foe is nearest to it now: looked for once somebody asks, as
// nobody does of one that has a body in the round (OR-14393).
export class HallPosed {
  private near?: ReturnType<typeof HallPoses.nearest>;
  constructor(private readonly rat: Rat, private readonly by: Draws) {}
  private get nearest(): ReturnType<typeof HallPoses.nearest> { return this.near ??= HallPoses.nearest(this.rat); }
  get key(): string { return this.nearest.key; }
  draw(on: CanvasRenderingContext2D, put: readonly [number, number], unit: number): void {
    this.by(this.nearest.rat, on, put, unit);
  }
}
