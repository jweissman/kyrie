import type { BuildAsked, BuildTold } from '../../../src/presentation/build-told';
import type { Kept } from '../../../src/survival/hall-kept';
import type { Calling, Hand, Offered, Place, Receipt, Standing } from '../../../src/survival/hall-types';
import type { Floor } from './hall-room';

// What the page and the rules' worker tell each other (OR-14202). The page: the key of a run to begin, and the hall
// it is in, where that is not the last one's; and where whoever plays was at each tick since it last told, with
// whatever else their hand did, which is all that a run is made of; calling: what they are; from: how another run
// stood, where this one is to be taken up from there; and, while the run stands still, what is asked of the things of
// whoever plays, or only to be shown them.
export interface Trod extends Hand { at: Place }
export type Told = { key: string; calling?: Calling; floor?: Floor; from?: Kept } | { trod: readonly Trod[] }
  | { pack: BuildAsked | 'shown' } | { film: FilmAsked | ThingAsked };
// A film of what one of the cards of a level has: which of all that is offered it is, and in which place. And one of a
// thing that they have, a spell or a tool, in one of its places.
export interface FilmAsked { card: number; n: number; at?: string }
export interface ThingAsked { thing: string; at: string }
// One tick of a film of something that can be chosen (HallFilm), told as the run's own are; and where whoever plays is
// in it. across: how many squares of it are seen; off: where
// the middle of its picture is, from whoever plays. tells: at which of its ticks the most is seen of what was chosen.
// share: how much of all that is shown with it is this one, by how long they are.
export interface Filmed { receipts: readonly Receipt[]; you: Standing; rats: Float32Array<ArrayBuffer>; at: Place }
export interface Film { across: number; off: Place; tells: number; share: number; all: readonly Filmed[] }
// The worker: that the run is ready, and how whoever plays stands; and what has happened, how they stand after it, and
// where each rat is, as HallRats tells it. What a level offers, and as it stands at the head of the page of their
// things; and a film of it, for one of its cards. And their things, as they are after what was asked; not: why it was
// not done. found: what each thing that was picked up does, in words, and what has been broken.
export type Said = { ready: Standing }
  | { receipts: readonly Receipt[]; you: Standing; rats: Float32Array<ArrayBuffer>;
    found?: readonly string[] }
  | { film: Film; card: number; at?: string } | { film: Film } & ThingAsked
  | { level: BuildTold; offers: Offered }
  | { pack: BuildTold; you: Standing; not?: string };
