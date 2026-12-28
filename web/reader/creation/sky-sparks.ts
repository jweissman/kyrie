import { useEffect, type RefObject } from 'react';
import { EmberLoop } from '../ember-loop';
import type { Station } from '../ember-way';

// The sign the sky has come to, made of the title's sparks (the owner, 25 November, OR-535: "the cooled sparks drift
// and settle into the observatory's own stars"; DR-512). The instrument draws its figures as it always has; once the
// sky is at rest on a sign, the sparks nearest that figure are called to its stars, one each, and stand under them.
// The sky turned to another sign, they go to that one; the instrument gone, back to their own places in the sky.
// Read from the page as drawn (the sky's lens and its turning move a figure after it is laid out), and only once two
// looks agree: a figure still moving is not gone to. Nothing is drawn here, and nothing where the embers are not.
export class SkySparks {
  // Between looks, in ms, and how many looks before giving up on a sky that will not rest.
  static readonly rest = 380;
  static readonly looks = 10;
  // A spark come to a star cools and draws in as it arrives, so that the instrument's own mark is the star and the
  // spark under it gives it no halo (OR-2516: no glow on the sky); the brighter stars' a little the larger.
  static star(x: number, y: number, magnitude: number): Station {
    return [x, y, 0.16 + 0.03 * magnitude, 0.2 + 0.03 * magnitude];
  }
  // Where the lit sign's stars stand now, in the embers' own pixels; none where no sign is lit or no embers are drawn.
  static read(svg: SVGSVGElement): Station[] {
    const motes = svg.ownerDocument.querySelector('.motes canvas')?.getBoundingClientRect();
    if (!motes) { return []; }
    return [...svg.querySelectorAll('.obs-sign.lit .obs-star')].map(star => {
      const at = star.getBoundingClientRect(), by = /\bb(\d)\b/.exec(star.getAttribute('class') ?? '')?.[1];
      const x = Math.round(at.x + at.width / 2 - motes.x), y = Math.round(at.y + at.height / 2 - motes.y);
      return SkySparks.star(x, y, Number(by ?? 1));
    });
  }
  // Looking until the sky rests, then calling the sparks; every change of what the sky shows (now) looks again.
  // Nothing shown to call them to (the sky in a window of its own ground), none are called.
  static use(svg: RefObject<SVGSVGElement | null>, now?: string) {
    useEffect(() => {
      if (now === undefined) { return SkySparks.release(); }
      const watch = new SkySparks(svg);
      watch.wait();
      return watch.stop.bind(watch);
    }, [now]);
    useEffect(() => SkySparks.release, []);
  }
  private static release() { EmberLoop.gather(); }
  private timer?: ReturnType<typeof setTimeout>;
  private before = '';
  private looked = 0;
  private constructor(private readonly svg: RefObject<SVGSVGElement | null>) {}
  private wait() { this.timer = setTimeout(this.look.bind(this), SkySparks.rest); }
  private stop() { clearTimeout(this.timer); }
  private look() {
    const stars = this.svg.current ? SkySparks.read(this.svg.current) : [], said = JSON.stringify(stars);
    if (said === this.before) { EmberLoop.gather(stars); return; }
    this.before = said;
    if (++this.looked < SkySparks.looks) { this.wait(); }
  }
}
