import type { MouseEvent, PointerEvent, ReactNode } from 'react';
import { Typography } from '../../../src/presentation/typography';
import { ChoiceRow } from '../stage/choice-row';
import { HeldPress } from '../held-press';
import { PressGuard } from '../press-guard';
import type { Press } from '../../../src/presentation/press';
import type { Figure } from '../../../src/creation/protocol';

// One choice of creation drawn in the game's own grammar (the owner, 15 November: most of
// creation's decisions "should use the normal highlighted action-menu grammar, not their own card interfaces"): a row
// of one line, its words and a quiet aside on the same line, its number at the right, marked at the left when it is the
// one already chosen. A press is the choice made and the page gone on (see ComposedCreation); the hand or the keys on
// it only consider it (onConsider), which the page shows and the engine never hears.
// Ancestry and calling are rows too, their emblem beside the name (the owner, M19: icons beside ancestry and calling
// names; M22's second review, OR-42: a grid of cards had been a second control with its own focus and hold).
// What is chosen is chosen at a press, a tap, or the keys' Enter (the owner, 23 November, OR-169: no long presses; it
// had been held, 16 November), and Back undoes it; every press answered (PressGuard.once), however soon after the last.
// Where the engine says a choice is consequential (CreationStep.press, OR-1975: the owner, 28 November, "a single touch
// to inspect isn't conflated with long-press to commit"), a press reads it (onRead) and a hold takes it (HeldPress).
export interface Option { id: string; name: string; aside?: string; glyph?: string; shut?: string; figure?: Figure }
// What a choice of creation is told by its page: whether it is the one chosen or lit, held taken, and what considering,
// reading and taking it do, and how it is taken.
export interface Told { chosen?: boolean; lit?: boolean; taken?: boolean; onConsider: (id: string) => void;
  onChoose: (id: string) => void; onRead?: (id: string) => void; press?: Press }
export class ComposedRow {
  // The mark of the one chosen before (come back to): the entry's gold on its mark alone, its ground the row's own (a
  // tone's name would tint the whole row: menu.css).
  static readonly before = 'var(--accent, #d9b46a)';
  // taken: committed, held taken while the engine answers (ReaderState.waiting): lit fully and marked so.
  static View({ option, n, chosen, taken, children, ...told }: Told & { option: Option; n?: number;
    children?: ReactNode }) {
    // The one row (ChoiceRow), as every menu's: the one already chosen marked in the entry's gold.
    const own = ComposedRow.useOwn(option, { chosen, taken, ...told });
    return <ChoiceRow.Button className={`composed-row${chosen || taken ? ' chosen' : ''}`} data={{ option: option.id }} own={own}
      plain={chosen || taken ? 'chosen' : 'neutral'}
      label={Typography.curl(option.name)} {...option.glyph ? { glyph: option.glyph } : {}}
      {...option.figure ? { figure: option.figure } : {}}
      aside={Typography.curl(option.shut ?? option.aside ?? '')} extra={children} {...n !== undefined ? { number: n } : {}} />;
  }
  // What a choice's control does, whatever it is drawn as (a row, a figure: FigureCard): considered as the hand or the
  // keys come to it, read at a press and taken at a hold or a second press where the engine says so, else at a press.
  static useOwn(option: Option, { chosen, lit, taken, onConsider, onChoose, onRead, press }: Told) {
    const pressed = HeldPress.use(option.shut ? undefined : press, { choice: option.id,
      read: () => (onRead ?? onConsider)(option.id), take: () => onChoose(option.id) });
    const down = pressed.onPointerDown as ((e: PointerEvent<HTMLButtonElement>) => void) | undefined;
    return { 'data-nav': true, disabled: !!option.shut, 'aria-current': chosen || taken || undefined,
      ...taken ? { 'data-taken': true } : {},
      'data-considered': lit || undefined, onMouseEnter: (e: MouseEvent<HTMLButtonElement>) => ComposedRow.hand(e.currentTarget)
        && onConsider(option.id), onFocus: () => onConsider(option.id),
      // A finger has no hover: a touch going down considers the row as the hand's coming to it does (its sentence said,
      // the sky drawn up to its sign), and lifted, it is chosen (the hold had done the considering: OR-169).
      ...pressed,
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => { ComposedRow.touched(option.id, onConsider, e); down?.(e); } };
  }
  static touched(id: string, consider: (id: string) => void, e: PointerEvent<HTMLButtonElement>) {
    if (e.pointerType !== 'touch') { return; }
    e.currentTarget.focus({ preventScroll: true });
    consider(id);
  }
  // The hand come to a choice that has moved since the page changed: the keys' focus goes with it, so that one choice
  // is lit, never the hand's and the keys' both (the owner, 16 November: two names lit at once on the name page).
  static hand(el: HTMLElement): boolean {
    if (!ComposedRow.moved()) { return false; }
    el.focus({ preventScroll: true });
    return true;
  }
  // Whether the hand has moved since the page changed (see PressGuard): a hand at rest considers nothing it is over.
  static moved(): boolean { return PressGuard.points(); }
}
