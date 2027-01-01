import type { Point, Pointed } from 'kyr-cartographer';
import type { Load, Work } from './folk/works';
import type { Effect, View } from '../effects/effect-types';
import type { ArenaLens } from './arena-lens';
import type { Arena, Box } from './arena-types';

// A picture that is ready to be drawn, and stays the same one for as long as its key stands.
export type Picture = HTMLCanvasElement | ImageBitmap;
// A tile of the floor, or of what is over it: where it lies, in squares; and how much of it is in yet, from 0 to 1.
export interface Tile { key: string; picture: Picture; at: Box; part: number }
// Somebody on the floor: where, in squares; where that is on the canvas, already on a whole point of it at rest; how
// many of its points there are to a square; and their own drawing, for any canvas. tall, wide: how high they stand, and
// how far to either side, in squares.
export interface Stood { id: string; at: Point; put: [number, number]; unit: number; tall: number; wide: number;
  body?: Body; pose?: Pose; pale?: number; burnt?: number;
  draw(this: void, on: CanvasRenderingContext2D, put: readonly [number, number], unit: number): void }
// pale, burnt: how pale somebody is for a blow, and how much of them has burnt away to dust, from 0 to 1, for a painter
// that can have it so.
// The nearest of a few drawings of somebody, for a painter that keeps them: by its key it is always the same one.
export interface Pose { key: string;
  draw(this: void, on: CanvasRenderingContext2D, put: readonly [number, number], unit: number): void }
// A body in the round, for a painter that can have it drawn so: who it is, by the name its clothes go by; which way it
// faces; how many double steps it has gone, and at how much of its full pace; and how far through a blow, or through
// being hurt by one, or down. light: whether it holds one up in its free hand (LightHeld);
// whirls: for how many seconds a sling has gone round over its head (BeastPlayed). who: which of those of one name it
// is, by any number, where they are not all alike (Peoples.crowd).
export interface Body { of: string; facing: number; gone: number; pace: number; swing?: number; hurt?: number;
  lies?: number; light?: boolean; whirls?: number; who?: number;
  // Of somebody of a town (web/arenas/folk): their work, how long they have been at it and will be yet, in seconds;
  // what they carry; and which way their head is turned, from -1, the left, to 1.
  work?: { what: Work; since: number; left: number }; bears?: Load; looks?: number;
  // Turning where they stand: how far they have in all, in radians, and how fast, from -1, to the left, to 1.
  turns?: { spun: number; by: number };
  // Taking something up from the floor, to be carried, so far of the way from 0 to 1; or from 1, setting it down.
  takes?: { what: Load; part: number } }
// Something loose: where on its picture it is, and its shadow (cut, shade), and where in either of those the middle of
// its foot is; how many of its points there are to a square; where it stands, and how high off the floor. body: the
// same in the round, and how tall that is, for a painter that can have it so; mark: the same as an effect, for one that
// can have that: its picture is then not drawn. glows: it is seen by its own light, and no darker where the place is.
export interface Thing { key: string; picture: Picture; cut: Box; shade: Box; foot: readonly [number, number];
  unit: number; at: Point; up: number; wide: number; body?: Body & { tall: number };
  mark?: Effect; glows?: true; pale?: number; burnt?: number }
// A ring about a place on the floor, so wide; seen so faintly through whatever hides it, where it is seen so at all.
// part: of one that fills as something grows ready, how much of it has, from the top of it round by the right.
// thick: how many times as thick as another, and then so much the dimmer where it has yet to fill.
export interface Ring { at: Point; wide: number; through?: number; part?: number; thick?: number }
// Another storey of the same building: which arena that is; its place among them all; where it is on the canvas, in the
// canvas's points; its tiles; and where somebody goes beneath it: where they are on the canvas, how far about them it
// thins, and how much; and where on the canvas there is solid ground under it, over which it stays as it is.
export interface Storey { arena: Arena; at: number; view: View; tiles: readonly Tile[];
  hole?: readonly [x: number, y: number, wide: number, part: number]; solid?: readonly Box[] }
