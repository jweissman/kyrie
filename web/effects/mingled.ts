import type { Thing } from '../arenas/arena-painter';
import type { Box, View } from './effect-types';
import type { Placed } from './figure-sheet';
import type { Piece } from './spells/piece';

// Things and people that are drawn in one go of the card's each, the things first.
export interface Go { loose: Thing[]; people: Placed[] }
interface Crowd { loose: readonly Thing[]; people: readonly Placed[] }
// And then pieces of spells, over all of those.
export interface Amid extends Go { among: Piece[] }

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
  // The same with the pieces of spells among them, all three in order already: somebody nearer than a piece is drawn
  // after it only where they are drawn over some part of it, for a card minds many small goes more than all that is in
  // them, and forty foes may be alight at once.
  static amid({ loose, people }: Crowd, among: readonly Piece[], view: View): Amid[] {
    const out: Amid[] = [{ loose: [], people: [], among: [] }], boxes: Box[] = [];
    let i = 0, j = 0;
    for (let k = 0; k <= among.length; k++) {
      const piece = among[k], row = piece ? piece.row ?? piece.at[1] : Infinity;
      for (; i < loose.length && loose[i]!.at[1] <= row; i++) {
        this.clears(this.box(loose[i]!, view), boxes, out).loose.push(loose[i]!);
      }
      for (; j < people.length && people[j]!.one.at[1] <= row; j++) {
        this.clears(people[j]!.to, boxes, out).people.push(people[j]!);
      }
      if (piece) { out.at(-1)!.among.push(piece); boxes.push(this.piece(piece, view)); }
    }
    return out;
  }
  // The go that one whose picture is there belongs in: a new one where it would be drawn over a piece of the last.
  private static clears(at: Box, boxes: Box[], out: Amid[]): Amid {
    if (boxes.some(b => this.meet(b, at))) { boxes.length = 0; out.push({ loose: [], people: [], among: [] }); }
    return out.at(-1)!;
  }
  // What a piece may cover, whichever way it is turned.
  private static piece({ at, up = 0, box: [l, d, r, u], way }: Piece, { x, y, scale }: View): Box {
    const [c, s] = way ?? [1, 0], mx = (l + r) / 2, my = (d + u) / 2, far = Math.hypot(r - l, u - d) / 2;
    const [wide, tall] = way ? [far, far] : [(r - l) / 2, (u - d) / 2];
    const px = x + (at[0] + mx * c - my * s) * scale, py = y + (at[1] - up - mx * s - my * c) * scale;
    return [px - wide * scale, py - tall * scale, px + wide * scale, py + tall * scale];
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
