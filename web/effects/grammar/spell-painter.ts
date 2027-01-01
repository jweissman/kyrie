import type { Point, View } from '../effect-types';
import { GlCard } from '../gl-card';
import { Quads } from '../quads';
import { EffectPlan } from '../effect-plan';
import { type Drawn, DrawnPlaces } from './spell-drawn';
import { SpellShader } from './spell-shader';
import { strokeShader } from './stroke-shader';
import { danger, substanceLooks } from './values';

// Draws whatever the grammar says, each substance in one go of the card's for all there is of it in view.
export class SpellPainter {
  private static readonly shaders = new Map<string, string>();
  private readonly quads: Quads;
  constructor(private readonly card: GlCard) { this.quads = new Quads(card); }
  static shader(figure: string): string {
    const { shaders } = SpellPainter, told = shaders.get(figure);
    const made = told ?? (figure === 'stroke' ? strokeShader : SpellShader.of(figure));
    shaders.set(figure, made);
    return made;
  }
  // deep: how far from the eye a row of the floor is. about: who stands there, round whom what lies on the floor goes.
  draw(all: readonly Drawn[], view: View, seconds: number, { deep, about = [] }: { deep: (row: number) => number;
    about?: readonly Point[] }): void {
    const holes = [0, 1, 2, 3].flatMap(i => about[i] ? [...about[i], 0.34, 0] : [0, 0, 0, 0]);
    for (const those of Map.groupBy(all, ({ of, figure = '' }) => `${of}/${figure}`).values()) {
      const { of, figure } = those[0]!, look = of === 'danger' ? undefined : substanceLooks[of];
      for (const one of those) { this.told(one, view, seconds, deep); }
      if (this.quads.none) { continue; }
      const source = SpellPainter.shader(figure ?? look?.figure ?? 'warning'), plain = figure ?? !look;
      this.card.use(source, { colours: (look?.colours ?? danger).flatMap(c => GlCard.part(c)),
        flow: [look?.flows ?? 0, look?.rises ?? 0, plain ? 0.5 : look!.hides, 0], ...figure !== 'stroke' && { holes } });
      this.quads.sent();
    }
  }
  private static off(all: readonly number[], far: number): boolean {
    return all.every(n => n < 0) || all.every(n => n > far);
  }
  private told(one: Drawn, { x, y, scale, wide: w, tall }: View, seconds: number, deep: (row: number) => number): void {
    const { key, kind, of, long, wide, high = 0, way = 0, come, worn = 0, strong, heart = 0, lies, fades, face } = one;
    const within = DrawnPlaces.within(one), [l, d, r, u] = within, own = EffectPlan.own(key), { canvas } = this.card;
    const wades = lies && of !== 'danger' ? substanceLooks[of].wades : 0;
    const ends = [[l, d], [r, d], [l, u], [r, u]].map(([a, b]) => DrawnPlaces.put(one, a!, b!));
    const over = [0, 1].map(i => ends.map(e => [x, y][i]! + e[i]! * scale)), [xs, ys] = over as [number[], number[]];
    if ([[xs, w], [ys, tall]].some(([all, far]) => SpellPainter.off(all as number[], far as number))) { return; }
    for (const [a, b] of GlCard.six) {
      const [px, py, row] = ends[a + b * 2]!;
      const tall_ = face && face !== 'post' ? high + 0.4 : high;
      const on = [(x + px * scale) * canvas.width / w, (y + py * scale) * canvas.height / tall] as const;
      this.quads.corner(...on, [a ? r : l, b ? u : d, kind, long, wide, tall_, Math.cos(way), Math.sin(way),
        come, worn, ...own, seconds, fades && b ? 0 : strong, ...one.at, heart, deep(row + wades)]);
    }
  }
}
