import type { Point } from '../../plan-types';
import { Glass, type Cartoon, type Cut, type Hue } from './glass';
import { Lancet } from './lancet';
import { Stories, type Story, type StoryName } from './story';

// A story drawn out in cuts of glass.
export class Told {
  static readonly high = 3.15;
  private readonly shape = new Lancet(Told.high);
  private readonly cuts: { at: Point[]; hues: Hue[]; more: number; box: [number, number, number, number] }[];
  private constructor(private readonly story: Story, private readonly key: number) {
    this.cuts = story.cuts.map(([hues, more, ...at]) => {
      const points = Array.from({ length: at.length / 2 }, (_, i): Point => [at[i * 2]!, at[i * 2 + 1]!]);
      const xs = points.map(p => p[0]).sort((a, b) => a - b), ys = points.map(p => p[1]).sort((a, b) => a - b);
      return { at: points, hues: hues.split(' ') as Hue[], more, box: [xs[0]!, ys[0]!, xs.at(-1)!, ys.at(-1)!] as [number, number, number, number] };
    }).reverse();
  }
  static of(name: StoryName): Cartoon {
    const told = new Told(Stories.all[name], name.charCodeAt(0) * 10000 + name.charCodeAt(1) * 100);
    return (x, y) => told.at(x, y);
  }
  private at(x: number, y: number): Cut {
    const edge = this.shape.edge(x, y);
    if (edge) { return edge; }
    for (const [i, { at, hues, more, box: [l, t, r, f] }] of this.cuts.entries()) {
      if (x >= l && x <= r && y >= t && y <= f && Glass.holds(at, x, y)) { return Glass.cut(this.key + 200 + i, hues, more); }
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
    const n = Math.floor((Math.atan2(dy - 0.02, -dx) / Math.PI + 1) * 2.5 + 0.2), hue = (['white', 'horn', 'sky'] as const)[n % 3]!;
    return { id: this.key + 60 + n, light: Glass.hues[hue], tone: 0.45 + 0.4 * Glass.hand(n, 9) };
  }
  private cloud(x: number, y: number): Cut | undefined {
    const { clouds = [], cloud = [] } = this.story;
    const i = clouds.findIndex((at, n) => Math.abs(y - at - Math.sin(x * 5 + 1) * (n % 2 ? -0.045 : 0.045)) < 0.062 - n * 0.006);
    return i < 0 ? undefined : Glass.cut(this.key + 3000 + i * 20 + Math.floor((x + 0.5) / 0.24 + 0.3 + i * 0.4), cloud);
  }
  private ring(x: number, y: number): Cut {
    const { light: [mx, my], moon = 0.07, rings } = this.story, deep = 0.118;
    const far = Math.hypot(x - mx, (y - my) * 0.92) + 0.03 * Glass.grain(x * 5, y * 5), ring = Math.max(0, Math.floor((far - moon) / deep));
    const many = Math.max(6, Math.round((moon + (ring + 0.5) * deep) * 2 * Math.PI / 0.2));
    const spot = Math.atan2(y - my, x - mx) / (2 * Math.PI) * many + Glass.hand(ring, 11);
    const n = Math.floor(spot + 0.33 * (Glass.hand(Math.round(spot), ring, 4) - 0.5));
    return Glass.cut(this.key + 1200 + ring * 60 + n, rings[Math.min(rings.length - 1, moon > 0.1 ? Math.ceil(ring / 2) : ring)]!);
  }
  private course(x: number, y: number): Cut {
    const { lies, of, path, light: [mx] } = this.story, deep = lies === 'waves' ? 0.088 : 0.105;
    const w = lies === 'waves' ? y + 0.028 * Math.sin(x * 8 + y * 9) + 0.012 * Math.sin(x * 21) : lies === 'furrows' ? y - 0.16 * x - 0.15 * x * y : y;
    const n = Math.floor(w / deep), c = Math.floor((x + 0.5 + Glass.hand(n, 1) * 0.3) / (0.2 + 0.12 * Glass.hand(n, 2)));
    const id = this.key + 400 + n * 10 + c, on = path && Math.abs(x - mx - 0.04 * Math.sin(n * 2.1)) < 0.075 + 0.05 * Glass.hand(n, 5);
    return on && n % 2 ? Glass.cut(id + 600, path, 0.85) : Glass.cut(id, of);
  }
}
