import type { Box, Point, Side } from '../plan-types';
import type { Block } from './stand-types';

// A block turned on the page, and the other way about.
export class BlockTurn {
  // Turned so that what was at the foot of it is toward whoever comes from a side; and its left for its right.
  static of(block: Block, side: Side, mirror = false): Block {
    const { size: [W, H], at, doors, yards, walled } = block;
    return { ...block, size: side % 2 ? [W, H] : [H, W],
      at: new Map([...at].map(([id, box]) => [id, this.box(box, block.size, [side, mirror])])),
      ...yards && { yards: yards.map(y => this.box(y, block.size, [side, mirror])) },
      ...walled && { walled: walled.map(y => this.box(y, block.size, [side, mirror])) },
      doors: doors.map(d => ({ ...d, at: this.point(d.at, block.size, [side, mirror]),
        ...d.more && { more: d.more.map(p => this.point(p, block.size, [side, mirror])) } })) };
  }
  private static point([x, y]: Point, size: Point, how: readonly [Side, boolean]): Point {
    const [u, v] = this.box([x, y, 1, 1], size, how);
    return [u, v];
  }
  private static box([x, y, w, h]: Box, [W, H]: Point, [side, mirror]: readonly [Side, boolean]): Box {
    const u = mirror ? W - x - w : x;
    return side === 3 ? [u, y, w, h] : side === 0 ? [H - y - h, u, h, w]
      : side === 1 ? [W - u - w, H - y - h, w, h] : [y, W - u - w, h, w];
  }
  // Whether the first room of it is at that edge of it which is toward whoever comes from a side.
  static near({ first, at, size: [W, H] }: Block, side: Side): boolean {
    const [x, y, w, h] = at.get(first)!;
    return side === 0 ? x === 0 : side === 1 ? y === 0 : side === 2 ? x + w === W : y + h === H;
  }
  // Moved so far across and down.
  static moved(block: Block, [dx, dy]: Point): Block {
    return { ...block, at: new Map([...block.at].map(([id, [x, y, w, h]]) => [id, [x + dx, y + dy, w, h]])),
      doors: block.doors.map(d => ({ ...d, at: [d.at[0] + dx, d.at[1] + dy],
        ...d.more && { more: d.more.map(([x, y]): Point => [x + dx, y + dy]) } })),
      ...block.walled && { walled: block.walled.map(([x, y, w, h]): Box => [x + dx, y + dy, w, h]) },
      ...block.yards && { yards: block.yards.map(([x, y, w, h]): Box => [x + dx, y + dy, w, h]) } };
  }
}
