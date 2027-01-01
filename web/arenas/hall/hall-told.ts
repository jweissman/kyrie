import type { Hand, Place, Receipt } from '../../../src/survival/hall-types';

// What the page and the rules' worker tell each other (OR-14202). The page: the key of a fight to open, and with how
// many rats; and where whoever plays was at each tick since it last told, with whatever else their hand did, which is
// all that a fight is made of.
export interface Trod extends Hand { at: Place }
export type Told = { key: string; rats: number } | { trod: readonly Trod[] };
// The worker: that the fight is ready, and how whole whoever plays is; and what has happened, with where each rat is:
// its number, across and down.
export type Said = { ready: { hp: number } } | { receipts: readonly Receipt[]; rats: Float32Array<ArrayBuffer> };
