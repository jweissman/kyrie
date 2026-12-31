/// <reference lib="dom" />
import type { Piece, PieceKind } from './contact-sheet-geometry';

// In the page (laid there by its source: SheetGeometry.install), what the measures share: the slot a node is of,
// whether it is shown, its box within the window and what clips it, and the piece it is.
export class GeometryKit {
  // The place's title block within a head; else the outermost slot about it that is not the background (a slot drawn
  // within another is the other's); else the background.
  static slotOf(el: Element): string | undefined {
    if (el.closest('.world-bar .title-block, .place-name')) { return 'title'; }
    let named: string | undefined, behind = false;
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = e.getAttribute('data-slot');
      if (s === 'background') { behind = true; } else if (s) { named = s; }
    }
    return named ?? (behind ? 'background' : undefined);
  }
  // Not shown besides: what a closed <details> holds past its summary, which the browser skips (content-visibility:
  // hidden) while its boxes are still laid where it would stand open (OR-9601: the Bestiary's folded Beasts had read
  // as "Bat" drawn over "Angel" under it).
  static shown(el: Element): boolean {
    if (!el.checkVisibility()) { return false; }
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) { return false; }
      if (e.getAttribute('aria-hidden') === 'true' && e !== el) { return false; }
    }
    return getComputedStyle(el).visibility === 'visible';
  }
  // own: a line is clipped by the element it is in too (a mark cut short by its own ellipsis), a box only by those
  // about it.
  static clip(el: Element, r: DOMRect, own = false): [number, number, number, number] | undefined {
    let [l, t, rr, b] = [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right),
      Math.min(innerHeight, r.bottom)];
    for (let e = own ? el : el.parentElement; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        // Within its padding box, where a scroller clips what it holds (its borders outside it).
        const b0 = e.getBoundingClientRect(), x0 = b0.left + e.clientLeft, y0 = b0.top + e.clientTop;
        const c = { left: x0, top: y0, right: x0 + (e.clientWidth || b0.width),
          bottom: y0 + (e.clientHeight || b0.height) };
        // What a scroller holds is seen only below the head it holds stuck at its top, the rows going out of sight
        // under it (the sign's sky on a phone, OR-7181): the head is no slot drawn over them.
        const head = GeometryKit.stuck(e, el);
        [l, t, rr, b] = [Math.max(l, c.left), Math.max(t, c.top, head), Math.min(rr, c.right), Math.min(b, c.bottom)];
      }
    }
    return rr - l >= 1 && b - t >= 1 ? [l, t, rr - l, b - t] : undefined;
  }
  // Each scroller's sticky things, found once a page.
  static readonly sticky = new WeakMap<Element, Element[]>();
  // The foot of what a scroller holds stuck at its top (position: sticky, stuck there now), unless it is that or in it.
  static stuck(scroller: Element, el: Element): number {
    let foot = -Infinity;
    const top = scroller.getBoundingClientRect().top;
    let held = GeometryKit.sticky.get(scroller);
    if (!held) {
      held = [...scroller.querySelectorAll('*')].filter(s => getComputedStyle(s).position === 'sticky');
      GeometryKit.sticky.set(scroller, held);
    }
    for (const s of held) {
      if (s.contains(el)) { continue; }
      const b = s.getBoundingClientRect();
      if (Math.abs(b.top - top - parseFloat(getComputedStyle(s).top || '0')) < 2) { foot = Math.max(foot, b.bottom); }
    }
    return foot;
  }
  // Whether a line is shown in part, cut across its height, by a scroller that does not say there is more of it
  // (Scrolled's data-more and data-above: a sign, or a fade), or by the window.
  static cut(el: Element, r: DOMRect, shown: readonly number[]): boolean {
    if (r.height - shown[3]! <= 3) { return false; }
    for (let e: Element | null = el; e; e = e.parentElement) {
      if (getComputedStyle(e).overflowY === 'visible') { continue; }
      // At its padding box, and below the head it holds stuck at its top (clip): a talk's clearances on a phone are
      // its borders, and its rows, cut there under the sign that says so, had been named.
      const b0 = e.getBoundingClientRect(), y = b0.top + e.clientTop;
      const b = { top: Math.max(y, GeometryKit.stuck(e, el)), bottom: y + (e.clientHeight || b0.height) };
      // By what cuts it, never by a box that trims a hair of its font's own height (a row's words in their own box, at
      // an upright tablet's size: the row under the sign had been named a cut though its list said there was more).
      if (Math.max(0, b.top - r.top) + Math.max(0, r.bottom - b.bottom) > 3) { return !e.matches('[data-more], [data-above]'); }
    }
    return true;
  }
  static piece(el: Element, kind: PieceKind, r: DOMRect, text?: string): Piece | undefined {
    // A line drawn outside every slot is still measured (the ending's head and telling had been drawn over each other,
    // neither in a slot): of none.
    const slot = GeometryKit.slotOf(el) ?? (kind === 'text' ? 'unslotted' : undefined);
    const rect = slot && GeometryKit.clip(el, r, kind === 'text');
    const where = `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim()
      ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''}`;
    return slot && rect ? { slot, kind, rect, where, ...text ? { text } : {} } : undefined;
  }
}
