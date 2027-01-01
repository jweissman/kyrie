import type { Point } from 'kyr-cartographer';
import type { Load, Work } from './works';

// A place in a town where something is done, by plain values: on which floor it is and where; which way whoever is at
// it faces; and what they do there. enters: it is a door, and they are indoors for as long as they are at it. draws
// up: a cart waits there. with: of
// a place to talk, those that are beside it, all by one name. seat: of one to sit, that it has a bench of its own, where
// there is no step.
export interface Spot { id: string; floor: string; at: Point; facing: number; does: Work | 'stands' | 'enters' | 'draws up';
  with?: string; seat?: true }
// A stair: where one sets foot on it on either floor.
export interface Flight { from: Landing; to: Landing }
export interface Landing { floor: string; at: Point }
// What a boat is rowed along, over and over, on the floor that the water is of.
export interface Water { floor: string; line: readonly Point[] }
export type Sort = 'man' | 'woman' | 'child' | 'guard' | 'rower' | 'dog' | 'cat' | 'horse';
// One thing of somebody's day: a place, or any of several of which one is free; for how many seconds they are there,
// at the least and at the most; and what they carry on the way to it.
export interface Turn { at: readonly string[]; for: readonly [number, number]; bears?: Load }
// Somebody of a town: of what sort, which of those they are, by any number, and their day, over and over.
// cart: that they draw one. with: whom they go with wherever those go, by id, and then they have no day of their own.
export interface Soul { id: string; of: Sort; n: number; day: readonly Turn[]; water?: Water; cart?: true;
  with?: string }
// A town, or a part of one: nothing that its people do is known but by this.
export interface Town { spots: readonly Spot[]; flights: readonly Flight[]; souls: readonly Soul[] }
