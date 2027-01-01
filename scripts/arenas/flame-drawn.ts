import type { Strip } from 'kyr-cartographer';

// A flame on the end of a taper, as it is carried, with its light about it: painted straight to its points, since the
// light is on the air and on nothing else. It throws no shadow.
export class FlameDrawn {
  private static readonly across = 1.7;
  // How far the flame is over the hand, in squares.
  private static readonly over = 0.2;
  static strip(unit = 48): Strip {
    const wide = Math.round(this.across * unit), tall = wide, rgba = new Uint8ClampedArray(wide * tall * 2 * 4);
    for (let j = 0; j < tall; j++) {
      for (let i = 0; i < wide; i++) {
        rgba.set(this.point((i + 0.5 - wide / 2) / unit, (j + 0.5 - tall / 2) / unit), (j * wide + i) * 4);
      }
    }
    return { wide, tall: tall * 2, rgba, unit, size: [wide, tall], foot: [wide / 2, tall / 2 + this.over * unit],
      turns: 1 };
  }
  // What is so far across and down from the heart of the flame.
  private static point(x: number, y: number): [number, number, number, number] {
    // It is broadest a little above its foot, and comes to a point.
    const up = (0.05 - y) / 0.17, broad = up > 0 && up < 1 ? 0.045 * Math.sqrt(up) * (1 - up) * 2.6 : 0;
    if (Math.abs(x) < broad) {
      return Math.abs(x) < broad * 0.5 && up < 0.6 ? [255, 244, 212, 255] : [255, 196, 104, 255];
    }
    if (Math.abs(x) < 0.022 && y >= 0.045 && y < this.over + 0.05) { return [222, 206, 170, 255]; }
    const far = Math.max(0, 1 - Math.hypot(x, y) / (this.across / 2));
    return [255, 184, 100, 120 * far ** 2.4];
  }
}
