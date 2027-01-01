import type { Side } from '../plan-types';

// A great place with its land about it, as one large grid of cells (DR-715, DR-716): a city of wards, or a house with
// its park, its farms and its hills. It is whole before any cell of it is laid out to be walked in: the map of it is
// drawn from this, and each cell is made from its own line of this and its four edges, so that neither can say what the
// other does not. Plain values, and made from a key. A level is a storey above the lowest water, and is the same height
// everywhere in it: the street of a ward on a hill is the high street of the one below.
export type CellAt = readonly [across: number, down: number];
// What made a thing: a pattern of the catalogue by its name, and the ids of what it was made from.
export interface PlaceMade { by: { pattern: string; from: readonly string[] } }
export interface PlaceCell extends PlaceMade {
  id: string; at: CellAt;
  // What is done there, and whether that is within the wall.
  use: string; within: boolean;
  // The level that its ground lies at; how many storeys its houses have, the least and the most; and the levels that
  // are gone on in it, the lowest first: its water, its street, and each walk over that.
  ground: number; storeys: readonly [least: number, most: number]; levels: readonly number[];
  // How rich and how old it is, and how closely built, each from none to 1.
  wealth: number; age: number; dense: number;
  // The course that its water is of, and the sides that it goes out by. narrow: it goes through the ward between quays,
  // and all the rest of that is dry; else there is nothing there but the water, and a bridge it may be.
  water?: { course: string; sides: readonly Side[]; narrow?: true };
  // The great thing that it is ground of.
  great?: string;
}
// One thing that goes over the edge between two cells, the same for both: on which level, how far along the edge its
// middle is (from the north, or from the west), and how wide.
export interface PlaceThrough { level: number; kind: 'road' | 'street' | 'lane' | 'walk' | 'water' | 'quay'; at: number;
  wide: number }
// Between two cells, the first west of the second or north of it; or between one and the land's end, where there is no
// second. wall: there is one along it, and a gate in that where a road goes through.
export interface PlaceEdge { id: string; between: readonly [string, string?]; side: 0 | 1;
  through: readonly PlaceThrough[]; wall?: { of: string; gate?: string } }
// Water, cell by cell as it goes; wide: in squares.
export interface PlaceWater extends PlaceMade { id: string; kind: 'river' | 'brook' | 'canal' | 'lake';
  cells: readonly string[]; wide: number }
// A road that is known for one, cell by cell, from a gate or a bridge to where it leads.
export interface PlaceRoad extends PlaceMade { id: string; cells: readonly string[]; wide: number }
// Over a cell's water. along: 0 across the page, 1 down it. housed: there are houses on it.
export interface PlaceBridge extends PlaceMade {
  id: string; cell: string; along: 0 | 1; level: number; housed: boolean;
}
// A wall about some of the place, by the edges that it goes along; high, in squares.
export interface PlaceWall extends PlaceMade { id: string; kind: string; edges: readonly string[]; high: number }
export interface PlaceGate extends PlaceMade { id: string; edge: string; within: string; name?: string }
// A great building, or a great thing that is none: the cells that it has, its front's side, and how high it goes, in
// squares from its ground. plan: a floor of it that is already made.
export interface PlaceGreat extends PlaceMade { id: string; kind: string; name: string;
  cells: readonly [across: number, down: number, wide: number, tall: number]; high: number; front: Side;
  plan?: string }
export interface Place { key: string; kind: string;
  // How many squares across and down a cell is, and how high a level; and how many cells there are.
  cell: number; storey: number; size: CellAt;
  cells: readonly PlaceCell[]; edges: readonly PlaceEdge[]; water: readonly PlaceWater[]; roads: readonly PlaceRoad[];
  bridges: readonly PlaceBridge[]; walls: readonly PlaceWall[]; gates: readonly PlaceGate[];
  greats: readonly PlaceGreat[] }

// What a place is made by, which whoever asks for one hands over: the planner knows cells, and no use, no people and no
// building by its name. likes: how much a use would be near to a thing, or, less than nothing, away from it: 'water',
// 'heart', 'gate', 'rim', 'hill', 'down' (the way its water goes), or a great thing by its id.
export type Likes = Readonly<Record<string, number>>;
export interface UsePattern { share: number; within: boolean; likes: Likes; storeys: readonly [number, number];
  // How many walks there may be over its street.
  walks: number; wealth: number; dense: number; streets: 'street' | 'lane' | 'road' | 'none' }
export interface GreatPattern { kind: string; name: string; size: CellAt; high: number; front: Side; likes: Likes;
  within?: boolean; plan?: string; level?: number; apart?: number }
export interface PlaceBook { size: CellAt; cell: number; storey: number;
  // What the place began about: the first bridge over its water, or a great thing by its id.
  heart: string;
  water: { kind: 'river' | 'brook'; wide: number; arm: number; joins: number; canal: number; lake: number };
  // How far its wall is from its heart, in cells; and how many gates it has.
  wall: { kind: string; across: number; down: number; high: number; gates: number };
  // How many bridges, and whether the first has houses on it; and how many levels its hills rise.
  bridges: number; housed: boolean; hills: number;
  greats: Readonly<Record<string, GreatPattern>>; uses: Readonly<Record<string, UsePattern>> }
