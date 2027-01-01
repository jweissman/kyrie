import type { MeaningName, MomentName, ShapeName, SubstanceName } from '../../../src/looks/parts';
import type { Point, Rgb } from '../effect-types';

// The grammar of effects on one page (DR-714). Every spell, blow and warning is one line from each of these tables.
// Lengths are in squares of the floor, and times in seconds.

// A shape. kind: its number for the card. wide: half the width of its stroke, where it is a stroke. high: how high it
// goes up. lies: that it is upon the floor, and whoever stands in it is seen in it to the knee. comes: how long it
// takes to be all there, from where it begins to where it ends, or how long for each square where it goes. once: that
// it breaks outward and is gone, and leaves nothing there.
export interface ShapeLook { kind: number; wide: number; high: number; lies: boolean; comes: number; goes?: true;
  once?: true }
export const shapeLooks: Readonly<Record<ShapeName, ShapeLook>> = {
  bolt: { kind: 0, wide: 0.24, high: 0, lies: false, comes: 0.075, goes: true },
  ray: { kind: 1, wide: 0.15, high: 0, lies: false, comes: 0.16 },
  line: { kind: 2, wide: 0.5, high: 0, lies: true, comes: 0.2 },
  cone: { kind: 3, wide: 0, high: 0, lies: true, comes: 0.35 },
  burst: { kind: 4, wide: 0, high: 0, lies: true, comes: 0.4, once: true },
  spread: { kind: 5, wide: 0, high: 0, lies: true, comes: 0.9 },
  wall: { kind: 6, wide: 0.16, high: 1.9, lies: false, comes: 0.7 },
  aura: { kind: 7, wide: 0.3, high: 0, lies: true, comes: 0.5 },
  touch: { kind: 8, wide: 0.17, high: 0, lies: false, comes: 0.35 },
  calling: { kind: 9, wide: 0.1, high: 2.6, lies: true, comes: 1.1 },
};

// How a substance strikes whoever it finds: each its own way, so that a blow is told by what it does to the air.
export const strikes = ['shards', 'splash', 'cinders', 'arcs', 'rings', 'curls', 'gusts', 'thorns', 'rays'] as const;
export type Strike = typeof strikes[number];

// A substance. figure: what it is seen to be made of (figures.ts), by which each is known without its colour. colours:
// from its edge to its heart. hides: from 0, light alone, to 1, a cover. flows: how fast it goes, in squares a second,
// the way that its shape goes; rises: how much of that is up. wades: how high it stands about whoever is in it.
// light: what it throws on the floor, if anything, and how strongly. stays: how long what it leaves behind is
// seen. strikes: as above; solid: that a wall of it is a block, and not a sheet.
export interface SubstanceLook { figure: string; colours: readonly [Rgb, Rgb, Rgb, Rgb]; hides: number; flows: number;
  rises: number; wades: number; light?: Rgb; bright: number; stays: number;
  strikes: Strike; solid?: true }
