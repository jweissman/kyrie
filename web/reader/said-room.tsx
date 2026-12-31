import { useLayoutEffect, useState, type RefObject } from 'react';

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
  // The clauses of a line that its room holds whole, the last let go until they do ("To learn: Sibyl Bywater may tell
  // you something · A companion: Sibyl Bywate…" had ended in the middle of her name; OR-12679). least: how many stay
  // whatever the room, the last of them ending in an ellipsis where it must.
  static useWhole(at: RefObject<HTMLElement | null>, words: string, least: number): string {
    const clauses = words.split(' · '), [kept, keep] = useState({ words, n: clauses.length });
    const n = kept.words === words ? kept.n : clauses.length;
    useLayoutEffect(() => { if (n > Math.max(1, least) && SaidRoom.over(at.current)) { keep({ words, n: n - 1 }); } });
    return clauses.slice(0, n).join(' · ');
  }
  private static over(el: HTMLElement | null): boolean { return !!el && el.scrollHeight > el.clientHeight + 1; }
  private static lines(el: HTMLElement) {
    const own = getComputedStyle(el), line = parseFloat(own.lineHeight);
    const room = el.clientHeight - parseFloat(own.paddingTop) - parseFloat(own.paddingBottom);
    if (line > 0) { el.style.setProperty('--said-lines', String(Math.max(1, Math.floor(room / line + 0.1)))); }
  }
}
