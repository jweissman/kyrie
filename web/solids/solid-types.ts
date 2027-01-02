export type V = readonly [x: number, y: number, z: number];
export type U = readonly [number, number];
// A part of a place, so many squares on each side: where its faces are in the order that the card has them in, and the
// box that holds all of each of them, however far one goes out over its neighbour.
export interface Block { from: number; many: number; lo: V; hi: V }
// What solids are of, by the number that the card knows each by: its place among them.
export const stuffs = ['wet', 'paving', 'wall', 'wood', 'clay', 'iron', 'flame', 'dirt', 'pool', 'leaf',
  'cloth', 'net', 'salt', 'gold', 'scale', 'sack', 'fall', 'pane', 'slate',
  'grass', 'rock', 'bark', 'thatch', 'land'] as const;
export type SolidStuff = (typeof stuffs)[number];
// What is to be known of a solid besides its faces: whether a place is in it.
export interface Body { lo: V; hi: V; has(x: number, y: number, z: number): boolean }
// The sides that are made of a squared piece whose others nobody can see, each by its way (0, 1, 2) and its end of that
// (-1, 1): a stone of a wall has no back.
export type Sides = readonly (readonly [way: number, end: number])[];
// How a piece looks: how round its edges are and how far its faces are from flat, in squares; how dark; how long its
// faces are at the most before they are parted; whether it throws a shadow; and how much darker it is at the start of
// its own first way than at its end. whole: nothing of it is opened for whoever climbs it (ArenaWell).
// shown: which of its sides are made, where that is not all of them.
export interface Finish { stuff: SolidStuff; round?: number; rough?: number; shade?: number; fine?: number;
  cast?: boolean; fades?: number; whole?: true; shown?: Sides;
  // It is of what goes round there (SolidPlace.round).
  turns?: true }
// A squared piece: its middle, half its size along its own three ways, and those; and how much narrower it is at its
// top than at its foot.
export interface Piece extends Finish { at: V; half: V; ways?: readonly [V, V, V]; taper?: number }
// A stair by its squares: how high its foot is and how far it goes up from there; the side its top is on, 0 east, 1
// south, 2 west, 3 north; of how many steps; and of what it is.
export interface Steps { at: readonly [left: number, top: number, wide: number, tall: number]; from: number;
  rise: number; up: 0 | 1 | 2 | 3; many: number; look: Finish }
// What is turned on a wheel: how far out it goes and how high, place by place, from its foot; how many sides it has;
// and how far its top leans, for each square that it is high.
export type Aloft = 1 | 2;
export type Line = readonly U[];
// aloft: of what goes high over whoever walks. 1: from above it is lost toward its top, from two squares and a half up;
// 2: it is seen from one's own eyes alone.
export interface Turned { aloft?: Aloft; shade?: number; sides?: number; lean?: U; cast?: boolean; whole?: true }
// What hangs: where it is at each of so many places across and down, and which way it looks. about: of what goes all
// round, its middle so far down, which it looks away from; and then it throws a shadow.
export interface Hung { many: U; at: (this: void, across: number, down: number) => V; out?: V; stuff: SolidStuff;
  about?: (this: void, down: number) => V; shade?: number;
  worn?: (x: number, y: number) => number; whole?: boolean; aloft?: Aloft | undefined; cast?: boolean }
// What is long and round, and bends: where its middle goes, and how thick it is at each of those. rings: how many times
// it is parted from one of those to the next. lobes: how deep its
// sides are folded, and into how many.
export interface Tube { aloft?: Aloft; along: readonly V[]; thick: readonly number[]; sides?: number; rings?: number;
  lobes?: U; shade?: number;
  stuff: SolidStuff }
// A garden's sun comes down through a crown: the middle of the ground under that, how far it goes, and how much of the
// sun it takes. falls: where water comes down behind a pool: its middle and half its width, at which row, and its top.
export type Four = readonly [number, number, number, number];
// What a place has besides what is solid: leaves (Leafage), and sheets of mist and of falling water (AirSheets).
export interface Airy { leaves: Float32Array; sheets: Float32Array }
// A place made of solids, its faces in blocks (SolidBlocks): those; where its lamp is, and how bright; how high its
// water lies, and from which row it is open; the row of the wall that damp comes up at (foot); and the box that all of
// it is in. day: whether it is lit by the sun, and lamp is then the way to that; each: how large the boxes are that
// its light is kept for, in squares, where it is large. pools: three of them, each by its middle, how high it lies and
// half its width. course: the way of whatever lies on its water, twelve places, each with how much of the time has
// gone by there; sounds: the stones that give a note, each by its middle and how far it goes, the lowest note first.
// A house: its first corner and its size, how high it is lived in, and where its fire is.
export interface Room { at: Four; high: number; hearth?: V }
// One part of a long place that one goes through as the day goes on, from west to east: the row of squares it ends at;
// the way to its sun, and how bright that is; the colours of that and of its sky; and how much of the sun the leaves
// over
// it take.
export interface Day { to: number; lamp: V; bright: number; ink: V; sky: V; crown: number }
export interface SolidPlace { solids: { floats: Float32Array; order: Uint32Array; casting: number;
  blocks: readonly Block[]; bodies: readonly Body[]; stairs: readonly Steps[] };
  lamp: V; bright: number; water: number; edge: number; foot: number; lo: V; hi: V;
  // rooms: the houses that can be gone into, each opened from over the head of whoever is in it.
  // misty: it ends in a mist all about, and not in the dark (by day alone).
  rooms?: readonly Room[]; day?: true; misty?: true; each?: number; crown?: Four; falls?: Four; airy?: Airy;
  pools?: readonly number[]; course?: readonly number[]; sounds?: readonly V[];
  // round: what goes round there on an axle that lies west and east: the middle of it, and the thing of the record that
  // it is, which says whether it goes (Arena.abroad).
  round?: { at: readonly [y: number, z: number]; of: string };
  // Where the day is not the same all over it, five of them; lamp and bright are then those of the first.
  days?: readonly Day[] }
