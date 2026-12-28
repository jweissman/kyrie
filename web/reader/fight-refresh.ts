import type { Frame } from '../../src/creation/protocol';
import type { View } from '../../src/frame/menu-model';
import { QuestionMenu } from '../../src/frame/question-menu';

// A fight's frame sent again with only its standing reckoned (OR-1351: DangerSense.later): the same turn, the same
// actor, the same exchanges told. It is no new moment, so the keyboard's place is kept: the row the cursor was on, by
// its id, in the frame as it now is; the first row only where that row is gone (a keyboard player had lost their place
// every blow).
export class FightRefresh {
  static is(was: Frame | undefined, now: Frame, refresh?: 'standing'): boolean {
    const a = was?.combat, b = now.combat;
    return refresh === 'standing' && !!a && !!b && a.time?.beat === b.time?.beat && a.time?.running === b.time?.running
      && a.company?.order === b.company?.order && a.round === b.round && a.actor === b.actor
      && a.ours === b.ours && !a.outcome && !b.outcome
      && a.exchanges.length === b.exchanges.length;
  }
  // Whether a fight going on by itself, its one row the way to pause it, has ended in this frame, unasked.
  static endedUnasked(was: Frame | undefined, now: Frame): boolean {
    return !!was?.combat?.time?.running && !was.combat.outcome && !!now.combat?.outcome;
  }
  // The cursor on the same row by its id where the row stands still; else the first.
  static cursor(was: Frame, now: Frame, keys: { cursor: number; view: View; open: string[] }): number {
    const { cursor, view, open } = keys;
    const id = QuestionMenu.drawn(was, view, open).choices[cursor]?.id;
    const at = id === undefined ? -1 : QuestionMenu.drawn(now, view, open).choices.findIndex(c => c.id === id);
    return Math.max(0, at);
  }
}
