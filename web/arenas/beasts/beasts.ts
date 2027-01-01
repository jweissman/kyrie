import type { Beast, Four, Two } from './kinds';

// Those that others are made from, each with its measures, in hundredths of a square at the size that it is most often.
const wolf: Four = { kind: 'four', high: 56, hump: 1.5, long: 46, girth: 18, deep: 25, croup: 0.97, waist: 0.66, limb: 0.95, neck: 17, rise: 0.4, droop: 0.56,
  head: 25, broad: 0.235, snout: 0.5, jaw: 0.45, ear: 8, ears: 'up', horn: 0, mane: 4, tail: 34, brush: 4.2, foot: 'paw', stoop: 0, blow: 'bite',
  colours: { hide: [104, 102, 100], under: [158, 150, 138], bare: [38, 34, 34], mane: [66, 64, 66], eye: [196, 158, 62] } };
const horse: Four = { kind: 'four', high: 104, hump: 2.5, long: 72, girth: 32, deep: 46, croup: 1, waist: 0.86, limb: 1.15, neck: 54, rise: 0.92, droop: 1.5,
  head: 44, broad: 0.185, snout: 0.56, jaw: 0.95, ear: 9, ears: 'up', horn: 0, mane: 7, tail: 52, brush: 4.5, foot: 'hoof', stoop: 0, blow: 'kick',
  colours: { hide: [96, 66, 48], under: [90, 64, 48], bare: [44, 36, 34], mane: [38, 30, 28] } };
const boar: Four = { kind: 'four', high: 54, hump: 5, long: 48, girth: 24, deep: 34, croup: 0.82, waist: 0.84, limb: 0.85, neck: 9, rise: 0.02, droop: 0.42,
  head: 32, broad: 0.24, snout: 0.5, jaw: 0.62, ear: 7, ears: 'up', horn: 8, horns: 'tusks', mane: 6, tail: 14, brush: 1, foot: 'hoof', stoop: 0, blow: 'gore',
  colours: { hide: [74, 58, 48], under: [92, 74, 62], bare: [58, 44, 42], mane: [40, 32, 30], horn: [214, 204, 180] } };
const ogre: Two = { kind: 'two', high: 176, girth: 66, deep: 56, wide: 84, hips: 52, belly: 7, arm: 82, leg: 68, limb: 2.7, neck: 9, head: 32, snout: 0.1, jaw: 1,
  ear: 7, ears: 'side', horn: 0, tail: 0, stoop: 0.4, holds: 'club', wears: 'cloth', blow: 'swing',
  colours: { hide: [116, 106, 86], under: [108, 98, 78], bare: [110, 94, 72], wear: [84, 62, 44], horn: [212, 200, 172] } };
const goblin: Two = { kind: 'two', high: 72, girth: 22, deep: 18, wide: 28, hips: 20, belly: 2.5, arm: 36, leg: 30, limb: 0.92, neck: 6, head: 20, snout: 0.22,
  jaw: 0.95, ear: 15, ears: 'side', horn: 0, tail: 0, stoop: 0.36, holds: 'blade', wears: 'coat', shield: true, blow: 'swing',
  colours: { hide: [112, 106, 68], under: [104, 98, 62], bare: [92, 84, 54], wear: [88, 58, 40], eye: [206, 62, 34] } };
const kobold: Two = { kind: 'two', high: 62, girth: 19, deep: 17, wide: 24, hips: 17, belly: 1.5, arm: 29, leg: 27, limb: 0.8, neck: 8, head: 17, snout: 0.62,
  jaw: 0.5, ear: 0, ears: 'side', horn: 8, tail: 36, stoop: 0.5, holds: 'spear', wears: 'cloth', blow: 'thrust',
  colours: { hide: [110, 62, 48], under: [150, 110, 80], bare: [84, 50, 42], wear: [92, 76, 54], horn: [206, 190, 160], eye: [226, 168, 52] } };
const skeleton: Two = { kind: 'two', high: 112, girth: 25, deep: 19, wide: 33, hips: 23, belly: 0, arm: 48, leg: 53, limb: 0.55, neck: 9, head: 20, snout: 0,
  jaw: 0.5, ear: 0, ears: 'side', horn: 0, tail: 0, stoop: 0.14, bare: true, holds: 'blade', blow: 'swing',
  colours: { hide: [206, 198, 176], under: [190, 180, 156], bare: [190, 180, 156], eye: [18, 14, 14] } };
const man: Two = { kind: 'two', high: 114, girth: 28, deep: 21, wide: 37, hips: 27, belly: 0.5, arm: 47, leg: 53, limb: 1.15, neck: 9, head: 20, snout: 0.12,
  jaw: 0.3, ear: 0, ears: 'side', horn: 0, tail: 0, stoop: 0.05, wears: 'coat', blow: 'swing',
  colours: { hide: [190, 150, 118], under: [180, 140, 110], bare: [190, 150, 118], wear: [84, 72, 60] } };
