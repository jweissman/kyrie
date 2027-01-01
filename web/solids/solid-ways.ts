import type { V } from './solid-types';

// Sums of places and ways in a space of three.
export class Ways {
  static readonly plain: readonly [V, V, V] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  static less(a: V, b: V): V { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  static and(a: V, b: V): V { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  static dot(a: V, b: V): number { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  static unit(a: V): V {
    const long = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / long, a[1] / long, a[2] / long];
  }
  static cross(a: V, b: V): V {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  // So far along each of three ways.
  static along([x, y, z]: readonly [V, V, V], [a, b, c]: V): V {
    return [x[0] * a + y[0] * b + z[0] * c, x[1] * a + y[1] * b + z[1] * c, x[2] * a + y[2] * b + z[2] * c];
  }
}
