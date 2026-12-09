/// <reference lib="dom" />
import type { Piece, PieceKind } from './contact-sheet-geometry';

// In the page (laid there by its source: SheetGeometry.install), what the measures share: the slot a node is of,
// whether it is shown, its box within the window and what clips it, and the piece it is.
export class GeometryKit {
  // The place's title block within a head; else the outermost slot about it that is not the background (a slot drawn
  // within another is the other's); else the background.
  static slotOf(el: Element): string | undefined {
    if (el.closest('.world-bar .title-block')) { return 'title'; }
    let named: string | undefined, behind = false;
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = e.getAttribute('data-slot');
      if (s === 'background') { behind = true; } else if (s) { named = s; }
    }
    return named ?? (behind ? 'background' : undefined);
  }
  static shown(el: Element): boolean {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) { return false; }
      if (e.getAttribute('aria-hidden') === 'true' && e !== el) { return false; }
    }
    return getComputedStyle(el).visibility === 'visible';
  }
  static clip(el: Element, r: DOMRect): [number, number, number, number] | undefined {
    let [l, t, rr, b] = [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right),
      Math.min(innerHeight, r.bottom)];
    for (let e = el.parentElement; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        const c = e.getBoundingClientRect();
        [l, t, rr, b] = [Math.max(l, c.left), Math.max(t, c.top), Math.min(rr, c.right), Math.min(b, c.bottom)];
      }
    }
    return rr - l >= 1 && b - t >= 1 ? [l, t, rr - l, b - t] : undefined;
  }
  static piece(el: Element, kind: PieceKind, r: DOMRect, text?: string): Piece | undefined {
    const slot = GeometryKit.slotOf(el), rect = slot && GeometryKit.clip(el, r);
    const where = `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim()
      ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''}`;
    return slot && rect ? { slot, kind, rect, where, ...text ? { text } : {} } : undefined;
  }
}
