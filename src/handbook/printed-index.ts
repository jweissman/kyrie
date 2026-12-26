import type { Chapter } from './encyclopedia';
import type { Section } from './model';
import { EncyclopediaWords } from './encyclopedia-words';
import { HandbookHtml } from './render-html';

interface Reference { title: string; chapter: string; href: string }

// A volume's back-of-book index. Each entry and named table row supplies its own headword and destination.
export class PrintedIndex {
  static html(chapters: Chapter[]): string {
    const entries = chapters.flatMap(c => this.entries(c, c.sections)).sort((a, b) =>
      a.title.localeCompare(b.title, 'en') || a.chapter.localeCompare(b.chapter, 'en'));
    const letters = new Map<string, Reference[]>();
    for (const e of entries) {
      const initial = e.title.normalize('NFD').charAt(0).toUpperCase();
      const key = /^[A-Z]$/.test(initial) ? initial : '•';
      const group = letters.get(key) ?? []; group.push(e); letters.set(key, group);
    }
    if (!letters.size) { return ''; }
    const groups = [...letters];
    const tabs = groups.map(([l]) => `<a href="#${this.key(l)}">${l}</a>`).join('');
    const pages = groups.map(([l, rows]) => `<section class="letter-list" id="${this.key(l)}"><h3>${l}</h3><ol>${
      rows.map(r => `<li><a href="${r.href}"><span>${HandbookHtml.esc(r.title)}</span><small>${
        HandbookHtml.esc(r.chapter)}</small></a></li>`).join('')}</ol></section>`).join('');
    return `<section class="printed-index" id="alphabetical-index"><h2>Alphabetical index</h2>`
      + `<nav aria-label="Index letters">${tabs}</nav>${pages}</section>`;
  }
  private static key(letter: string) { return 'letter-' + (letter === '•' ? 'other' : letter); }
  private static entries(c: Chapter, sections: Section[]): Reference[] {
    return sections.flatMap(s => {
      const named = [...(s.entries ?? []).map(e => [e.id, e.title] as const),
        ...(s.table?.ids ?? []).map((id, i) => [id, s.table!.rows[i]![0]!] as const)];
      return [...named.map(([id, title]) => ({ title, chapter: c.title, href: EncyclopediaWords.leaf(id, c.id) })),
        ...this.entries(c, s.sections ?? [])];
    });
  }
  static readonly script = `
(() => {
  const index = document.querySelector('.printed-index');
  if (!index) { return; }
  const letters = [...index.querySelectorAll('.letter-list')], tabs = [...index.querySelectorAll('nav a')];
  const turn = () => {
    const asked = letters.find(l => '#' + l.id === location.hash), chosen = asked || letters[0];
    for (const l of letters) { l.hidden = l !== chosen; }
    for (const a of tabs) {
      if (a.hash === '#' + chosen.id) { a.setAttribute('aria-current', 'page'); } else { a.removeAttribute('aria-current'); }
    }
    if (asked) { index.scrollIntoView({ block: 'start' }); }
  };
  turn(); addEventListener('hashchange', turn);
})();
`;
  static readonly css = `
.printed-index { margin-block: 3em 1em; border-top: 3px double var(--ink); }
.printed-index h2 { margin: .5em 0 .2em; border: 0; }
.printed-index nav { display: flex; flex-wrap: wrap; padding-bottom: .5em; border-bottom: 1px solid var(--ink); }
.printed-index nav a { display: grid; place-items: center; min-width: 2.05em; min-height: 2.05em; font-weight: 700; }
.printed-index nav [aria-current] { color: var(--paper); background: var(--ink); }
.letter-list h3 { margin: .38em 0 .2em; font: 700 2.5em/1 var(--told); color: var(--rubric); }
.letter-list ol { list-style: none; columns: 2 22em; column-gap: 2.4em; padding: 0; margin: 0; }
.letter-list li { break-inside: avoid; }
.letter-list li a { display: flex; align-items: baseline; justify-content: space-between; gap: .65em;
  border-bottom: 1px dotted var(--rule); padding: .28em 0; font-size: 1em; line-height: 1.25; }
.letter-list small { flex: 0 0 auto; max-width: 40%; text-align: right; font: .8em/1.25 var(--told); color: var(--dim); }
.volume-links { display: flex; flex-wrap: wrap; gap: .4em 1.3em; }
@media(max-width: 640px) { .printed-index nav a { min-width: 2.2em; min-height: 2.2em; } }
`;
}
