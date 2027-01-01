import type { View } from '../effect-types';
import { GlCard } from '../gl-card';
import { Quads } from '../quads';
import { EffectPlan } from '../effect-plan';
import { type Drawn, DrawnPlaces } from './spell-drawn';
import { SpellShader } from './spell-shader';
import { danger, substanceLooks } from './values';

// Draws whatever the grammar says, each substance in one go of the card's for all there is of it in view.
export class SpellPainter {
  private static readonly shaders = new Map<string, string>();
  private readonly quads: Quads;
  constructor(private readonly card: GlCard) { this.quads = new Quads(card); }
  static shader(figure: string): string {
    const { shaders } = SpellPainter, made = shaders.get(figure) ?? SpellShader.of(figure);
    shaders.set(figure, made);
    return made;
  }
  // deep: how far from the eye a row of the floor is.
  draw(all: readonly Drawn[], view: View, seconds: number, deep: (row: number) => number): void {
    for (const those of Map.groupBy(all, ({ of, figure = '' }) => `${of}/${figure}`).values()) {
      const { of, figure } = those[0]!, look = of === 'danger' ? undefined : substanceLooks[of];
      for (const one of those) { this.told(one, view, seconds, deep); }
      if (this.quads.none) { continue; }
      const source = SpellPainter.shader(figure ?? look?.figure ?? 'warning'), plain = figure ?? !look;
      this.card.use(source, { colours: (look?.colours ?? danger).flatMap(c => GlCard.part(c)),
        flow: [look?.flows ?? 0, look?.rises ?? 0, plain ? 0.5 : look!.hides, 0] });
      this.quads.sent();
    }
  }
  private told(one: Drawn, { x, y, scale, wide: w, tall }: View, seconds: number, deep: (row: number) => number): void {
    const { key, kind, of, long, wide, high = 0, way = 0, come, worn = 0, strong, heart = 0, lies, fades } = one;
    const within = DrawnPlaces.within(one), [l, d, r, u] = within, own = EffectPlan.own(key), { canvas } = this.card;
    const wades = lies && of !== 'danger' ? substanceLooks[of].wades : 0;
    const ends = [[l, d], [r, d], [l, u], [r, u]].map(([a, b]) => DrawnPlaces.put(one, a!, b!));
    const over = [0, 1].map(i => ends.map(e => [x, y][i]! + e[i]! * scale)), [xs, ys] = over as [number[], number[]];
    if (Math.max(...xs) < 0 || Math.min(...xs) > w || Math.max(...ys) < 0 || Math.min(...ys) > tall) { return; }
    for (const [a, b] of GlCard.six) {
      const [px, py, row] = ends[a + b * 2]!;
      const on = [(x + px * scale) * canvas.width / w, (y + py * scale) * canvas.height / tall] as const;
      this.quads.corner(...on, [a ? r : l, b ? u : d, kind, long, wide, high, Math.cos(way), Math.sin(way), come, worn,
        ...own, seconds, fades && b ? 0 : strong, 0, heart, 0, deep(row + wades)]);
    }
  }
}
