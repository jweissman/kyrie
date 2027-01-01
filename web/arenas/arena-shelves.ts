import type { Stood } from './arena-painter';

// How much room somebody's drawing takes up, and where their feet are in it; all in whole points.
interface Room { wide: number; tall: number; feet: readonly [number, number] }
// Somebody, and where their room begins on a sheet.
export interface Laid { one: Stood; room: Room; at: readonly [number, number] }

// Whoever is drawn on one sheet, side by side on shelves, one under another. part: how large, of the size that they are
// seen in.
export class ArenaShelves {
  static readonly most = 1024;
  readonly all: readonly Laid[];
  readonly wide: number;
  readonly tall: number;
  constructor(who: readonly Stood[], readonly part = 1) {
    let [x, y, row, wide] = [0, 0, 0, 0];
    this.all = who.map((one): Laid => {
      const room = ArenaShelves.room(part === 1 ? one : { ...one, unit: one.unit * part });
      if (x && x + room.wide > ArenaShelves.most) { [x, y, row] = [0, y + row, 0]; }
      const at = [x, y] as const;
      x += room.wide; row = Math.max(row, room.tall); wide = Math.max(wide, x);
      return { one, room, at };
    });
    [this.wide, this.tall] = [wide, y + row];
  }
  // No more of a sheet than this, for a card has no more than so much: a press of a hundred seen from very near are
  // drawn the smaller, and laid as large as they are. Each step leaves about a third less to draw.
  private static readonly tallest = 4096;
  private static readonly step = 0.84;
  static within(who: readonly Stood[]): ArenaShelves {
    let all = new ArenaShelves(who);
    while (all.tall > this.tallest || all.wide > this.most) { all = new ArenaShelves(who, all.part * this.step); }
    return all;
  }
  // As much room as they may take up with what they hold; the more for a body in the round that strikes or lies.
  static room({ tall, wide, unit, body }: Stood): Room {
    const far = body && (body.swing || body.lies) ? tall * 1.2 : 0;
    const [aside, over, under] = [Math.max(tall * 0.85, wide * 1.2, far), Math.max(tall * 1.35, wide * 1.2, far),
      Math.max(tall * 0.36, wide * 1.15, far)].map(n => Math.ceil(n * unit)) as [number, number, number];
    return { wide: aside * 2 + 2, tall: over + under + 2, feet: [aside + 1, over + 1] };
  }
  // Each drawn by their own hand in their room and no further; and as far past a whole point as
  // they are on the floor, so that they are as sharp there.
  drawn(on: CanvasRenderingContext2D): void {
    for (const { one, room: { wide, tall, feet: [fx, fy] }, at: [x, y] } of this.all) {
      const { put: [px, py], unit } = one;
      on.save();
      on.beginPath(); on.rect(x, y, wide, tall); on.clip();
      one.draw(on, [x + fx + px - Math.floor(px), y + fy + py - Math.floor(py)], unit);
      on.restore();
    }
  }
}
