// The canvas laid over an arena for its marks, by which the one it is drawn on is sized too, with a point of its own
// for every point of the screen it covers. Where the display is scaled by a part, as at 125 or 150 in a hundred, a box
// of the page covers no whole number of them, and one rounded from its size is drawn over again by the browser a hair
// wider or narrower, and smeared. So the browser is asked how many the canvas has; one that cannot say (Safari) has its
// size rounded.
export class ArenaCanvas {
  readonly canvas = document.createElement('canvas');
  readonly on = this.canvas.getContext('2d')!;
  // The box's size in points of the page, and how many of the canvas's there are to one of those.
  size: [number, number] = [1, 1];
  points = 1;
  private device?: readonly [number, number];
  // So many points of the canvas to one of the page's at the most. At two and a half a view of 1283 by 801 missed 13 to
  // 19 frames in a hundred as it was zoomed, and at three it all but stood (31 December, on a busy machine).
  private static readonly most = 2;
  // sized: told when the box is another size, or the screen another scale.
  constructor(private readonly box: HTMLElement, sized: () => void) {
    box.append(this.canvas);
    const seen = new ResizeObserver(([e]) => {
      const [all] = e?.devicePixelContentBoxSize ?? [];
      this.device = all && [all.inlineSize, all.blockSize];
      this.fit();
      sized();
    });
    try { seen.observe(this.canvas, { box: 'device-pixel-content-box' }); } catch { seen.observe(this.canvas); }
  }
  // Made the size of its box: by what the browser last said, while that is still about the size the box is.
  fit(): void {
    const { box: { clientWidth: wide, clientHeight: tall }, canvas } = this, scale = window.devicePixelRatio || 1;
    const about = [wide * scale, tall * scale] as const, less = Math.min(1, ArenaCanvas.most / scale);
    const told = this.device?.every((n, i) => Math.abs(n - about[i]!) < 2) ? this.device : about;
    const [w, h] = told.map(n => Math.max(1, Math.round(n * less)));
    // Set only where it changes, as that wipes what is drawn.
    if (canvas.width !== w || canvas.height !== h) { [canvas.width, canvas.height] = [w!, h!]; }
    [this.size, this.points] = [[wide, tall], w! / Math.max(1, wide)];
  }
}
