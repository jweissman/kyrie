import type { Substance } from './effect-types';

// The substances, a few plain values each: a new one is a new line here and no new code (DR-688).
export const substances: Readonly<Record<string, Substance>> = {
  fire: { colours: [[92, 14, 6], [200, 56, 12], [244, 132, 40], [255, 212, 132]], strong: 1, hides: 0.88,
    rises: 3.1, widens: 0.35, sways: 0.4, grain: { size: 0.6, long: 2.6, ragged: 1.05, speed: 1.05 },
    light: { colour: [255, 160, 34], reach: 12, bright: 1.25, wavers: 0.7 },
    behind: ['smoke', 'coals'], before: ['embers'] },
  coals: { colours: [[44, 12, 8], [120, 26, 8], [214, 82, 22], [250, 156, 66]], strong: 0.9, hides: 0.9, broad: 1.22,
    least: 12, rises: 0.05, widens: 1, sways: 0, grain: { size: 0.5, long: 1, ragged: 0.6, speed: 0.16 } },
  smoke: { colours: [[52, 48, 52], [64, 60, 64], [80, 75, 78], [98, 92, 94]], strong: 0.26, hides: 1,
    rises: 8, widens: 1.9, sways: 1.3, starts: 0.45,
    grain: { size: 1.3, long: 1.5, ragged: 0.8, speed: 0.5 } },
  // Beaten out of a coat, or off a floor.
  dust: { colours: [[92, 82, 72], [122, 110, 97], [150, 137, 121], [176, 163, 146]], strong: 0.9, hides: 1,
    rises: 0.3, widens: 1.3, sways: 0.1, grain: { size: 0.62, long: 1, ragged: 1.7, speed: 0.3, gaps: 0.5 } },
  embers: { colours: [[190, 54, 10], [255, 120, 30], [255, 178, 80], [255, 236, 190]], strong: 1, hides: 0.4, least: 3,
    rises: 4.6, widens: 1.5, sways: 0.7, grain: { size: 0.5, long: 1, ragged: 0, speed: 0.8, loose: 1 } },
  mist: { colours: [[150, 160, 180], [172, 181, 198], [194, 202, 215], [214, 220, 230]], strong: 0.5, hides: 1,
    rises: 0.05, widens: 1, sways: 0, lies: true, shy: 1,
    grain: { size: 0.3, long: 0.62, ragged: 1.2, speed: 0.035, aside: 1.6, gaps: 0.85 } },
  frost: { colours: [[70, 110, 160], [126, 176, 214], [190, 224, 240], [244, 252, 255]], strong: 0.85, hides: 0.7,
    rises: 0.25, widens: 1.1, sways: 0.05, grain: { size: 0.42, long: 1, ragged: 0.7, speed: 0.06, sharp: 1 },
    light: { colour: [150, 200, 255], reach: 5, bright: 0.4, wavers: 0.15 } },
  // Force is light made hard: nearly white at its heart, with a clean edge and little grain.
  force: { colours: [[46, 62, 168], [104, 130, 255], [182, 202, 255], [250, 252, 255]], strong: 1, hides: 0.35,
    rises: 0.05, widens: 1, sways: 0, grain: { size: 0.9, long: 1, ragged: 0.3, speed: 1.3 },
    light: { colour: [126, 154, 255], reach: 9, bright: 0.45, wavers: 0 } },
  water: { colours: [[9, 13, 27], [52, 53, 66], [112, 108, 112], [196, 214, 236]], strong: 1, hides: 0.6,
    rises: 0.1, widens: 1.05, sways: 0.1, grain: { size: 0.7, long: 1, ragged: 0.3, speed: 1 } },
};
