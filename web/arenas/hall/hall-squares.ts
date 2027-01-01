import type { ArenaLens } from '../arena-lens';
import type { Picture, Tile } from '../arena-painter';
import type { Box } from '../arena-types';
import type { HallFloor, Laid, Seen } from './hall-floor';
import { HallPictures } from './hall-pictures';
import { HallRoom } from './hall-room';

// The floor of the plain hall: bare squares, and its walls.
export class HallSquares implements HallFloor {
  private readonly walls = HallSquares.walls();
  private made?: { unit: number; floor: Picture };
  constructor(private readonly lens: ArenaLens) {}
  // Each wall by its foot's shadow, its face, its top and the edge of that; and a dark way in for the rats.
  private static walls(): Tile[] {
    const { high, walls, doors, size: [, down] } = HallRoom, inks = { shade: 'rgba(10, 9, 12, .38)', face: '#3b3835',
      top: '#57534d',
      edge: '#6d685f', door: '#0e0d10' };
    const all = Object.fromEntries(Object.entries(inks).map(([name, ink]) => [name, HallPictures.flat(ink)]));
    const laid: [of: keyof typeof inks, at: Box][] = [];
    for (const [x, y, w, h] of walls) {
      if (y + h < down) { laid.push(['shade', [x, y + h, w + 0.3, 0.45]]); }
      laid.push(['face', [x, y + h - high, w, high]], ['top', [x, y - high, w, h]],
        ['edge', [x, y + h - high - 0.05, w, 0.05]]);
    }
    for (const [x, y] of doors) { laid.push(['door', [x - 0.6, y - 1, 1.2, 1]]); }
    return laid.map(([of, at]) => ({ key: `hall/${of}`, picture: all[of]!, at, part: 1 }));
  }
  // The squares for the size that is seen, made again once the view has come to another.
  private floor(points: number): { unit: number; floor: Picture } {
    const { lens } = this, unit = Math.round(lens.scale * points);
    if (!this.made || (this.made.unit !== unit && lens.resting)) {
      this.made = { unit, floor: HallPictures.floor(unit) };
    }
    return this.made;
  }
  // The floor, in pieces, as much of it as is in view.
  laid({ size: [wide, tall], points }: Seen): Laid {
    const { unit, floor: picture } = this.floor(points), { lens } = this, { across } = HallPictures;
    const [W, H] = HallRoom.size, out: Tile[] = [];
    const [l, t] = lens.square([0, 0]), [r, b] = lens.square([wide, tall]);
    for (let y = Math.max(0, Math.floor(t / across)) * across; y < Math.min(b, H); y += across) {
      for (let x = Math.max(0, Math.floor(l / across)) * across; x < Math.min(r, W); x += across) {
        out.push({ key: `hall/floor/${unit}`, picture, at: [x, y, across, across], part: 1 });
      }
    }
    return { tiles: [...out, ...this.walls], over: [], things: [] };
  }
}
