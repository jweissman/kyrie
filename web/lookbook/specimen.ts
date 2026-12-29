import type { ReactNode } from 'react';
import type { Dress, LookbookRowSet } from './lookbook-app';

// A specimen of the lookbook (OR-543): one thing of the page, drawn by the game's own component from the lookbook's
// rows (LookbookRows), in each client that draws it. A frame is a whole page, drawn by the game's page itself
// (ReaderApp) at a desk's size and a phone's; an element is one part of a page, drawn by its component in the
// smallest context its stylesheet reads; an instrument is one of the page's instruments alone and live, answering the
// hand as it does in play (Instruments). Where a client draws none, why is said (apart): a divergence between the
// two clients, counted with the frame's (FrameCensus).
export interface Variant { id: string; title: string }
export interface Specimen {
  id: string; title: string;
  // What it is, where it may appear, and what it must never do, in a sentence or two.
  about: string;
  kind: 'frame' | 'element' | 'instrument';
  // Where an element stands on the ladder from the foundations to the templates: an atom is one thing with nothing
  // of the page's inside it (a row, a mark); an organism is several working together (the menu, the rail).
  tier?: 'atom' | 'organism';
  // Its states or cases, each drawn in a page of its own (a row at rest, considered, held...).
  variants?: Variant[];
  // How high an element's page is at a desk (its iframe's height in the lookbook), in CSS pixels.
  height?: number;
  // Each client's drawing of it, from the rows (and the variant, where it has them); told: the page's state changed.
  draw: Partial<Record<Dress, (rows: LookbookRowSet, at: { variant?: string; told: () => void }) => ReactNode>>;
  // Why a client draws none: a divergence of the one projection.
  apart?: Partial<Record<Dress, string>>;
  // What the game's own handlers would have set on the page drawn (a row's state, the page held), set once it is.
  after?: (page: Document, variant?: string) => void;
}
// The states a control of the menu is drawn in (row.css; spectrum.css), each set on it by the attributes the game's
// own handlers set (HeldPress, the page's lighting): at rest, considered (the keys or the hand on it), holding (a hold
// under way), committed (taken by its hold, the page held), taken (pressed, the engine answering), and shut.
export class RowStates {
  static readonly all: Variant[] = [{ id: 'rest', title: 'At rest' }, { id: 'considered', title: 'Considered' },
    { id: 'holding', title: 'Holding' }, { id: 'committed', title: 'Committed' }, { id: 'taken', title: 'Taken' },
    { id: 'shut', title: 'Shut' }];
  static readonly attributes: Record<string, Record<string, string>> = { rest: {}, considered: { 'data-considered': 'true' },
    holding: { 'data-press': 'hold', 'data-holding': 'true', style: '--hold: 0ms' },
    committed: { 'data-press': 'hold', 'data-committed': 'true', 'data-taken': 'true', 'aria-busy': 'true' },
    taken: { 'data-taken': 'true' }, shut: { 'aria-disabled': 'true' } };
  // Every row of the page set in the state, as the game's handlers set it; the Spectrum's lit and shut by its classes.
  static set(root: ParentNode, state: string) {
    for (const row of root.querySelectorAll<HTMLElement>('.choice-row, .zx-row')) { RowStates.row(row, state); }
  }
  static row(row: Element, state: string) {
    for (const [k, v] of Object.entries(RowStates.attributes[state] ?? {})) { row.setAttribute(k, v); }
    if (row.classList.contains('zx-row') && state === 'considered') { row.classList.add('lit'); }
    if (state === 'shut') { row.classList.add('shut'); }
    if (state !== 'considered') { row.classList.remove('lit'); }
  }
}
