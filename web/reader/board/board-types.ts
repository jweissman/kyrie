import type { Knowing } from '../../../src/presentation/screen-types';
import type { BoardDrawn } from './board-model';

// What the map's board is given, and what it gives back. The board is its own script, loaded only when the map is
// first opened (see BoardField), so the reader and it share these shapes and nothing else. Each town and place with
// how much the company knows of it (see Knowing): only heard of, or not made out, it is a sign over the land and no
// more.
// tone and companion: what the place is to the company, as its rows say it (see PlaceFacets): one colour, and a
// companion's icon.
export interface BoardMark {
  id: string; name: string; cell: number; kind: string; visited: boolean; town?: boolean; state: Knowing;
  tone?: string; companion?: boolean;
  // How a site of shapes stands, as the world made it (a square tower: LandChart.forms).
  form?: string;
  // In a hex seen near (BoardNear), where in it the place stands: from its middle, in hexes east and south.
  at?: Point;
}
// A point of a hex, or a way from one point of it to another, in hexes from its middle.
export type Point = [number, number];
// One hex of the land seen near (DR-313: the hex's view is the world map zoomed in): the view framed on it and held
// there, to be looked at and gone nowhere from. points: where each place known in it stands, its open country too,
// which has no sign of its own (its name is the hex's). here: which of them the company is at. ways: those known
// between them.
export interface BoardNear { cell: number; points: Record<string, Point>; here?: string; ways: [Point, Point][] }
export type Dress = Record<string, { tone?: string; companion?: boolean }>;
export interface BoardLand {
  // Which country this is, so that what was known the last time it was opened can be told from what is new.
  key: string;
  width: number; height: number; cover: string; rivers: number[][]; roads: Record<string, number[]>;
  known: number[]; here?: number; marks: BoardMark[];
  // The protagonist's portrait (its small copy), to be them on your mark; none, and the mark is a pin alone.
  face?: string;
  // The country's terrain (frost, mountain, forest, marsh), which the land's colours and growth answer to.
  terrain?: string;
  near?: BoardNear;
}
// What the board gives back: a hex or a place chosen (and whether by the keys, so that the way there is the next
// thing they reach), and that it can no longer be drawn, when the browser has taken its drawing away for good.
// And what the pointer is over, a hex or a place, or nothing.
export interface BoardHooks { choose(id: string, keyed?: boolean): void; lost?(): void; point?(id?: string): void }
export interface BoardApi {
  // courses: the ways a journey to each would go, hex by hex, where the page knows them (see JourneyCourse.planned).
  show(chosen?: string, bound?: string, courses?: Courses): void;
  // Your mark walked along the way a journey went, hex by hex; how long it takes.
  walk(way: number[], known?: number[]): number;
  // The land as it now stands drawn in place, where only what is known, where you are and how each place is known
  // have changed; false where it takes a new board (see BoardModel).
  update(land: BoardLand): boolean;
  // What it draws, read back from what it has drawn (see BoardModel.drawn), once any land being laid is laid.
  drawing(): BoardDrawn;
  readonly busy: Promise<void>;
  now(): { at?: number; seen: number[]; width: number; height: number };
  zoom(by: number): void;
  home(): void;
  dispose(): void;
}
export interface BoardModule { mount(host: HTMLElement, land: BoardLand, hooks: BoardHooks, still: boolean): BoardApi }
// The ways a journey would go, hex by hex: to what is chosen, and to where the company is bound.
// aimed: where the company is bound is the followed aim's, and the way is shown (see Guidance): only then is its way
// gold; any other journey's is drawn as a choice's is, paler (the owner, 11 November: gold is the aim's alone).
export interface Courses { chosen?: number[]; bound?: number[]; aimed?: boolean }
