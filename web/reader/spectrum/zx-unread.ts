import { ZxFilter } from './zx-filter';

// A painting the page may not read (OR-2417): opened from its files, with no server, the browser counts every file
// another origin, so a canvas a painting is drawn on taints and its pixels cannot be read back for the Spectrum's
// filter (ZxFilter). The painting had then stood as painted, in a screen of the Spectrum's. Here it is drawn in the
// Spectrum's colours all the same, by what a canvas does without reading a pixel: the painting's colours raised a
// little and halved, the filter's 2×2 ordered dither added over it (each pixel's threshold where it stands), then
// every channel driven to nothing or to its full BRIGHT level (a contrast steep enough that no whole value is left
// between). Each pixel is then one of the Spectrum's eight BRIGHT colours, dithered as the filter dithers. What it
// cannot do unread is the attribute clash (two colours a cell) and the weather drawn on the filtered cells: both need
// the pixels (OR-2860).
export class ZxUnread {
  // What raises the painting's colours before it is halved, as the filter's pre-pass lifts a cast.
  static readonly lift = 'saturate(160%) brightness(50%)';
  // Every channel to 0 or 255: a whole value under half (127) goes under nothing, one over it (128) past full.
  static readonly steep = 'contrast(100000%)';
  // The painting drawn on a canvas that cannot be read (source), drawn again in the Spectrum's colours.
  static draw(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement | undefined {
    const work = ZxUnread.canvas(width, height), out = ZxUnread.canvas(width, height);
    const w = work.getContext('2d'), o = out.getContext('2d'), dither = ZxUnread.dither();
    if (!w || !o || !dither) { return undefined; }
    w.imageSmoothingEnabled = false;
    w.filter = ZxUnread.lift;
    w.drawImage(source, 0, 0, width, height);
    w.filter = 'none';
    // Added, each pixel's half and its threshold's complement: a channel is past half where it was past its threshold.
    w.globalCompositeOperation = 'lighter';
    w.fillStyle = dither;
    w.fillRect(0, 0, width, height);
    o.imageSmoothingEnabled = false;
    o.filter = ZxUnread.steep;
    o.drawImage(work, 0, 0);
    return out;
  }
  // The 2×2 thresholds as a pattern of greys: each (1 - t) of half the range, so that v / 2 + it passes half where v
  // passes t of the whole.
  private static dither(): CanvasPattern | undefined {
    const tile = ZxUnread.canvas(2, 2), ctx = tile.getContext('2d');
    if (!ctx) { return undefined; }
    const data = ctx.createImageData(2, 2);
    ZxFilter.bayer.forEach((t, i) => {
      const g = Math.round((1 - t) * 128);
      data.data.set([g, g, g, 255], i * 4);
    });
    ctx.putImageData(data, 0, 0);
    return ctx.createPattern(tile, 'repeat') ?? undefined;
  }
  private static canvas(width: number, height: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    return c;
  }
}