export const substanceLooks: Readonly<Record<SubstanceName, SubstanceLook>> = {
  fire: { figure: 'tongues', colours: [[110, 18, 6], [214, 66, 14], [250, 146, 46], [255, 230, 166]], hides: 0.8,
    flows: 1.5, rises: 0.6, wades: 0.45, light: [255, 150, 44], bright: 1.1, stays: 1.6, strikes: 'cinders' },
  cold: { figure: 'shards', colours: [[44, 92, 146], [104, 168, 212], [180, 224, 242], [248, 254, 255]], hides: 0.8,
    flows: 0, rises: 0, wades: 0.25, light: [140, 200, 255], bright: 0.5, stays: 3, strikes: 'shards', solid: true },
  lightning: { figure: 'forks', colours: [[38, 62, 190], [92, 140, 255], [186, 214, 255], [255, 255, 255]], hides: 0.1,
    flows: 1.2, rises: 0, wades: 0.3, light: [150, 180, 255], bright: 0.8, stays: 0.3, strikes: 'arcs' },
  acid: { figure: 'drops', colours: [[18, 22, 4], [74, 96, 8], [158, 190, 28], [236, 250, 150]], hides: 1,
    flows: 0.25, rises: -0.4, wades: 0.15, light: [170, 210, 40], bright: 0.3, stays: 3, strikes: 'splash' },
  force: { figure: 'panes', colours: [[72, 24, 160], [150, 78, 246], [216, 164, 255], [255, 250, 255]], hides: 0.15,
    flows: 0.6, rises: 0, wades: 0.3, light: [182, 112, 255], bright: 0.7, stays: 0.2, strikes: 'shards', solid: true },
  light: { figure: 'shafts', colours: [[150, 92, 22], [236, 176, 74], [255, 224, 146], [255, 252, 236]], hides: 0.05,
    flows: 0.5, rises: 1, wades: 0.3, light: [255, 214, 130], bright: 1, stays: 0.5, strikes: 'rays' },
  shadow: { figure: 'ink', colours: [[146, 128, 222], [64, 50, 112], [22, 16, 42], [5, 4, 11]], hides: 1,
    flows: 0.35, rises: 0.2, wades: 0.5, bright: 0, stays: 1.4, strikes: 'curls' },
  mind: { figure: 'ripples', colours: [[120, 12, 74], [222, 50, 130], [255, 142, 188], [255, 240, 246]], hides: 0.15,
    flows: 0.8, rises: 0, wades: 0.3, light: [255, 90, 160], bright: 0.5, stays: 0.5, strikes: 'rings' },
  death: { figure: 'wisps', colours: [[16, 30, 24], [62, 104, 82], [146, 188, 150], [232, 244, 214]], hides: 0.75,
    flows: 0.5, rises: -0.5, wades: 0.4, light: [120, 190, 140], bright: 0.25, stays: 2, strikes: 'curls' },
  earth: { figure: 'stones', colours: [[46, 34, 24], [104, 80, 56], [156, 128, 94], [214, 190, 150]], hides: 1,
    flows: 0, rises: 0, wades: 0.25, bright: 0, stays: 3, strikes: 'shards', solid: true },
  air: { figure: 'streaks', colours: [[120, 134, 150], [168, 182, 196], [212, 222, 232], [250, 253, 255]], hides: 0.3,
    flows: 2.4, rises: 0, wades: 0.6, bright: 0, stays: 0.3, strikes: 'gusts' },
  water: { figure: 'currents', colours: [[8, 34, 62], [16, 82, 122], [64, 158, 186], [226, 248, 250]], hides: 0.8,
    flows: 0.8, rises: -0.2, wades: 0.3, light: [90, 170, 210], bright: 0.15, stays: 2.4, strikes: 'splash' },
  growth: { figure: 'leaves', colours: [[20, 44, 16], [50, 98, 30], [112, 158, 52], [206, 226, 126]], hides: 1,
    flows: 0, rises: 0, wades: 0.35, light: [140, 200, 80], bright: 0.15, stays: 3, strikes: 'thorns', solid: true },
};

// A moment. front: how much of the shape is there, from where it begins, at the start and the end of it; worn: how much
// of it is eaten away, and strong: how strongly it is seen, in the same way. light: how much of its light is thrown.
// None comes at once: nothing flashes.
export interface MomentLook { front: Point; worn: Point; strong: Point; light: Point }
export const momentLooks: Readonly<Record<MomentName, MomentLook>> = {
  gathered: { front: [0, 0], worn: [0, 0], strong: [0, 1], light: [0, 0.3] },
  gone: { front: [0.1, 1], worn: [0, 0], strong: [0.8, 1], light: [0.3, 1] },
  struck: { front: [1, 1], worn: [0, 0.12], strong: [1, 1], light: [1, 0.8] },
  left: { front: [1, 1], worn: [0.12, 0.62], strong: [1, 0.7], light: [0.8, 0.2] },
  over: { front: [1, 1], worn: [0.62, 1], strong: [0.7, 0], light: [0.2, 0] },
};
// How long it is gathered, struck, and going; what is left behind has its substance's own time, or the spell's.
export const momentTimes = { gathered: 0.45, struck: 0.3, over: 0.6 } as const;

// What it means, seen at the feet of whoever it falls on, in the substance's own colours. Harm is its substance's
// own blow (strikes), and is over. Help is a whole ring, and goes up from it. A hindrance is a ring of broken lengths
// that closes, and turns. What is about to fall has no substance yet: it is the same shape in danger's
// red, and fills until it falls.
export interface MeaningLook { kind: number; far: Point; turns: number; lasts: boolean }
export const meaningLooks: Readonly<Record<MeaningName, MeaningLook>> = {
  harm: { kind: 10, far: [0.95, 0.95], turns: 0, lasts: false },
  help: { kind: 11, far: [0.3, 0.52], turns: 0, lasts: true },
  hindrance: { kind: 12, far: [0.95, 0.5], turns: 0.5, lasts: true },
  intent: { kind: -1, far: [0, 1], turns: 0, lasts: false },
};
export const danger: readonly [Rgb, Rgb, Rgb, Rgb] = [[120, 12, 8], [214, 40, 22], [255, 96, 62], [255, 206, 184]];

// How strong a spell is shows by its size and its light, never by more of everything: these at a strength of 0 and 1.
export const strengths = { size: [0.8, 1.45], light: [0.6, 1.3], heart: [-0.06, 0.16] } as const;
