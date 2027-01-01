type Spot = readonly [number, number];
type Draws = (on: CanvasRenderingContext2D, put: Spot, unit: number) => void;
// A drawing of somebody (who), by its pose's key, in so much room about their feet, in squares.
interface Drawn { who: string; key: string; tall: number; wide: number; draws: Draws }
interface Made { picture: ImageBitmap; aside: number; up: number }

// The flat drawings of foes, for the hall with its lights off, each made once for a pose and a size and then laid as a
// picture (OR-14330): dozens that go about, drawn by hand in every frame, kept a key waiting for three frames. Few are
// made in one frame, and whoever has to wait for theirs is seen as they were a moment ago.
export class HallKept {
  // How many are kept, past which whichever was wanted longest ago is let go; and how many are made in one frame, by
  // how many milliseconds it is known that another has begun.
  private static readonly most = 900;
  private static readonly each = { frame: 3, apart: 7 } as const;
  private readonly all = new Map<string, Made>();
  // What each was last drawn as.
  private readonly last = new Map<string, string>();
  private began = 0;
  private made = 0;
  lays(one: Drawn): Draws { return this.laid.bind(this, one); }
  private laid(one: Drawn, on: CanvasRenderingContext2D, [x, y]: Spot, unit: number): void {
    const { picture, aside, up } = this.of(one, unit);
    on.drawImage(picture, Math.round(x) - aside, Math.round(y) - up);
  }
  private of(one: Drawn, unit: number): Made {
    const name = `${one.key}@${unit}`, was = this.last.get(one.who);
    const old = was?.endsWith(`@${unit}`) && this.all.get(was);
    const had = this.all.get(name) ?? (old && this.full() ? old : undefined);
    if (had === old && old) { return old; }
    const now = had ?? HallKept.drawn(one, unit);
    // The last that was wanted stands last, and so the first is the one to go.
    this.all.delete(name);
    this.all.set(name, now);
    this.last.set(one.who, name);
    if (this.all.size > HallKept.most) { this.goes(this.all.keys().next().value!); }
    if (this.last.size > HallKept.most) { this.last.clear(); }
    return now;
  }
  private goes(name: string): void {
    this.all.get(name)?.picture.close();
    this.all.delete(name);
  }
  // Whether as many have been made in this frame as may be; if not, one more is.
  private full(): boolean {
    const { frame, apart } = HallKept.each, now = performance.now();
    if (now - this.began > apart) { [this.began, this.made] = [now, 0]; }
    return ++this.made > frame;
  }
  // Left as a picture that never changes, which the card is sent once: a canvas is looked at again each time it is
  // laid.
  private static drawn(one: Drawn, unit: number): Made {
    const [aside, up] = [Math.ceil(one.wide * unit), Math.ceil(one.tall * unit)];
    const canvas = new OffscreenCanvas(aside * 2, up + Math.ceil(0.9 * unit));
    const on = canvas.getContext('2d', { willReadFrequently: true })! as unknown as CanvasRenderingContext2D;
    one.draws(on, [aside, up], unit);
    return { picture: canvas.transferToImageBitmap(), aside, up };
  }
}
