import type { Thing } from '../arenas/arena-painter';
import type { Box, View } from './effect-types';
import type { Placed } from './figure-sheet';

// Things and people that are drawn in one go of the card's each, the things first.
export interface Go { loose: Thing[]; people: Placed[] }

// Loose things and people among one another, in as few goes as look the same as if each were drawn by itself, the
// nearest last. Somebody further off is drawn before a thing only where it is drawn over some part of them.
export class Mingled {
  // Both are in order already, the furthest off first.
  static goes(loose: readonly Thing[], people: readonly Placed[], view: View): Go[] {
    const out: Go[] = [{ loose: [], people: [] }];
    let i = 0;
    for (const t of loose) {
      for (; i < people.length && people[i]!.one.at[1] < t.at[1]; i++) { out.at(-1)!.people.push(people[i]!); }
      const box = Mingled.box(t, view);
      if (out.at(-1)!.people.some(p => Mingled.meet(p.to, box))) { out.push({ loose: [], people: [] }); }
      out.at(-1)!.loose.push(t);
    }
    for (; i < people.length; i++) { out.at(-1)!.people.push(people[i]!); }
    return out;
  }
  // Where a thing is drawn, in points of the canvas.
  private static box({ cut: [, , w, h], at, up, foot, unit }: Thing, { x, y, scale }: View): Box {
    const by = scale / unit, [left, top] = [x + at[0] * scale - foot[0] * by, y + (at[1] - up) * scale - foot[1] * by];
    return [left, top, left + w * by, top + h * by];
  }
  private static meet([l, t, r, b]: Box, [l2, t2, r2, b2]: Box): boolean {
    return l < r2 && r > l2 && t < b2 && b > t2;
  }
}
