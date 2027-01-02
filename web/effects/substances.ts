import type { Substance } from './effect-types';

// The substances, a few plain values each: a new one is a new line here and no new code (DR-688).
export const substances: Readonly<Record<string, Substance>> = {
  fire: { colours: [[92, 14, 6], [200, 56, 12], [244, 132, 40], [255, 212, 132]], strong: 1, hides: 0.88,
    flame: { wide: 1.25, high: 3.1, sparks: 3 },
    rises: 3.1, widens: 0.35, sways: 0.4, grain: { size: 0.6, long: 2.6, ragged: 1.05, speed: 1 },
    light: { colour: [255, 160, 34], reach: 12, bright: 1.25, wavers: 0.7 },
    behind: ['smoke', 'coals'] },
  // Fire that is thrown, and does not stand and burn: it goes up less than it goes out.
  flare: { colours: [[110, 20, 8], [214, 70, 16], [250, 150, 50], [255, 232, 170]], strong: 1, hides: 0.75,
    rises: 0.8, widens: 0.8, sways: 0.2, grain: { size: 0.55, long: 1.3, ragged: 1.1, speed: 1.2 },
    light: { colour: [255, 160, 34], reach: 12, bright: 0.9, wavers: 0.3 } },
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
  // The same in the air, blown: a white breath and no edges.
  cold: { colours: [[84, 124, 172], [140, 184, 218], [196, 226, 242], [244, 252, 255]], strong: 0.8, hides: 0.55,
    rises: 0.3, widens: 1.3, sways: 0.1, grain: { size: 0.5, long: 0.6, ragged: 1.3, speed: 0.5, gaps: 0.35 },
    light: { colour: [150, 200, 255], reach: 5, bright: 0.4, wavers: 0 } },
  // Force is light made hard: nearly white at its heart, with a clean edge and little grain.
  force: { colours: [[46, 62, 168], [104, 130, 255], [182, 202, 255], [250, 252, 255]], strong: 1, hides: 0.35,
    rises: 0.05, widens: 1, sways: 0, grain: { size: 0.9, long: 1, ragged: 0.3, speed: 1.3 },
    light: { colour: [126, 154, 255], reach: 9, bright: 0.45, wavers: 0 } },
  // What the mage's missiles are made of: a white heart in violet, which nothing else in a hall is.
  arcane: { colours: [[92, 28, 190], [170, 84, 250], [232, 176, 255], [255, 252, 255]], strong: 1, hides: 0.3,
    rises: 0.05, widens: 1, sways: 0, grain: { size: 0.9, long: 1, ragged: 0.35, speed: 1.3 },
    light: { colour: [182, 112, 255], reach: 9, bright: 0.7, wavers: 0 } },
  // Gold that lies on a floor, and the eyes of whatever is hunting there: each a small light of its own.
  gold: { colours: [[168, 96, 20], [238, 170, 56], [255, 222, 130], [255, 250, 226]], strong: 1, hides: 0.5,
    rises: 0.05, widens: 1, sways: 0, grain: { size: 1.4, long: 1, ragged: 0.15, speed: 0.4 },
    light: { colour: [255, 178, 60], reach: 5.6, bright: 1.1, wavers: 0 } },
  eyes: { colours: [[190, 52, 10], [255, 120, 36], [255, 196, 110], [255, 244, 214]], strong: 1, hides: 0.6,
    rises: 0.05, widens: 1, sways: 0, grain: { size: 2, long: 1, ragged: 0.05, speed: 0 } },
  // Of whatever is about to hurt whoever plays, and of nothing else.
  dread: { colours: [[140, 16, 8], [226, 48, 22], [255, 112, 66], [255, 214, 190]], strong: 1, hides: 0.6,
    rises: 0.05, widens: 1, sways: 0, grain: { size: 2, long: 1, ragged: 0.05, speed: 0 },
    light: { colour: [255, 64, 34], reach: 3, bright: 1.1, wavers: 0 } },
  // The same stood on its edge, as a wall of it is: a thin light that goes up.
  veil: { colours: [[46, 62, 168], [92, 116, 236], [150, 174, 250], [214, 224, 255]], strong: 0.5, hides: 0.3,
    rises: 6, widens: 1, sways: 0, grain: { size: 1.4, long: 3, ragged: 0.25, speed: 0.35 },
    light: { colour: [126, 154, 255], reach: 9, bright: 0.45, wavers: 0 } },
  lightning: { colours: [[70, 48, 170], [146, 124, 255], [212, 204, 255], [255, 253, 255]], strong: 1, hides: 0.2,
    rises: 0.05, widens: 1, sways: 0, grain: { size: 0.8, long: 1, ragged: 0.5, speed: 1.6 },
    light: { colour: [168, 146, 255], reach: 9, bright: 0.5, wavers: 0 } },
  radiance: { colours: [[150, 96, 30], [232, 176, 78], [255, 224, 150], [255, 250, 232]], strong: 0.65, hides: 0.2,
    rises: 2.4, widens: 0.8, sways: 0.1, grain: { size: 0.9, long: 3, ragged: 0.5, speed: 0.5 },
    light: { colour: [255, 214, 130], reach: 9, bright: 0.5, wavers: 0.1 } },
  // A foul air, and no fire: it gives no light.
  poison: { colours: [[38, 52, 20], [70, 94, 34], [110, 140, 54], [150, 176, 84]], strong: 0.55, hides: 1,
    rises: 0.8, widens: 1.5, sways: 0.3, grain: { size: 1, long: 1, ragged: 1.2, speed: 0.12, gaps: 0.5 } },
  water: { colours: [[9, 13, 27], [52, 53, 66], [112, 108, 112], [196, 214, 236]], strong: 1, hides: 0.6,
    rises: 0.1, widens: 1.05, sways: 0.1, grain: { size: 0.7, long: 1, ragged: 0.3, speed: 1 } },
  // The light of fire, with nothing to be seen of what gives it, for a fire that is drawn by its own program (DR-717).
  'light of fire': { colours: [[110, 18, 6], [214, 66, 14], [250, 146, 46], [255, 230, 166]], strong: 0, hides: 0,
    rises: 0, widens: 1, sways: 0, grain: { size: 1, long: 1, ragged: 0, speed: 0 },
    light: { colour: [255, 106, 14], reach: 0, bright: 1, wavers: 0 } },
  // The light of Magic Missile, with nothing to be seen of what gives it: nearly white, and its rim alone is violet.
  'light of magic': { colours: [[92, 28, 190], [170, 84, 250], [232, 176, 255], [255, 252, 255]], strong: 0, hides: 0,
    rises: 0, widens: 1, sways: 0, grain: { size: 1, long: 1, ragged: 0, speed: 0 },
    light: { colour: [214, 186, 255], reach: 0, bright: 1, wavers: 0 } },
  'light of cold': { colours: [[30, 60, 120], [90, 140, 200], [170, 210, 250], [245, 252, 255]], strong: 0, hides: 0,
    rises: 0, widens: 1, sways: 0, grain: { size: 1, long: 1, ragged: 0, speed: 0 },
    light: { colour: [140, 190, 255], reach: 0, bright: 1, wavers: 0 } },
  'light of acid': { colours: [[20, 60, 0], [70, 140, 10], [150, 220, 40], [235, 255, 170]], strong: 0, hides: 0,
    rises: 0, widens: 1, sways: 0, grain: { size: 1, long: 1, ragged: 0, speed: 0 },
    light: { colour: [150, 225, 60], reach: 0, bright: 1, wavers: 0 } },
  'light of lightning': { colours: [[70, 48, 170], [146, 124, 255], [212, 204, 255], [255, 253, 255]], strong: 0,
    hides: 0, rises: 0, widens: 1, sways: 0, grain: { size: 1, long: 1, ragged: 0, speed: 0 },
    light: { colour: [150, 165, 255], reach: 0, bright: 1, wavers: 0 } },
};
