import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

// What a row says of itself beside its words (an aside: "take it up as your aim", "about 4 hours"), said whole or not
// at all. Where the row leaves it less room than its words need, it is dropped (data-dropped: menu.css), the row's own
// words keeping theirs; it had been cut to a stub ("take it up as your aim" as "t." beside the drove's aim at 390 wide:
// the owner, 26 November, no words cut to "…"). Tried again whenever the row's size changes and the fonts come.
export class RowAside {
  // note: an act's own note (Act.View), which keeps its older class beside the aside's.
  // One that says its reason and then more of it ("for the night: take a pallet by the fire, 1 coin") says the reason
  // alone where the row has no room for the rest (OR-10894: on a phone it had been dropped whole).
  static View({ children, note, brief }: { children: ReactNode; note?: boolean;
    brief?: string | readonly string[] }) {
    const className = `${note ? 'note' : 'why-said'} row-aside`;
    const at = typeof children === 'string' ? children.indexOf(': ') : -1;
    const few = brief?.length ? brief : (at > 0 ? (children as string).slice(0, at) : undefined);
    return few ? <RowAside.Fitted className={className} brief={few}>{children}</RowAside.Fitted>
      : <span className={className} ref={RowAside.useFit()}>{children}</span>;
  }
  // What a row risks, or asks before it is done: whole where the row has room for it, else in the few words the engine
  // gives for it (brief: a fight's odds, that it is chosen again), else not at all (OR-10891: "Should be won: Tam re…"
  // and "Could be l…" on a phone, the odds cut from the row that asked for them). Both are the row's: the one drawn is
  // the stage's (data-brief, menu.css). Several, the longest first, where fewer words still say the most of it
  // (RowDepth.few): the first of them there is room for. alert: said to a reader as it comes.
  static Fitted({ children, brief, className, alert }: { children: ReactNode; brief?: string | readonly string[];
    className: string; alert?: boolean }) {
    return <span className={`${className} row-fitted`} ref={RowAside.useFit()} {...alert ? { role: 'alert' } : {}}>
      <span className="whole">{children}</span>
      {[brief ?? []].flat().map(b => <span key={b} className="brief-said">{b}</span>)}</span>;
  }
  private static useFit(): RefObject<HTMLSpanElement | null> {
    const at = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => {
      const el = at.current, row = el?.parentElement;
      if (!el || !row) { return undefined; }
      const fit = RowAside.fit.bind(RowAside, el);
      fit();
      void document.fonts?.ready.then(fit);
      // The row alone is watched, never the aside: its going would be a change of size that brought it back.
      const seen = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(fit);
      seen?.observe(row);
      return () => seen?.disconnect();
    });
    return at;
  }
  // Shown, and measured: the first of its brief words that its box holds where the whole run past it, and dropped where
  // none of those does.
  static fit(el: HTMLElement): void {
    if (!el.isConnected) { return; }
    for (const mark of ['data-brief', 'data-dropped']) { el.removeAttribute(mark); }
    for (const said of el.querySelectorAll('.brief-said')) {
      if (!RowAside.runs(el)) { return; }
      el.setAttribute('data-brief', '');
      el.querySelector('.brief-said[data-said]')?.removeAttribute('data-said');
      said.setAttribute('data-said', '');
    }
    if (RowAside.runs(el)) { el.setAttribute('data-dropped', ''); }
  }
  // Its words wider than its box by anything at all: the browser cuts them to "…" for a part of a pixel, which the whole
  // numbers of scrollWidth do not tell, and one forgiven had left "burned in the usi…" on a torch (OR-12467).
  private static runs(el: HTMLElement): boolean {
    if (el.scrollWidth > el.clientWidth) { return true; }
    const words = el.ownerDocument.createRange();
    words.selectNodeContents(el);
    return words.getBoundingClientRect().width > el.getBoundingClientRect().width + .02;
  }
}
