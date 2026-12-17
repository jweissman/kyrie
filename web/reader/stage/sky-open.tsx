import { useEffect, useRef } from 'react';
import type { Instrument } from '../../../src/presentation/instruments';
import { NightSky } from '../instrument/night-sky';
import { SkyCanvas } from '../creation/sky-canvas';

// The sky instrument opened by the act just done (OR-9700): lying back to watch the sky opens it for the next frame
// (Instrument.open), and the next act puts it away, as the engine says; the page draws it where it is open and nowhere
// else. Imbar's one night sky (NightSky, the catalogue every instrument showing the sky reads, as the stars page at
// creation draws it) is the scene's surface for that frame, in place of the painting (SceneSurface), as the map is the
// surface while it is open: nothing is set over a painting. The moon is drawn by the age the engine reads
// (Instrument.phase), never one the page reckons. Its reading in words, and the sign for one who reads the stars, are
// the sky sense's, in the head (SkySense). Drawn once, still: no drift, no twinkle, no glow.
export class SkyOpen {
  static of(instruments?: Instrument[]): Instrument | undefined {
    return instruments?.find(i => i.id === 'sky' && i.open);
  }
  static View({ instruments }: { instruments?: Instrument[] }) {
    const sky = SkyOpen.of(instruments), canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
      const el = canvas.current, g = el?.getContext('2d');
      if (!el || !g) { return undefined; }
      const draw = () => SkyOpen.draw(el, g);
      draw();
      window.addEventListener('resize', draw);
      return () => window.removeEventListener('resize', draw);
    }, [!!sky]);
    if (!sky) { return null; }
    return <div className="sky-open" data-instrument="sky" data-open="" aria-hidden="true">
      <canvas ref={canvas} className="sky-open-stars" />
      {sky.phase !== undefined && <svg className="sky-moon" viewBox="-1.1 -1.1 2.2 2.2" data-phase={sky.phase}>
        <circle r="1" className="moon-dark" /><path d={SkyOpen.lit(sky.phase)} className="moon-lit" /></svg>}
    </div>;
  }
  // The sky's four depths at rest, fitted to the canvas at the screen's own density: a faint star a pixel at its own
  // strength, a bright one a disc of its size, in its colour, the galaxy's band its own faint light (as SkyCanvas draws
  // them).
  static draw(el: HTMLCanvasElement, g: CanvasRenderingContext2D) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), box = el.getBoundingClientRect();
    el.width = Math.max(1, Math.round(box.width * dpr)); el.height = Math.max(1, Math.round(box.height * dpr));
    const frame = NightSky.frame(el.width, el.height, dpr);
    g.clearRect(0, 0, el.width, el.height);
    for (const layer of NightSky.layers()) {
      if (layer.depth === .22) { SkyCanvas.hazeAt(g, 0, frame); }
      for (const s of layer.stars) {
        const at = NightSky.at(s, 0, frame);
        if (!at) { continue; }
        const [x, y, k] = at, [r, gr, b] = NightSky.rgb(s);
        g.fillStyle = `rgb(${r},${gr},${b})`;
        if (k < 1.6 && !layer.bright) {
          g.globalAlpha = Math.min(1, s.alpha * Math.min(1, k)); g.fillRect(Math.round(x), Math.round(y), dpr, dpr);
        } else {
          g.globalAlpha = Math.min(1, s.alpha); g.beginPath();
          g.arc(x, y, Math.max(.7 * dpr, k * (layer.bright ? .45 : .5)), 0, 6.283); g.fill();
        }
      }
    }
    g.globalAlpha = 1;
  }
  // The moon's lit part at an age (0 new, .25 its first quarter, .5 full, .75 its last), on a disc of radius r about
  // the origin: the lit limb, then back along the terminator, an ellipse as wide as the cosine of the age. Waxing, the
  // right lit; waning, the left.
  static lit(phase: number, r = 1): string {
    const p = ((phase % 1) + 1) % 1, k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r, waxing = p < .5;
    const limb = waxing ? 1 : 0, terminator = waxing ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
    return `M0,${-r}A${r},${r} 0 0 ${limb} 0,${r}A${rx.toFixed(4)},${r} 0 0 ${terminator} 0,${-r}Z`;
  }
}
