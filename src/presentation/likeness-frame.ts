import type { Face, Portrait } from '../ports/presentation-resources';

// A likeness held in a round frame by its face (the owner, 4 December: "Please be sure party member's portraits are
// aligned with their containers; I keep seeing issues there"; OR-7412): the company's portraits are paintings whose
// face sits where the painter put it (a player character's crop at 42-61% across and 25-50% down, pcs.json's at; an
// old master's half-length at its focus), and a frame that only covers its circle with the painting left a face high
// and to one side of it, small, the crown cut by the curve. Held instead in two steps, by the face alone and whatever
// the painting's shape: the painting covers the frame at the face's own point (object-position: the face then lies
// at the same fraction of the frame on either axis, however much of the painting overflows it), and is drawn larger
// about the point that brings the face to the frame's middle, as near as covering the frame still allows (the origin
// kept within the frame, the painting covers it whole). Every client that draws a member's face round draws it so.
export interface LikenessFrame {
  src: string;
  // object-position and transform-origin, as percentages; the scale the painting is drawn at.
  position: string; origin: string; zoom: number;
  // Where the face comes to in the frame, as a fraction across and down (0.5 the middle): what the frame achieved.
  face: [number, number];
}
export class LikenessFrames {
  // A player character's portrait is a head-and-shoulders crop; an old master's painting is the sitter half-length, its
  // face smaller in it.
  static readonly zoom = { crop: 1.5, painting: 2 } as const;
  // A member's likeness: the painting chosen to be them, else the portrait of their calling and people.
  static of(member: { portrait?: Portrait; face?: Face }): LikenessFrame | undefined {
    const p = member.portrait;
    if (p) {
      const crop = /(^|\/)pcs\//.test(p.src);
      return this.held(p.src, [(p.across ?? 50) / 100, p.focus / 100], crop ? this.zoom.crop : this.zoom.painting);
    }
    const f = member.face;
    return f ? this.held(f.medium, f.at ?? [0.5, 0.4], this.zoom.crop) : undefined;
  }
  // The face at (x, y) of the frame, drawn `zoom` times larger about the origin that brings it to the middle:
  // o + z(p - o) = 0.5, so o = (zp - 0.5) / (z - 1), kept within [0, 1] (beyond it the painting would leave the frame
  // bare).
  static held(src: string, at: readonly [number, number], zoom: number): LikenessFrame {
    const [x, y] = at.map(v => this.unit(v)) as [number, number];
    const [ox, oy] = [this.unit((zoom * x - 0.5) / (zoom - 1)), this.unit((zoom * y - 0.5) / (zoom - 1))];
    return { src, position: `${this.pct(x)} ${this.pct(y)}`, origin: `${this.pct(ox)} ${this.pct(oy)}`, zoom,
      face: [this.round(ox + zoom * (x - ox)), this.round(oy + zoom * (y - oy))] };
  }
  private static unit(v: number): number { return Math.min(1, Math.max(0, v)); }
  private static pct(v: number): string { return `${Math.round(v * 1000) / 10}%`; }
  private static round(v: number): number { return Math.round(v * 1000) / 1000; }
}
