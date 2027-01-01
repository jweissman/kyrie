import type { Place } from './hall-types';

// Distances and ways between places, in squares.
export class HallSpace {
  // How far off a blow lands, past the width of both.
  static readonly blow = 0.6;
  static far(a: Place, b: Place): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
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
}
