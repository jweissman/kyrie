import type { Box, Point } from '../../plan-types';
import { Glass, type Cartoon, type Cut, type Hue } from './glass';
import { Lancet } from './lancet';
import { Stories, type Story, type StoryName } from './story';

// A story drawn out in cuts of glass.
export class Told implements Cartoon {
  static readonly high = 3.15;
  private readonly shape = new Lancet(Told.high);
  private readonly story: Story;
  private readonly key: number;
  private readonly cuts: { at: Point[]; hues: Hue[]; more: number; box: Box }[];
  constructor(name: StoryName) {
    this.story = Stories.all[name]; this.key = name.charCodeAt(0) * 10000 + name.charCodeAt(1) * 100;
    this.cuts = this.story.cuts.map(([hues, more, ...at]) => {
      const points = Array.from({ length: at.length / 2 }, (_, i): Point => [at[i * 2]!, at[i * 2 + 1]!]);
      const xs = points.map(p => p[0]).sort((a, b) => a - b), ys = points.map(p => p[1]).sort((a, b) => a - b);
      const box: Box = [xs[0]!, ys[0]!, xs.at(-1)!, ys.at(-1)!];
      return { at: points, hues: hues.split(' ') as Hue[], more, box };
    }).reverse();
  }
  at(x: number, y: number): Cut {
    const edge = this.shape.edge(x, y);
    if (edge) { return edge; }
    const { cuts } = this;
    for (let i = 0; i < cuts.length; i++) {
      const cut = cuts[i]!, { box } = cut;
      if (x < box[0] || x > box[2] || y < box[1] || y > box[3] || !Glass.holds(cut.at, x, y)) { continue; }
      return Glass.cut(this.key + 200 + i, cut.hues, cut.more);
    }
    return this.moon(x, y) ?? (y < this.ground(x) ? this.course(x, y) : this.cloud(x, y) ?? this.ring(x, y));
  }
  private ground(x: number): number {
    const { ground, lies } = this.story;
    return ground + (lies === 'waves' ? 0.03 * Math.sin(x * 9) : lies === 'furrows' ? 0.16 * x : 0);
  }
  // Five cuts of pale glass and two of blue.
  private moon(x: number, y: number): Cut | undefined {
    const { light: [mx, my], moon: r } = this.story, dx = x - mx, dy = y - my;
    if (!r || Glass.facet(dx, dy, [9, 0.2]) * 1.03 > r) { return undefined; }
    if (Glass.facet(dx - r * 0.45, dy - r * 0.18, [8, 0.5]) < r * 0.76) {
      return Glass.cut(this.key + 50 + (dy + dx * 0.4 > 0 ? 1 : 0), ['deep', 'night'], 1.1);
    }
    const n = Math.floor((Math.atan2(dy - 0.02, -dx) / Math.PI + 1) * 2.5 + 0.2);
    const hue = (['white', 'horn', 'sky'] as const)[n % 3]!;
    return { id: this.key + 60 + n, light: Glass.hues[hue], tone: 0.45 + 0.4 * Glass.hand(n, 9) };
  }
  private cloud(x: number, y: number): Cut | undefined {
    const { clouds = [], cloud = [] } = this.story;
    const wave = 0.045 * Math.sin(x * 5 + 1);
    const i = clouds.findIndex((at, n) => Math.abs(y - at - (n % 2 ? -wave : wave)) < 0.062 - n * 0.006);
    const along = Math.floor((x + 0.5) / 0.24 + 0.3 + i * 0.4);
    return i < 0 ? undefined : Glass.cut(this.key + 3000 + i * 20 + along, cloud);
  }
  private ring(x: number, y: number): Cut {
    const { light: [mx, my], moon = 0.07, rings } = this.story, deep = 0.118;
    const far = Math.hypot(x - mx, (y - my) * 0.92) + 0.03 * Glass.grain(x * 5, y * 5);
    const ring = Math.max(0, Math.floor((far - moon) / deep));
    const many = Math.max(6, Math.round((moon + (ring + 0.5) * deep) * 2 * Math.PI / 0.2));
    const spot = Math.atan2(y - my, x - mx) / (2 * Math.PI) * many + Glass.hand(ring, 11);
    const n = Math.floor(spot + 0.33 * (Glass.hand(Math.round(spot), ring, 4) - 0.5));
    const hues = rings[Math.min(rings.length - 1, moon > 0.1 ? Math.ceil(ring / 2) : ring)]!;
    return Glass.cut(this.key + 1200 + ring * 60 + n, hues);
  }
  private course(x: number, y: number): Cut {
    const { lies, of, path, light: [mx] } = this.story, deep = lies === 'waves' ? 0.088 : 0.105;
    const w = lies === 'waves' ? y + 0.028 * Math.sin(x * 8 + y * 9) + 0.012 * Math.sin(x * 21)
      : lies === 'furrows' ? y - 0.16 * x - 0.15 * x * y : y;
    const n = Math.floor(w / deep);
    const c = Math.floor((x + 0.5 + Glass.hand(n, 1) * 0.3) / (0.2 + 0.12 * Glass.hand(n, 2)));
    const id = this.key + 400 + n * 10 + c, off = Math.abs(x - mx - 0.04 * Math.sin(n * 2.1));
    return path && n % 2 && off < 0.075 + 0.05 * Glass.hand(n, 5) ? Glass.cut(id + 600, path, 0.85) : Glass.cut(id, of);
  }
}
