// How many points the canvas of an arena has: one of its own for every point of the screen it covers. Where the display
// is scaled by a part, as at 125 or 150 in a hundred, a box of the page covers no whole number of them, and one rounded
// from its size is drawn over again by the browser a hair wider or narrower, and smeared. So the browser is asked how
// many the box has; one that cannot say (Safari) has its size rounded.
export class ArenaCanvas {
  // The box's size in points of the page, how many of the canvas's there are to one of those, and how many it has.
  size: [number, number] = [1, 1];
  points = 1;
  dots: [number, number] = [1, 1];
  private device?: readonly [number, number];
  // So many points of the canvas to one of the page's at the most. At two and a half a view of 1283 by 801 missed 13 to
  // 19 frames in a hundred as it was zoomed, and at three it all but stood (31 December, on a busy machine).
  private static readonly most = 2;
  // sized: told when the box is another size, or the screen another scale.
  constructor(private readonly box: HTMLElement, sized: () => void) {
    const seen = new ResizeObserver(([e]) => {
      const [all] = e?.devicePixelContentBoxSize ?? [];
      this.device = all && [all.inlineSize, all.blockSize];
      this.fit();
      sized();
    });
    try { seen.observe(box, { box: 'device-pixel-content-box' }); } catch { seen.observe(box); }
  }
  // Reckoned for its box: by what the browser last said, while that is still about the size the box is.
  fit(): void {
    const { box: { clientWidth: wide, clientHeight: tall } } = this, scale = window.devicePixelRatio || 1;
    const about = [wide * scale, tall * scale] as const, less = Math.min(1, ArenaCanvas.most / scale);
    const told = this.device?.every((n, i) => Math.abs(n - about[i]!) < 2) ? this.device : about;
    const [w, h] = told.map(n => Math.max(1, Math.round(n * less)));
    [this.size, this.points, this.dots] = [[wide, tall], w! / Math.max(1, wide), [w!, h!]];
  }
  // A canvas given as many. Set only where it changes, as that wipes what is drawn.
  static sized(canvas: HTMLCanvasElement, [wide, tall]: readonly [number, number]): boolean {
    if (canvas.width === wide && canvas.height === tall) { return false; }
    [canvas.width, canvas.height] = [wide, tall];
    return true;
  }
  // What is drawn on one just now goes softly from over whatever takes its place in the box.
  static fades(canvas: HTMLCanvasElement, box: HTMLElement): void {
    const ghost = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
    ghost.getContext('2d')!.drawImage(canvas, 0, 0);
    ghost.className = 'arena-ghost';
    box.append(ghost);
    void ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-in-out' }).finished
      .finally(() => { ghost.remove(); });
  }
}
