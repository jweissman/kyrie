import type { V } from './space';

// The colours of a figure by number, so that a mesh is drawn for many people, each in their own. cloth: what is worn on
// the body, and trim its edges; hem the foot of a cloak; the rest are as they are named.
export const Ink = { skin: 0, hair: 1, eye: 2, white: 3, lip: 4, cloth: 5, trim: 6, hose: 7, shoe: 8, cloak: 9,
  hood: 10,
  belt: 11, wood: 12, steel: 13, gold: 14, mail: 15, leather: 16, helm: 17, shield: 18, stone: 19, hem: 20 } as const;
export type Inks = Readonly<Record<keyof typeof Ink, V>>;
// The numbers a face is told by, each from -1 to 1 with 0 in the middle: how high the brow is, and how far its outer
// end is over the inner; how broad the jaw; how long the nose; how far the chin comes forward; how open the eyes; how
// full the cheeks; and the ears, round at 0 and pointed at 1. Channel 8 belongs to the body build.
// The third pixel ends with eye spacing, nose bridge and mouth width. The fourth sets the width at the temples,
// forehead height, fullness of the lips and width of the nose.
export const Trait = { brow: 0, slope: 1, jaw: 2, nose: 3, chin: 4, eyes: 5, cheeks: 6, ears: 7,
  spacing: 9, bridge: 10, mouth: 11, temples: 12, forehead: 13, lips: 14, breadth: 15 } as const;
export type Face = Readonly<Partial<Record<keyof typeof Trait, number>>>;
// parts: the meshes that are drawn of them, by name. beast: whether they are seen as a beast is, whose length lies
// along the floor (crowd-words). size: how broad and how tall they are, to a man's 1, and less than 4.
export interface Look { adult?: boolean; sitting?: string; inks: Inks; face?: Face; build?: 'woman' | 'man';
  parts: readonly string[];
  beast?: boolean;
  size?: readonly [wide: number, tall: number] }

// How each of many people looks, as a row of bytes: their colours, and then the numbers of their face.
export class Looks {
  static readonly colours = 24;
  // Beast flag, width and height in parts of 64, then the adult human flag.
  static readonly beast = 23;
  // One more displacement, shared by the body and the clothes cut on it.
  static readonly build = 8;
  static readonly wide = Looks.colours + 4;
  static readonly bare: readonly string[] = ['trunk', 'hands', 'legs', 'feet', 'head', 'hair'];
  static readonly plain: Inks = { skin: [205, 158, 122], hair: [74, 49, 34], eye: [46, 33, 28], white: [206, 190, 168],
    lip: [182, 122, 98], cloth: [122, 112, 98], trim: [92, 82, 70], hose: [84, 74, 64], shoe: [74, 54, 40],
    cloak: [88, 62, 46], hood: [96, 88, 78], belt: [70, 48, 32], wood: [112, 80, 52], steel: [158, 163, 168],
    gold: [204, 162, 84], mail: [112, 114, 118], leather: [98, 68, 44], helm: [134, 138, 142], shield: [120, 56, 42],
    stone: [150, 168, 196], hem: [88, 62, 46] };
  static row({ inks, adult, build, face = {}, beast = false, size = [1, 1] }: Look): number[] {
    const out = new Array<number>(this.wide * 4).fill(0);
    for (const [name, n] of Object.entries(Ink)) {
      for (const [i, v] of [...inks[name as keyof Inks], 255].entries()) { out[n * 4 + i] = v; }
    }
    const own = [beast ? 255 : 0, size[0] * 64, size[1] * 64, adult ? 255 : 0];
    for (const [i, v] of own.entries()) { out[this.beast * 4 + i] = Math.round(v); }
    for (const [name, n] of Object.entries(Trait)) {
      out[this.colours * 4 + n] = Math.round(128 + 127 * (face[name as keyof Face] ?? 0));
    }
    out[this.colours * 4 + this.build] = build === 'woman' ? 255 : 128;
    return out;
  }
}
