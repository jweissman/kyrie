import type { Thing } from '../arenas/arena-painter';
import { Batches } from './batches';
import type { View } from './effect-types';
import type { Placed } from './figure-sheet';
import type { Piece } from './spells/piece';

// Things and people that are drawn in one go of the card's each; or pieces of spells, of one program.
export type Go = { kind: 'loose'; all: Thing[] } | { kind: 'people'; all: Placed[] }
  | { kind: Piece['of']; all: Piece[] };
interface Crowd { loose: readonly Thing[]; people: readonly Placed[] }

// Loose things, people and the pieces of spells among one another, in as few goes as look the same as if each were
// drawn by itself, the nearest last (Batches): somebody nearer than a piece is drawn after it only where they are drawn
// over some part of it, for a card minds many small goes more than all that is in them, and forty foes may be alight at
// once.
export class Mingled {
  // All three are in order already, the furthest off first. Of those as far off as each other, things are first, and
  // pieces last.
  static goes({ loose, people }: Crowd, among: readonly Piece[], view: View): readonly Go[] {
    const out = new Batches(), [things, all, pieces] = [loose.length, people.length, among.length];
    for (let i = 0, j = 0, k = 0; i < things || j < all || k < pieces;) {
      const thing = i < things ? loose[i]!.at[1] : Infinity, one = j < all ? people[j]!.one.at[1] : Infinity;
      const piece = k < pieces ? among[k]!.row ?? among[k]!.at[1] : Infinity;
      if (i < things && thing <= one && thing <= piece) { this.thing(out, loose[i++]!, view); } else if (j < all
        && one <= piece) { this.somebody(out, people[j++]!); } else if (k < pieces) {
        this.piece(out, among[k++]!, view);
      } else { break; }
    }
    return out.all as readonly Go[];
  }
  // The pieces alone, in the order that they are told in.
  static pieces(all: readonly Piece[], view: View): readonly Go[] {
    const out = new Batches();
    for (const one of all) { this.piece(out, one, view); }
    return out.all as readonly Go[];
  }
  private static somebody(out: Batches, one: Placed): void {
    out.add('people', one, one.to);
  }
  // Where a thing is drawn, in points of the canvas.
  private static thing(out: Batches, one: Thing, { x, y, scale }: View): void {
    const { cut, at, up, foot, unit } = one, by = scale / unit;
    const left = x + at[0] * scale - foot[0] * by, top = y + (at[1] - up) * scale - foot[1] * by;
    out.add('loose', one, [left, top, left + cut[2] * by, top + cut[3] * by]);
  }
  // What a piece may cover, whichever way it is turned.
  private static piece(out: Batches, one: Piece, view: View): void {
    const { of, at, up = 0, box, way, line } = one, { x, y, scale } = view;
    if (line) { this.ribbon(out, one, view); return; }
    const c = way ? way[0] : 1, s = way ? way[1] : 0, mx = (box[0] + box[2]) / 2, my = (box[1] + box[3]) / 2;
    const far = way ? Math.sqrt((box[2] - box[0]) ** 2 + (box[3] - box[1]) ** 2) / 2 : 0;
    const wide = (way ? far : (box[2] - box[0]) / 2) * scale, tall = (way ? far : (box[3] - box[1]) / 2) * scale;
    const px = x + (at[0] + mx * c - my * s) * scale, py = y + (at[1] - up - mx * s - my * c) * scale;
    out.add(of, one, [px - wide, py - tall, px + wide, py + tall]);
  }
  // A ribbon covers all of its places, and half its width about them.
  private static ribbon(out: Batches, one: Piece, { x, y, scale }: View): void {
    const { of, line, wide = 0.1, wides } = one;
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const { at, up } of line!) {
      l = Math.min(l, at[0]); r = Math.max(r, at[0]); t = Math.min(t, at[1] - up); b = Math.max(b, at[1] - up);
    }
    const far = wides ? Math.max(wides[0], wides[1]) : wide;
    out.add(of, one, [x + (l - far) * scale, y + (t - far) * scale, x + (r + far) * scale,
      y + (b + far) * scale]);
  }
}
