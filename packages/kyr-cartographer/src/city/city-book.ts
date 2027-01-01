import type { Point } from '../plan-types';
import type { CityGrown, CityMass, CityRoof, CityStuff } from './city-types';

// What a city is made by: every pattern of it, by name, as plain values that whoever asks for a city hands over. The
// planner knows how to cut ground and stand houses on it, and no quarter, no trade and no great building by its name.
export type Weights<T extends string = string> = Readonly<Partial<Record<T, number>>>;
// The least and the most of something.
export type Span = readonly [number, number];
export type Side = 'front' | 'left' | 'right' | 'back';

// A house: how high and how deep it is, and of what; which sides of its plot are built on; and which way its ridge
// runs, along the street or back from it. wide: no wider than this, where it stands apart.
// odds: how often it has one of these, and how high that is.
export interface HousePattern { storeys: Span; storey: number; deep: Span; ranges: readonly Side[]; set?: number;
  wide?: Span; wing?: number; walls: Weights<CityStuff>; covered: Weights<CityStuff>; roof: Weights<CityRoof>;
  ridge: 'street' | 'back'; rise: Span; windows: CityMass['windows']; chimneys: Span; smokes?: number;
  tower?: { odds: number; wide: Span; high: Span; roof: Weights<CityRoof>; covered: Weights<CityStuff> };
  garden?: { kind: CityGrown['kind']; each: number } }
// How a quarter's ground is cut: blocks no larger than so many squares, by lanes so wide, cut more or less askew; and
// those into plots. ring: about a court, each on the street. warren: into small pieces, all built on. ranks: in two
// rows, back to back. apart: each in the middle of its own ground.
export interface GrainPattern { block: Span; lane: number; skew: number; cut: 'ring' | 'warren' | 'ranks' | 'apart';
  plot: { wide: Span; deep: Span }; empty: number; stairs?: boolean }
// A quarter: how much of the city it has; what it lies near to, and what away from; how wide its streets are. spots: in so many places.
export interface QuarterPattern { name: string; kind: string; share: number; seat: Weights; spots?: number; walled: boolean;
  grain: GrainPattern; street: number; paved: CityStuff; lane: CityStuff; houses: Weights;
  air: Weights<'smoke' | 'ash' | 'fog' | 'leaves' | 'sparks'>;
  court?: { kind: string; paved: CityStuff; grown?: CityGrown['kind']; each?: number };
  great?: readonly string[] }
// One part of a great building, in its own measure from its own middle, its front to the south. round: with so many
// sides, and not square. many: again and again, each so far from the last; both: on the other side as well.
export interface GreatPart { at: readonly [number, number, number, number]; foot?: number; high: number; rise?: number;
  roof?: CityRoof; along?: number; walls: CityStuff; covered?: CityStuff; storeys?: number;
  windows?: CityMass['windows']; round?: number; buttressed?: true; both?: true;
  many?: readonly [number, number, number] }
export interface GreatPattern { name?: string; kind: string; size: readonly [number, number];
  parts: readonly GreatPart[]; chimneys?: readonly Point[] }
export interface CityBook {
  land: { size: readonly [number, number]; river: { at: number; half: number; quay: number };
    walls: { across: number; down: number; high: number; thick: number; tower: number }; gates: number };
  quarters: Readonly<Record<string, QuarterPattern>>; houses: Readonly<Record<string, HousePattern>>;
  great: Readonly<Record<string, GreatPattern>> }

// A castle handed over by whoever has its floor: how far its ground goes about the middle of its gate (west, north,
// east and south), and its masses by the same measure; from: where the first square of that floor is.
export interface CastleGiven { id: string; name: string; plan: string; from: Point;
  ground: readonly [west: number, north: number, east: number, south: number]; parts: readonly GreatPart[] }
