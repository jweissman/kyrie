import type { Point, Pointed } from 'kyr-cartographer';
import type { Effect, View } from '../effects/effect-types';
import type { Pieces } from '../effects/spells/piece';
import type { Carriage } from './figure/carriage';
import type { Thrown } from './figure/jointed';
import type { Wielding } from './figure/wielding';
import type { ArenaLens } from './arena-lens';
import type { Arena, Box } from './arena-types';
import type { Opened } from './arena-well';

// A picture that is ready to be drawn, and stays the same one for as long as its key stands.
export type Picture = HTMLCanvasElement | ImageBitmap;
// A tile of the floor, or of what is over it: where it lies, in squares; and how much of it is in yet, from 0 to 1.
export interface Tile { key: string; picture: Picture; at: Box; part: number }
// Somebody on a stair that is cut into a floor or stands on one: how far over the floor, or under it, any place of it
// is, in squares; how dark it is so far down; and the row of the canvas, in its points, from which on the floor hides
// them.
export interface OnStair { height(this: void, at: Point): number; dark: number; edge?: number }
// Somebody on the floor: where, in squares; where that is on the canvas, already on a whole point of it at rest; how
// many of its points there are to a square; and their own drawing, for any canvas. tall, wide: how high they stand, and
// how far to either side, in squares.
// row: how far down the floor they are for what may hide them, where that is not by where they stand: on a stair, whose
// next step down is under their feet. short: how much of their shadow has room there.
export interface Stood { id: string; at: Point; row?: number; short?: number; stair?: OnStair; put: [number, number];
  unit: number; tall: number; wide: number;
  body?: Body; pose?: Pose; pale?: number; seen?: number; burnt?: number;
  draw(this: void, on: CanvasRenderingContext2D, put: readonly [number, number], unit: number): void }
// pale, seen, burnt: how pale somebody is for a blow; how much lighter than the dusk about them, with all the shading
// of their form; and how much of them has gone to ash, each from 0 to 1, and the ash past 1 by fire, for a painter that
// can have it so.
// The nearest of a few drawings of somebody, for a painter that keeps them: by its key it is always the same one.
export interface Pose { key: string;
  draw(this: void, on: CanvasRenderingContext2D, put: readonly [number, number], unit: number): void }
// An arm flung out as something leaves the hand: which way, by the compass; how many seconds since; and how far it was
// out already, from 0 to 1.
export interface Loosing { aim: number; since: number; was: number }
// A body in the round, for a painter that can have it drawn so: who it is, by the name its clothes go by; which way it
// faces; how many double steps it has gone, and at how much of its full pace; and how far through a blow, or through
// being hurt by one, or down. spreads: how far both arms are held out, from 0 to 1, and aims: how far to the right of
// the way it faces, as an angle. light: whether it holds one up in its free hand (LightHeld); borne: of whoever is
// played, how their weight comes after them;
// whirls: for how many seconds a sling has gone round over its head (BeastPlayed);
// draws: how far a bow is drawn, to 1, and from there to 2 how far it is let down. dazed: how far through being
// stunned. gathers, bites: how far
// through the crouch before a bite or a spring, and through that itself; from: which way the blow came from that it was
// last struck by; thrown: how far it is through being thrown; wields: what it does with its weapon. who: which of those
// of one name it is, by any number, where they are not all alike (Peoples.crowd).
export interface Body { of: string; facing: number; gone: number; pace: number; swing?: number; cast?: number;
  looses?: Loosing; spreads?: number; aims?: number; hurt?: number; lies?: number; light?: boolean; whirls?: number;
  draws?: number; dazed?: number; gathers?: number; bites?: number; from?: number; who?: number;
  borne?: Carriage | undefined; thrown?: Thrown; wields?: Wielding | undefined }
// Something loose: where on its picture it is, and its shadow (cut, shade), and where in either of those the middle of
// its foot is; how many of its points there are to a square; where it stands, and how high off the floor. body: the
// same in the round, and how tall that is, for a painter that can have it so; mark: the same as an effect, for one that
// can have that: its picture is then not drawn. glows: it is seen by its own light, and no darker where the place is.
// says: it tells something, and nothing at all is before it. on: where it is seen to be on the floor of whoever plays,
// where it is on a higher or a lower one (HallHigh); all else goes by where it is.
export interface Thing { key: string; picture: Picture; cut: Box; shade: Box; foot: readonly [number, number];
  unit: number; at: Point; on?: Point; up: number; wide: number; body?: Body & { tall: number };
  kind?: string; mark?: Effect; glows?: true; says?: true; pale?: number; seen?: number; burnt?: number }
// Something loose as it lies, whether it is in view or not, for a painter that has it in the round: how high off the
// floor it is, and how far it is turned from how it is told of first, as an angle. broken: of a piece of one, which.
export interface Lying { kind: string; at: Point; up: number; turn: number;
  broken?: Broken }
