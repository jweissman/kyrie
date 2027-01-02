import { Bare } from './bare';
import { Bone } from './bones';
import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space, type Turned, type V } from './space';
import type { Tailor } from './tailor';

// A ring about the head: how high and how far before its middle, how wide and how deep, and how much light reaches it.
type Ring = readonly [up: number, before: number, wide: number, deep: number, dark?: number];
// An arch over the head from one side to the other: how far before its middle; how wide and how high it is, and how
// high what it is round about.
type Arch = readonly [before: number, wide: number, high: number, middle: number];

// What is worn on the head: a hood, up or let down; a helm; and a crown. And the stones that go about it.
export class HeadsMesh {
  private readonly turned: Turned;
  private readonly head: V;
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    this.turned = to.j.face;
    this.head = to.j.head;
    by.part('hood', () => { this.hood(); }, true);
    by.part('cowl', () => { this.cowl(); }, true);
    by.part('helm', () => { this.helm(); }, true);
    by.part('crown', () => { this.crown(); }, true);
    by.part('stones', () => { for (let n = 0; n < 5; n++) { this.stone(n); } });
  }
  private at(off: V): V { return Space.off(this.head, this.turned, off); }
  private ring([up, before, w, d, dark = 1]: Ring, ink: number): number[] {
    return this.by.hoop({ ...this.turned, on: this.at([0, before, up]), w, d, dark, ink, bones: [Bone.head] }, 10);
  }
  private arch([before, wide, high, middle]: Arch, ink: number): number[] {
    return Array.from({ length: 9 }, (_, i) => {
      const t = (i / 4 - 1) * 2.35, low = Math.abs(i - 4) === 4;
      // Its lowest corners lie on the shoulders, and turn with the neck.
      return this.by.corner({ at: this.at([Math.sin(t) * wide, before, middle + Math.cos(t) * high]),
        on: this.at([0, before * 0.5, 0]), bones: low ? [Bone.head, Bone.neck, 0.5] : [Bone.head], ink,
          dark: low ? 0.8 : 1 });
    });
  }
  // The part of a hood that lies on the shoulders is the coat's own, a little further out, as a cloak's yoke is.
  // Up: over the crown from cheek to cheek, its edge a little before the brow, and its end fallen back.
  private hood(): void {
    const { by } = this, { hood: ink, trim } = Ink;
    this.to.over({ off: 1.9, ink }, true);
    const first: Arch = [8.4, 10.4, 14.6, 1.5];
    const arches = ([first, [1.5, 12, 17, 1], [-7, 11, 15.4, 0], [-13.4, 6.4, 8.4, 1]] as const).map(a => this.arch(a,
      ink));
    by.sheet(this.arch([9.2, 9.4, 13.4, 1.5], trim), this.arch(first, trim));
    for (let i = 1; i < arches.length; i++) { by.sheet(arches[i - 1]!, arches[i]!); }
    const last = arches.at(-1)!, end = by.corner({ at: this.at([0, -17.5, 1]), on: this.head, bones: [Bone.head],
      ink });
    for (let i = 1; i < last.length; i++) { by.face(last[i - 1]!, last[i]!, end); }
  }
  // Let down: it lies in a roll about the neck, with its end behind, between the shoulder blades.
  private cowl(): void {
    const { by, to, to: { j } } = this, { hood: ink } = Ink, { at, r, f } = Bare.spine(j, 6.9), { u } = j.high;
    const { blades } = to.over({ off: 1.9, ink }, true);
    const own = { r, f, ink, bones: [Bone.chest, Bone.neck, 0.35] as const };
    const low = by.hoop({ ...own, on: Space.plus(at, u, -2), w: 9.8, d: 10.6, push: -1.4, dark: 0.76 }, 9);
    const roll = by.hoop({ ...own, on: Space.plus(at, u, 1.8), w: 10, d: 11.2, push: -2.2 }, 9);
    for (const [index, lift] of [-0.8, -2.46, -1.1].entries()) {
      const i = index + 1;
      for (const n of [low[i]!, roll[i]!]) {
        const p = by.told(n);
        p.at = Space.plus(p.at, u, lift);
      }
    }
    to.limbs([low, roll, by.hoop({ ...own, on: Space.plus(at, u, 2.4), w: 7, d: 7.6, push: -1, dark: 0.7 }, 9)]);
    // The hanging fold returns to the yoke over the spine.
    const tip = blades[6]!, mid = by.corner({ at: Space.off(at, j.high, [0, -16.4, -4.6]),
      on: at, bones: [Bone.chest], ink, dark: 0.86 });
    for (let i = 5; i < 9; i++) { by.face(roll[i]!, roll[(i + 1) % 9]!, mid); }
    by.face(roll[5]!, mid, tip);
    by.face(mid, roll[0]!, tip);
  }
  // Round and close, over the brow and the nape, with a bar down the nose.
  private helm(): void {
    const { by, head } = this, { helm: ink, steel } = Ink, bones = [Bone.head] as const;
    const rings = [this.ring([7.6, -0.9, 10.5, 12.3], ink), this.ring([12.4, -1, 9, 10.4], ink),
      this.ring([16.4, -1.1, 5, 5.8], ink)];
    by.tube(this.ring([5.4, -0.9, 10.6, 12.4, 0.9], steel), this.ring([7.6, -0.9, 10.7, 12.5], steel));
    this.to.limbs(rings);
    by.shut(rings[2]!, by.corner({ at: this.at([0, -1.1, 18.6]), on: head, bones, ink }));
    const [a, b, c, d] = ([[-1.5, 11.4, 6], [1.5, 11.4, 6], [1, 13.2, -1], [-1, 13.2, -1]] as const).map(off =>
      by.corner({ at: this.at(off), on: head, bones, ink: steel })) as [number, number, number, number];
    by.face(a, b, c);
    by.face(a, c, d);
  }
  private crown(): void {
    const { by, head } = this, { gold: ink } = Ink, ring = this.ring([6.2, -0.6, 10.2, 11.6], ink);
    by.tube(ring, ring.map((_, i) => by.corner({ on: head, bones: [Bone.head], ink,
      at: this.at([Math.cos(i / 5 * Math.PI) * 10.6, Math.sin(i / 5 * Math.PI) * 12 - 0.6, i % 2 ? 9.2 : 12.6]) })));
  }
  // One of five, cut with eight faces, that go round the head by themselves (crowd-words).
  private stone(n: number): void {
    const { by } = this, t = n / 5 * 2 * Math.PI, { stone: ink } = Ink, long = n % 2 ? 2.6 : 3.4;
    const on = this.at([Math.cos(t) * 20, Math.sin(t) * 20, 5 + 2.4 * Math.sin(t * 2 + 1)]);
    const own = { on, bones: [Bone.round] as const, ink };
    by.apart();
    const ring = by.hoop({ ...own, r: [0, 1, 0], f: [1, 0, 0], w: 2, d: 2, dark: 1.15 }, 4);
    by.shut(ring, by.corner({ ...own, at: Space.plus(on, Space.up, long), dark: 1.3 }));
    by.shut(ring, by.corner({ ...own, at: Space.plus(on, Space.up, -long), dark: 0.9 }));
  }
}
