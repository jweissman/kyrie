import type { StructureLand } from './structure-types';

// A stand of trees, its exposed rock and the growth at its foot. Below ground the stone takes
// the place of a tree. A sheltered spot by fresh water has a different flora again.
export const landscapes = {
  forest: { rock: 'tor', low: 'bracken', tall: ['tree', 'blossom', 'oldtree'] },
  desert: { rock: 'hoodoo', low: 'pricklypear', tall: ['palm'] },
  snow: { rock: 'serac', low: 'heather', tall: ['fir'] },
  ash: { rock: 'basalt', low: 'fireweed', tall: ['cypress'] },
  shore: { rock: 'tidepool', low: 'bulrush', tall: ['willow', 'palm'] },
  under: { rock: 'flowstone', low: 'glowcaps', tall: [] },
} as const satisfies Record<StructureLand, { rock: string; low: string; tall: readonly string[] }>;

type Landscape = typeof landscapes[StructureLand];
export type Landform = Landscape['rock'];
export type WildPlant = Landscape['low'] | 'iris' | 'bamboo';
