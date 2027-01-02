import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space } from './space';

// Two borders let into the surface of the garment. The robe opens along a centre
// fold. On armour the band runs from one shoulder to the opposite hip.
interface Row { left: number[]; band: number[]; right: number[] }

export class Panels {
  constructor(private readonly by: Mesh) {}

  // Draw the front panels and return the two new points along the last seam.
  front(rings: number[][], coat: boolean, skirt = false): number[] {
    const count = rings[0]!.length, front = count / 4;
    const sides = Array.from({ length: count }, (_, i) => i).filter(i => i !== front && i !== front - 1);
    const rows = rings.map((ring, i) => {
      const across = coat ? [-0.68, -0.56, 0, 0.34, 0.76][i]! : 0;
      const width = coat ? 0.16 : skirt ? 0.18 + 0.026 * i : [0.15, 0.16, 0.16, 0.19, 0.3][i]!;
      return this.row(ring, across, width, coat);
    });
    for (let i = 1; i < rows.length; i++) {
      // At the top of the chest the sockets of the sleeves take the place of the sides.
      if (skirt || i < rows.length - 1) { this.by.tube(rings[i - 1]!, rings[i]!, sides); }
      const a = rows[i - 1]!, b = rows[i]!;
      this.join(a.left, b.left);
      this.join(a.right, b.right);
      this.join(a.band, b.band);
    }
    const last = rows.at(-1)!;
    return [last.left.at(-1)!, last.right[0]!];
  }
  private row(ring: number[], across: number, width: number, coat: boolean): Row {
    const { by } = this, i = ring.length / 4, mid = ring[i]!, centre = by.told(mid);
    const ink = coat ? Ink.belt : Ink.trim;
    const row: Row = { left: [ring[i - 1]!], band: [], right: [] };
    if (across > width) { row.left.push(mid); }
    for (const sign of [-1, 1]) {
      const t = across + sign * width, outside = by.told(ring[i + Math.sign(t)]!);
      const p = Space.between(centre.at, outside.at, Math.abs(t));
      const at = Space.plus(p, [ring.length === 12 ? 0.56 : coat ? 0.53 : 0.25, 0, 0]);
      const cloth = by.corner({ ...centre, at, dark: coat ? 0.88 : 0.7 });
      (sign < 0 ? row.left : row.right).push(cloth);
      row.band.push(by.corner({ ...centre, at, ink, dark: coat && sign < 0 ? 0.73 : 1.13 }));
      if (sign < 0 && Math.abs(across) < width) {
        row.band.push(by.corner({ ...centre, ink, dark: coat ? 1 : 0.5 }));
      }
    }
    if (across < -width) { row.right.push(mid); }
    row.right.push(ring[i + 1]!);
    return row;
  }
  // Where the band crosses the sternum, the centre point passes from one
  // panel to the next. Fan the wider row into the narrower one.
  private join(a: number[], b: number[]): void {
    if (a.length === b.length) { this.by.sheet(a, b); return; }
    const [wide, narrow] = a.length > b.length ? [a, b] : [b, a];
    this.by.face(wide[0]!, wide[1]!, narrow[0]!);
    this.by.face(narrow[0]!, wide[1]!, narrow[1]!);
    this.by.face(narrow[1]!, wide[1]!, wide[2]!);
  }
  // Raise the centre of the brass fitting from the three corners it joins.
  private fastening(triangle: number[]): void {
    const { by } = this, [a, b, c] = triangle.map(n => by.told(n));
    const mid = Space.between(Space.between(a!.at, b!.at, 0.5), c!.at, 0.33);
    const centre = by.corner({ ...a!, at: Space.plus(mid, [0.42, 0, 0.4]), ink: Ink.gold, dark: 1.25 });
    const rim = triangle.map(n => by.corner({ ...by.told(n), ink: Ink.gold, dark: 0.79 }));
    by.shut(rim, centre);
  }
  // Subdivide the adjoining collar or hem at the very same points, including
  // their bone weights. The seam stays closed through a twist or a stride.
  finish(last: number[], next: number[], cuts: number[], coat: boolean): void {
    const { by } = this, i = last.length / 4;
    const left = coat ? [last[i - 1]!, last[i]!] : [last[i - 1]!, cuts[0]!, last[i]!];
    const right = [last[i]!, ...(coat ? cuts : [cuts[1]!]), last[i + 1]!];
    this.join(left, [next[i - 1]!, next[i]!]);
    if (!coat) { this.join(right, [next[i]!, next[i + 1]!]); return; }
    by.face(right[0]!, right[1]!, next[i]!);
    by.face(right[1]!, next[i]!, next[i + 1]!);
    this.fastening([right[1]!, right[2]!, next[i + 1]!]);
    by.face(right[2]!, right[3]!, next[i + 1]!);
  }
}
