import { useEffect, useRef } from 'react';
import { SkyRng } from './sky-rng';
import { NightSky, type SkyStar, type SkyLayer } from '../instrument/night-sky';
import { SkyDrift } from './sky-drift';
import { SkyStand, type Stood } from './sky-stand';

interface Strip { canvas: HTMLCanvasElement; slide: number }

// The sky behind the making's pages (OR-13303), and in the sign's window on a phone, drawn live (the owner, 17 November: "pixellated; jerky; not dynamic or suggestive enough
// of spatial depth"; 29 November, "the sky should just be the sky", OR-2517): Imbar's one night sky (NightSky, the
// catalogue and projection every instrument showing the sky reads) on a canvas at the screen's own pixel density, so
// that no star is a scaled-up picture of one; its four depths slide past one another as the sky turns (the far ones
// barely move, the near ones go by), drifted rather than jumped, with a slow drift of its own. A star is a pixel at its
// own strength where it is faint and a disc of its size and colour where it is bright: no halo, no cross, no glow
// (OR-2516), and none twinkles (OR-2510). The galaxy's band is its own faint light, the Milky Way, under the stars.
// Stopped while the page is hidden or the reader asks for less motion.
export class SkyCanvas {
  static readonly tile = NightSky.tile;
  static readonly height = NightSky.height;
  private static haze?: HTMLCanvasElement;

