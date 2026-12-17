import type { Entry, Section, Table } from './model';
import type { Chapter, Encyclopedia } from './encyclopedia';
import { HandbookHtml } from './render-html';
import { Folio } from './folio';
import { Signs } from '../presentation/signs';
import { Emblems } from '../presentation/emblems';
import { StatBlock } from './stat-block';
import { CallingPage } from './calling-page';
import { EncyclopediaContents } from './encyclopedia-contents';
import { EncyclopediaBooks, type Book } from './encyclopedia-books';
import { EncyclopediaShelf } from './encyclopedia-shelf';
import { EncyclopediaPlates } from './encyclopedia-plates';
import { EncyclopediaEmblems } from './encyclopedia-emblems';
import { EncyclopediaSpells } from './encyclopedia-spells';
import { BookFeats } from '../presentation/book-feats';
import { EncyclopediaWords } from './encyclopedia-words';
import { EncyclopediaGathering } from './encyclopedia-gathering';
import { DrawnEmblems } from '../presentation/drawn-emblems';
import { Identity } from '../presentation/identity';
import { EncyclopediaManual } from './encyclopedia-manual';

// The Encyclopedia as pages of a book in parchment and ink (see css): a title page of chapters and a search over every
// entry, and a page for each chapter, its contents beside it, each entry a short article with what it is, what it is
// like, what it does in play, and where to read on.
export class EncyclopediaHtml {
  // What an entry's rules section holds, named so (the owner, 15 December: "What does 'In Play' mean? Everything is 'In
  // Play'", OR-8608): a creature's special abilities, an item's use, and what anything else does, its effect.
  static rulesNamed(id: string, creature: boolean): string {
    return creature ? 'Special abilities' : id.startsWith('item:') ? 'Use' : 'Effect';
  }
  // Opened over the game (EncyclopediaOverlay's frame): marked within, and its way back puts it away, said to the game.
  static readonly within = 'if (self !== top) { document.documentElement.classList.add(\'within\'); '
    + 'const leave = () => parent.postMessage({ kyrie: \'encyclopedia-away\' }, \'*\'); '
    + 'document.addEventListener(\'click\', e => { const a = e.target.closest && e.target.closest(\'.back-to\'); '
    + 'if (a) { e.preventDefault(); leave(); } }); '
    + 'document.addEventListener(\'keydown\', e => { if (e.key === \'Escape\') { e.preventDefault(); leave(); } }); }'
    // An entry asked for opens as its own article at once: the chapter it is read out of is never shown first.
    + ' if (/[?&]entry=/.test(location.search)) { document.documentElement.classList.add(\'entry-asked\'); }';
  private readonly where: ReturnType<Encyclopedia['where']>;
  private readonly ruleNames: Set<string>;
  private readonly contents: EncyclopediaContents;
  constructor(readonly book: Encyclopedia) {
    this.where = book.where();
    this.ruleNames = new Set([...this.where.values()].map(entry => entry.title.toLowerCase())
      .concat(EncyclopediaSpells.daily.toLowerCase()));
    this.contents = new EncyclopediaContents(book.chapters);
    this.shelf = new EncyclopediaShelf(book.chapters, ss => EncyclopediaHtml.count(ss));
  }
  private gathered?: EncyclopediaGathering;
  private get gathering(): EncyclopediaGathering { return this.gathered ??= new EncyclopediaGathering(this.book); }
  private readonly shelf: EncyclopediaShelf;
  static readonly title = EncyclopediaShelf.title;
  private static esc(s: string): string { return HandbookHtml.esc(s); }
  private link(id: string): string {
    const w = this.where.get(id);
    return w ? `<a href="${EncyclopediaWords.leaf(id, w.chapter)}">${EncyclopediaHtml.named(id, 'emblem inline')}${
      EncyclopediaHtml.esc(w.title)}</a>` : '';
  }
  // A page of the book by its tab on the table, the open one marked as the Book's are.
  private static tab(href: string, said: string, open: boolean): string {
    return `<a class="sheet-key" href="${href}"${open ? ' aria-current="page"' : ''}>${EncyclopediaHtml.esc(said)}</a>`;
  }
  page(title: string, body: string, current?: string): string {
    // The tabs of the book one is in (a book's page, or a chapter's): the way out to the question, then its subjects.
    const book = current ? EncyclopediaBooks.byId(current) ?? EncyclopediaBooks.book(current) : undefined;
    const subjects = book ? book.chapters.flatMap(id => this.book.chapters.filter(c => c.id === id)) : [];
    const nav = [EncyclopediaHtml.tab('index.html', Identity.books, !current),
      ...book ? [EncyclopediaHtml.tab(`${book.id}.html`, book.title, current === book.id)] : [],
      ...subjects.map(c => EncyclopediaHtml.tab(`${c.id}.html`, c.title, c.id === current))].join('');
    // Its head on the table, as the Book's is: the way back to the game (said plainly, never the game's name on every
    // page: OR-8549), then its pages; opened over the game (.within), the way back asks the game to put it away.
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">'
      + `<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${Folio.ink.table}">`
      + `<title>${EncyclopediaHtml.esc(title)}</title><style>${Folio.book}${Folio.plates}${EncyclopediaHtml.css}${
        EncyclopediaShelf.css}</style>`
      + `<script>${EncyclopediaHtml.within}</script></head><body>${Folio.keys}`
      + `<header class="head"><a class="back-to" href="../index.html"><span class="back-sign" aria-hidden="true">${
        Signs.whither.Out}</span>The game</a><nav class="sheets" aria-label="Chapters">${nav}</nav></header>`
      + `<div class="leaf"><div class="folio">${body}</div></div>`
      + `<script>${EncyclopediaHtml.script}</script></body></html>\n`;
  }
  // The opening page asks which book (OR-8503: EncyclopediaShelf), then holds the search over every entry, for
  // whoever would look one thing up; the books' contents are each book's own page.
  landing(): string {
    const index = [...this.where].map(([id, w]) => [w.title, w.kind ?? '', EncyclopediaWords.leaf(id, w.chapter)]);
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
    return this.entry(e).replace(/<h3>([\s\S]*?)<\/h3>/, (_, named: string) =>
      `<h3><a class="entry-name" href="${href}">${named}</a></h3>`);
  }
  // A listing in the manual's spreads (EncyclopediaManual.spreads, OR-9620), a long entry's run on.
  private spread(entries: readonly Entry[]): string {
    return `<div class="spread${EncyclopediaManual.runs(entries) ? ' runs' : ''}">${
      entries.map(e => this.listed(e)).join('')}</div>`;
  }
  // A book's own page: its subjects as cards, then its index for whoever would wander.
  bookPage(b: Book): string {
    const body = `<main class="landing">${this.shelf.book(b, this.gathering.book(b)
      + this.contents.index(b, c => EncyclopediaHtml.count(c.sections)))}</main>`;
    return this.page(`${b.title} · ${EncyclopediaHtml.title}`, body, b.id);
  }
  chapter(c: Chapter): string {
    const lead = c.lede.map(p => `<p class="lede">${EncyclopediaHtml.esc(p)}</p>`).join('');
    const body = `<main class="layout" id="book"><header class="chapter-head">${EncyclopediaContents.over(c)}`
      + `<h1>${EncyclopediaHtml.esc(c.title)}</h1>${lead}${this.gathering.chapter(c.id)}</header>`
      + `<aside class="toc"><input type="search" id="find" placeholder="Search ${
        EncyclopediaHtml.esc(c.title.toLowerCase())}" aria-label="Search chapter">`
      + `<details id="chapter-contents" open><summary>Contents</summary><nav aria-label="Contents">${
        this.contents.toc(c)}</nav></details></aside><div class="chapter-text">${
        c.sections.map(s => this.section(s, 2)).join('')}`
      + '<p id="nothing" hidden>Nothing here by that name.</p></div></main>';
    return this.page(`${c.title} · ${EncyclopediaHtml.title}`, body, c.id);
  }
  // A section headed by its category's emblem (OR-7171).
  private section(s: Section, depth: number): string {
    const h = `h${Math.min(depth, 4)}`;
    const entries = s.entries ?? [];
    const groups = [
      entries.some(e => e.levels) && 'pages',
      entries.some(e => e.id.startsWith('species:')) && 'creature-pages',
      entries.some(e => e.id.startsWith('ancestry:')) && 'ancestry-pages',
      entries.some(e => e.id.startsWith('ability:') && /\bspell\b/.test(e.kind ?? '')) && 'spell-pages',
    ].filter((group): group is string => !!group).join(' ');
    return `<section id="${HandbookHtml.anchor(s.id)}" class="sec"><${h}>${EncyclopediaContents.mark(s.category)}${
      EncyclopediaHtml.esc(s.title)}</${h}>`
      + (s.intro ?? []).map(p => `<p class="intro">${EncyclopediaHtml.esc(p)}</p>`).join('')
      + (s.table ? this.table(s.table) : '') + (entries.length ? `<div class="entries${groups ? ` ${groups}` : ''}">${
        EncyclopediaManual.spreads(entries).map(spread => this.spread(spread)).join('')}</div>` : '')
      + (s.sections ?? []).map(x => this.section(x, depth + 1)).join('') + '</section>';
  }
  private table(t: Table): string {
    const rows = t.rows.map((r, i) => {
      const id = t.ids?.[i], at = id ? ` id="${HandbookHtml.anchor(id)}"` : '';
      const name = EncyclopediaHtml.esc(r[0] ?? '');
      const label = `${EncyclopediaContents.mark(t.categories?.[i])}${
        id ? `<a href="${EncyclopediaWords.leaf(id)}">${name}</a>` : name}`;
      const head = t.rowHeaders ? `<th scope="row">${label}</th>` : `<td>${label}</td>`;
      return `<tr class="item"${at}>${head}` + r.slice(1).map(c => `<td>${
        EncyclopediaWords.inline(c, this.where, 'table in the encyclopedia')}</td>`).join('') + '</tr>';
    }).join('');
    return `<div class="scroll"><table><thead><tr>${t.head.map(h => `<th scope="col">${EncyclopediaHtml.esc(h)}</th>`).join('')}`
      + `</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  // A people's, a calling's, a way's or a kind of life's emblem beside its name, drawn as creation and play draw it
  // (the owner, 5 November: the Encyclopedia teaches the same signs); a spell's, its school's or domain's (OR-92).
  private static emblem(id: string, className?: string): string {
    const of = EncyclopediaEmblems.glyph(id);
    return of ? Emblems.svg(of, className) : '';
  }
  // An entry's kind line: its category's emblem and word, a link to the group it heads, then what the book says it is
  // ("[beast] Beast · large"; OR-7171).
  private kind(e: Entry): string {
    const d = DrawnEmblems.of(e.category), href = this.contents.group(e.category);
    if (!d) {
      // A line glyph the name already bears (a people's, a spell's) is not drawn twice.
      const mark = EncyclopediaHtml.named(e.id) ? '' : EncyclopediaContents.mark(e.category);
      return e.kind || mark ? `<p class="kind">${mark}${EncyclopediaHtml.esc(e.kind ?? '')}</p>` : '';
    }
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
  private entry(e: Entry): string {
    const also = BookFeats.groups(e).map(([head, ids]) => [head, ids.map(id => this.link(id)).filter(Boolean)] as const)
      .filter(([, see]) => see.length).map(([head, see]) => `<p class="see"><span class="label">${head}</span> ${
        see.join(', ')}</p>`).join('');
    // A calling's, a page deep (OR-2513).
    if (e.levels) {
      // Its figure by its name (OR-2512), its drawn emblem on its kind line.
      return CallingPage.html(e, EncyclopediaHtml.esc, { see: also, anchor: HandbookHtml.anchor(e.id),
        kind: this.kind(e) });
    }
    const creature = e.id.startsWith('species:');
    const ancestry = e.id.startsWith('ancestry:');
    const spell = e.id.startsWith('ability:') && /\bspell\b/.test(e.kind ?? '');
    const family = creature ? ' creature-entry' : ancestry ? ' ancestry-entry' : spell ? ' spell-entry' : '';
    const factClass = creature ? 'creature-facts' : spell ? 'spell-facts' : '';
    const facts = StatBlock.html(e, EncyclopediaHtml.esc) ?? (e.facts?.length ? `<dl${factClass ? ` class="${factClass}"` : ''}>${
      e.facts.map(([k, v]) => `<dt>${EncyclopediaHtml.esc(k)}</dt><dd>${EncyclopediaHtml.esc(v)}</dd>`).join('')}</dl>` : '');
    const text = EncyclopediaWords.html(e.text ?? [], this.where, 'text');
    const parts = (e.parts ?? []).map(([h, p]) => `<p class="text part"><b class="run-in">${EncyclopediaHtml.esc(h)}.</b> ${
      EncyclopediaWords.inline(p, this.where)}</p>`).join('');
    const rules = e.rules?.length ? `<div class="rules"><p class="label">${EncyclopediaHtml.rulesNamed(e.id, creature)}</p>${
      e.rules.map(r => this.rule(r)).join('')}</div>` : '';
    const body = creature || ancestry ? facts + text + parts + rules
      : spell ? facts + rules + text + parts
        : text + parts + facts + rules;
    return `<article class="item entry${family}" id="${HandbookHtml.anchor(e.id)}"><h3>${EncyclopediaHtml.named(e.id)}${
      EncyclopediaHtml.esc(e.title)}</h3>`
      // A creature by its painting, as play shows it (the owner, 6 November: the bestiary and the menagerie).
      // Its plate printed in the book's ink (OR-8507: EncyclopediaPlates).
      + (e.painting ? `<img class="painting" src="../${EncyclopediaHtml.esc(EncyclopediaPlates.ink(e.painting))}" alt="" `
        + 'loading="lazy">' : '')
      + this.kind(e) + body + also + '</article>';
  }
  private rule(text: string): string {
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
  // illustrations with that surface, and check readability on tablet"), as a page of the game's own Book (the owner,
  // 27 November: "the change in tone for the encyclopedia is really galling"; OR-1830): laid by Folio.book as the
  // Book's pages are, in the game's two faces and its type scale (a page's name in the light sans, a kicker's small
  // capitals, the told words in the book face), its words in the paper's inks alone, never a hue (a link is ink,
  // underlined with a hair), set ragged right from the safe zone's edge as every page of the Book is, not centred.
  // Its illustrations are plates printed onto the page in the book's one ink, unframed (Folio.plates), never a
  // photograph laid on it. Light by design, in either mode: a book is read on its paper, and every ink is
  // measured against it.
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
.folio a:hover { text-decoration: underline 1px var(--ink); text-underline-offset: 3px; }
.over, .label, .kind { font: 600 11.5px/1.3 var(--do); letter-spacing: .22em; text-transform: uppercase; color: var(--dim); }
/* Rubricated as an old rulebook was (the owner, 13 December: red "important I think for conveying a rulebook of that
   era"; OR-8507): a page's name, a section's head, its kicker, a rule's label and an initial in the rubric's red, the one
   colour the books ease; the entries' names and every word told in ink. */
.over, .label { color: var(--rubric); }
h1 { margin: 0 0 16px; font: 400 clamp(32px, 4.2vw, 58px)/1.08 var(--told); color: var(--rubric);
  text-wrap: balance; }
.landing .over { margin: 0 0 10px; }
.lede { max-width: 62ch; font: italic 400 19px/1.55 var(--told); color: var(--ink); }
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
h2 { font: 400 29px/1.2 var(--told); margin: 48px 0 12px; padding-bottom: 8px; border-bottom: 1px solid var(--rule);
  color: var(--rubric); }
h3 { font: 600 19px/1.3 var(--told); margin: 0 0 4px; } h4 { font: 500 11.5px/1.3 var(--do); letter-spacing: .22em;
  text-transform: uppercase; color: var(--dim); margin: 30px 0 10px; }
.intro { max-width: 66ch; color: var(--dim); font-style: italic; }
/* Entries set as a reference sets them: in two columns where the page is wide enough for two measures, ruled between,
   each kept whole. The one gone to is lit as a row of the Book is, in neutral ink. */
.entries { columns: 2 330px; column-gap: 44px; column-rule: 1px solid var(--hair); }
.entry { break-inside: avoid; padding: 14px 0 16px; border-bottom: 1px solid var(--hair); scroll-margin-top: 16px; }
.entry:target, tr:target td { background: rgba(60, 40, 20, .045); }
.entry::after { content: ''; display: block; clear: both; }
.entry h3 { display: flex; align-items: center; gap: 10px; }
.emblem.inline { width: 1.05em; height: 1.05em; margin-right: .25em; vertical-align: -.15em; stroke-width: 1.6; }
.emblem { width: 26px; height: 26px; flex: none; fill: none; stroke: var(--sepia); stroke-width: 1.4; stroke-linecap: round;
  stroke-linejoin: round; }
${StatBlock.css('var(--ink)')}
${EncyclopediaContents.css}
${CallingPage.css}
${EncyclopediaGathering.css}
.entry .text { font-style: italic; margin: 8px 0; } .entry .text.part { font-style: normal; }
/* What is read held to a measure (OR-5145: 45 to 75 characters a line), however wide the leaf. */
.entry :is(.text, .kind, .see, dl), .rules p { max-width: 66ch; }
/* A part's head run in to its paragraph, as an encyclopedia sets it (OR-1801). */
.entry .run-in { font: 700 1em/1.2 var(--told); letter-spacing: 0; text-transform: none; }
.entry dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px;
  margin: 8px 0; font: 14.5px/1.5 var(--do); } .entry dt { color: var(--dim); } .entry dd { margin: 0; overflow-wrap: anywhere; }
.entries.creature-pages, .entries.ancestry-pages { columns: 1; }
.creature-entry, .ancestry-entry, .spell-entry { max-width: 54em; }
.creature-entry .painting { float: right; width: min(40%, 340px); margin: 8px 0 16px 24px; }
.creature-entry dl.creature-facts { grid-template-columns: max-content minmax(0, 1fr);
  gap: 2px 14px; padding: 8px 0; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }
.creature-entry dl.creature-facts dt { color: var(--ink); font-family: var(--told); font-weight: 700; }
.creature-entry .rule-name { font-weight: 700; }
.spell-entry dl.spell-facts { grid-template-columns: max-content minmax(0, 1fr);
  gap: 2px 14px; padding: 8px 0; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }
.spell-entry dl.spell-facts dt { color: var(--ink); font-family: var(--told); font-weight: 700; }
.spell-entry .rules { margin-top: 12px; border-top: 2px solid var(--rule); }
.spell-entry .rules .label { margin-top: 0; }
.creature-entry .text, .ancestry-entry .text, .spell-entry .text { font-style: normal; }
/* Set as a book is set (the owner's second design opinion, 24 November): paragraphs indented, not gapped, ragged
   right; a drop cap where a chapter or an entry begins, nowhere else, in the page's ink. */
p { text-align: left; hyphens: manual; }
.text + .text, .lede + .lede, .intro + .intro, .rules p + p { margin-top: 0; text-indent: 1.4em; }
.entry .text:first-of-type::first-letter, .chapter-head h1 + .lede::first-letter { float: left; margin: .06em .08em 0 0;
  font: 400 3.1em/.82 var(--told); font-style: normal; color: var(--rubric); }
.rules { margin-top: 10px; padding-top: 8px; border-top: 1px dotted var(--rule); font-size: 16px; } .rules p { margin: 4px 0; }
.see { font-size: 15px; margin: 10px 0 0; } .see .label { margin-right: 8px; }
.scroll { overflow-x: auto; } table { border-collapse: collapse; font: 14.5px/1.45 var(--do); margin: 8px 0 18px;
  border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }
th, td { text-align: left; padding: 6px 14px 6px 0; border-bottom: 1px solid var(--hair); vertical-align: top; }
th { color: var(--dim); font-weight: 500; border-bottom: 1px solid var(--rule); }
#spells-by-calling table { width: 100%; }
#spells-by-calling td { min-width: 7em; }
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
.head .sheet-key:focus-visible::after { transform: scaleX(1); }
.head .sheet-key { padding: 0 11px; } .head .sheet-key::after { left: 11px; right: 11px; }
@media (max-width: 640px) { .head { gap: 4px 8px; } td:first-child { white-space: nowrap; } .head .back-to { padding-right: 10px; margin-right: 0; } }
@media (max-width: 760px) { .entries { columns: 1; } }
@media (max-width: 560px) {
  .creature-entry .painting { float: none; display: block; width: min(60%, 220px); margin: 8px 0 14px; } }
${EncyclopediaManual.css}
.entry-asked #book { visibility: hidden; }
`;
  // The search: on a chapter page, entries and rows hide as you type; on the title page, every entry by its name.
  static readonly script = `
(() => {
  // The open chapter in view where the chapters run past the bar's width (a tablet's, a phone's: OR-1085).
  const open = document.querySelector('.head .sheets a[aria-current]'), nav = open && open.parentElement;
  if (nav && nav.scrollWidth > nav.clientWidth) {
    nav.scrollLeft += open.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - open.offsetWidth) / 2;
  }
  const contents = document.getElementById('chapter-contents');
  if (contents && matchMedia('(max-width: 1024px)').matches) { contents.open = false; }
  const find = document.getElementById('find');
  const asked = new URLSearchParams(location.search);
  const entry = document.getElementById(asked.get('entry') || '');
  document.documentElement.classList.remove('entry-asked');
  if (entry && readEntry(entry)) { return; }
  if (find) { find.addEventListener('input', () => { const q = find.value.trim().toLowerCase(); let any = false;
    document.querySelectorAll('.item').forEach(el => { const on = !q || el.textContent.toLowerCase().includes(q);
      el.hidden = !on; any = any || on; }); document.getElementById('nothing').hidden = any; }); }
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
    const at = id && index.find(([, , href]) => href.endsWith('?entry=' + encodeURIComponent(id)));
    if (at) { location.replace(at[2]); }
    else if (q || id) { all.value = q || id.replace(/^[a-z]+-/, '').replace(/-/g, ' '); all.dispatchEvent(new Event('input')); }
  }
  function readEntry(entry) {
    const layout = document.getElementById('book'), chapter = layout?.querySelector('h1');
    const article = entry.matches('article.entry') ? entry : rowEntry(entry);
    const title = article && article.querySelector('h3');
    if (!layout || !chapter || !title) { return false; }
    document.title = title.textContent + ' · ' + document.title;
    const heading = document.createElement('h1');
    heading.append(...(title.querySelector('a.entry-name') || title).childNodes);
    title.replaceWith(heading);
    const back = document.createElement('a'), line = document.createElement('p');
    back.href = location.pathname + '#' + encodeURIComponent(entry.id);
    back.textContent = 'Back to ' + chapter.textContent;
    line.append(back);
    const main = document.createElement('main'), kind = article.querySelector(':scope > .kind');
    if (kind) { heading.after(kind); }
    main.className = 'reading';
    main.append(line, article);
    layout.replaceWith(main);
    return true;
  }
  function rowEntry(row) {
    if (!row.matches('tr.item')) { return null; }
    const article = document.createElement('article'), title = document.createElement('h3');
    const facts = document.createElement('dl'), [name, ...values] = row.cells;
    const columns = row.closest('table').tHead.rows[0].cells;
    title.append(...name.childNodes);
    const link = title.querySelector('a');
    if (link) { link.replaceWith(...link.childNodes); }
    values.forEach((cell, i) => {
      if (!cell.textContent.trim()) { return; }
      const term = document.createElement('dt'), value = document.createElement('dd');
      term.textContent = columns[i + 1].textContent;
      value.append(...cell.childNodes);
      facts.append(term, value);
    });
    article.className = 'entry';
    article.append(title, facts);
    return article;
  }
})();
`;
}
