import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { Specimens } from './specimens';

interface Box { x: number; y: number; w: number; h: number }
interface Edges { left: number; top: number; right: number; bottom: number }
interface Asked { key: string; title: string; href: string }
// A page measured: the element that is the page and whether the one frame made it, where its rows stand together
// (their column, however many to a line), and each slot of the frame it marks.
interface Measured extends Asked { made: string; framed: boolean; row?: Box; rows: number; slots: Record<string, Box> }
type Found = Record<string, Measured[]>;

// The one template, measured (the owner, 28 December: "exactly one page-level template ... the main flows
// (combat/conversation/resting scene) should definitively be variations of an identical template"; DR-510): every
// frame of the lookbook drawn by the game's own page at a desk's size and a phone's, out of sight, and where it puts
// the frame's slots read from the page itself (PageFrame's marks). Drawn one over another, the menus that stand in
// one place are one bright box and a page that strays is seen apart; the table says each page's column of rows
// against the resting scene's. Read from the pages as they are drawn now: it cannot fall behind them, and changes none.
export class TemplateSheet {
  static readonly sizes: [string, number, number][] = [['At a desk', 1280, 800], ['On a phone', 390, 844]];
  static readonly slots = ['header', 'narrative', 'menu', 'rail'];
  // How long a page is waited for before it is measured as it stands.
  static readonly patience = 12000;
  static start() {
    const el = document.getElementById('template');
    if (el) { createRoot(el).render(<TemplateSheet.View />); }
  }
  // Every frame of the lookbook, each variant a page, on the painted page.
  static asked(): Asked[] {
    return Specimens.all.filter(s => s.kind === 'frame' && s.draw.mono).flatMap(s => Specimens.pages(s).map(v => ({
      key: [s.id, v ?? '-'].join('/'), href: Specimens.href(s, 'mono', v),
      title: v ? `${s.title}: ${s.variants!.find(x => x.id === v)!.title}` : s.title })));
  }
  static View() {
    const [found, find] = useState<Found>({});
    useEffect(() => { void TemplateSheet.measure(find); }, []);
    const asked = TemplateSheet.asked().length;
    return <>
      <p className="lb-kicker"><a href="lookbook/index.html">The lookbook</a> · the one template</p>
      <h1>The one template, measured</h1>
      <p className="lb-lead">Every frame of the lookbook as the game&apos;s own page draws it now, and where it puts the
        frame&apos;s slots. Each page&apos;s menu is outlined and its rows&apos; column filled, one over another: pages that
        share the template make one bright box, and a page that strays stands apart.</p>
      {TemplateSheet.sizes.map(([name, w, h]) => { const pages = found[name] ?? []; return <section key={name}>
        <h2>{name} ({w} by {h})</h2>
        {pages.length < asked && <p role="status">Measuring: {pages.length} of {asked} pages.</p>}
        <TemplateSheet.Overlay pages={pages} w={w} h={h} />
        <TemplateSheet.Table pages={pages} />
      </section>; })}
    </>;
  }
  static Overlay({ pages, w, h }: { pages: Measured[]; w: number; h: number }) {
    return <svg className="lb-overlay" viewBox={`0 0 ${w} ${h}`} role="img" style={{ maxWidth: `${Math.min(w, 760)}px` }}
      aria-label="Each page's menu and its rows' column, one over another">
      {pages.map(p => <g key={p.key} data-page={p.key}>
        {p.slots.menu && <rect className="lb-slot" x={p.slots.menu.x} y={p.slots.menu.y} width={p.slots.menu.w}
          height={p.slots.menu.h} />}
        {p.row && <rect className="lb-row" x={p.row.x} y={p.row.y} width={p.row.w} height={p.row.h} />}
      </g>)}
    </svg>;
  }
  static Table({ pages }: { pages: Measured[] }) {
    const scene = pages.find(p => p.key === 'scene/-')?.row;
    return <div className="lb-scrolls"><table className="lb-ranks"><thead><tr><th>Page</th><th>Its page is made by</th>
      <th>Its rows&apos; column: left, width</th><th>Against the resting scene</th><th>Rows</th></tr></thead>
    <tbody>{pages.map(p => <tr key={p.key} data-page={p.key}><td>{p.title}</td>
      <td>{p.framed ? 'the one frame' : <>its own <code>{p.made}</code></>}</td>
      <td>{p.row ? `${p.row.x}, ${p.row.w}` : 'no row'}</td>
      <td data-against="">{TemplateSheet.against(p.row, scene)}</td><td>{p.rows}</td></tr>)}</tbody></table></div>;
  }
  // A row against the scene's: the same column, or how far it stands from it and how much wider.
  static against(row: Box | undefined, scene: Box | undefined): string {
    if (!row || !scene) { return ''; }
    const dx = row.x - scene.x, dw = row.w - scene.w, signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)} px`;
    if (!dx && !dw) { return 'the same column'; }
    return [dx ? `${signed(dx)} across` : '', dw ? `${signed(dw)} wide` : ''].filter(Boolean).join(', ');
  }
  // Each size, each page in turn (one at a time: a page is the whole game drawn).
  static async measure(tell: Dispatch<SetStateAction<Found>>) {
    for (const [name, w, h] of TemplateSheet.sizes) {
      for (const page of TemplateSheet.asked()) {
        const one = await TemplateSheet.drawn(page, w, h);
        tell(was => ({ ...was, [name]: [...was[name] ?? [], one] }));
      }
    }
    document.documentElement.dataset.measured = 'true';
  }
  // The page drawn out of sight at the size asked, read once it says it is drawn, and taken away.
  static drawn(page: Asked, w: number, h: number): Promise<Measured> {
    const frame = document.createElement('iframe'), began = performance.now();
    Object.assign(frame.style, { position: 'fixed', left: '-20000px', top: '0', width: `${w}px`, height: `${h}px`,
      border: '0', visibility: 'hidden' });
    frame.src = page.href;
    document.body.append(frame);
    return new Promise(done => {
      const look = () => {
        const doc = frame.contentDocument;
        const ready = doc?.documentElement.dataset.drawn === 'true' && doc.location.href !== 'about:blank';
        if (!ready && performance.now() - began < TemplateSheet.patience) { window.setTimeout(look, 150); return; }
        const read = doc ? TemplateSheet.read(doc) : { made: 'no page', framed: false, rows: 0, slots: {} };
        frame.remove();
        done({ ...page, ...read });
      };
      look();
    });
  }
  // The one box about several, to the pixel: none about none.
  static about(boxes: Edges[]): Box | undefined {
    if (!boxes.length) { return undefined; }
    const all = boxes.reduce((a, r) => ({ left: Math.min(a.left, r.left), top: Math.min(a.top, r.top),
      right: Math.max(a.right, r.right), bottom: Math.max(a.bottom, r.bottom) }));
    return { x: Math.round(all.left), y: Math.round(all.top), w: Math.round(all.right - all.left),
      h: Math.round(all.bottom - all.top) };
  }
  static read(doc: Document): Omit<Measured, keyof Asked> {
    const page = doc.getElementById('page'), view = doc.defaultView ?? window;
    // Where an element stands: its own box, or what it holds where it lays nothing out (display: contents).
    const box = (el: Element | null): Box | undefined => {
      if (!el) { return undefined; }
      const own = view.getComputedStyle(el).display === 'contents' ? [...el.children].map(c => c.getBoundingClientRect())
        : [el.getBoundingClientRect()];
      return TemplateSheet.about(own.filter(r => r.width && r.height));
    };
    const slots = Object.fromEntries(TemplateSheet.slots.flatMap(s => {
      const at = box(doc.querySelector(`[data-slot="${s}"]`));
      return at ? [[s, at]] : [];
    }));
    // The rows' column: from the leftmost row's edge to the rightmost's, the first row's top to the last's foot.
    const rows = [...doc.querySelectorAll('[data-slot="menu"] .choice-row')], each = rows.flatMap(r => box(r) ?? []);
    const row = TemplateSheet.about(each.map(r => ({ left: r.x, top: r.y, right: r.x + r.w, bottom: r.y + r.h })));
    return { made: page ? `${page.tagName.toLowerCase()}.${page.classList[0] ?? ''}` : 'no page',
      framed: !!page?.classList.contains('page-frame'), rows: rows.length, slots, ...row ? { row } : {} };
  }
}
