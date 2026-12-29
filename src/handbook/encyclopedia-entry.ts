import type { Entry } from './model';
import { HandbookHtml } from './render-html';
import { StatBlock } from './stat-block';
import { CallingPage } from './calling-page';
import { EncyclopediaPlates } from './encyclopedia-plates';
import { BookFeats } from '../presentation/book-feats';
import { GearUses } from './gear-uses';

// What an entry's setting asks of the page it is set on: its words with their links, a link to another entry, its
// kind line, the mark by its name, and one of its rules.
export interface EntryInks { words(text: string): string; link(id: string): string; kind(e: Entry): string;
  mark(id: string): string; rule(text: string): string }
// An entry's parts as they are set, in their order: its name with its mark, its kind and what is seen of it, its
// plate, its figures, and all that is told after them.
export interface EntryParts { name: string; over: string; plate: string; figures: string; after: string }

// One anatomy for every entry of the books (the owner, 25 December: "no common structure to an entry (sometimes the
// stat box is above the text, sometimes below …)"), whatever it is an entry of, in this order and no other:
//   its name;  its kind;  what is seen of it, in italics;  its plate;  its figures;  its account;  what it does;
//   where to read on.
// A part an entry has none of leaves no gap, and no kind of entry sets its parts in another order: a creature, a spell,
// a ring and a god are read the same way, as a manual's entries are. Italics say one thing: these are the words a
// referee would say at the table (Entry.seen); the account and the rules are always plain. A calling's entry is a page
// deep (CallingPage) and keeps that order within it.
export class EncyclopediaEntry {
  // The parts in their order, by the class each is set under: what test/small/book-anatomy reads a page against.
  static readonly order = ['kind', 'seen', 'painting', 'statblock', 'text', 'rules', 'see'] as const;
  // What an entry's rules are headed by (the owner, 15 December: "What does 'In Play' mean? Everything is 'In Play'",
  // OR-8608): a creature's special abilities, an item's use, and what anything else does, its effect. A thing that is
  // worn or borne and never used up has properties, not a use ("Use: 3 harder to hit" said nothing of a ring).
  static rulesNamed(id: string, rules: readonly string[] = ['Used: ']): string {
    if (id.startsWith('species:')) { return 'Special abilities'; }
    if (!id.startsWith('item:')) { return 'Effect'; }
    return rules.some(r => /^Lets its bearer use\b/.test(r) || GearUses.said.test(r)) ? 'Use' : 'Properties';
  }
  constructor(private readonly inks: EntryInks) {}
  html(e: Entry): string {
    if (e.levels) {
      const own = { see: this.see(e), anchor: HandbookHtml.anchor(e.id), kind: this.inks.kind(e) };
      return CallingPage.html(e, t => this.inks.words(t), own);
    }
    const p = this.parts(e);
    return `<article class="item entry" id="${HandbookHtml.anchor(e.id)}"><h3>${p.name}</h3>${p.over}${p.plate}${
      p.figures}${p.after}</article>`;
  }
  parts(e: Entry): EntryParts {
    return { name: `${this.inks.mark(e.id)}${HandbookHtml.esc(e.title)}`,
      over: `${this.inks.kind(e)}${this.paragraphs(e.seen, 'seen')}`, plate: EncyclopediaEntry.plate(e),
      figures: StatBlock.html(e, t => this.inks.words(t)) ?? '',
      after: `${this.paragraphs(e.text, 'text')}${this.more(e)}${this.rules(e)}${this.see(e)}` };
  }
  // Its plate printed in the book's ink (OR-8507: EncyclopediaPlates).
  private static plate(e: Entry): string {
    return e.painting ? `<img class="painting" src="../${HandbookHtml.esc(EncyclopediaPlates.ink(e.painting))}" alt="" `
      + 'loading="lazy">' : '';
  }
  private paragraphs(told: readonly string[] | undefined, set: 'seen' | 'text'): string {
    return (told ?? []).map(p => `<p class="${set}">${this.inks.words(p)}</p>`).join('');
  }
  // What more is told of it, each part's head run in to its paragraph (OR-1801).
  private more(e: Entry): string {
    return (e.parts ?? []).map(([h, p]) => `<p class="text part"><b class="run-in">${HandbookHtml.esc(h)}.</b> ${
      this.inks.words(p)}</p>`).join('');
  }
  // What it does, under its head; one rule alone has its head run in before it, as a manual sets a short entry, and
  // under "Use" does not say "Used:" again.
  private rules(e: Entry): string {
    if (!e.rules?.length) { return ''; }
    const named = EncyclopediaEntry.rulesNamed(e.id, e.rules);
    if (e.rules.length > 1) {
      return `<div class="rules"><p class="label">${named}</p>${e.rules.map(r => this.inks.rule(r)).join('')}</div>`;
    }
    const one = this.inks.rule(named === 'Use' ? e.rules[0]!.replace(/^Used: /, '') : e.rules[0]!);
    return `<div class="rules one">${one.replace(/^<p>/, `<p><span class="label">${named}</span> `)}</div>`;
  }
  private see(e: Entry): string {
    return BookFeats.groups(e).map(([head, ids]) => [head, ids.map(id => this.inks.link(id)).filter(Boolean)] as const)
      .filter(([, links]) => links.length).map(([head, links]) => `<p class="see"><span class="label">${head}</span> ${
        links.join(', ')}</p>`).join('');
  }
  // An entry set as the old manuals set one. Its name in bold small capitals; its kind under it in small capitals; its
  // plate; what is seen of it in italics; its figures between two rules (StatBlock); its account in plain paragraphs,
  // the second and after indented; what it does under a red head, each rule hung under its first line, its name run in
  // bold; where to read on, last. In the book face throughout: the sans is the page's own (its rail, its contents, its
  // search), never an entry's.
  static readonly css = `
.entry { break-inside: avoid; padding: 14px 0 16px; border-bottom: 1px solid var(--hair); scroll-margin-top: 16px; }
.entry:target, tr:target td { background: rgba(60, 40, 20, .045); }
.entry::after { content: ''; display: block; clear: both; }
.entry h3 { display: flex; align-items: center; gap: 10px; margin: 0 0 2px; font: 700 20px/1.2 var(--told);
  font-variant-caps: all-small-caps; letter-spacing: .06em; color: var(--ink); }
/* A name and its glyph as one line, the glyph centred on the name (OR-9991). */
.entry h3 > a.entry-name { display: inline-flex; align-items: center; gap: 10px; color: inherit; }
.entry h3 a.entry-name:hover { text-decoration: underline 1px var(--ink); text-underline-offset: 4px; }
.kind, .label { font: 600 .92em/1.3 var(--told); font-variant-caps: all-small-caps; letter-spacing: .08em;
  text-transform: none; }
.kind { margin: 0 0 .45em; color: var(--dim); }
.kind .emblem { display: inline-block; width: 1.3em; height: 1.3em; margin-right: .4em; vertical-align: -.32em; }
.label { color: var(--rubric); }
.entry .painting { float: none; display: block; width: auto; max-width: min(100%, 15em); max-height: 13em; height: auto;
  margin: 6px auto 10px; padding: 0; border: 0; background: none; }
/* What is read held to a measure (OR-5145: 45 to 75 characters a line), however wide its column. */
.entry :is(.seen, .text, .see, .statblock, .rules) { max-width: 66ch; }
.entry .seen { margin: .3em 0 .5em; font-style: italic; text-wrap: pretty; }
.entry .seen + .seen { margin-top: -.5em; text-indent: 1.3em; }
${StatBlock.css('var(--rule)')}
.entry .text { margin: .5em 0; font-style: normal; }
.entry .text + .text { margin-top: -.5em; text-indent: 1.3em; }
.entry .text.part, .entry .text + .text.part { margin: .5em 0; padding: 0; border: 0; text-indent: 0; }
.entry .run-in, .entry .rule-name { font: 700 1em/1.2 var(--told); letter-spacing: 0; text-transform: none; }
.rules { margin-top: .7em; } .rules .label { margin: 0 0 .15em; break-after: avoid; }
.rules p:not(.label) { margin: 0; padding-left: 1.3em; text-indent: -1.3em; }
.rules:not(:has(> p:nth-of-type(8))) { break-inside: avoid; }
.rules.one .label { margin-right: .4em; }
.see { margin: .6em 0 0; padding-left: 1.3em; text-indent: -1.3em; } .see .label { margin-right: .5em; }
.entry :is(h3, h1, .painting, .kind), .rules .label { break-inside: avoid; }
.entry :is(h3, h1, .kind, .run-in) { break-after: avoid; }
`;
}
