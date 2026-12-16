// The place's head fitted (HeadYield) as the page is drawn, and again as it changes: the page's size, the rows' and
// each paragraph told's; and what is told or offered within the frame (its words said first, its rows after), once a
// frame; and the rail's lenses taken up or put away (its class), which moves the head under them on a phone (OR-9600).
export class HeadWatch {
  private readonly seen: ResizeObserver;
  private readonly changed: MutationObserver;
  private at = 0;
  constructor(readonly el: HTMLElement, readonly fit: () => void) {
    this.seen = new ResizeObserver(fit);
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
  private again() {
    this.fit();
    this.seen.disconnect();
    this.seen.observe(this.el);
    for (const part of this.el.querySelectorAll('.focus > .glance > .do-col, .focus > .glance > .told-col > *')) {
      this.seen.observe(part);
    }
  }
}
