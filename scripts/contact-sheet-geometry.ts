/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { GeometryKit } from './contact-sheet-geometry-kit';
import { Pressable } from '../test/support/pressable';

// The frame's geometry census (OR-8297; the owner, 12 December: "lots of composition errors … narrative text block
// overlapping the title hero area"): on every page a contact sheet pictures, the frame's slots measured as boxes, and
// what breaks the one frame named by page and size. A slot is what PageFrame.slot marks (data-slot: background,
// header, narrative, menu, rail), and the place's title block (.place-name, or the map's .world-bar .title-block) a
// slot of its own within its head. A slot is measured by its pieces as drawn: each line of its text, each thing that
// can be touched, each picture, each ground (a box with a background or an edge of its own), each within the window
// and whatever clips it. Breaches:
// text: a line of one slot under or over a piece of another (nothing floats over text), or two lines of one slot
// drawn over each other; a line drawn in no slot is measured as of none (unslotted);
// overlap: a piece of one slot over a piece of another, neither of them text;
// outside: a thing of a slot that can be touched standing outside the safe zone (as test/support/safe-zone measures
// it);
// row: a thing drawn as a menu row (.choice-row) anywhere but the menu or the rail (the four axiom made structural:
// the owner's playtest, 12 December, night, OR-8367);
// stray: a thing that can be pressed anywhere but the menu or the rail, whatever it is drawn as, but what is named with
// why (Pressable; the owner, 13 December: the character sheet drew "quasi-menu rows" of its own, OR-8545);
// cut: a line of text cut across its height by its own box with nothing to say there is more (OR-9801: the character's
// aims had ended on half a line);
// wrap: a row's words drawn on more than one line (the owner's playtest, 13 December, OR-8558: a title on two lines
// unreadable on a client narrower than the page), but for the painted place's own rows (.world-page), whose words go on
// to a second line whole where the engine's shortest do not fit one, and are never cut (OR-13798);
// height: rows of one menu (one list) of unequal height (OR-8485: a subtitle broken onto two lines had made its row
// taller than the others), a quiet control or move among them apart, and the painted place's rows as above.
// The background's paintings and grounds stand behind every slot by design and are no piece of it; its text and
// its touches are.
export type GeometryKind = 'text' | 'overlap' | 'outside' | 'row' | 'stray' | 'cut' | 'wrap' | 'height';
export type PieceKind = 'text' | 'touch' | 'image' | 'ground';
// node: a line's text node, by its order in the page (its own line boxes never one over another).
// cut: a line shown in part, nothing saying there is more (GeometryKit.cut).
// stray: to be pressed outside the menu and the rail, and named nowhere (Pressable).
// row: drawn as a menu row (.choice-row); menu: the list it stands in, by its order in the page (a quiet control none).
// title: a line of a row's words (.choice-row > .row-label). tall: a row's whole height, unclipped (a row cut by the
// frame's foot or a scroller is its own height still: its clipped box had read as a row of another height).
export interface Piece { slot: string; kind: PieceKind; rect: [number, number, number, number]; where: string;
  text?: string; node?: number; cut?: true; row?: true; stray?: true; menu?: number; title?: true; tall?: number }
export interface GeometryBreach { kind: GeometryKind; slots: string[]; where: string }
// slots: the slots found on the page (none: a page drawn outside the one frame).
export interface PageGeometry { slots: string[]; breaches: GeometryBreach[] }
interface Measured { pieces: Piece[]; zone?: [number, number, number, number] }

