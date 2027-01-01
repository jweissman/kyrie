export type V = readonly [x: number, y: number, z: number];
export type U = readonly [number, number];
// What solids are of, by the number that the card knows each by: its place among them.
export const stuffs = ['wet', 'paving', 'wall', 'wood', 'clay', 'iron', 'flame', 'dirt', 'pool', 'leaf',
  'cloth', 'net', 'salt', 'gold', 'scale', 'sack', 'fall', 'pane', 'slate'] as const;
export type SolidStuff = (typeof stuffs)[number];
// What is to be known of a solid besides its faces: whether a place is in it.
export interface Body { lo: V; hi: V; has(x: number, y: number, z: number): boolean }
// How a piece looks: how round its edges are and how far its faces are from flat, in squares; how dark; how long its
// faces are at the most before they are parted; whether it throws a shadow; and how much darker it is at the start of
// its own first way than at its end. whole: nothing of it is opened for whoever climbs it (ArenaWell).
export interface Finish { stuff: SolidStuff; round?: number; rough?: number; shade?: number; fine?: number;
  cast?: boolean; fades?: number; whole?: true }
// A squared piece: its middle, half its size along its own three ways, and those; and how much narrower it is at its
// top than at its foot.
export interface Piece extends Finish { at: V; half: V; ways?: readonly [V, V, V]; taper?: number }
// What is turned on a wheel: how far out it goes and how high, place by place, from its foot; how many sides it has;
// and how far its top leans, for each square that it is high.
export type Line = readonly U[];
export interface Turned { shade?: number; sides?: number; lean?: U; cast?: boolean; whole?: true }
// What hangs: where it is at each of so many places across and down, and which way it looks.
export interface Hung { many: U; at: (this: void, across: number, down: number) => V; out: V; stuff: SolidStuff;
  shade?: number }
// A place made of solids: those; where its lamp is, and how bright; how high its water lies, and from which row it is
// open; the row of the wall that damp comes up at (foot); and the box that all of it is in. day: whether it is lit by
// the sun, and lamp is then the way to that; each: how large the boxes are that its light is kept for, in squares, where
// it is large.
export interface SolidPlace { solids: { floats: Float32Array; order: Uint32Array; casting: number;
  bodies: readonly Body[] }; lamp: V; bright: number; water: number; edge: number; foot: number; lo: V; hi: V;
  day?: true; each?: number }