const gnoll: Two = { ...man, high: 128, girth: 32, wide: 42, limb: 1.3, stoop: 0.24, neck: 12, head: 24, snout: 0.62, jaw: 0.6, ear: 9, ears: 'up', wears: 'cloth',
  colours: { hide: [126, 104, 76], under: [150, 128, 98], bare: [60, 46, 40], wear: [78, 60, 44], eye: [196, 158, 62] } };
const bear: Four = { ...wolf, high: 82, hump: 9, long: 66, girth: 42, deep: 50, croup: 0.94, waist: 0.94, limb: 1.75, neck: 15, rise: 0.16, droop: 0.42, head: 35,
  broad: 0.37, snout: 0.36, jaw: 1, ear: 7, ears: 'round', mane: 0, tail: 6, brush: 3, blow: 'claw',
  colours: { hide: [72, 54, 42], under: [104, 82, 62], bare: [38, 30, 28] } };

const beasts = {
  wolf, boar, bear, horse, ogre, kobold, goblin, skeleton, man, gnoll,
  stag: { ...horse, high: 84, hump: 2, long: 58, girth: 23, deep: 32, waist: 0.8, limb: 0.72, neck: 36, rise: 1, droop: 1.25, head: 29, broad: 0.17, snout: 0.58,
    jaw: 0.42, ear: 11, ears: 'side', horn: 40, horns: 'antlers', mane: 0, tail: 8, brush: 2.6, blow: 'gore',
    colours: { hide: [122, 92, 66], under: [176, 154, 126], bare: [46, 38, 36], mane: [204, 186, 158], horn: [176, 150, 114] } },
  cat: { ...wolf, high: 66, hump: 1, long: 64, girth: 22, deep: 27, croup: 0.96, waist: 0.76, limb: 1.15, neck: 14, rise: 0.42, droop: 0.7, head: 24, broad: 0.34,
    snout: 0.34, jaw: 0.9, ear: 5, ears: 'round', mane: 0, tail: 56, brush: 2.2, blow: 'claw',
    colours: { hide: [158, 128, 84], under: [196, 178, 146], bare: [64, 44, 38], eye: [206, 172, 72] } },
  ox: { ...horse, high: 100, hump: 14, long: 74, girth: 42, deep: 56, croup: 0.9, waist: 0.84, limb: 1.25, neck: 18, rise: -0.05, droop: 0.75, head: 38, broad: 0.27,
    snout: 0.5, jaw: 0.9, ear: 8, ears: 'side', horn: 18, horns: 'bull', mane: 0, tail: 36, brush: 2, blow: 'gore',
    colours: { hide: [70, 52, 42], under: [60, 46, 38], bare: [40, 34, 32], mane: [44, 34, 30] } },
  elephant: { ...boar, high: 200, hump: 4, long: 118, girth: 84, deep: 104, croup: 0.94, waist: 0.96, limb: 2.5, neck: 22, rise: 0.25, droop: 1.25, head: 92,
    broad: 0.26, snout: 0.62, jaw: 0.4, ear: 46, ears: 'side', horn: 40, mane: 0, tail: 50, brush: 3,
    colours: { hide: [110, 106, 102], under: [100, 96, 92], bare: [96, 92, 90], mane: [70, 66, 64] } },
  goat: { ...horse, high: 62, hump: 1, long: 46, girth: 21, deep: 29, waist: 0.9, limb: 0.7, neck: 22, rise: 0.8, droop: 1.3, head: 23, broad: 0.19, jaw: 0.5, ear: 7,
    ears: 'side', horn: 16, horns: 'ram', mane: 0, tail: 8, brush: 2, blow: 'gore',
    colours: { hide: [158, 148, 130], under: [170, 160, 144], bare: [70, 60, 54], mane: [140, 130, 114], horn: [120, 104, 84] } },
  rat: { ...wolf, high: 24, hump: 2, long: 30, girth: 15, deep: 18, croup: 1.05, waist: 0.98, limb: 0.66, neck: 6, rise: 0.05, droop: 0.3, head: 18, broad: 0.25,
    snout: 0.52, jaw: 0.25, ear: 5, ears: 'round', mane: 0, tail: 42, brush: 1.2,
    colours: { hide: [92, 78, 66], under: [128, 112, 96], bare: [150, 108, 98], mane: [150, 108, 98], eye: [18, 12, 12] } },
  weasel: { ...wolf, high: 24, hump: 0, long: 48, girth: 11, deep: 13, croup: 1, waist: 0.92, limb: 0.6, neck: 16, rise: 0.5, droop: 0.6, head: 15, broad: 0.27,
    snout: 0.4, jaw: 0.4, ear: 3, ears: 'round', mane: 0, tail: 24, brush: 2.4,
    colours: { hide: [112, 78, 52], under: [190, 172, 142], bare: [48, 38, 34] } },
  lizard: { ...wolf, high: 27, hump: 0, long: 78, girth: 26, deep: 20, croup: 1, waist: 0.96, limb: 1.05, neck: 12, rise: 0, droop: 0.05, head: 36, broad: 0.21,
    snout: 0.66, jaw: 0.75, ear: 0, mane: 0, tail: 82, brush: 6,
    colours: { hide: [92, 96, 70], under: [136, 132, 100], bare: [70, 72, 54], eye: [190, 158, 60] } },
  ape: { ...ogre, high: 118, girth: 48, deep: 38, wide: 58, hips: 34, belly: 3, arm: 72, leg: 42, limb: 1.9, neck: 5, head: 26, snout: 0.24, jaw: 1, ear: 0, stoop: 0.62,
    holds: undefined, wears: undefined, colours: { hide: [52, 46, 44], under: [58, 50, 46], bare: [78, 66, 60] } },
  orc: { ...goblin, high: 120, girth: 36, deep: 27, wide: 49, hips: 30, belly: 2, arm: 54, leg: 52, limb: 1.5, neck: 7, head: 23, snout: 0.18, jaw: 1, ear: 8, stoop: 0.24,
    shield: undefined, colours: { hide: [104, 108, 84], under: [96, 100, 78], bare: [88, 90, 68], wear: [76, 60, 48], eye: [190, 66, 40] } },
  lizardman: { ...kobold, high: 126, girth: 36, deep: 30, wide: 46, hips: 31, belly: 2, arm: 55, leg: 52, limb: 1.5, neck: 13, head: 27, snout: 0.66, horn: 0, tail: 62, stoop: 0.32,
    holds: undefined, blow: 'claw', colours: { hide: [84, 100, 70], under: [138, 138, 102], bare: [70, 80, 58], wear: [88, 72, 50], eye: [214, 170, 62] } },
  giant: { ...ogre, high: 218, girth: 68, deep: 52, wide: 86, hips: 56, belly: 4, arm: 92, leg: 96, limb: 2.7, neck: 12, head: 36, jaw: 0.6, ear: 0, stoop: 0.16, wears: 'coat',
    colours: { hide: [164, 128, 100], under: [154, 120, 94], bare: [150, 116, 92], wear: [92, 74, 56] } },
  troll: { ...ogre, high: 178, girth: 46, deep: 36, wide: 62, hips: 34, belly: 0, arm: 102, leg: 78, limb: 1.9, neck: 14, head: 31, snout: 0.26, jaw: 0.95, ear: 12, stoop: 0.55,
    holds: undefined, blow: 'claw', colours: { hide: [92, 106, 82], under: [84, 96, 76], bare: [78, 88, 68], wear: [72, 58, 44], eye: [204, 176, 70] } },
  minotaur: { ...gnoll, high: 168, girth: 58, deep: 46, wide: 78, hips: 42, belly: 2, arm: 74, leg: 68, limb: 2.3, neck: 10, head: 36, snout: 0.5, jaw: 0.9, ear: 8, ears: 'side',
    horn: 22, stoop: 0.34, holds: 'club', colours: { hide: [88, 62, 46], under: [80, 58, 44], bare: [54, 42, 38], wear: [82, 64, 46], eye: [196, 70, 40] } },
  imp: { ...kobold, high: 60, girth: 18, deep: 15, wide: 24, arm: 32, leg: 28, head: 16, snout: 0.16, jaw: 0.6, ear: 8, horn: 7, tail: 34, stoop: 0.34, holds: undefined,
    wears: undefined, blow: 'claw', colours: { hide: [122, 50, 40], under: [112, 46, 38], bare: [80, 36, 32], eye: [230, 180, 60] } },
  golem: { ...ogre, high: 172, girth: 72, deep: 50, wide: 92, hips: 52, belly: 0, arm: 88, leg: 72, limb: 3, neck: 14, head: 30, snout: 0, jaw: 0.4, ear: 0, stoop: 0.1,
    holds: undefined, wears: undefined, colours: { hide: [122, 116, 106], under: [112, 106, 98], bare: [100, 96, 90] } },
  dead: { ...man, stoop: 0.3, girth: 25, limb: 0.95, jaw: 0.6, blow: 'claw',
    colours: { hide: [126, 128, 106], under: [112, 114, 96], bare: [108, 104, 88], wear: [78, 72, 62], eye: [214, 206, 170] } },
} satisfies Record<string, Beast>;
export class Beasts { static readonly all: Readonly<Record<keyof typeof beasts, Beast>> = beasts; }
