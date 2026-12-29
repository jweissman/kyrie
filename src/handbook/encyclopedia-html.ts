import type { Entry, Section, Table } from './model';
import type { Chapter, Encyclopedia } from './encyclopedia';
import { HandbookHtml } from './render-html';
import { Folio } from './folio';
import { Signs } from '../presentation/signs';
import { Emblems } from '../presentation/emblems';
import { EncyclopediaEntry, type EntryInks, type EntryParts } from './encyclopedia-entry';
import { CallingPage } from './calling-page';
import { EncyclopediaContents } from './encyclopedia-contents';
import { EncyclopediaBooks, type Book } from './encyclopedia-books';
import { EncyclopediaShelf } from './encyclopedia-shelf';
import type { MarkSize } from './encyclopedia-marks';
import { EncyclopediaPlates } from './encyclopedia-plates';
import { EncyclopediaEmblems } from './encyclopedia-emblems';
import { EncyclopediaSpells } from './encyclopedia-spells';
import { EncyclopediaWords } from './encyclopedia-words';
import { EncyclopediaGathering } from './encyclopedia-gathering';
import { DrawnEmblems } from '../presentation/drawn-emblems';
import { Identity } from '../presentation/identity';
import { PrintedIndex } from './printed-index';
import { ManualType } from './manual-type';
import { EncyclopediaManual } from './encyclopedia-manual';
import { EncyclopediaPeeks } from './encyclopedia-peeks';
import { EncyclopediaIndex } from './encyclopedia-index';
import { BookBattle } from './book-battle';
import { EncyclopediaTrials } from './encyclopedia-trials';
import { EncyclopediaReading, type ReadingInks } from './encyclopedia-reading';

