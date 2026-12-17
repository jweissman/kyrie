import type { Entry } from './model';

// The Imbarion set as an early manual is set (the owner, 21 December: "very close to an early OSR manual … resurrect
// the two-column layout"; OR-9620; the research brief in asks/2026-12-21-imbarion.md): two hyphenated columns ruled
// between, ragged right (OR-7500: the old manuals justified theirs, but the page's rule is no rivers), every kind of
// entry alike; heads in bold capitals, a subject's over a double rule; a stat
// line of bold capital terms, each with its colon, and its values in the book face, unboxed; tables in the book face,
// ruled fine, never shaded; a plate the width of its column; an initial only where an entry is read alone. A listing
// is set in spreads (EncyclopediaManual.spreads), each balanced on its own and ruled from the next, an entry kept whole
// in its column unless its spread runs it on into the next. One entry
// read alone (OR-8655) is set as the manual's article: its name and kind across the page, its plate, figures and
// account in two columns. On a phone, one column, unhyphenated. Its words in the paper's inks: the rubric's red stays
// the heads' in EncyclopediaHtml.css alone. Capitals by small capitals, not by transform, so a name reads as written.
export class EncyclopediaManual {
  static readonly css = `
.entries, .entries.creature-pages, .entries.ancestry-pages { columns: auto; column-rule: none; }
.entries > .spread, main.reading > article.entry { columns: 2 19em;
  column-gap: 2.6em; column-rule: 1px solid var(--rule); }
.spread + .spread { margin-top: 22px; border-top: 1px solid var(--rule); }
.spread:not(:has(> .item:not([hidden]))) { display: none; }
.entries .entry, .entries :is(.creature-entry, .ancestry-entry, .spell-entry) { break-inside: avoid; max-width: none; }
.entries .spread.runs > .entry { break-inside: auto; }
.entry :is(h3, h1, dl, .statblock, .painting, .kind, tr), .rules .label { break-inside: avoid; }
.entry :is(h3, .kind, .rules .label, .run-in) { break-after: avoid; }
.entries p, main.reading p, .entries .rules p { max-width: none; text-align: left; hyphens: auto;
  hyphenate-limit-chars: 6 3 3; }
.entry :is(.text, .kind, .see, dl), .rules p { max-width: none; }
.chapter-text h2 { font-weight: 700; font-variant-caps: all-small-caps; letter-spacing: .07em; font-size: 31px;
  border-bottom: 3px double var(--rule); }
.entry h3 { font: 700 20px/1.2 var(--told); font-variant-caps: all-small-caps; letter-spacing: .06em; color: var(--ink); }
.entry h3 a.entry-name { display: inline-flex; align-items: center; gap: 10px; color: inherit; }
.entry h3 a.entry-name:hover { text-decoration: underline 1px var(--ink); text-underline-offset: 4px; }
.entries .entry .text:first-of-type::first-letter { float: none; margin: 0; font: inherit; color: inherit; }
.entry .text { font-style: normal; } .entries .entry .kind, main.reading .kind { margin: 2px 0 6px; text-align: left; }
.entry dl, .creature-entry dl.creature-facts, .spell-entry dl.spell-facts { grid-template-columns: max-content minmax(0, 1fr);
  gap: 1px 10px; padding: 6px 0; margin: 6px 0 10px; font: 400 15.5px/1.45 var(--told);
  border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }
.entry dl dt { font: 700 12px/1.9 var(--told); letter-spacing: .07em; text-transform: uppercase; color: var(--ink); }
.entry dl dt::after { content: ':'; }
.entries .creature-entry .painting, .entries .entry .painting { float: none; display: block; width: auto;
  max-width: min(100%, 15em); max-height: 13em; margin: 6px auto 10px; }
table { font: 400 15px/1.4 var(--told); border-top: 2px solid var(--ink); border-bottom: 2px solid var(--ink); }
th { font: 700 11.5px/1.4 var(--told); letter-spacing: .07em; text-transform: uppercase; color: var(--ink);
  border-bottom: 1px solid var(--ink); }
th, td { padding: 4px 14px 4px 0; }
.landing .masthead { display: flex; align-items: center; gap: .3em; margin: 0 0 2px; font: 700 clamp(44px, 8vw, 96px)/1
  var(--told); letter-spacing: .03em; text-transform: none; font-variant-caps: all-small-caps; }
.landing .masthead .emblem { width: .62em; height: .62em; stroke-width: 1.1; }
.masthead-line { margin: 0 0 28px; padding-bottom: 14px; border-bottom: 3px double var(--rule);
  font: italic 400 clamp(17px, 1.8vw, 22px)/1.4 var(--told); color: var(--dim); }
.masthead-line + h1 { font-size: clamp(24px, 2.6vw, 32px); color: var(--ink); }
main.reading { max-width: 60em; }
main.reading > p:first-child { font: 600 11.5px/1.3 var(--do); letter-spacing: .22em; text-transform: uppercase; }
main.reading > article.entry { border: 0; padding-top: 6px; }
main.reading > article.entry > :is(h1, .kind) { column-span: all; }
main.reading > article.entry, .entries { font-size: 16.5px; line-height: 1.55; }
main.reading > article.entry > h1 { margin: 0 0 4px; padding-bottom: 6px; border-bottom: 3px double var(--rule);
  font-weight: 700; font-variant-caps: all-small-caps; letter-spacing: .04em; }
main.reading .painting { float: none; display: block; width: auto; max-width: 100%; max-height: 18em;
  margin: 10px auto 14px; }
main.reading .text:first-of-type::first-letter { color: inherit; }
@media (max-width: 760px) {
  .entries > .spread, main.reading > article.entry { columns: 1; }
  .spread + .spread { margin-top: 0; border-top: 0; }
  .entries p, main.reading p, .entries .rules p { text-align: left; hyphens: manual; } }
`;
  // A listing set in spreads of about a screen and a half, each its own two balanced columns, so that a section of
  // eighty creatures is never two columns the length of all of it, read down and then back up again.
  static readonly room = 4400;
  // An entry's weight: a rough count of its characters in the book face, a plate's and a fact's lines among them.
  static weight(e: Entry): number {
    const told = [...e.text ?? [], ...(e.parts ?? []).flat(), ...e.rules ?? []].join(' ').length;
    return 220 + told + (e.facts?.length ?? 0) * 55 + (e.painting ? 700 : 0) + (e.levels ? 2400 : 0);
  }
  static spreads(entries: readonly Entry[], room = EncyclopediaManual.room): Entry[][] {
    const out: Entry[][] = [];
    let at = room;
    for (const e of entries) {
      const weight = EncyclopediaManual.weight(e);
      if (at > 0 && at + weight > room) { out.push([]); at = 0; }
      out.at(-1)!.push(e);
      at += weight;
    }
    return out;
  }
  // A spread holding one too long to stand in a column beside another runs it on into the next column, as a monster's
  // entry ran on in the old manuals, rather than leave half the page empty beside it; so does one left alone in its
  // spread, unless it is a few lines only.
  static runs(spread: readonly Entry[]): boolean {
    const weights = spread.map(e => EncyclopediaManual.weight(e)), room = EncyclopediaManual.room;
    return weights.some(w => w > room / 2) || (weights.length === 1 && weights[0]! > room / 4);
  }
}
