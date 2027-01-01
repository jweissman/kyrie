import type { Hand, Place, Receipt, Standing } from '../../../src/survival/hall-types';
import type { Floor } from './hall-room';

// What the page and the rules' worker tell each other (OR-14202). The page: the key of a run to begin, and the
// hall it is in, where that is not the last one's; and where
// whoever plays was at each tick since it last told, with whatever else their hand did, which is all that a run is made
// of.
export interface Trod extends Hand { at: Place }
export type Told = { key: string; floor?: Floor } | { trod: readonly Trod[] };
// The worker: that the run is ready, and how whoever plays stands; and what has happened, how they stand after it, and
// where each rat is: its number, across and down.
export type Said = { ready: Standing }
  | { receipts: readonly Receipt[]; you: Standing; rats: Float32Array<ArrayBuffer> };
