// The place's head fitted (HeadYield) as the page is drawn, and again as it changes: the page's size, its bar's, the
// rows' and each paragraph told's; and what is told or offered within the frame (its words said first, its rows
// after), once a frame; and the rail's lenses taken up or put away (its class), which moves the head under them on a
// phone (OR-9600).
export class HeadWatch {
  private static readonly parts = '.world-bar, .focus > .glance > .do-col, .focus > .glance > .told-col > *';
  private readonly seen: ResizeObserver;
  private readonly changed: MutationObserver;
  private at = 0;
  private was = '';
  // fit: the head fitted, and how the page then stands (as stands says it) that another fit would leave as it is.
  constructor(readonly el: HTMLElement, readonly fit: () => string, readonly stands: () => string) {
    this.seen = new ResizeObserver(this.sized.bind(this));
    this.changed = new MutationObserver(this.heard.bind(this));
    this.again();
    this.changed.observe(el, { childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ['class'] });
  }
  stop() { cancelAnimationFrame(this.at); this.changed.disconnect(); this.seen.disconnect(); }
  // A class changed anywhere but on the rail moves nothing of the head (a row lit under the hand).
  private heard(records: MutationRecord[]) {
    if (records.some(r => r.type !== 'attributes' || (r.target as Element).matches('.scene-rail'))) { this.soon(); }
  }
  private soon() { cancelAnimationFrame(this.at); this.at = requestAnimationFrame(this.again.bind(this)); }
  // An observer says each size once as it is first asked for it, changed or not: every fit had been made twice over.
  private sized() { if (this.stands() !== this.was) { this.was = this.fit(); } }
  private again() {
    this.was = this.fit();
    this.seen.disconnect();
    this.seen.observe(this.el);
    for (const part of this.el.querySelectorAll(HeadWatch.parts)) {
      this.seen.observe(part);
    }
  }
}
