import type { StructureMass } from 'kyr-cartographer';
import { BuiltCrane } from './built-crane';
import type { Faces, How, U, V } from './built-mesh';
import { BuiltParts } from './built-parts';
import { BuiltShip } from './built-ship';
import { Extent } from './extent';

type Box = readonly [x: number, y: number, wide: number, deep: number];

// What is made and is no building: each by the box that it stands in, and from how high to how high.
export class BuiltForms {
  private readonly of: BuiltParts;
  constructor(mesh: Faces, how: Pick<How, 'thing' | 'own'>, between: U) { this.of = new BuiltParts(mesh, how,
    between); }
  put(form: NonNullable<StructureMass['form']>, { outline, from, to }: StructureMass): void {
    const [l, r] = Extent.of(outline.map(p => p[0])), [t, b] = Extent.of(outline.map(p => p[1]));
    const box = [l, t, r - l, b - t] as const, up = [from, to] as const;
    switch (form) {
      case 'ship': new BuiltShip(this.of, box, [from, from + 4, to]).put(); return;
      case 'crane': new BuiltCrane(this.of, box, up).put(); return;
      case 'scales': this.scales(box, up); return;
      case 'jars': this.jars(box, up); return;
      case 'sail': this.sail(box, up); return;
      case 'line': this.line(box, up); return;
      case 'posts': this.posts(box, up); return;
      case 'rim': this.rim(box, up); return;
      case 'rail': this.rail(box, up);
    }
  }
  // A great balance: a post, a beam across, and a board on four ropes at either end, one of them laden.
  private scales([x, y, wide, deep]: Box, [from, to]: U): void {
    const { of } = this, mid = [x + wide / 2, y + deep / 2] as const, high = to - 0.4, far = wide / 2 - 0.8;
    of.beam([...mid, from], [...mid, to], [0.34, 0.34], 'bark');
    for (const a of [-1, 1]) {
      of.beam([mid[0] + a * 0.9, mid[1], from], [...mid, from + 1.3], [0.2, 0.2], 'bark');
      const end = [mid[0] + a * far, mid[1]] as const, low = from + (a < 0 ? 0.35 : 0.75), up = high - a * 0.2;
      of.beam([...mid, high], [...end, up], [0.2, 0.26], 'bark');
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        of.beam([...end, up], [end[0] + i * 0.7, end[1] + j * 0.55, low], [0.05, 0.05], 'rope');
      }
      of.beam([end[0] - 0.8, end[1], low], [end[0] + 0.8, end[1], low], [1.3, 0.1], 'boards');
      if (a < 0) {
        for (const i of [-0.38, 0.38]) { BuiltShip.jar(of, [end[0] + i, end[1], low + 0.05], 1.1); }
      } else {
        for (const [i, j] of [[-0.35, 0], [0.3, 0.1], [0, 0]] as const) {
          of.turned([end[0] + i, end[1] + j], [[0.26, low], [0.28, low + 0.3], [0.1, low + 0.36], [0.1, low + 0.5]],
            'lead');
        }
      }
    }
  }
  // As many as there is room for, in ranks.
  private jars([x, y, wide, deep]: Box, [from, to]: U): void {
    const high = to - from, each = high * 0.72, [many, rows] = [wide, deep].map(n => Math.max(1, Math.floor(n / each)));
    for (let j = 0; j < rows!; j++) {
      for (let i = 0; i < many!; i++) {
        BuiltShip.jar(this.of, [x + (i + 0.5) * wide / many!, y + (j + 0.5) * deep / rows!, from], high);
      }
    }
  }
  // A sail laid out flat on a floor to be sewn, its edge turned up a little here and there.
  private sail([x, y, wide, deep]: Box, [from]: U): void {
    const { of } = this, line = [[x, y, from + 0.04], [x + wide, y + 0.3, from + 0.04], [x + wide - 0.5, y + deep,
      from + 0.04],
      [x + 0.3, y + deep - 0.2, from + 0.04]] as const;
    of.plate(line, line.map(([a, b]) => [a, b] as const), 'canvas', [0, 0, 1]);
    of.beam([x + wide * 0.1, y + 0.2, from + 0.14], [x + wide * 0.55, y + 0.3, from + 0.14], [0.5, 0.26], 'canvas');
    of.run([...line, line[0]].map(([a, b, z]) => [a, b, z + 0.03] as const), [0.09, 0.06], 'rope');
  }
  // Cloth hung to dry between two posts.
  private line([x, y, wide, deep]: Box, [from, to]: U): void {
    const { of } = this, mid = y + deep / 2, top = to - 0.1, many = Math.max(1, Math.floor(wide / 1.3));
    for (const at of [x, x + wide]) { of.beam([at, mid, from], [at, mid, to], [0.14, 0.14], 'bark'); }
    of.beam([x, mid, top], [x + wide, mid, top], [0.05, 0.05], 'rope');
    for (let i = 0; i < many; i++) {
      const l = x + 0.2 + i * (wide - 0.4) / many, r = l + (wide - 0.4) / many - 0.2, low = from + 0.5 + 0.2 * (i % 2);
      const hung = [[l, mid, top], [r, mid, top], [r - 0.05, mid + 0.1, low], [l + 0.05, mid + 0.1, low]] as const;
      of.plate(hung, hung.map(([a, , z]) => [a, z] as const), i % 3 === 1 ? 'cloth' : 'canvas', [0, 1, 0.1]);
    }
  }
  // Under the edges of a gallery or about a platform: along the sides that are long, with a brace to each.
  private posts([x, y, wide, deep]: Box, [from, to]: U): void {
    const { of } = this, many = Math.max(1, Math.round(wide / 3.4)), rows = deep > 2 ? [y + 0.2,
      y + deep - 0.2] : [y + deep - 0.2];
    for (const row of rows) {
      for (let i = 0; i <= many; i++) {
        const at = x + 0.2 + i * (wide - 0.4) / many;
        of.beam([at, row, from], [at, row, to], [0.28, 0.28], 'bark');
        for (const way of [i ? -1 : 0, i < many ? 1 : 0]) {
          if (way) { of.beam([at, row, to - 1.1], [at + way * 0.9, row, to - 0.25], [0.16, 0.16], 'bark'); }
        }
      }
    }
  }
  // The boards' ends and the beam under them, which is the edge of a floor as it is seen from beneath.
  private rim([x, y, wide, deep]: Box, [from, to]: U): void {
    const { of } = this, mid = (from + to) / 2, along = wide > deep;
    of.beam([along ? x : x + wide / 2, along ? y + deep / 2 : y, mid], [along ? x + wide : x + wide / 2,
      along ? y + deep / 2 : y
      + deep, mid], [Math.min(wide, deep), to - from], 'bark');
  }
  private rail(box: Box, [from, to]: U): void {
    const { of } = this, long = Math.max(box[2], box[3]), many = Math.max(1, Math.round(long / 1.4));
    for (const z of [to - 0.05, from + (to - from) * 0.5]) { of.beam(BuiltForms.along(box, 0, z),
      BuiltForms.along(box, 1, z), [0.1, 0.1], 'bark'); }
    for (let i = 0; i <= many; i++) { of.beam(BuiltForms.along(box, i / many, from), BuiltForms.along(box, i / many,
      to), [0.12, 0.12], 'bark'); }
  }
  // A place along the middle of a box, by how far along it is, of one.
  private static along([x, y, wide, deep]: Box, t: number, z: number): V {
    return wide > deep ? [x + wide * t, y + deep / 2, z] : [x + wide / 2, y + deep * t, z];
  }
}