export interface Broken { piece: number; foot: Point; high: number }
// A ring about a place on the floor, so wide; seen so faintly through whatever hides it, where it is seen so at all.
// part: of one that fills as something grows ready, how much of it has, from the top of it round by the right.
// thick: how many times as thick as another, and then so much the dimmer where it has yet to fill. row: as Stood's.
export interface Ring { at: Point; row?: number; wide: number; through?: number; part?: number; thick?: number }
// A storey of a building: which arena that is; its place among them all; how high it is; where it is on the canvas, in
// the canvas's points; its tiles; where on the canvas there is solid ground under it; and the stone that is carried
// over it, which is the next one's, and as high as that is (carried).
export interface Storey { arena: Arena; at: number; up: number; view: View; tiles: readonly Tile[];
  solid: readonly Box[]; stone: readonly Tile[]; carried: number }
// All the storeys of it, the lowest first: that which is stood on, those under it, and those over it. view: how a floor
// would be seen that is as high as whoever plays is (up), which on a stair is none of them; focal: how far off the eye
// is, in the canvas's points; and well: the opening about them, in those too (ArenaWell).
export interface Storeys { own: Storey; under: readonly Storey[]; over: readonly Storey[]; view: View; up: number;
  focal: number; well: Opened }
// All there is to draw of an arena in one frame, by plain values. view: how its floor is seen. points: the canvas's to
// one of the page's; canvas: how many it has each way. seconds: since the page began, or the same always for one who
// asks for less motion (still). tiles: the floor, in the order they are laid, none where it is a storey (storeys);
// over: what hangs over it, after all the rest. things: whoever stands there and whatever lies there, the nearest the
// eye last. aloft: what is higher than all that hangs over the floor. swing: a blow, and how far through it is.
// outlined: what is pointed at. marks: of spells, for a painter that draws effects (SpellMarks).
export interface Frame { view: Pick<ArenaLens, 'scale' | 'view' | 'put'>; points: number; seconds: number; still: boolean; size: [number, number];
  arena: Arena; who: readonly Stood[]; canvas: readonly [number, number]; tiles: readonly Tile[];
  over: readonly Tile[]; storeys?: Storeys;
  things: readonly (Stood | Thing)[]; aloft?: readonly Thing[]; rings: readonly Ring[]; holes: readonly Point[];
  swing?: { at: Point; facing: number; part: number }; marks?: readonly Effect[];
  // What is seen of the spells there, in the round, for a painter that can have it.
  // loose: all that is loose, where the place is of solids.
  spells?: Pieces; loose?: readonly Lying[]; outlined?: Pointed;
  // How far it has grown dark, from 0, the light that its floor is painted by, to 1, where hardly any is left but what
  // the fires and the spells there give. Bodies are seen through it all.
  dusk?: number;
  // How many of the painter's effects are done without, the first to go first (ArenaSpared): none, if it is not said.
  spared?: number;
  // About whom the floor is opened (DR-733): what hangs over them is let through there, so many squares each way, and
  // what is dark of the floor is paler, roots as all else, so that bodies are found on it at once.
  // line: the colour of their own outline, where others stand before them (OR-14400).
  opens?: { at: Point; reach: number; line?: readonly [number, number, number] };
  // Only what is still: no fire's light, no flames, no mist.
  quiet?: true;
  // A small picture beside the great one (HallReels): it may be drawn on the canvas's own lower left, as large as that
  // is, for a card stands the page still as its canvas changes its size.
  part?: true }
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
  // the rest as it draws. One that has this is kept while it is put off. fought: there is a fight there; waited:
  // somebody waits for it to be seen, and not for what only a fight would want.
  ahead?(what: Pick<Frame, 'arena' | 'canvas'> & { fought?: boolean; waited?: boolean }, wait: () => Promise<unknown>,
    idle: () => boolean): Promise<void>;
  // Whether what is loose, of such a kind, is drawn in the round in an arena that it has made, and by no picture.
  rounds?(arena: Arena, kind: string): boolean;
  // Whether another frame is wanted, nothing else having changed. One that throws is done without from then on.
  paint(frame: Frame): boolean;
  // A picture that will be wanted, handed over before it is, one to a frame: sent as it is first drawn, a whole row of
  // them would come into view at once.
  takes?(key: string, picture: Picture): void;
  // And one that may be great, a part of it at a time, so long between them as is waited.
  comes?(key: string, picture: Picture, wait: () => Promise<unknown>): Promise<void>;
  // Whether the card has come to the end of what it was given when this was last asked: it may be frames behind.
  through?(): boolean;
  // How many of its effects it can do without.
  readonly spares?: number;
  // Whether it is to take note of what each part costs; and what each has, of late.
  timed?(on: boolean): void;
  costs?(): readonly Cost[];
  // The picture of a key is let go.
  dropped?(key: string): void;
  drop(): void;
}
