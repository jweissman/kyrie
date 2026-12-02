import { useLayoutEffect, useRef, type RefObject } from 'react';

// The narration's place, held while an act is answered (OR-7183; the owner, 2 December: "moving between available
// actions, soft committing, committing, receiving feedback and transitioning into the next set of possibilities").
// The words of the act pressed stand in the narration's place, which keeps the height it had: nothing under it moves
// (M22's third review: the menu had jumped about 32 px as an act was taken), and the narration is not pushed down
// under the rows (the painted page had set the act's words over it and cut the first goal's paragraph under the rows;
// the Spectrum had set them after it, its box grown a line and the rows moved under the still hand). Every client's
// telling holds its place by this one rule.
export class HeldPlace {
  static use(place: RefObject<HTMLElement | null>, pending: boolean) {
    const was = useRef(0);
    useLayoutEffect(() => {
      const el = place.current;
      if (!el) { return; }
      if (pending) { if (was.current) { HeldPlace.hold(el, was.current); } return; }
      // Its height as it stands when the press comes, not as it was drawn: a font come in or a cue laid out after had
      // left it 10 px short on a phone, and the rows had moved up under the finger.
      HeldPlace.let(el);
      was.current = el.offsetHeight;
      const watch = new ResizeObserver(() => { was.current = el.offsetHeight; });
      watch.observe(el);
      return watch.disconnect.bind(watch);
    }, [pending, place]);
  }
  // Its height, and no other: a stylesheet's least height (a line of the act's words and its journey) or a flex's
  // growth had still moved the rows 17 px as a journey's words came.
  static hold(el: HTMLElement, px: number) {
    for (const k of ['height', 'minHeight', 'maxHeight'] as const) { el.style[k] = `${px}px`; }
    el.style.overflow = 'hidden';
  }
  static let(el: HTMLElement) {
    for (const k of ['height', 'minHeight', 'maxHeight', 'overflow'] as const) { el.style[k] = ''; }
  }
}
