export type V = readonly [number, number, number];
// Which way somebody is turned at a part of them: before them, to their right, and up along them.
export interface Turned { f: V; r: V; u: V }

// Places and ways in space, in hundredths of a square: east, south, and up. And the eye and the light, which are those
// of the floor's own things (Surface, in the cartographer).
export class Space {
  // A thing one square high is drawn so many squares up the page.
  static readonly rise = 1.15;
  private static readonly long = Math.hypot(1, Space.rise);
  // Toward the eye; and what is up the page to it.
  static readonly eye: V = [0, Space.rise / Space.long, 1 / Space.long];
  static readonly page: V = [0, -1 / Space.long, Space.rise / Space.long];
  static readonly lamp: V = [-0.63, -0.1, 0.97];
  static readonly up: V = [0, 0, 1];
  static plus(a: V, b: V, by = 1): V { return [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by]; }
  // A place told from another by somebody's own turning: so far to their right, before them, and up along them.
  static off(on: V, { r, f, u }: Turned, [right, before, high]: V): V {
    return this.plus(this.plus(this.plus(on, r, right), f, before), u, high);
  }
  
  static from(a: V, b: V): V { return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; }
  static between(a: V, b: V, part: number): V { return this.plus(a, this.from(a, b), part); }
  static dot(a: V, b: V): number { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  static cross(a: V, b: V): V {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  static unit(a: V): V {
    const long = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / long, a[1] / long, a[2] / long];
  }
  // One way, less whatever of it lies along another.
  static square(a: V, along: V): V { return this.unit(this.plus(a, along, -this.dot(a, along))); }
  static turn(a: V, about: V, by: number): V {
    const c = Math.cos(by), s = Math.sin(by), [x, y, z] = this.cross(about, a), k = this.dot(about, a) * (1 - c);
    return [a[0] * c + x * s + about[0] * k, a[1] * c + y * s + about[1] * k, a[2] * c + z * s + about[2] * k];
  }
  // Somebody facing so by the compass of the page, and bent forward so far.
  static turned(facing: number, bent = 0): Turned {
    const c = Math.cos(facing), s = Math.sin(facing), d = Math.cos(bent), e = Math.sin(bent);
    return { f: [c * d, s * d, -e], r: [-s, c, 0], u: [c * e, s * e, d] };
  }
  // How much of a step up or down the page is seen so high up: all of it at the feet, which are where the floor has
  // them, and less above, so that shoulders and head are seen as from before them and not sheared as the floor is.
  static flat(high: number): number {
    return high < 6 ? 1 : high < 46 ? 1 - 0.3 * (high - 6) / 40 : Math.max(0.46, 0.7 - 0.24 * (high - 46) / 34);
  }
}
