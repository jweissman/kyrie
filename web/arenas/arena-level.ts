import type { GroundHeights, Point } from 'kyr-cartographer';
import { ArenaEye, type Seeing } from './arena-eye';
import type { ArenaLens } from './arena-lens';

// The floor that is stood on, as it is seen: the lens itself, but on a stair, where the eye has gone up with whoever is
// on it and that floor is so far under them. It is the same one for as long as the page is.
export class ArenaLevel {
  // How high whoever plays is over it, and the view's size.
  private up = 0;
  private size: readonly [number, number] = [1, 1];
  private seen?: { by: readonly number[]; seeing: Seeing };
  constructor(readonly lens: ArenaLens) {}
  // Where the ground rises and falls there is no one floor: each place of it is seen as high as it is (DR-757).
  private ground?: GroundHeights | undefined;
  at(up: number, size: readonly [number, number], ground?: GroundHeights): void {
    [this.up, this.size, this.ground] = [up, size, ground];
  }
  private lifted(up: number): Seeing { return ArenaEye.storey(this.lens, this.size, up - this.up); }
  // What is laid flat about whoever plays: on ground that rises and falls, as high as they are.
  get flat(): ArenaLens | ArenaLevel { return this.ground ? this.lens : this; }
  private get now(): Seeing {
    const { lens, up, size } = this;
    if (!up || this.ground) { return lens; }
    const by = [lens.scale, lens.going, ...lens.at, up, ...size, Number(lens.resting)];
    if (!this.seen || by.some((n, i) => n !== this.seen!.by[i])) {
      this.seen = { by, seeing: ArenaEye.storey(lens, size, -up) };
    }
    return this.seen.seeing;
  }
  get scale(): number { return this.now.scale; }
  get going(): number { return this.now.going; }
  get ahead(): Seeing['ahead'] { return this.now.ahead; }
  view(at: Point): [number, number] { return this.ground ? this.lifted(this.ground.at(at)).view(at)
    : this.now.view(at); }
  square(at: Point): [number, number] {
    return this.ground ? this.ground.met(up => this.lifted(up).square(at)) as [number, number] : this.now.square(at);
  }
  // Where a place as high as whoever plays is seems to be on that floor: where they stand, on a stair.
  on(at: Point): Point { return this.up && !this.ground ? this.square(this.lens.view(at)) : at; }
  put(n: number): number { return this.lens.put(n); }
}
