import { useLayoutEffect, type RefObject } from 'react';

// The room a line under the rows keeps for what a press costs, risks or asks (OR-11206, the wanderer's run of 24
// December: cut at two lines, it had lost a dark card's price, that the wolves were more than the company could take,
// and "Choose it again to do it", so that Attack looked dead). Every such sentence of the page's rows is laid unseen in
// the line's one cell, so that it is as tall as the tallest of them whichever row is lit, and lighting one still moves
// nothing (OR-2550, OR-2557; SaidLine keeps the title's lines so). They are no text of the page's: drawn from an
// attribute, and hidden from a reader, who is told the row's own. What is said past the room ends in an ellipsis at the
// last whole line of it (--said-lines). One rule, for the Spectrum's line (ZxSaid) and the painted page's (SecondLook).
export class SaidRoom {
  static View({ said, className }: { said: readonly string[]; className: string }) {
    return <>{said.map(s => <i key={s} className={className} aria-hidden="true" data-said={s} />)}</>;
  }
  static useLines(at: RefObject<HTMLElement | null>) {
    useLayoutEffect(() => { if (at.current) { SaidRoom.lines(at.current); } });
  }
  private static lines(el: HTMLElement) {
    const own = getComputedStyle(el), line = parseFloat(own.lineHeight);
    const room = el.clientHeight - parseFloat(own.paddingTop) - parseFloat(own.paddingBottom);
    if (line > 0) { el.style.setProperty('--said-lines', String(Math.max(1, Math.round(room / line)))); }
  }
}