  // The galaxy's own light along the band (OR-17: the sky had been a flat navy): soft clouds of it, cool and a few warm,
  // parted by darker lanes, drawn once at a sixth of the tile's size and stretched, so that it is only ever soft.
  private static mist(): HTMLCanvasElement {
    if (this.haze) { return this.haze; }
    const k = 6, c = document.createElement('canvas'), g = c.getContext('2d')!, r = new SkyRng(7);
    c.width = this.tile / k; c.height = this.height / k;
    // A cloud is one soft sprite, drawn large and shrunk, so that no gradient is dithered at the haze's small size.
    const puff = (rgb: string) => {
      const p = document.createElement('canvas'), q = p.getContext('2d')!, n = 128, grad = q.createRadialGradient(64, 64, 0, 64, 64, 64);
      p.width = p.height = n; grad.addColorStop(0, `rgba(${rgb},1)`); grad.addColorStop(.5, `rgba(${rgb},.35)`);
      grad.addColorStop(1, `rgba(${rgb},0)`); q.fillStyle = grad; q.fillRect(0, 0, n, n);
      return p;
    };
    const cool = puff('176,194,255'), warm = puff('255,212,168'), dark = puff('0,0,0');
    const cloud = (x: number, y: number, s: number, a: number, sprite: HTMLCanvasElement) => {
      g.globalAlpha = a;
      for (const at of [x - this.tile, x, x + this.tile]) {
        if (at + s > 0 && at - s < this.tile) { g.drawImage(sprite, (at - s) / k, (y - s) / k, 2 * s / k, 2 * s / k); }
      }
    };
    for (let i = 0; i < 520; i++) {
      const x = r.next() * this.tile, y = NightSky.band(x) + (r.next() + r.next() + r.next() - 1.5) * 170;
      cloud(x, y, 50 + r.next() ** 2 * 230, .02 + r.next() * .035, r.next() < .3 ? warm : cool);
    }
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 140; i++) {
      const x = r.next() * this.tile;
      cloud(x, NightSky.band(x) + (r.next() - .5) * 90, 30 + r.next() * 70, .25 + r.next() * .3, dark);
    }
    return this.haze = c;
  }

  // The haze where a layer of the band's depth stands, slid as its stars are: twice, to cover the tile's seam. The open
  // sky in play draws it too (SkyOpen), the one sky.
  static hazeAt(g: CanvasRenderingContext2D, slide: number, frame: { ox: number; oy: number; scale: number; dpr: number }) {
    const { ox, oy, scale, dpr } = frame, c = this.mist(), base = ((-slide % this.tile) + this.tile) % this.tile - 200;
    g.globalAlpha = 1; g.imageSmoothingQuality = 'high';
    for (const at of [base - this.tile, base]) {
      g.drawImage(c, (ox + at * scale) * dpr, oy * dpr, this.tile * scale * dpr, this.height * scale * dpr);
    }
  }

  // A star's colour as the canvas is given it, made once for each of the sky's colours (thirty thousand strings a frame
  // had been made and dropped).
  private static readonly inks = new Map<number, string>();
  private static ink(s: SkyStar): string {
    let ink = this.inks.get(s.colour);
    if (!ink) { const rgb = NightSky.rgb(s); ink = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`; this.inks.set(s.colour, ink); }
    return ink;
  }
  // Each depth drawn once into a strip of its own, wider than the screen by a margin each side (Strip), and laid on the
  // screen at its slide, a whole device pixel at a time: a turn of the ring or the sky's slow drift moves the strips,
  // and a strip is drawn again only when its depth has slid past its margin (the owner's play, 5 December: the sky
  // "feels cheap/laggy"; it had drawn its thirty-three thousand stars afresh at every frame of a turn, and ten times a
  // second at rest).
  private static strip(layer: SkyLayer, slide: number, at: { w: number; h: number; dpr: number; margin: number },
    into?: HTMLCanvasElement): Strip {
    const c = into ?? document.createElement('canvas'), { w, h, dpr, margin } = at;
    if (c.width !== w + 2 * margin || c.height !== h) { c.width = w + 2 * margin; c.height = h; }
    const g = c.getContext('2d')!, sky = NightSky.frame(w, h, dpr), frame = { ...sky, ox: sky.ox + margin / dpr };
    const reach = 200 + margin / (sky.scale * dpr) + Math.abs(sky.ox) / sky.scale;
    g.clearRect(0, 0, c.width, c.height);
    if (layer.depth === .22) { this.hazeAt(g, slide, frame); }
    for (const s of layer.stars) {
      const at = NightSky.at(s, slide, frame, reach);
      if (!at) { continue; }
      const [x, y, k] = at;
      g.fillStyle = SkyCanvas.ink(s);
      if (k < 1.6 && !layer.bright) {
        // Fainter than a pixel is a pixel at its own strength, never a larger one.
        g.globalAlpha = Math.min(1, s.alpha * Math.min(1, k));
        g.fillRect(Math.round(x), Math.round(y), 1 * dpr, 1 * dpr);
      } else {
        // A bright star by its size alone, its magnitude, in its colour: a disc, crisp.
        g.globalAlpha = Math.min(1, s.alpha);
        g.beginPath(); g.arc(x, y, Math.max(.7 * dpr, k * (layer.bright ? .45 : .5)), 0, 6.283); g.fill();
      }
    }
    g.globalAlpha = 1;
    return { canvas: c, slide };
  }
  // How far each depth's strip is laid from where it was drawn, in whole device pixels (scale: the sky's units to
  // them), and whether it must be drawn again: never drawn, or slid past its margin.
  static shifts(drawn: readonly (number | undefined)[], pan: number, t: number, scale: number, margin: number):
  { shift: number; again: boolean }[] {
    return NightSky.layers().map((layer, i) => {
      const slide = NightSky.slide(layer.depth, pan, t), was = drawn[i];
      const shift = was === undefined ? 0 : Math.round((slide - was) * scale);
      return { shift, again: was === undefined || Math.abs(shift) > margin };
    });
  }
  // One frame: each depth's strip where its slide puts it now (drawn again past its margin), the near ones last; or
  // nothing, where no strip has moved a whole pixel since the frame before.
  static frame(g: CanvasRenderingContext2D, strips: Strip[], at: { w: number; h: number; dpr: number; margin: number },
    pan: number, t: number, was: number[]): number[] {
    const scale = NightSky.frame(at.w, at.h, at.dpr).scale * at.dpr, layers = NightSky.layers();
    const shifts = SkyCanvas.shifts(strips.map(x => x?.slide), pan, t, scale, at.margin).map((d, i) => {
      if (!d.again) { return d.shift; }
      strips[i] = SkyCanvas.strip(layers[i]!, NightSky.slide(layers[i]!.depth, pan, t), at, strips[i]?.canvas);
      return 0;
    });
    if (shifts.length === was.length && shifts.every((d, i) => d === was[i])) { return was; }
    g.clearRect(0, 0, at.w, at.h);
    strips.forEach((strip, i) => g.drawImage(strip.canvas, -at.margin - shifts[i]!, 0));
    return shifts;
  }

  // The canvas, filling what it is in; pan: where the ring has turned to, in the page's units, which it drifts to as the
  // sky does (SkyDrift: the same time and ease, from wherever it stands); follow: where the hand's turn has it, which is
  // eased already (SkyTurn) and followed as it is.
  // stand: asked at each frame in their place, where what turns the sky is not what draws it (Behind).
  static View({ pan = 0, follow = 0, still, stand }: { pan?: number; follow?: number; still: boolean; stand?: () => Stood }) {
    const canvas = useRef<HTMLCanvasElement>(null), at = useRef<Stood>({ pan, follow });
    const drift = useRef({ from: pan, to: pan, since: 0, now: pan });
    at.current = { pan, follow };
    useEffect(() => {
      const el = canvas.current, g = el?.getContext('2d');
      if (!el || !g) { return undefined; }
      let frame = 0, w = 0, h = 0, dpr = 1, strips: Strip[] = [], was: number[] = [];
      const size = () => {
        strips = []; was = [];
        dpr = Math.min(2.5, window.devicePixelRatio || 1);
        const box = el.getBoundingClientRect();
        w = Math.max(1, Math.round(box.width * dpr)); h = Math.max(1, Math.round(box.height * dpr));
        el.width = w; el.height = h;
      };
      const tick = (now: number) => {
        // Drifted by time, not by frame: the same drift at any rate of frames; and by the one clock wherever the sky is
        // drawn, so that a page come to finds its stars where the page before had them.
        const to = stand?.() ?? at.current, pan = SkyDrift.toward(now, drift.current, to.pan, still) + to.follow;
        const t = still ? 0 : (now - SkyCanvas.begun(now)) / 1000;
        was = SkyCanvas.frame(g, strips, { w, h, dpr, margin: Math.ceil(w / 2) }, pan, t, was);
        frame = document.hidden ? 0 : requestAnimationFrame(tick);
      };
      const resume = () => { if (!frame) { frame = requestAnimationFrame(tick); } };
      size(); frame = requestAnimationFrame(tick);
      window.addEventListener('resize', size); document.addEventListener('visibilitychange', resume);
      return () => {
        cancelAnimationFrame(frame); window.removeEventListener('resize', size);
        document.removeEventListener('visibilitychange', resume);
      };
    }, [still, stand]);
    return <canvas ref={canvas} className="obs-canvas" aria-hidden="true" />;
  }
  // The making's one sky, the frame's backdrop under every step of it: it stands where the instrument read through it
  // has turned it (SkyStand).
  static Behind() {
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    return <SkyCanvas.View still={still} stand={SkyStand.now} />;
  }
  private static since?: number;
  static begun(now: number): number { return this.since ??= now; }
}
