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
  // to 1, loose pieces; from 0, round, to 1, angular; how far aside it goes for each length up; and how much of its
  // body is gaps.
  grain: { size: number; long: number; ragged: number; speed: number; loose?: number; sharp?: number;
    aside?: number; gaps?: number };
  // The light it casts on the floor: its colour; how far, in squares, from a size of one, and by the root of the size
  // from others, as a small fire lights more than its share; how strongly, and how much of that comes and goes.
  light?: { colour: Rgb; reach: number; bright: number; wavers: number };
  // Where it is the one fire (Flame): its flames, those behind first, in sizes.
  flames?: readonly Flames[];
  // Its size to that of what it is seen with; and the least size it is drawn at, in the canvas's points, under which
  // nothing of it would be seen but the cost.
  broad?: number; least?: number;
  // Whether it lies on the floor, under whoever walks there; and how far it gives way about them and about a fire.
  lies?: true; shy?: number;
  // Other substances seen with it, those behind it and those before it.
  behind?: readonly string[]; before?: readonly string[];
}

// One of the flames a fire is made of: half of how wide its foot is, and how high it goes; how far over the middle of
// the fire it stands; how much higher the middle of its foot is than its ends, less than nothing in a bowl; and how
// many sparks it has.
export interface Flames { wide: number; high: number; up: number; foot: number; sparks: number }

// Where an effect is, about its middle, in sizes: a line so long, so wide at its start and at its end; or, hollow, a
// ring so far out. flat: how tall it is to its width, for whatever lies on the floor.
export interface Shape { long: number; from: number; to: number; flat: number; hollow?: number }

// A moment of an effect: its length in seconds; its size and its strength at the start and the end of it; goes, on its
// way from where it began to where it lands.
export interface Moment { seconds: number; size: Point; strong: Point; goes?: boolean }

// An effect at a place: at, in squares of the floor; high, how far above it; size, its radius in squares; toward, in
// radians, for a long one; strong, how much of it there is, from 0 to 1, which is the whole; reach, how far
// its light goes, in squares, and bright, how strongly, where they are not its substance's own; and long, how long it
// is, or how far out if it is a ring, in sizes, where that is not its shape's own. floor: its light falls on the floor
// alone, and nobody who stands there is asked about it.
export interface Effect {
  key: string; at: Point; substance: string; shape: string; size: number; high?: number;
  toward?: number; strong?: number; reach?: number; bright?: number; long?: number; floor?: true;
}

// What a canvas shows: where the floor's first corner falls on it, its points to a square, and its size.
export interface View { x: number; y: number; scale: number; wide: number; tall: number }
