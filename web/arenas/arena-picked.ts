import { Pointing, type Point, type Pointed } from 'kyr-cartographer';

// Which of the things on a drawn floor answers. From far off a room does; a thing does once it is drawn large enough to
// be pointed at, so that what is pointed at follows the zoom and a small thing never takes the answer from under a hand
// that could not have meant it.
export class ArenaPicked {
  // How long the longer side of a thing must be in the view, in points of the page, before it answers.
  static readonly large = 28;
  // How far off a thing may be, in squares, and still be what somebody stands by.
  private static readonly near = 1.6;
  // Where the arena is one room, that room is the arena, and nothing answers for it.
  static at(all: readonly Pointed[], at: Point, scale: number): Pointed | undefined {
    return Pointing.at(all.filter(p => p.what !== 'room' && this.long(p) * scale >= this.large), at) ?? this.room(all, at);
  }
  private static room(all: readonly Pointed[], at: Point): Pointed | undefined {
    const rooms = all.filter(p => p.what === 'room');
    return rooms.length > 1 ? Pointing.at(rooms, at) : undefined;
  }
  private static long({ outline }: Pointed): number {
    const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
    return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  }
  // What somebody at a place stands by: the nearest thing before them or beside them, or the room they are in.
  static by(all: readonly Pointed[], [x, y]: Point, facing: number): Pointed | undefined {
    let best: Pointed | undefined, least = this.near;
    for (const p of all) {
      if (p.what === 'room') { continue; }
      const [l, t, w, h] = p.at, dx = Math.max(l, Math.min(l + w, x)) - x, dy = Math.max(t, Math.min(t + h, y)) - y;
      const far = Math.hypot(dx, dy), behind = far > 0.1 && (dx * Math.cos(facing) + dy * Math.sin(facing)) / far < -0.3;
      if (!behind && far < least) { [best, least] = [p, far]; }
    }
    return best ?? this.room(all, [x, y]);
  }
}
