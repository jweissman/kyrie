import type { Face, Inks } from '../figure/inks';
import type { Member } from './peoples';

// The key is the painting id from the sittings, even when the person painted has another name in a campaign.
// A study from one view. The far side and the depth of the profile are judgements.
interface Likeness {
  build: 'woman' | 'man';
  face: Face;
  inks: Partial<Inks>;
  hair: string[];
  dress: Pick<Member, 'robe' | 'soldier' | 'arms' | 'body'>;
}

export class Likenesses {
  static readonly all = {
    'sitting-circe': {
      build: 'woman', hair: ['swept', 'waves', 'knot', 'earrings'], dress: { robe: true },
      face: { temples: -0.32, forehead: 0.18, breadth: -0.33, lips: 0.28,
        brow: 0.28, slope: 0.42, eyes: -0.85, spacing: 0.12, nose: 0.38, bridge: 0.48,
        cheeks: 0.5, mouth: 0.1, jaw: -0.82, chin: -0.22 },
      inks: { skin: [196, 133, 94], hair: [52, 33, 25], eye: [52, 34, 26], lip: [145, 70, 54],
        cloth: [40, 54, 58], trim: [153, 74, 60], hem: [214, 181, 133] },
    },
    'sitting-archer': {
      build: 'man', hair: [], dress: {},
      face: { temples: 0.14, forehead: 0.28, breadth: 0.72, lips: 0.88,
        brow: -0.24, slope: -0.22, eyes: -0.26, spacing: 0.5, nose: -0.47, bridge: -0.66,
        cheeks: 0.24, mouth: 0.74, jaw: -0.46, chin: 0.64 },
      inks: { skin: [130, 82, 57], hair: [35, 28, 25], eye: [42, 27, 19], lip: [117, 60, 47],
        cloth: [81, 79, 51], hose: [86, 66, 47], trim: [118, 96, 68] },
    },
    'sitting-diotima': {
      build: 'woman', hair: ['swept', 'knot', 'waves'], dress: { robe: true },
      face: { temples: 0.38, forehead: 0.34, breadth: 0.49, lips: -0.17,
        brow: 0.45, slope: -0.3, eyes: -0.46, spacing: 0.34, nose: 0.14, bridge: -0.36,
        cheeks: 0.84, mouth: 0.65, jaw: 0.12, chin: 0.56 },
      inks: { skin: [172, 110, 66], hair: [176, 159, 132], eye: [55, 36, 22], lip: [128, 56, 34],
        cloth: [215, 186, 137], trim: [62, 74, 70], hem: [69, 81, 79] },
    },
    'sitting-hector': {
      build: 'man', hair: ['trimmed', 'moustache', 'forelock'],
      dress: { soldier: true, body: 'leather', arms: 'spear' },
      face: { temples: 0.58, forehead: -0.34, breadth: -0.16, lips: -0.08,
        brow: -0.56, slope: 0.63, eyes: -0.42, spacing: -0.26, nose: 0.6, bridge: 0.82,
        cheeks: -0.52, mouth: 0.45, jaw: 0.72, chin: 0.42 },
      inks: { skin: [182, 122, 81], hair: [53, 38, 27], eye: [48, 32, 21], lip: [121, 66, 45],
        cloth: [82, 75, 67], leather: [121, 82, 47], trim: [147, 115, 68] },
    },
    'sitting-merlin': {
      build: 'man', hair: ['locks', 'full beard', 'moustache', 'cap'], dress: { robe: true },
      face: { temples: -0.46, forehead: 0.84, breadth: 0.39, lips: -0.26,
        brow: 0.16, slope: -0.28, eyes: -0.62, spacing: -0.22, nose: 0.95, bridge: 0.56,
        cheeks: -0.94, mouth: -0.25, jaw: -0.35, chin: 0.05, ears: 0.08 },
      inks: { skin: [195, 135, 92], hair: [189, 172, 144], eye: [68, 55, 40], lip: [143, 75, 53],
        cloth: [101, 67, 42], hood: [105, 49, 50], trim: [165, 120, 64] },
    },
    'sitting-bradamante': {
      build: 'woman', hair: ['coif', 'kerchief'], dress: { robe: true },
      face: { temples: -0.48, forehead: 0.17, breadth: -0.53, lips: -0.3,
        brow: -0.18, slope: 0.26, eyes: 0.06, spacing: -0.21, nose: 0.48, bridge: 0.63,
        cheeks: -0.22, mouth: -0.18, jaw: -0.33, chin: 0.42 },
      inks: { skin: [213, 156, 114], hair: [49, 30, 20], eye: [65, 43, 31], lip: [154, 88, 71],
        cloth: [100, 35, 31], trim: [174, 125, 70], hood: [212, 182, 136] },
    },
    'sitting-priest': {
      build: 'man', hair: ['scalp', 'trimmed', 'moustache'], dress: { robe: true },
      face: { temples: 0.18, forehead: 0.76, breadth: 0.36, lips: -0.4,
        brow: -0.56, slope: 0.4, eyes: -0.93, spacing: -0.04, nose: 0.76, bridge: 0.4,
        cheeks: -0.64, mouth: 0.22, jaw: 0.13, chin: 0.45, ears: 0.03 },
      inks: { skin: [156, 95, 61], hair: [77, 66, 57], eye: [40, 27, 19], lip: [102, 52, 41],
        cloth: [40, 41, 57], trim: [207, 172, 125] },
    },
    'sitting-smith': {
      build: 'man', hair: ['full beard', 'moustache', 'forelock'], dress: { body: 'leather' },
      face: { temples: 0.86, forehead: -0.35, breadth: 0.81, lips: -0.06,
        brow: -0.28, slope: 0.12, eyes: -0.48, spacing: 0.44, nose: -0.36, bridge: -0.48,
        cheeks: 0.82, mouth: 0.66, jaw: 0.78, chin: 0.22 },
      inks: { skin: [191, 125, 90], hair: [83, 55, 36], eye: [57, 55, 47], lip: [129, 69, 52],
        cloth: [213, 185, 146], leather: [80, 53, 36], trim: [139, 100, 65] },
    },
    'sitting-sappho': {
      build: 'woman', hair: ['swept', 'waves', 'forelock'], dress: { robe: true },
      face: { temples: 0.07, forehead: -0.22, breadth: -0.18, lips: 0.69,
        brow: 0.59, slope: -0.08, eyes: 0.39, spacing: 0.06, nose: -0.36, bridge: -0.09,
        cheeks: 0.57, mouth: -0.34, jaw: -0.53, chin: 0.13 },
      inks: { skin: [211, 144, 102], hair: [46, 29, 25], eye: [51, 28, 20], lip: [148, 65, 54],
        cloth: [134, 49, 45], trim: [137, 93, 97] },
    },
  } satisfies Record<string, Likeness>;
  static find(id: string): Likeness | undefined {
    return Object.hasOwn(this.all, id) ? this.all[id as keyof typeof this.all] : undefined;
  }
}
