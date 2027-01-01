import type { V } from './space';

// The colours of a figure by number, so that a mesh is drawn for many people, each in their own.
export const Ink = { skin: 0, hair: 1, eye: 2, white: 3, lip: 4, cloth: 5, trim: 6, hose: 7, shoe: 8 } as const;
export type Inks = Readonly<Record<keyof typeof Ink, V>>;
// The numbers a face is told by, each from -1 to 1 with 0 in the middle: how high the brow is, and how far its outer end
// is over the inner; how broad the jaw; how long the nose; how far the chin comes forward; how open the eyes; how full
// the cheeks; and the ears, round at 0 and pointed at 1.
export const Trait = { brow: 0, slope: 1, jaw: 2, nose: 3, chin: 4, eyes: 5, cheeks: 6, ears: 7 } as const;
export type Face = Readonly<Partial<Record<keyof typeof Trait, number>>>;
export interface Look { inks: Inks; face?: Face }

// How each of many people looks, as a row of bytes: their colours, and then the numbers of their face.
export class Looks {
  static readonly colours = 16;
  static readonly wide = Looks.colours + 2;
  static readonly plain: Inks = { skin: [205, 158, 122], hair: [74, 49, 34], eye: [46, 33, 28], white: [206, 190, 168], lip: [182, 122, 98],
    cloth: [122, 112, 98], trim: [92, 82, 70], hose: [122, 112, 98], shoe: [205, 158, 122] };
  static row({ inks, face = {} }: Look): number[] {
    const out = new Array<number>(this.wide * 4).fill(0);
    for (const [name, n] of Object.entries(Ink)) { out.splice(n * 4, 4, ...inks[name as keyof Inks], 255); }
    for (const [name, n] of Object.entries(Trait)) { out[this.colours * 4 + n] = Math.round(128 + 127 * (face[name as keyof Face] ?? 0)); }
    return out;
  }
}