export class SheetGeometry {
  // Pieces must cross by more than this each way to be said to overlap: a hair's touch at an edge is no breach.
  static readonly tolerance = 2;
  // Where a menu row may stand: the menu's four, and the rail.
  static readonly rowed: readonly string[] = ['menu', 'rail'];
  static async measure(page: Page): Promise<PageGeometry> {
    return SheetGeometry.breaches(await SheetGeometry.pieces(page));
  }
  // The breaches of one page's pieces: each kind once a pair of slots (or a slot, outside), its first piece named.
  static breaches(m: Measured): PageGeometry {
    const slots = [...new Set(m.pieces.map(p => p.slot))].filter(s => s !== 'unslotted').sort();
    const found = new Map<string, GeometryBreach>();
    const t = SheetGeometry.tolerance;
    for (let i = 0; i < m.pieces.length; i++) {
      const a = m.pieces[i]!;
      for (let j = i + 1; j < m.pieces.length; j++) {
        const b = m.pieces[j]!;
        if (a.slot === b.slot) {
          if (SheetGeometry.overwritten(a, b)) {
            SheetGeometry.say(found, { kind: 'text', slots: [a.slot], where: `${SheetGeometry.named(a)} × ${SheetGeometry.named(b)}` });
          }
          continue;
        }
        if (!SheetGeometry.cross(a.rect, b.rect, t)) { continue; }
        const text = a.kind === 'text' || b.kind === 'text', [x, y] = a.slot < b.slot ? [a, b] : [b, a];
        SheetGeometry.say(found, { kind: text ? 'text' : 'overlap', slots: [x.slot, y.slot],
          where: `${SheetGeometry.named(x)} × ${SheetGeometry.named(y)}` });
      }
      if (m.zone && a.kind === 'touch' && !SheetGeometry.within(a.rect, m.zone)) {
        SheetGeometry.say(found, { kind: 'outside', slots: [a.slot], where: SheetGeometry.named(a) });
      }
      if (a.row && !SheetGeometry.rowed.includes(a.slot)) {
        SheetGeometry.say(found, { kind: 'row', slots: [a.slot], where: SheetGeometry.named(a) });
      }
      if (a.cut) { SheetGeometry.say(found, { kind: 'cut', slots: [a.slot], where: SheetGeometry.named(a) }); }
      if (a.stray) { SheetGeometry.say(found, { kind: 'stray', slots: [a.slot], where: SheetGeometry.named(a) }); }
    }
    SheetGeometry.rows(m.pieces, found);
    return { slots, breaches: [...found.values()] };
  }
  // A row's words on two lines (wrap: a line of its words standing below another of the same words), and rows of one
  // list of unequal height (height).
  private static rows(pieces: readonly Piece[], found: Map<string, GeometryBreach>): void {
    const t = SheetGeometry.tolerance, lines = new Map<number, Piece[]>(), menus = new Map<number, Piece[]>();
    for (const p of pieces) {
      if (p.title && p.node !== undefined) { lines.set(p.node, [...lines.get(p.node) ?? [], p]); }
      if (p.row && p.menu !== undefined) { menus.set(p.menu, [...menus.get(p.menu) ?? [], p]); }
    }
    for (const ls of lines.values()) {
      const top = Math.min(...ls.map(l => l.rect[1])), under = ls.find(l => l.rect[1] - top > l.rect[3] / 2);
      if (under) { SheetGeometry.say(found, { kind: 'wrap', slots: [under.slot], where: SheetGeometry.named(under) }); }
    }
    for (const rs of menus.values()) {
      const low = Math.min(...rs.map(SheetGeometry.height)), tall = rs.find(r => SheetGeometry.height(r) - low > t);
      if (tall) { SheetGeometry.say(found, { kind: 'height', slots: [tall.slot], where: SheetGeometry.named(tall) }); }
    }
  }
  static height(this: void, r: Piece): number { return r.tall ?? r.rect[3]; }
  // Two lines of one slot drawn over each other: crossing by more than half the lower one's height (a line's box is
  // its font's, a little taller than its line, so that the lines of one paragraph touch and are not this).
  static overwritten(a: Piece, b: Piece): boolean {
    if (a.kind !== 'text' || b.kind !== 'text' || (a.node !== undefined && a.node === b.node)) { return false; }
    const w = Math.min(a.rect[0] + a.rect[2], b.rect[0] + b.rect[2]) - Math.max(a.rect[0], b.rect[0]);
    const h = Math.min(a.rect[1] + a.rect[3], b.rect[1] + b.rect[3]) - Math.max(a.rect[1], b.rect[1]);
    return w > SheetGeometry.tolerance && h > Math.min(a.rect[3], b.rect[3]) / 2;
  }
  private static say(found: Map<string, GeometryBreach>, b: GeometryBreach): void {
    const key = `${b.kind} ${b.slots.join('/')}`;
    if (!found.has(key)) { found.set(key, b); }
  }
  static cross(a: [number, number, number, number], b: [number, number, number, number], t: number): boolean {
    const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
    const h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
    return w > t && h > t;
  }
  static within(r: [number, number, number, number], zone: [number, number, number, number]): boolean {
    return r[0] >= zone[0] - 0.5 && r[1] >= zone[1] - 0.5 && r[0] + r[2] <= zone[0] + zone[2] + 0.5
      && r[1] + r[3] <= zone[1] + zone[3] + 0.5;
  }
  private static named(p: Piece): string {
    return `${p.slot} ${p.kind} ${p.where}${p.text ? ` "${p.text}"` : ''}`;
  }
  static readonly touched = 'button, a[href], [role="button"], input, select, textarea, [data-action], [data-choice], '
    + '[data-pick], .portrait';
  private static async pieces(page: Page): Promise<Measured> {
    await SheetGeometry.install(page);
    const texts = await page.evaluate(SheetGeometry.texts);
    const drawn = await page.evaluate(SheetGeometry.drawn, { touched: SheetGeometry.touched,
      named: Pressable.allowed.map(([s]) => s).join(', ') });
    const zone = await page.evaluate(SheetGeometry.zone);
    return { pieces: [...texts, ...drawn], ...zone ? { zone } : {} };
  }
  // The kit the page's measures share (GeometryKit), laid in the page by its own source.
  private static async install(page: Page): Promise<void> {
    await page.addScriptTag({ content: `window.GeometryKit = ${GeometryKit.toString()};` });
  }
  // Each line of text of a slot, by its text node's own line boxes.
  private static readonly texts = (): Piece[] => {
    const kit = (window as unknown as { GeometryKit: typeof GeometryKit }).GeometryKit, out: Piece[] = [];
    let nodes = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n && out.length < 600; n = walker.nextNode()) {
      const el = n.parentElement, text = n.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      if (!el || !text || el.closest('script, style, [aria-hidden="true"]') || !kit.shown(el)) { continue; }
      const range = document.createRange(); range.selectNodeContents(n);
      nodes++;
      const title = !!el.closest('.choice-row > .row-label') && !el.closest('.world-page');
      for (const r of range.getClientRects()) {
        const p = r.width >= 2 && r.height >= 2 ? kit.piece(el, 'text', r, text.slice(0, 40)) : undefined;
        if (p) {
          out.push({ ...p, node: nodes, ...title ? { title: true as const } : {},
            ...kit.cut(el, r, p.rect) ? { cut: true as const } : {} });
        }
      }
    }
    return out;
  };
  // Each thing of a slot that can be touched, each picture and each ground (not the background's pictures and grounds,
  // which stand behind every slot by design, nor what is inside a thing that can be touched, which is its own).
  private static readonly drawn = ({ touched, named }: { touched: string; named: string }): Piece[] => {
    const kit = (window as unknown as { GeometryKit: typeof GeometryKit }).GeometryKit, out: Piece[] = [];
    const lists = [...document.querySelectorAll('ol, ul')];
    for (const el of document.querySelectorAll('[data-slot] *, [data-slot], .world-bar .title-block, .place-name')) {
      const s = getComputedStyle(el), r = el.getBoundingClientRect();
      if (s.display === 'contents' || !kit.shown(el) || !r.width || !r.height) { continue; }
      const behind = kit.slotOf(el) === 'background', touch = el.matches(touched);
      const alpha = Number(/rgba?\(([^)]+)\)/.exec(s.backgroundColor)?.[1]?.split(',')[3] ?? 1);
      const ground = (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && alpha > 0.05) || s.backgroundImage !== 'none'
        || (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !/rgba\([^)]*,\s*0\)/.test(s.borderTopColor));
      const kind: PieceKind | undefined = touch ? el.matches('.game-mark') || el.closest('[inert]') ? undefined : 'touch'
        : behind || el.closest(touched) || el.closest('svg:not(:scope)') ? undefined
          : el.matches('img, svg, canvas, video') ? 'image' : ground ? 'ground' : undefined;
      const p = kind && kit.piece(el, kind, r);
      const list = el.matches('.choice-row:not(.quiet-row)') && !el.closest('.world-page') ? el.closest('ol, ul') : null;
      const stray = kind === 'touch' && !el.closest('[data-menu], [data-rail]') && !el.matches(named);
      if (p) {
        out.push({ ...p, ...stray ? { stray: true as const } : {}, ...el.matches('.choice-row') ? { row: true as const,
          tall: r.height, ...list ? { menu: lists.indexOf(list) } : {} } : {} });
      }
    }
    return out;
  };
  // The safe zone as the page draws it (--safe-*: a probe laid as Shell's ?safe lays it, and taken away).
  private static readonly zone = (): [number, number, number, number] | undefined => {
    const probe = document.createElement('div');
    probe.style.cssText = 'position: fixed; inset: var(--safe-t) var(--safe-r) var(--safe-b) var(--safe-l); '
      + 'pointer-events: none; visibility: hidden';
    document.body.append(probe);
    const z = probe.getBoundingClientRect();
    probe.remove();
    return z.width && z.height ? [z.left, z.top, z.width, z.height] : undefined;
  };
}
