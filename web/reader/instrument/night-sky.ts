import { SkyRng } from '../creation/sky-rng';
import { SkyTexture } from '../creation/sky-texture';

export interface SkyStar { x: number; y: number; size: number; alpha: number; colour: number }
export interface SkyLayer { depth: number; stars: SkyStar[]; bright: boolean }
// Where the sky is drawn on a surface: its scale from the sky's units, its offset, and the surface's pixel density.
export interface SkyFrame { ox: number; oy: number; scale: number; dpr: number }

// Imbar's night sky, the one catalogue of its stars and how they are projected, for every instrument that shows the sky
// (the owner, 29 November: "the sky should just be the sky. The other instruments may _use_ the sky to give
// verisimilitude to their spheres"; OR-2517). The sign's step draws it behind its constellations (SkyCanvas); an
// orrery or an armillary, each a singular instrument of its own (OR-1350, the wonders), would read the same stars here.
// A tile of sky in its own units (6400 by 1000, repeated sideways without a seam), at four depths, the far ones
// many and faint, the near ones few and bright; thicker along the galaxy's band; each star its size by magnitude and
// its colour from blue-white to orange (SkyTexture). Deterministic: the same sky every time.
export class NightSky {
  static readonly tile = 6400;
  static readonly height = 1000;
  // The size of the view the sky is fitted to, in its units (a page's sky is 1600 by 1000 of it).
  static readonly view: readonly [number, number] = [1600, 1000];
  private static made?: SkyLayer[];
  // The galactic band across the tile: where the stars are thicker, wandering as the tile goes on.
  static band(x: number): number { return 520 + 230 * Math.sin(x / 700) + 120 * Math.sin(x / 260 + 1); }
  // Its four depths: the far field of faint stars thick on the band, then nearer and fewer, the nearest few the bright.
  static layers(): SkyLayer[] {
    if (this.made) { return this.made; }
    const r = new SkyRng(41);
    return this.made = [
      NightSky.layer(r, { depth: .08, count: 22000, size: [.5, 1.2], alpha: [.28, .7], banded: true }),
      NightSky.layer(r, { depth: .22, count: 9000, size: [.6, 1.5], alpha: [.34, .8], banded: true }),
      NightSky.layer(r, { depth: .5, count: 2400, size: [.9, 2.2], alpha: [.4, .9], banded: false }),
      NightSky.layer(r, { depth: .85, count: 140, size: [1.4, 3.6], alpha: [.6, 1], banded: false, bright: true })];
  }
  private static layer(r: SkyRng, o: { depth: number; count: number; size: [number, number]; alpha: [number, number];
    banded: boolean; bright?: boolean }): SkyLayer {
    const stars: SkyStar[] = [];
    while (stars.length < o.count) {
      const x = r.next() * this.tile, y = r.next() * this.height;
      const near = Math.abs(y - this.band(x)) / 230, keep = o.banded ? .1 + .9 * Math.exp(-near * near) : 1;
      if (r.next() > keep) { continue; }
      const u = r.next() ** 3;
      stars.push({ x, y, size: o.size[0] + (o.size[1] - o.size[0]) * u,
        alpha: o.alpha[0] + (o.alpha[1] - o.alpha[0]) * u ** .6, colour: (r.next() * 14) | 0 });
      // Two draws a star once twinkled by, still drawn so that the sky is the one it was.
      r.next(); r.next();
    }
    return { depth: o.depth, stars, bright: !!o.bright };
  }
  static rgb(s: SkyStar): readonly [number, number, number] {
    return SkyTexture.stars[SkyTexture.mix[s.colour % 14]!]!;
  }
  // The sky fitted to a surface of w by h device pixels, covering it.
  static frame(w: number, h: number, dpr: number): SkyFrame {
    const [vw, vh] = NightSky.view, scale = Math.max(w / dpr / vw, h / dpr / vh);
    return { ox: (w / dpr - vw * scale) / 2, oy: (h / dpr - vh * scale) / 2, scale, dpr };
  }
  // How far a layer has slid at a turn (pan, in the sky's units) and a time (t, seconds of its own slow drift): the far
  // the least, so that the depths pass one another as a turn goes on.
  static slide(depth: number, pan: number, t: number): number {
    return pan * (.12 + depth * .88) + t * 2.2 * (.3 + depth);
  }
  // A star where a surface draws it (device pixels, and its size there), or none where it is out of view. reach: how
  // far past the view's sides, in the sky's units, a surface wider than the view draws (SkyCanvas's strips).
  static at(s: SkyStar, slide: number, f: SkyFrame, reach = 200): [number, number, number] | undefined {
    const vx = ((s.x - slide - 200 + reach) % this.tile + this.tile) % this.tile - reach;
    if (vx > NightSky.view[0] + reach) { return undefined; }
    return [(f.ox + vx * f.scale) * f.dpr, (f.oy + s.y * f.scale) * f.dpr, s.size * f.scale * f.dpr];
  }
}
