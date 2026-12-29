import type { Choice } from '../presentation/choice-list';
import { FightHand, type Hand, type HandPage } from './fight-hand';

// Where a player stands in a fight's hand: every page turned to since the page it is asked at, in order, each a page
// of a level by its node, or of whom a move is aimed at by the move's id. So each is gone back from to the page before
// it, as it stood, on every client the same: the painted page had gone from a kind of move within More… to the hand's
// first rows by Escape and to More… by Back, and a kind on its second page back to its first (OR-13469). The pages
// are the engine's (FightHand); which of them is open is the client's to hold.
export type HandStep = { node: string; page: number } | { aim: string; page: number };
export type HandPath = readonly HandStep[];
interface Stood { page?: HandPage; aim?: Choice; step: HandStep }
export class HandWalk {
  // The hand's first rows, past its threshold.
  static readonly first: HandPath = [{ node: FightHand.top, page: 0 }];
  // The page stood at, and the move aimed, where it asks whom. A step to what the hand no longer holds is not taken.
  static at(hand: Hand, path: HandPath): Stood {
    const node = hand.opens ?? FightHand.top;
    let level = FightHand.page(hand, node, 0), stood: Stood = { page: level, step: { node, page: 0 } };
    for (const step of path) {
      const aim = 'aim' in step ? level?.rows.find(r => r.id === step.aim) : undefined;
      const page = 'node' in step ? FightHand.page(hand, step.node, step.page) : aim && FightHand.aimed(aim)[step.page];
      if (!page) { break; }
      if ('node' in step) { level = page; }
      stood = { page, step, ...aim ? { aim } : {} };
    }
    return stood;
  }
  // Where a row of the page stood at turns to: a kind of move, the next page, whom a move with more than one to choose
  // from is aimed at, or the page before; none where it is an act (Engage in active time is the engine's own).
  static turned(hand: Hand, path: HandPath, row: Choice): HandPath | undefined {
    if (row.disabled || row.command) { return undefined; }
    const { page, step } = this.at(hand, path), node = page?.to[row.id];
    if (page?.back?.id === row.id) { return this.back(path); }
    if (node) { return [...path, { node, page: 0 }]; }
    if (row.id === FightHand.more) { return [...path, { ...step, page: step.page + 1 }]; }
    return FightHand.whom(row).length > 1 ? [...path, { aim: row.id, page: 0 }] : undefined;
  }
  // What a row that turns nowhere does: itself, or the move at the one there is to aim it at.
  static act(row: Choice): Choice { return row.command ? row : FightHand.whom(row)[0] ?? row; }
  static back(path: HandPath): HandPath { return path.slice(0, -1); }
  static key(path: HandPath): string {
    return path.map(s => `${'node' in s ? s.node : s.aim}:${s.page}`).join('/');
  }
}