// All the storeys about the one that is stood on, the lowest first: those under it and those over it; its own place
// among them; how far off the eye is, in the canvas's points; and of each building that stands before somebody, by its
// place among them, how much is left. about: where whoever plays there is on the canvas, and how far about them what
// hides them is open.
export interface Storeys { under: readonly Storey[]; over: readonly Storey[]; own: number; focal: number;
  left: ReadonlyMap<number, number>; about: readonly [x: number, y: number, wide: number] }
// All there is to draw of an arena in one frame, by plain values. points: the canvas's to one of the page's; canvas:
// how many it has each way. seconds: since the page began, or the same always for one who asks for less motion
// (still). tiles: the floor, in the order they are laid; over: what hangs over it, after all the rest. things: whoever
// stands there and whatever lies there, the nearest the eye last. aloft: what is higher than all that hangs over the
// floor. swing: a blow, and how far through it is. outlined:
// what is pointed at. marks: of spells, for a painter that draws effects (SpellMarks).
export interface Frame { view: ArenaLens; points: number; seconds: number; still: boolean; size: [number, number];
  arena: Arena; who: readonly Stood[]; canvas: readonly [number, number]; tiles: readonly Tile[];
  over: readonly Tile[]; storeys?: Storeys;
  things: readonly (Stood | Thing)[]; aloft?: readonly Thing[]; rings: readonly Ring[]; holes: readonly Point[];
  swing?: { at: Point; facing: number; part: number }; marks?: readonly Effect[]; outlined?: Pointed;
  // How far it has grown dark, from 0, the light that its floor is painted by, to 1, where hardly any is left but what
  // the fires and the spells there give. Bodies are seen through it all.
  dusk?: number;
  // How many of the painter's effects are done without, the first to go first (ArenaSpared): none, if it is not said.
  spared?: number;
  // Only what is still: no fire's light, no flames, no mist.
  quiet?: true }
// What a part of the picture costs in the middle frame of the last hundred or so, in milliseconds: of the page's own
// thread, and of the card where that can be told; what was kept of it, the thread's, and the card's at two sizes; and
// whether it is done without now.
export interface Cost { name: string; is: string; thread?: number; card?: number; kept?: readonly number[];
  gone: boolean }
// Whoever draws the floor of an arena (ArenaPlain, and the one in web/effects), on a canvas of their own.
export interface ArenaPainter {
  // What it is called, for whoever asks who draws (ArenaFrames).
  readonly name: string;
  readonly canvas: HTMLCanvasElement;
  // Whether it would have its pictures as bitmaps, to hand on to the screen's own painter.
  readonly bitmaps?: boolean;
  // Whether it outlines what is pointed at itself, and needs no other canvas for it (ArenaOutline).
  readonly outlines?: boolean;
  // Whatever it must make before it can draw an arena on a canvas so large is made, a little at a time. wait: until the
  // page has had its turn. idle: whether nobody waits for it yet; else only what it cannot draw without is made, and
  // the rest as it draws. One that has this is kept while it is put off.
  ahead?(what: Pick<Frame, 'arena' | 'canvas'>, wait: () => Promise<unknown>, idle: () => boolean): Promise<void>;
  // Whether another frame is wanted, nothing else having changed. One that throws is done without from then on.
  paint(frame: Frame): boolean;
  // A picture that will be wanted, handed over before it is, one to a frame: sent as it is first drawn, a whole row of
  // them would come into view at once.
  takes?(key: string, picture: Picture): void;
  // How many of its effects it can do without.
  readonly spares?: number;
  // Whether it is to take note of what each part costs; and what each has, of late.
  timed?(on: boolean): void;
  costs?(): readonly Cost[];
  // The picture of a key is let go.
  dropped?(key: string): void;
  drop(): void;
}
