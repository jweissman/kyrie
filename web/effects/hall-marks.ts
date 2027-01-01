import type { Frame, Ring } from '../arenas/arena-painter';
import type { Point, View } from './effect-types';
import type { GlCard } from './gl-card';
import { mark } from './hall-shader';

// A mark to be laid: its middle; half its width and its height, in points, and how far past that it is drawn; what its
// shader is told of it; how far off it is; and whether only its upper half is there.
interface Mark {
  at: Point; wide: number; tall: number; more: number; told: readonly number[]; deep: number; half?: boolean;
}
// How rings are laid: how many of the canvas's points there are to one of the page's; how far off; and
// whether each is only as plain as it is through whatever hides it.
interface Laid { points: number; hidden?: boolean; deep: number | ((y: number) => number) }

// The rings about whoever walks and where they go, a blow's way round, and the mouths of holes, as the plain floor has
// them (ArenaMarks), drawn by the card (OR-14180).
export class HallMarks {
  private readonly ink: { line: number[]; ground: number[] };
  constructor(private readonly card: GlCard) {
    const css = getComputedStyle(document.documentElement);
    const [line, ground] = ['--accent', '--ground'].map(name => HallMarks.parts(css.getPropertyValue(name).trim()));
    this.ink = { line: line!, ground: ground! };
  }
  // The colour that a name of the page's stands for, in parts of one.
  private static parts(ink: string): number[] {
    const sheet = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
    const on = sheet.getContext('2d', { willReadFrequently: true })!;
    on.fillStyle = ink; on.fillRect(0, 0, 1, 1);
    return [...on.getImageData(0, 0, 1, 1).data].map(n => n / 255);
  }
  get ground(): readonly [number, number, number, number] {
    const [r, g, b] = this.ink.ground;
    return [r!, g!, b!, 1];
  }
  rings(all: readonly Ring[], view: View, { points, hidden = false, deep }: Laid): void {
    const scale = view.scale / points, plain = Math.max(0.28, Math.min(1, 1.25 - scale / 45));
    this.drawn(view, all.map(r => {
      const wide = Math.max(r.wide * 22, r.wide * scale) * points;
      return { at: r.at, wide, tall: wide * 0.62, more: 1 + 5 * points / wide, 
        deep: typeof deep === 'number' ? deep : deep(r.at[1]),
        told: [0, plain * (hidden ? r.through ?? 1 : 1), wide * 0.8, points] };
    }));
  }
  // round: how far a blow reaches, and how wide it goes.
  swept({ at, facing, part }: NonNullable<Frame['swing']>, view: View,
    { round, deep }: { round: { reach: number; wide: number }; deep: number }): void {
    const wide = round.reach * view.scale, far = 2 * round.wide * Math.min(1, part * 1.9);
    this.drawn(view, [{ at, wide, tall: wide, more: 1, deep, told: [1, 0.34 * (1 - part), facing + round.wide, far] }]);
  }
  holes(all: readonly Point[], view: View, deep: number): void {
    const { scale } = view;
    this.drawn(view, all.map(([x, y]) => ({ at: [x, y - 0.2], wide: 0.24 * scale, tall: 0.3 * scale, more: 1, deep,
      told: [2, 1, 0, 0], half: true })));
  }
  private drawn(view: View, all: readonly Mark[]): void {
    if (!all.length) { return; }
    this.card.use(mark, this.ink);
    this.card.draw(all.flatMap(({ at: [x, y], wide, tall, more, told, deep, half }) => {
      const [cx, cy] = [view.x + x * view.scale, view.y + y * view.scale], [w, h] = [wide * more, tall * more];
      return this.card.box([cx - w, cy - h, cx + w, half ? cy : cy + h], (a, b) =>
        [(a * 2 - 1) * more, half ? b - 1 : (b * 2 - 1) * more, ...told, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, deep]);
    }));
  }
}
