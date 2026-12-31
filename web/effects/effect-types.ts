export type Rgb = readonly [number, number, number];
export type Point = readonly [number, number];
export type Box = readonly [left: number, top: number, right: number, bottom: number];

// What an effect is made of, in plain values. Lengths are in sizes of the effect (its radius), times in seconds.
export interface Substance {
  // Its colours from its edge to its heart.
  colours: readonly [Rgb, Rgb, Rgb, Rgb];
  // How much of it there is, and how far it hides what is behind it: 0 is light alone, 1 is a cover.
  strong: number; hides: number;
  // How far it goes up from its shape, how wide it is there to its width at the foot, and how far it sways on the way.
  rises: number; widens: number; sways: number;
  // How far up it begins to be seen, from 0, at its foot, to 1.
  starts?: number;
  // Its grain: how large, how long to its width, how far it eats into the edge, how fast it goes up; from 0, a cloud,
  // to 1, loose pieces; and from 0, round, to 1, angular.
  grain: { size: number; long: number; ragged: number; speed: number; loose?: number; sharp?: number };
  // The light it casts on the floor: its colour; how far, in squares, from a size of one, and by the root of the size
  // from others, as a small fire lights more than its share; how strongly, and how much of that comes and goes.
  light?: { colour: Rgb; reach: number; bright: number; wavers: number };
  // Other substances seen with it, those behind it and those before it.
  behind?: readonly string[]; before?: readonly string[];
}

// Where an effect is, about its middle, in sizes: a line so long, so wide at its start and at its end; or, hollow, a
// ring so far out. flat: how tall it is to its width, for whatever lies on the floor.
export interface Shape { long: number; from: number; to: number; flat: number; hollow?: number }

// An effect at a place: at, in squares of the floor; size, its radius in squares; toward, in radians, for a long one.
export interface Effect { key: string; at: Point; substance: string; shape: string; size: number; toward?: number }

// What a canvas shows: where the floor's first corner falls on it, its points to a square, and its size.
export interface View { x: number; y: number; scale: number; wide: number; tall: number }
