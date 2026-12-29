import type { Chapter } from './encyclopedia';
import type { Entry, Section, Table } from './model';
import type { EntryParts } from './encyclopedia-entry';
import type { MarkSize } from './encyclopedia-marks';
import { EncyclopediaWords } from './encyclopedia-words';
import { HandbookHtml } from './render-html';

// What an entry read alone is set with, the page's own (EncyclopediaHtml), so that it is worded and marked as in its
// listing: an article's parts, or whole where it is a page deep; and a table's row, its name's cell and the rest.
export interface ReadingInks { parts(e: Entry): EntryParts; article(e: Entry): string;
  cells(t: Table, row: number, linked: boolean, size?: MarkSize): string[]; heads(t: Table): string }
// Where an entry stands in its chapter: its section, the sections about it, and those it stands among, by name.
interface Placed { chapter: Chapter; section: Section; about: readonly string[]; entry?: Entry; row?: number;
  peers: readonly Peer[] }
interface Peer { id: string; name: string; row?: number }

// Every entry a page of its own (OR-8655), and a small one (OR-12419): written at the build, under its own name
// (ability-fireball.html), with the way back to its chapter, those it stands among, and the next and the last. It had
// been read out of its whole chapter by the page's script, at every press of a link: for one spell, 1.1 MB and 18,732
// elements to show 86. An old address (magic.html?entry=ability-fireball) is still taken to it (EncyclopediaReading
// .asked), and what was searched for is carried along (.carried).
export class EncyclopediaReading {
  private readonly at = new Map<string, Placed>();
  constructor(chapters: readonly Chapter[], private readonly inks: ReadingInks) {
    for (const c of chapters) { this.walk(c, c.sections, []); }
  }
  // An entry told twice, as an article and as a table's row or in two chapters (the relics, among the wonders and
  // among the things of power), is the article met first.
  private walk(chapter: Chapter, sections: readonly Section[], within: readonly string[]): void {
    for (const s of sections) {
      const about = [...within, EncyclopediaWords.section(s)], t = s.table;
      const articles = (s.entries ?? []).map((e): Peer => ({ id: e.id, name: e.title }));
      for (const entry of s.entries ?? []) {
        if (this.at.get(entry.id)?.entry) { continue; }
        this.at.set(entry.id, { chapter, section: s, about, entry, peers: articles });
      }
      const rows = (t?.ids ?? []).flatMap((id, row): Peer[] => id ? [{ id, name: (t!.rows[row]![0] ?? '').trim(), row }] : []);
      for (const { id, row } of rows) {
        if (!this.at.has(id)) { this.at.set(id, { chapter, section: s, about, row: row!, peers: rows }); }
      }
      this.walk(chapter, s.sections ?? [], about);
    }
  }
  get ids(): string[] { return [...this.at.keys()]; }
  // An entry's page: its name, its chapter's, and what stands on it.
  page(id: string): { title: string; chapter: Chapter; body: string } {
    const p = this.at.get(id)!, esc = HandbookHtml.esc.bind(HandbookHtml), anchor = HandbookHtml.anchor(id);
    const back = `<p><a href="${p.chapter.id}.html#${anchor}">Back to ${esc(p.chapter.title)}</a></p>`;
    const main = `<main class="reading">${back}${p.entry ? this.article(p.entry) : this.row(p.section.table!, p.row!)}${
      this.compared(p)}${EncyclopediaReading.turns(p, id)}</main>`;
    return { title: p.entry?.title ?? p.peers.find(x => x.id === id)!.name, chapter: p.chapter,
      body: `<div class="reading-spread">${EncyclopediaReading.margin(p, id)}${main}</div>` };
  }
  // Set as the manual's article: a plate beside its figures, a short account beside them, each across the page.
  private article(e: Entry): string {
    if (e.levels) { return this.inks.article(e).replace(/<h3>([\s\S]*?)<\/h3>/, (_, named: string) => `<h1>${named}</h1>`); }
    const p = this.inks.parts(e);
    return `<article class="item entry${e.id.startsWith('tongue:') ? ' lexicon' : ''}" id="${HandbookHtml.anchor(e.id)}">${
      EncyclopediaReading.set(p)}</article>`;
  }
  private static set(p: EntryParts): string {
    const head = `<h1>${p.name}</h1>${p.over}`;
    if (p.plate && p.figures) { return `${head}<div class="illustrated-study">${p.plate}${p.figures}</div>${p.after}`; }
    if (!p.figures || EncyclopediaReading.told(head + p.plate + p.figures + p.after) >= this.short) {
      return `${head}${p.plate}${p.figures}${p.after}`;
    }
    return `${head}<div class="short-account">${p.figures}${p.after ? `<div>${p.after}</div>` : ''}</div>`;
  }
  // An account of fewer characters than this stands beside its figures.
  private static readonly short = 1000;
  private static told(html: string): number {
    return html.replace(/<[^>]*>/g, '').replace(/&(?:[a-z]+|#\d+);/g, '.').length;
  }
  // A table's row as an article, its columns its figures.
  private row(t: Table, row: number): string {
    const [name, ...values] = this.inks.cells(t, row, false, 'head');
    const lines = values.map((v, i) => v.replace(/<[^>]*>/g, '').trim()
      ? `<div><dt>${HandbookHtml.esc(t.head[i + 1] ?? '')}</dt> <dd>${v}</dd></div>` : '').join('');
    return `<article class="entry">${EncyclopediaReading.set({ name: name!, over: '', plate: '', after: '',
      figures: `<div class="statblock"><dl class="lines">${lines}</dl></div>` })}</article>`;
  }
  // A weapon or an armour beside the nearest four of its table.
  private compared({ section, about, row, peers }: Placed): string {
    if (row === undefined || peers.length < 2 || !about.some(a => a === 'weapons' || a === 'armour')) { return ''; }
    const t = section.table!, title = HandbookHtml.esc(section.title);
    const shown = EncyclopediaReading.near(peers, peers.findIndex(p => p.row === row), 5, 2);
    return `<div class="scroll comparison" tabindex="0" role="region" aria-label="${title} compared"><table><caption>${
      title}</caption>${this.inks.heads(t)}<tbody>${shown.map(p => `<tr class="${p.row === row ? 'compared' : 'item'}">${
      this.inks.cells(t, p.row!, p.row !== row).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  // So many of a run about one of them, as many before it as are asked for where there are so many.
  private static near(peers: readonly Peer[], at: number, shown: number, before: number): readonly Peer[] {
    const start = Math.max(0, Math.min(at - before, peers.length - shown));
    return peers.slice(start, start + shown);
  }
  private static margin({ chapter, section, peers }: Placed, id: string): string {
    if (peers.length < 2) { return ''; }
    const title = HandbookHtml.esc(section.title), at = peers.findIndex(p => p.id === id);
    const list = this.near(peers, at, 7, 3).map(p => `<li><a href="${EncyclopediaWords.leaf(p.id)}"${
      p.id === id ? ' aria-current="page"' : ''}>${HandbookHtml.esc(p.name)}</a></li>`).join('');
    return `<aside class="reading-margin"><details open><summary><span>${title}</span></summary><nav aria-label="${title}">`
      + `<ol>${list}</ol><a class="section-link" href="${chapter.id}.html#${EncyclopediaWords.section(section)}">All ${
        peers.length} entries</a></nav></details><script>${this.folded}</script></aside>`;
  }
  // Folded where it stands over the entry, not beside it (ManualType), before anything is drawn.
  private static readonly folded = 'if(!matchMedia("(min-width: 960px)").matches)'
    + 'document.currentScript.previousElementSibling.open=false';
  private static turns({ peers }: Placed, id: string): string {
    const at = peers.findIndex(p => p.id === id);
    const turns = ([[-1, 'prev', 'Previous'], [1, 'next', 'Next']] as const).map(([step, rel, label]) => {
      const p = peers[at + step];
      return p ? `<a href="${EncyclopediaWords.leaf(p.id)}" rel="${rel}"><small>${label}</small>${HandbookHtml.esc(p.name)}</a>` : '';
    }).join('');
    return turns && `<nav class="page-turns" aria-label="Entries in this section">${turns}</nav>`;
  }
  // What was searched for in the chapter, carried from entry to entry and back to what it found.
  static readonly carried = `
(() => {
  const find = new URLSearchParams(location.search).get('find');
  if (!find) { return; }
  const search = '?' + new URLSearchParams({ find });
  for (const a of document.querySelectorAll('.reading-margin li a, .page-turns a, .comparison td:first-child a')) { a.search = search; }
  const back = document.querySelector('main.reading > p a');
  back.hash = ''; back.search = search; back.textContent = 'Back to results';
})();
`;
  // An entry asked for by an address as it was before each had its own, of its chapter (?entry=species-dragon): taken
  // to its page. By its id among the entries and the table's rows alone: an id may be borne by a group too (the
  // dragons' group and the dragon), and the group is no entry (the owner, 24 December: "the encyclopedia's TOC and
  // entry links seemed broken").
  static readonly asked = `
const EncyclopediaReading = {
  taken(asked) {
    const id = asked.get('entry'), find = asked.get('find');
    if (!id || !document.querySelector(':is(article.entry, tr.item)#' + CSS.escape(id))) { return false; }
    location.replace(EncyclopediaIndex.href(id, find));
    return true;
  }
};
`;
}
