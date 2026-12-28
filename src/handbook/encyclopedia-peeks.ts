import type { BookData, BookEntry, BookSection } from '../presentation/books';
import { BookPeek } from '../presentation/book-peek';

// The book apart's peeks (OR-9990): a wikilink, or a cross-reference, hovered (or held by touch, or reached by the
// keyboard) shows its entry's head (BookPeek, from the engine's entry data) in a small card that hovers under the line
// it stands in, above it only where there is no room below; on a phone, in the text's flow after the word.
// The card moves nothing: set in the index's margin from 25 December, it had pushed every link of the contents down as
// it came and up as it went (the owner, 28 December: "displacing all nav links which looks miserable"; OR-12939).
// It is the paper's own, opaque and in its inks, no control (it takes no pointer), and goes when the pointer leaves,
// the page scrolls, a touch lands elsewhere or Escape is pressed. A hold opens the peek instead of the link.
export class EncyclopediaPeeks {
  private readonly entries = new Map<string, BookEntry>();
  constructor(data: BookData) {
    for (const c of data.chapters) { this.walk(c.sections); }
  }
  private walk(sections: readonly BookSection[]) {
    for (const s of sections) {
      for (const e of s.entries ?? []) { this.entries.set(e.id, BookPeek.fuller(this.entries.get(e.id), e)); }
      this.walk(s.sections ?? []);
    }
  }
  // The heads of the entries a page's links name, for its script to show.
  json(body: string): string {
    const links = /<a class="wikilink(?: spell)?" href="[^"]*\?entry=([^"&#]+)"|<p class="see">[\s\S]*?<\/p>/g;
    const named = new Set([...body.matchAll(links)]
      .flatMap(m => m[1] ? [m[1]] : [...m[0].matchAll(/\?entry=([^"&#]+)"/g)].map(x => x[1]!))
      .map(x => decodeURIComponent(x)));
    const heads = Object.fromEntries([...named].flatMap(id => {
      const e = this.entries.get(id), h = e && BookPeek.of(e);
      return h ? [[id, [h.title, h.kind ?? '', h.line ?? '', h.does ?? '']]] : [];
    }));
    return `<script type="application/json" id="peeks">${JSON.stringify(heads).replace(/</g, '\\u003c')}</script>`;
  }
  static readonly css = `
.peek { position: fixed; z-index: 20; box-sizing: border-box; width: min(330px, calc(100vw - 32px)); margin: 0;
  padding: 10px 14px 12px; background: var(--paper); color: var(--ink); border: 1px solid var(--rule); border-radius: 3px;
  box-shadow: 0 6px 18px rgba(60, 40, 20, .2); font: 400 15px/1.45 var(--told); text-indent: 0; text-align: start;
  pointer-events: none; }
.peek[hidden] { display: none; }
.peek b { display: block; font: 600 16px/1.3 var(--told); }
.peek .peek-kind { display: block; margin-top: 2px; font: 600 11px/1.3 var(--do); letter-spacing: .18em;
  text-transform: uppercase; color: var(--dim); }
.peek .peek-line, .peek .peek-does { display: block; margin: 6px 0 0; }
@media (max-width: 600px) {
  .peek { display: block; position: static; width: 100%; margin: 8px 0; border-inline: 0; border-radius: 0; box-shadow: none; }
}
.peek .peek-does { padding-top: 6px; border-top: 1px solid var(--rule); font: 400 13px/1.45 var(--do); }
a.wikilink, .see a { -webkit-touch-callout: none; }
`;
  static readonly script = `
(() => {
  const src = document.getElementById('peeks');
  if (!src) { return; }
  const heads = JSON.parse(src.textContent), card = document.createElement('span');
  card.className = 'peek'; card.id = 'peek'; card.setAttribute('role', 'tooltip'); card.hidden = true;
  document.body.append(card);
  let timer = 0, held = null, shown = null;
  const linkOf = t => t && t.closest ? t.closest('a.wikilink, .see a') : null;
  const idOf = a => { const m = /[?&]entry=([^&#]+)/.exec(a.getAttribute('href') || '');
    return m ? decodeURIComponent(m[1]) : ''; };
  const line = (tag, cls, text) => { const el = document.createElement(tag); if (cls) { el.className = cls; }
    el.textContent = text; card.append(el); };
  const show = a => {
    const h = heads[idOf(a)];
    if (!h) { return; }
    card.replaceChildren(); line('b', '', h[0]);
    if (h[1]) { line('span', 'peek-kind', h[1]); }
    if (h[2]) { line('span', 'peek-line', h[2]); }
    if (h[3]) { line('span', 'peek-does', h[3]); }
    const narrow = matchMedia('(max-width: 600px)').matches;
    if (narrow) { a.after(card); } else { document.body.append(card); }
    card.hidden = false;
    if (shown && shown !== a) { shown.removeAttribute('aria-describedby'); }
    a.setAttribute('aria-describedby', 'peek'); shown = a;
    if (narrow) { return; }
    const r = a.getClientRects()[0] || a.getBoundingClientRect(), w = card.offsetWidth, ht = card.offsetHeight;
    const top = r.bottom + 8 + ht <= innerHeight ? r.bottom + 8 : Math.max(8, r.top - 8 - ht);
    card.style.top = top + 'px'; card.style.left = Math.max(16, Math.min(r.left, innerWidth - 16 - w)) + 'px';
  };
  const hide = () => { clearTimeout(timer); card.hidden = true;
    if (shown) { shown.removeAttribute('aria-describedby'); } shown = null; };
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') { return; } const a = linkOf(e.target);
    if (!a || a === shown) { return; } clearTimeout(timer); timer = setTimeout(() => show(a), 250); });
  document.addEventListener('pointerout', e => { if (e.pointerType === 'touch') { return; } const a = linkOf(e.target);
    if (a && !a.contains(e.relatedTarget)) { hide(); } });
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') { return; } const a = linkOf(e.target);
    hide(); held = null; if (a) { timer = setTimeout(() => { held = a; show(a); }, 450); } });
  document.addEventListener('pointerup', () => clearTimeout(timer));
  document.addEventListener('pointercancel', () => clearTimeout(timer));
  document.addEventListener('click', e => {
    if (held && linkOf(e.target) === held) { e.preventDefault(); held = null; } }, true);
  document.addEventListener('contextmenu', e => { if (held && linkOf(e.target) === held) { e.preventDefault(); } });
  document.addEventListener('focusin', e => {
    const a = linkOf(e.target); if (a && a.matches(':focus-visible')) { show(a); } });
  document.addEventListener('focusout', hide);
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && shown) { e.stopImmediatePropagation(); e.preventDefault(); hide(); } }, true);
  addEventListener('scroll', hide, { capture: true, passive: true });
})();
`;
}
