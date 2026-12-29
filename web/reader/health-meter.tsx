import type { ReactNode } from 'react';

// Health, wherever the page draws it straight (OR-13517; about a round likeness it is the aside's ring): how much is
// left, in the one colour of a hurt (--hp), still, and in view without a hand on it. Nothing of one who is whole
// (Hurt.left, .seen). How hurt they are is said in a word beside it, which is what a reader hears.
// children: what stands before the hit points to be spent first (FightCard.Bars), drawn of one who is whole too, and
// said: the words for it, where nothing beside it has them.
export class HealthMeter {
  static View({ left, said, children }: { left: number | undefined; said?: string | undefined; children?: ReactNode }) {
    if (left === undefined && !children) { return null; }
    return <span className={`hp${left === undefined ? ' whole' : ''}`} {...said ? { role: 'img', 'aria-label': said } : { 'aria-hidden': true }}>
      {left !== undefined && <i style={{ width: `${left}%` }} />}{children}</span>;
  }
}