// The Encyclopedia as pages of a book in parchment and ink (see css): a title page of chapters and a search over every
// entry, and a page for each chapter, its contents beside it, each entry a short article with what it is, what it is
// like, what it does in play, and where to read on.
export class EncyclopediaHtml implements EntryInks, ReadingInks {
  // Opened over the game (EncyclopediaOverlay's frame): marked within, and its way back puts it away, said to the game.
  static readonly within = 'if (self !== top) { document.documentElement.classList.add(\'within\'); '
    + 'const leave = () => parent.postMessage({ kyrie: \'encyclopedia-away\' }, \'*\'); '
    + 'document.addEventListener(\'click\', e => { const a = e.target.closest && e.target.closest(\'.back-to\'); '
    + 'if (a) { e.preventDefault(); leave(); } }); '
    + 'document.addEventListener(\'keydown\', e => { if (e.key === \'Escape\') { e.preventDefault(); leave(); } }); }';
  // An entry asked of its chapter by an old address is taken to its own page (EncyclopediaReading.asked): the chapter
  // is never shown first.
  static readonly asked = 'if (/[?&]entry=/.test(location.search)) { document.documentElement.classList.add(\'entry-asked\'); }';
  private readonly where: ReturnType<Encyclopedia['where']>;
  private readonly ruleNames: Set<string>;
  private readonly contents: EncyclopediaContents;
  constructor(readonly book: Encyclopedia, private readonly trials = false) {
    this.where = book.where();
    this.ruleNames = new Set([...this.where.values()].map(entry => entry.title.toLowerCase())
      .concat(EncyclopediaSpells.daily.toLowerCase()));
    this.contents = new EncyclopediaContents(book.chapters);
    this.shelf = new EncyclopediaShelf(book.chapters, ss => EncyclopediaHtml.count(ss));
  }
  private gathered?: EncyclopediaGathering;
  private get gathering(): EncyclopediaGathering { return this.gathered ??= new EncyclopediaGathering(this.book); }
  private peeked?: EncyclopediaPeeks;
  // Each link's peek at its entry's head (OR-9990), from the same entry data the book in the frame reads.
  private get peeks(): EncyclopediaPeeks { return this.peeked ??= new EncyclopediaPeeks(this.gathering.data); }
  private readonly shelf: EncyclopediaShelf;
  static readonly title = EncyclopediaShelf.title;
  private static esc(s: string): string { return HandbookHtml.esc(s); }
  // Words of the book as a page sets them: escaped, each wikilink a link into its entry.
  words(text: string): string { return EncyclopediaWords.inline(text, this.where); }
  link(id: string): string {
    const w = this.where.get(id);
    return w ? `<a href="${EncyclopediaWords.leaf(id)}">${EncyclopediaHtml.named(id, 'emblem inline')}${
      EncyclopediaHtml.esc(w.title)}</a>` : '';
  }
  // A page of the book by its tab on the table, the open one marked as the Book's are.
  private static tab(href: string, said: string, open: boolean): string {
    return `<a class="sheet-key" href="${href}"${open ? ' aria-current="page"' : ''}>${EncyclopediaHtml.esc(said)}</a>`;
  }
  page(title: string, body: string, current?: string): string {
    return this.leaf(title, body, { current, styles: `<style>${EncyclopediaHtml.styles}</style>`, early: EncyclopediaHtml.asked,
      script: `<script>${PrintedIndex.script}${EncyclopediaIndex.script}${EncyclopediaReading.asked}${EncyclopediaHtml.script}${
        EncyclopediaPeeks.script}</script>` });
  }
  // An entry read alone, on a page of its own (EncyclopediaReading): what every such page shares, its styles and its
  // script, is a file apart (entryFiles), read once and kept by the browser, so that a press loads the entry alone.
  entryPage(id: string): string {
    const { title, chapter, body } = this.reading.page(id);
    return this.leaf(`${title} · ${chapter.title} · ${EncyclopediaHtml.title}`, body, { current: chapter.id,
      styles: '<link rel="stylesheet" href="entry.css">', script: '<script src="entry.js"></script>' });
  }
  static entryFiles(): Record<'entry.css' | 'entry.js', string> {
    return { 'entry.css': EncyclopediaHtml.styles,
      'entry.js': `${EncyclopediaHtml.rail}${EncyclopediaReading.carried}${EncyclopediaPeeks.script}` };
  }
  private read?: EncyclopediaReading;
  get reading(): EncyclopediaReading { return this.read ??= new EncyclopediaReading(this.book.chapters, this); }
  private static get styles(): string {
    return `${Folio.book}${Folio.plates}${EncyclopediaHtml.css}${EncyclopediaShelf.css}${EncyclopediaIndex.css}${
      EncyclopediaPeeks.css}${ManualType.css}${PrintedIndex.css}`;
  }
  private leaf(title: string, body: string, set: { current?: string | undefined; styles: string; script: string;
    early?: string }): string {
    // Its head on the table, as the Book's is: the way back to the game (said plainly, never the game's name on every
    // page: OR-8549), then its pages; opened over the game (.within), the way back asks the game to put it away.
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">'
      + `<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${Folio.ink.table}">`
      + `<title>${EncyclopediaHtml.esc(title)}</title>${set.styles}<script>${EncyclopediaHtml.within}${set.early ?? ''}</script></head>`
      + `<body><header class="head"><a class="back-to" href="../index.html"><span class="back-sign" aria-hidden="true">${
        Signs.whither.Out}</span>The game</a>${this.tabs(set.current)}</header>`
      + `<div class="leaf"><div class="folio">${body}</div></div>${this.peeks.json(body)}${set.script}</body></html>\n`;
  }
  // The tabs of the book one is in (a book's page, or a chapter's): the way out to the question, then its subjects.
  private readonly tabbed = new Map<string, string>();
  private tabs(current = ''): string {
    const kept = this.tabbed.get(current);
    if (kept) { return kept; }
    const book = current ? EncyclopediaBooks.byId(current) ?? EncyclopediaBooks.book(current) : undefined;
    const subjects = book ? book.chapters.flatMap(id => this.book.chapters.filter(c => c.id === id)) : [];
    const home = `<a class="sheet-key book-home" href="index.html" aria-label="${Identity.books}"${current ? ''
      : ' aria-current="page"'}>${Emblems.svg('the_book')}<span>${Identity.books}</span></a>`;
    const nav = [...book ? [EncyclopediaHtml.tab(`${book.id}.html`, book.title, current === book.id)] : [],
      ...subjects.map(c => EncyclopediaHtml.tab(`${c.id}.html`, c.title, c.id === current))].join('');
    const made = `<nav class="book-rail" aria-label="Chapters">${home}${nav && `<div class="sheets">${nav}</div>`}</nav>`;
    this.tabbed.set(current, made);
    return made;
  }
  // The opening page asks which book (OR-8503: EncyclopediaShelf), then holds the search over every entry, for
  // whoever would look one thing up; the books' contents are each book's own page.
  landing(): string {
    const index = [...this.where].map(([id, w]) => [w.title, w.kind ?? '', EncyclopediaWords.leaf(id)]);
    const body = `<main class="landing">${this.shelf.question()}`
      + '<input type="search" id="find-all" placeholder="Or look something up" aria-label="Look something up">'
      + '<ol id="found" hidden></ol>'
      + '<p id="no-results" role="status" hidden>No entries match.</p>'
      + `<script type="application/json" id="index">${JSON.stringify(index).replace(/</g, '\\u003c')}</script></main>`;
    return this.page(EncyclopediaHtml.title, body);
  }
  // An entry in its listing, its name the way to its own page, as a reference's names are (OR-8655).
  private listed(e: Entry): string {
    const href = EncyclopediaWords.leaf(e.id);
    return this.article(e).replace(/<h3>([\s\S]*?)<\/h3>/, (_, named: string) =>
      `<h3><a class="entry-name" href="${href}">${named}</a></h3>`);
  }
  // A listing in the manual's spreads (EncyclopediaManual.spreads, OR-9620), a long entry's run on.
  private spread(entries: readonly Entry[]): string {
    return `<div class="spread${EncyclopediaManual.runs(entries) ? ' runs' : ''}" style="--tall:${EncyclopediaManual.tall(entries)}">${
      entries.map(e => this.listed(e)).join('')}</div>`;
  }
  // A book's own page: its subjects as cards, then its index for whoever would wander.
  bookPage(b: Book): string {
    const body = `<main class="landing">${this.shelf.book(b, this.gathering.book(b)
      + this.contents.index(b, c => EncyclopediaHtml.count(c.sections))
      + PrintedIndex.html(this.book.chapters.filter(c => b.chapters.includes(c.id))))}</main>`;
    return this.page(`${b.title} · ${EncyclopediaHtml.title}`, body, b.id);
  }
  chapter(c: Chapter): string {
    const lead = EncyclopediaWords.html(c.lede, this.where, 'lede');
    const body = `<main class="layout" id="book"><header class="chapter-head"><div class="chapter-name">${EncyclopediaContents.over(c)}`
      + `<h1>${EncyclopediaHtml.esc(c.title)}</h1></div><div class="chapter-intro">${EncyclopediaHtml.opening(c.id)}${lead}${
        this.gathering.chapter(c.id)}</div></header>`
      + `<aside class="toc"><input type="search" id="find" placeholder="Search ${
        EncyclopediaHtml.esc(c.title.toLowerCase())}" aria-label="Search chapter">`
      + `<details id="chapter-contents" open>${EncyclopediaContents.shut}<summary>Contents</summary><nav aria-label="Contents">${
        this.contents.toc(c)}</nav></details><ul id="chapter-results"></ul><p id="nothing" role="status" hidden>No entries match.</p></aside><div class="chapter-text">${
        c.sections.map(s => this.section(s, 2)).join('')}`
      + '</div></main>';
    return this.page(`${c.title} · ${EncyclopediaHtml.title}`, body, c.id);
  }
  // The plate the chapter opens with, beside its first words (OR-10941), or none.
  private static opening(chapter: string): string {
    const o = EncyclopediaPlates.opening(chapter);
    return o ? `<img class="opening${o.height > o.width ? ' standing' : ''}" src="../${EncyclopediaHtml.esc(o.src)}" alt="${
      EncyclopediaHtml.esc(o.alt)}" width="${o.width}" height="${o.height}" loading="lazy">` : '';
  }
  // A section headed by its category's emblem (OR-7171).
  private section(s: Section, depth: number): string {
    const h = `h${Math.min(depth, 4)}`;
    const entries = s.entries ?? [];
    return `<section id="${EncyclopediaWords.section(s)}" class="sec"><${h}>${EncyclopediaContents.mark(s.category, 'head')}${
      EncyclopediaHtml.esc(s.title)}</${h}>`
      + EncyclopediaWords.html(s.intro ?? [], this.where, 'intro')
      + (s.table ? this.table(s.table, s.title) : '') + (entries.length ? `<div class="entries${entries.some(e => e.levels) ? ' pages' : ''}">${
        EncyclopediaManual.spreads(entries).map(spread => this.spread(spread)).join('')}</div>` : '')
      + (s.sections ?? []).map(x => this.section(x, depth + 1)).join('') + '</section>';
  }
  private table(t: Table, subject: string): string {
    const rows = t.rows.map((_, i) => {
      const id = t.ids?.[i], at = id ? ` id="${HandbookHtml.anchor(id)}"` : '';
      const [label, ...cells] = this.cells(t, i, true);
      const head = t.rowHeaders ? `<th scope="row">${label}</th>` : `<td>${label}</td>`;
      return `<tr class="item"${at}>${head}${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
    }).join('');
    return `<div class="scroll" style="--tall:${EncyclopediaManual.rows(t.rows)}" tabindex="0" role="region" aria-label="${EncyclopediaHtml.esc(subject)}"><table>${
      this.heads(t)}<tbody>${rows}</tbody></table></div>`;
  }
  heads(t: Table): string {
    return `<thead><tr>${t.head.map(h => `<th scope="col">${EncyclopediaHtml.esc(h)}</th>`).join('')}</tr></thead>`;
  }
  // A row's cells: its name by its emblem, the way to its own page where it is linked there, then the rest.
  cells(t: Table, row: number, linked: boolean, size?: MarkSize): string[] {
    const r = t.rows[row]!, id = t.ids?.[row], name = EncyclopediaHtml.esc(r[0] ?? '');
    return [EncyclopediaContents.mark(t.categories?.[row], size) + (id && linked ? `<a href="${EncyclopediaWords.leaf(id)}">${name}</a>` : name),
      ...r.slice(1).map(c => EncyclopediaWords.inline(c, this.where, 'table in the encyclopedia'))];
  }
  // A people's, a calling's, a way's or a kind of life's emblem beside its name, drawn as creation and play draw it
  // (the owner, 5 November: the Encyclopedia teaches the same signs); a spell's, its school's or domain's (OR-92).
  private static emblem(id: string, className?: string): string {
    const of = EncyclopediaEmblems.glyph(id);
    return of ? Emblems.svg(of, className) : '';
  }
  private static readonly plain: ReadonlySet<string> = new Set(['gear', 'tool', 'equipment', 'consumable']);
  // An entry's kind line: its category's emblem and word, a link to the group it heads, then what the book says it is
  // ("[beast] Beast · large"; OR-7171).
  kind(e: Entry): string {
    const d = DrawnEmblems.of(e.category), href = this.contents.group(e.category);
    if (!d) {
      // A line glyph the name already bears (a people's, a spell's) is not drawn twice.
      const mark = EncyclopediaHtml.named(e.id) ? '' : EncyclopediaContents.mark(e.category);
      return e.kind || mark ? `<p class="kind">${mark}${EncyclopediaHtml.esc(e.kind ?? '')}</p>` : '';
    }
    // A bedroll is no wonder, though it is filed among the things: a plain thing's own kind is its word (OR-13536).
    const plain = !!e.kind && e.id.startsWith('item:') && EncyclopediaHtml.plain.has(e.kind);
    if (plain) { return `<p class="kind">${EncyclopediaContents.mark(d.id)}${EncyclopediaHtml.esc(e.kind!)}</p>`; }
    const word = `${EncyclopediaContents.mark(d.id)}${EncyclopediaHtml.esc(d.word)}`;
    const said = e.kind && e.kind.toLowerCase() !== d.word.toLowerCase() ? ` · ${EncyclopediaHtml.esc(e.kind)}` : '';
    return `<p class="kind">${href ? `<a href="${href}">${word}</a>` : word}${said}</p>`;
  }
  // A mark by a name: the owner's drawn emblem where one stands for it (a calling's), where there is room for it, else
  // its line glyph (OR-7175: the drawing wins wherever it has room; the glyph stays where a mark must be tiny, the
  // rail's and the Spectrum's).
  private static named(id: string, className?: string): string {
    const calling = /^class:(.+)$/.exec(id)?.[1], drawn = calling ? DrawnEmblems.of(`callings:${calling}`) : undefined;
    return drawn ? EncyclopediaContents.mark(drawn.id)
      : EncyclopediaHtml.emblem(id, className);
  }
  // Every entry set by the one anatomy (EncyclopediaEntry), whatever it is an entry of; its trial under it, where it
  // can be fought.
  private setter?: EncyclopediaEntry;
  private get anatomy(): EncyclopediaEntry { return this.setter ??= new EncyclopediaEntry(this); }
  private trial(e: Entry): string { return this.trials && BookBattle.supports(e.id) ? EncyclopediaTrials.html(e.id) : ''; }
  article(e: Entry): string { return this.anatomy.html(e).replace('</article>', () => this.trial(e) + '</article>'); }
  parts(e: Entry): EntryParts {
    const p = this.anatomy.parts(e);
    return { ...p, after: p.after + this.trial(e) };
  }
  mark(id: string): string { return EncyclopediaHtml.named(id); }
  rule(text: string): string {
    const named = /^([^:]+):\s*(.+)$/.exec(text);
    const title = named?.[1]?.trim();
    return named && title && this.ruleNames.has(title.toLowerCase())
      ? `<p><b class="rule-name">${EncyclopediaHtml.esc(title)}.</b> ${
      EncyclopediaWords.inline(named[2]!, this.where)}</p>` : `<p>${EncyclopediaWords.inline(text, this.where)}</p>`;
  }
  private static count(ss: Section[]): number {
    return ss.reduce((n, s) => n + (s.entries?.length ?? 0) + (s.table?.ids?.length ?? 0)
      + EncyclopediaHtml.count(s.sections ?? []), 0);
  }
  // Parchment and ink (the owner, 14 November, CN-11: "a coherent parchment-and-ink design, harmonize its
  // illustrations with that surface, and check readability on tablet"), laid by Folio.book as the Book's pages are
  // (OR-1830), light by design in either mode, every ink measured against its paper. Set as an early manual is set (the
  // owner, 16 and 21 December: "look _very close_ to an early OSR manual"; 25 December: "align even further with the
  // typography of the old OSR manuals"), by a small system held everywhere:
  //   one face for everything told (the book face), the sans for the page's own instruments alone (its rail, its
  //     contents, its search, a count);
  //   capitals by small capitals: a name bold, a kind or a label lighter, a head's over a rule;
  //   the rubric's red for heads and labels alone, never for a word told (DR-221);
  //   italics for what is seen or heard at the table (Entry.seen) and for a spell's name where it is spoken of, and
  //     for nothing else: an account, a rule, an opening and a note are plain;
  //   figures between two rules, each term in bold capitals with its colon (StatBlock);
  //   paragraphs indented, never gapped, ragged right (OR-7500: no rivers); two columns ruled between.
  // An entry's own setting is EncyclopediaEntry.css; a listing's spreads and an entry read alone,
  // EncyclopediaManual.css.
  static readonly css = `
:root { color-scheme: light; --paper: ${Folio.ink.paper}; --paper-deep: ${Folio.ink.deep}; --ink: ${Folio.ink.ink};
  --dim: ${Folio.ink.dim}; --faint: ${Folio.ink.faint}; --rule: ${Folio.ink.rule}; --hair: ${Folio.ink.hair};
  --sepia: ${Folio.ink.sepia}; --rubric: ${Folio.ink.rubric}; --choice-ground: rgba(60, 40, 20, .05);
  --choice-edge: rgba(60, 40, 20, .2); }
* { box-sizing: border-box; }
body { color: var(--ink); font: 400 18px/1.6 var(--told); }
a { color: var(--ink); text-decoration: none; }
a:focus-visible, summary:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.see a, #found a, a.wikilink { text-decoration: underline 1px var(--hair); text-underline-offset: 3px; }
.folio a:hover { text-decoration: underline 1px currentColor; text-underline-offset: 3px; }
/* A spell's name where it is spoken of, as the manuals set it (never in a table or a list of them); upright again
   within what is itself in italics. */
p a.wikilink.spell { font-style: italic; } p.seen a.wikilink.spell { font-style: normal; }
/* Rubricated as an old rulebook was (the owner, 13 December: red "important I think for conveying a rulebook of that
   era"; OR-8507): a page's name, a section's head, its running head and a label in the rubric's red, the one colour the
   books ease; the entries' names and every word told in ink. */
.over { font: 600 13.5px/1.3 var(--told); font-variant-caps: all-small-caps; letter-spacing: .12em; color: var(--rubric); }
h1 { margin: 0 0 16px; font: 400 clamp(32px, 4.2vw, 58px)/1.08 var(--told); color: var(--rubric);
  text-wrap: balance; }
.landing .over { margin: 0 0 10px; }
.lede { max-width: 62ch; font: 400 19px/1.55 var(--told); color: var(--ink); }
/* The search as the story's is (stage.css: .story-search). */
input[type=search] { display: block; width: 100%; max-width: 22em; margin: 18px 0; padding: 9px 12px; color: var(--ink);
  background: var(--choice-ground); border: 1px solid var(--choice-edge); border-radius: 8px; font: 400 15px/1.3 var(--do); }
input[type=search]::placeholder { color: var(--dim); } input[type=search]:focus-visible { outline: none; border-color: var(--ink); }
#found { list-style: none; padding: 0; max-width: 640px; margin: 0; }
#found li { padding: 6px 0; border-bottom: 1px solid var(--hair); }
#found .k { color: var(--dim); font: 13.5px var(--do); margin-left: 10px; }
.layout { display: grid; grid-template: "toc head" auto "toc text" 1fr / minmax(180px, 220px) minmax(0, 1fr);
  gap: 20px clamp(24px, 4vw, 56px); }
.chapter-head { grid-area: head; } .chapter-text { grid-area: text; }
.chapter-head .over { margin: 0 0 8px; } .chapter-head .lede { margin-block: 0 8px; }
.chapter-text > .sec:first-child > h2 { margin-top: 0; }
.toc { grid-area: toc; position: sticky; top: 0; align-self: start; max-height: 76vh; overflow: auto; padding: 4px;
  font: 400 14.5px/1.55 var(--do); } .toc ol { list-style: none; padding-left: 0; margin: 0; } .toc ol ol { padding-left: 14px; }
.toc a { color: var(--dim); } .toc a:hover { color: var(--ink); } .toc input { margin-top: 0; }
h2 { font: 700 31px/1.2 var(--told); font-variant-caps: all-small-caps; letter-spacing: .07em; margin: 48px 0 12px;
  padding-bottom: 8px; border-bottom: 3px double var(--rule); color: var(--rubric); }
h3 { font: 600 19px/1.3 var(--told); margin: 0 0 4px; }
/* A group's head within a section: over a single rule, heavier than the names of the entries under it. */
.sec > :is(h3, h4) { margin: 34px 0 8px; padding-bottom: 5px; border-bottom: 1px solid var(--rule);
  font: 700 25px/1.2 var(--told); font-variant-caps: all-small-caps; letter-spacing: .07em; color: var(--ink); }
/* What a section holds, said under its head: a note of the page's, small and plain. */
.intro { max-width: 66ch; margin: 0 0 10px; color: var(--dim); font-size: .92em; }
.emblem.inline { width: 1.05em; height: 1.05em; margin-right: .25em; vertical-align: -.15em; stroke-width: 1.6; }
.emblem { width: 26px; height: 26px; flex: none; fill: none; stroke: var(--sepia); stroke-width: 1.4; stroke-linecap: round;
  stroke-linejoin: round; }
${EncyclopediaEntry.css}
${EncyclopediaTrials.css}
${EncyclopediaContents.css}
${CallingPage.css}
${EncyclopediaGathering.css}
/* Set as a book is set (the owner's second design opinion, 24 November): paragraphs indented, not gapped, ragged
   right; an initial where a chapter begins, nowhere else, in the rubric's red. */
p { text-align: left; hyphens: manual; }
.lede + .lede, .intro + .intro { margin-top: 0; text-indent: 1.4em; }
.chapter-intro > .lede:first-of-type::first-letter { float: left; margin: .06em .08em 0 0;
  font: 400 3.1em/.82 var(--told); color: var(--rubric); }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; font: 400 16px/1.4 var(--told); margin: 8px 0 18px;
  border-top: 2px solid var(--ink); border-bottom: 2px solid var(--ink); }
th, td { text-align: left; padding: 4px 14px 4px 0; border-bottom: 1px solid var(--hair); vertical-align: top; }
th { font: 700 11.5px/1.4 var(--told); letter-spacing: .07em; text-transform: uppercase; color: var(--ink);
  border-bottom: 1px solid var(--ink); }
#spells-by-calling table { width: 100%; }
#spells-by-calling td { min-width: 7em; }
:is(#skills, #means) td:first-child { white-space: nowrap; } :is(#skills, #means) td:nth-child(2) { min-width: 15em; }
/* On a tablet the contents stand over the chapter, and its tables are set to be read and touched (OR-1085: the stat
   table had been too small to read at 820); the chapters, past the head's width, one line that scrolls. */
@media (max-width: 1024px) { .layout { grid-template: "head" "toc" "text" / minmax(0, 1fr); }
  .toc { position: static; max-height: none; padding: 0 4px 12px; font-size: 16px; border-bottom: 1px solid var(--hair); }
  .toc nav li { margin-block: 6px; }
  table { font-size: 16px; } th, td { padding: 10px 16px 10px 0; } body { font-size: 19px; }
  }
/* The chapters' tabs one line at every width (the owner's browse, 5 December: the rail spilt onto two rows; OR-7786),
   scrolling past the head's width, the open one brought into view. */
.head { flex-wrap: nowrap; } .head .sheets { flex: 1; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: thin;
  scrollbar-color: var(--rule) transparent; }
.head .book-rail { min-width: 0; flex: 1; display: flex; align-items: center; }
.book-home { flex: none; gap: 6px; }
.book-home .emblem { width: 19px; height: 19px; }
.head .sheet-key:focus-visible::after { transform: scaleX(1); }
.head .sheet-key { padding: 0 11px; } .head .sheet-key::after { left: 11px; right: 11px; }
@media (max-width: 640px) {
  .head .book-rail:has(.sheets) .book-home { width: 40px; justify-content: center; padding: 0; }
  .head .book-rail:has(.sheets) .book-home span { display: none; }
  .head .sheet-key { padding-inline: 8px; }
  .head { gap: 4px 4px; } td:first-child { white-space: nowrap; } .head .back-to { padding-right: 10px; margin-right: 0; } }
${EncyclopediaManual.css}
.entry-asked #book { display: none; }
`;
  // The open chapter in view where the chapters run past the bar's width (a tablet's, a phone's: OR-1085), and again
  // once the faces have come, which change the tabs' widths (a small page is read before them).
  static readonly rail = `
(() => {
  const open = document.querySelector('.head .sheets a[aria-current]'), nav = open && open.parentElement;
  const centred = () => {
    if (!nav || nav.scrollWidth <= nav.clientWidth) { return; }
    nav.scrollLeft += open.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - open.offsetWidth) / 2;
  };
  centred(); document.fonts.ready.then(centred);
})();
`;
  // The search: on a chapter page, entries and rows hide as you type; on the title page, every entry by its name.
  static readonly script = `${EncyclopediaHtml.rail}
(() => {
  const find = document.getElementById('find');
  const asked = new URLSearchParams(location.search);
  if (EncyclopediaReading.taken(asked)) { return; }
  document.documentElement.classList.remove('entry-asked');
  if (find) { EncyclopediaIndex.bind(find, document.getElementById('book'), asked.get('find')); }
  const all = document.getElementById('find-all'), found = document.getElementById('found');
  const noResults = document.getElementById('no-results');
  if (all) { const index = JSON.parse(document.getElementById('index').textContent);
    all.addEventListener('input', () => { const q = all.value.trim().toLowerCase(); found.innerHTML = '';
      noResults.hidden = true;
      found.hidden = q.length < 2; if (q.length < 2) { return; }
      const rank = title => { const t = title.toLowerCase();
        return t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : 3; };
      index.filter(([t]) => rank(t) < 3).sort(([a], [b]) => rank(a) - rank(b)).slice(0, 40)
        .forEach(([t, k, href]) => {
        const li = document.createElement('li'), a = document.createElement('a'); a.href = href; a.textContent = t;
        li.appendChild(a); if (k) { const s = document.createElement('span'); s.className = 'k'; s.textContent = k;
          li.appendChild(s); } found.appendChild(li); });
      noResults.hidden = found.childElementCount > 0;
    });
    // Opened from the game at an entry (?id=item-lantern) or a name (?q=lantern): to the entry, or its search.
    const id = asked.get('id'), q = asked.get('q');
    const at = id && index.find(([, , href]) => href === id + '.html');
    if (at) { location.replace(at[2]); }
    else if (q || id) { all.value = q || id.replace(/^[a-z]+-/, '').replace(/-/g, ' '); all.dispatchEvent(new Event('input'));
      all.scrollIntoView({ block: 'start' }); }
  }
})();
`;
}
