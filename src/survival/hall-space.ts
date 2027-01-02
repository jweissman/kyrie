import type { Ground, Place } from './hall-types';

// Distances and ways between places, in squares.
export class HallSpace {
  // How far off a blow lands, past the width of both.
  static readonly blow = 0.6;
  static far(a: Place, b: Place): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  // Whether a body could go straight from one place to another; and a thing that is in the air already.
  static treads(ground: Ground, from: Place, to: Place): boolean {
    return ground.treads ? ground.treads(from, to) : ground.clear(from, to);
  }
  static goes(ground: Ground, from: Place, to: Place): boolean {
    return ground.goes ? ground.goes(from, to) : ground.clear(from, to);
  }
  // Which way one place is from another, a length of one.
  static way([x, y]: Place, [a, b]: Place): Place {
    const far = Math.hypot(a - x, b - y);
    return far ? [(a - x) / far, (b - y) / far] : [1, 0];
  }
  // So far from one place toward another.
  static toward(from: Place, to: Place, by: number): Place {
    const part = by / (this.far(from, to) || 1);
    return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
  }
  // How near a line from one place to another comes to a third.
  static past([x, y]: Place, [tx, ty]: Place, at: Place): number {
    const [dx, dy] = [tx - x, ty - y], long = dx * dx + dy * dy;
    const part = long ? Math.max(0, Math.min(1, ((at[0] - x) * dx + (at[1] - y) * dy) / long)) : 0;
    return this.far([x + dx * part, y + dy * part], at);
  }
  // Where a line from one place to another, which comes within so far of a third, first does; or where it begins, if
  // that is within it already.
  static round([x, y]: Place, [tx, ty]: Place, [[ax, ay], far]: readonly [at: Place, far: number]): Place {
    const [dx, dy, ox, oy] = [tx - x, ty - y, x - ax, y - ay], long = dx * dx + dy * dy, half = ox * dx + oy * dy;
    const left = half * half - long * (ox * ox + oy * oy - far * far);
    const part = long && left > 0 ? Math.max(0, Math.min(1, (-half - Math.sqrt(left)) / long)) : 0;
    return [x + dx * part, y + dy * part];
  }
}
