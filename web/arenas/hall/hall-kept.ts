type Spot = readonly [number, number];
type Draws = (on: CanvasRenderingContext2D, put: Spot, unit: number) => void;
// A drawing by its pose's key, in so much room about its feet, in squares.
interface Drawn { key: string; tall: number; wide: number; draws: Draws }

// The flat drawings of foes, for the hall with its lights off, each made once for a pose and a size and then laid as a
// picture (OR-14330): dozens that go about, drawn by hand in every frame, kept a key waiting for three frames.
export class HallKept {
  // How many are kept: past that all are forgotten, and made again as they are wanted.
  private static readonly most = 400;
  private readonly all = new Map<string, HTMLCanvasElement>();
  lays(one: Drawn): Draws { return this.laid.bind(this, one); }
  private laid(one: Drawn, on: CanvasRenderingContext2D, [x, y]: Spot, unit: number): void {
    const [aside, up] = [Math.ceil(one.wide * unit), Math.ceil(one.tall * unit)], name = `${one.key}@${unit}`;
    let kept = this.all.get(name);
    if (!kept) {
      if (this.all.size >= HallKept.most) { this.all.clear(); }
      kept = Object.assign(document.createElement('canvas'), { width: aside * 2, height: up + Math.ceil(0.9 * unit) });
      one.draws(kept.getContext('2d')!, [aside, up], unit);
      this.all.set(name, kept);
    }
    on.drawImage(kept, Math.round(x) - aside, Math.round(y) - up);
  }
}
