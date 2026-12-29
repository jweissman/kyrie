import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Glyphs } from './creation/glyphs';

// What is pressed and is no row, written once (the owner, 28 December: "exactly one page-level template, as well as
// menu-action item component and button"; OR-13359, DR-535, DR-536). The page's one button beside the row's
// (ChoiceRow; the Spectrum's row is ZxRows'): always one that submits nothing, ringed where the keys stand by the
// one ring (--focus).
// - View draws the forms whose look is the atom's: a mark, the round glyph of a rail, named aloud since it shows no
//   word, its glyph drawn here before what else it bears (a pip, a word); a quiet word, a line of words pressed; and a
//   corner's mark, a few lines on a round ground in the window's corner (the game's, and the × a talk is left by).
//   The form's class first, then the place's own.
// - Own draws a pressed thing whose look is still its component's (a card, a tile, a likeness, a map's control): the
//   element and its contract are the atom's, the class the place's. Counted, and the count only
//   falls as a look becomes a form (test/small/buttons-written, OR-13373).
export type PressForm = 'mark' | 'word' | 'corner';
type Pressed = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & Record<`data-${string}`, unknown>
  & { ref?: Ref<HTMLButtonElement>; children?: ReactNode };
type Formed = { form: 'mark'; glyph?: string; 'aria-label': string } | { form: 'word'; glyph?: undefined }
  | { form: 'corner'; glyph?: undefined; 'aria-label': string };
export class Pressable {
  static readonly forms: Record<PressForm, string> = { mark: 'rail-mark', word: 'quiet-word',
    corner: 'game-mark' };
  static View({ form, glyph, className, children, ...rest }: Pressed & Formed) {
    // The class before the place's own attributes, as a button written out had it.
    return Pressable.button({ className: Pressable.classes(form, className), ...rest,
      children: <>{glyph && <Glyphs.View id={glyph} className="rail-glyph" />}{children}</> });
  }
  static Own(pressed: Pressed) { return Pressable.button(pressed); }
  // The form's class, then the place's own.
  static classes(form: PressForm, own?: string): string { return own ? `${Pressable.forms[form]} ${own}` : Pressable.forms[form]; }
  private static button({ children, ...rest }: Pressed) { return <button type="button" {...rest}>{children}</button>; }
}
