import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Glyphs } from './creation/glyphs';

// What is pressed and is no row, written once (the owner, 28 December: "exactly one page-level template, as well as
// menu-action item component and button"; OR-13297, DR-514). Two forms so far, each as the page drew it before the
// atom (pixel for pixel: the form's class first, then the place's own): a mark, the round glyph of a rail (the
// title's, the making's edge, the scene's and the folded lenses'); and a quiet word, a line of words that is pressed
// (a way back, the fight's log). A mark's glyph is named and drawn here, before what else it bears (a pip, a word). A
// row stays ChoiceRow's. Always a button that submits nothing; where the keys stand
// it has the one ring (--focus). The rest of the page's buttons are counted until they are drawn here
// (test/small/buttons-written).
export type PressForm = 'mark' | 'word';
export class Pressable {
  static readonly forms: Record<PressForm, string> = { mark: 'rail-mark', word: 'quiet-word' };
  static View({ form, glyph, className, children, ...rest }: { form: PressForm; glyph?: string; children?: ReactNode }
    & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & Record<`data-${string}`, unknown>) {
    return <button type="button" className={Pressable.classes(form, className)} {...rest}>
      {glyph && <Glyphs.View id={glyph} className="rail-glyph" />}{children}</button>;
  }
  // The form's class, then the place's own.
  static classes(form: PressForm, own?: string): string { return own ? `${Pressable.forms[form]} ${own}` : Pressable.forms[form]; }
}
