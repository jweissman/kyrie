import type { Entry } from './model';

// The Imbarion set as an early manual is set (the owner, 21 December: "very close to an early OSR manual … resurrect
// the two-column layout"; OR-9620; the research brief in asks/2026-12-16-imbarion.md): two hyphenated columns ruled
// between, ragged right (OR-7500: the old manuals justified theirs, but the page's rule is no rivers), every kind of
// entry alike (EncyclopediaEntry: one anatomy); heads in bold capitals, a subject's over a double rule; tables in the
// book face, ruled fine, never shaded; a plate the width of its column. A listing is set in spreads
// (EncyclopediaManual.spreads), each balanced on its own and ruled from the next, an entry kept whole in its column
// unless its spread runs it on into the next. One entry read alone (OR-8655) is set as the manual's article: its name,
// its kind and what is seen of it across the page, then its plate, figures, account and rules in two columns. On a
// phone, one column, unhyphenated. Its words in the paper's inks: the rubric's red stays the heads' and the labels'
// (EncyclopediaHtml.css). Capitals by small capitals, not by transform, so a name reads as written.
export class EncyclopediaManual {
  static readonly css = `
.entries { font-size: 16.5px; line-height: 1.55; }
.entries > .spread, main.reading > article.entry { columns: 2 19em; column-gap: 2.6em; column-rule: 1px solid var(--rule); }
.spread + .spread { margin-top: 22px; border-top: 1px solid var(--rule); }
.spread:not(:has(> .item:not([hidden]))) { display: none; }
.entries .spread.runs > .entry { break-inside: auto; }
.entries p, main.reading p { text-align: left; hyphens: auto; hyphenate-limit-chars: 6 3 3; }
.landing .masthead { display: flex; align-items: center; gap: .3em; margin: 0 0 2px; font: 700 clamp(44px, 8vw, 96px)/1
  var(--told); letter-spacing: .03em; text-transform: none; font-variant-caps: all-small-caps; }
.landing .masthead .emblem { width: .62em; height: .62em; stroke-width: 1.1; }
.masthead-line { margin: 0 0 28px; padding-bottom: 14px; border-bottom: 3px double var(--rule);
  font: 400 clamp(17px, 1.8vw, 22px)/1.4 var(--told); font-variant-caps: all-small-caps; letter-spacing: .1em;
  color: var(--dim); }
.masthead-line + h1 { font-size: clamp(24px, 2.6vw, 32px); color: var(--ink); }
/* An entry read alone, the manual's article: its name over a double rule, its kind and what is seen of it across the
   page, then its plate, its figures, its account and what it does in two columns. */
main.reading { max-width: 60em; }
main.reading > p:first-child { margin: 0 0 14px; font: 600 13.5px/1.3 var(--told); font-variant-caps: all-small-caps;
  letter-spacing: .12em; }
main.reading > article.entry { border: 0; padding-top: 6px; font-size: 16.5px; line-height: 1.55; }
main.reading > article.entry > :is(h1, .kind, .seen) { column-span: all; }
main.reading > article.entry > h1 { display: flex; align-items: center; gap: 12px; margin: 0 0 6px; padding-bottom: 6px;
  border-bottom: 3px double var(--rule); font-weight: 700; font-variant-caps: all-small-caps; letter-spacing: .04em; }
main.reading > article.entry > .seen { margin: .5em 0 .9em; font-size: 1.14em; line-height: 1.5; text-wrap: balance; }
main.reading .painting { max-width: 100%; max-height: 18em; margin: 4px auto 12px; }
main.reading > article.entry > :is(.statblock, .painting):first-of-type { margin-top: 0; }
.chapter-text :is(.spread, .scroll), .printed-index .letter-list { content-visibility: auto;
  contain-intrinsic-block-size: auto calc(var(--tall, 700) * 1px); }
@media (max-width: 760px) {
  .entries > .spread, main.reading > article.entry { columns: 1; }
  .chapter-text .spread { contain-intrinsic-block-size: auto calc(var(--tall) * 2px); }
  .spread + .spread { margin-top: 0; border-top: 0; }
  .entries p, main.reading p { hyphens: manual; } }
`;
  // A listing set in spreads of about a screen and a half, each its own two balanced columns, so that a section of
  // eighty creatures is never two columns the length of all of it, read down and then back up again.
  static readonly room = 4400;
  // An entry's weight: a rough count of its characters in the book face, a plate's and a fact's lines among them.
  static weight(e: Entry): number {
    const told = [...e.seen ?? [], ...e.text ?? [], ...(e.parts ?? []).flat(), ...e.rules ?? []].join(' ').length;
    return 220 + told + (e.facts?.length ?? 0) * 55 + (e.painting ? 700 : 0) + (e.levels ? 2400 : 0);
  }
  // How tall a spread, or a table of these rows, is likely to stand, for the browser to lay out only what is near the
  // screen (content-visibility) and still know how long the page is (OR-12418).
  static tall(entries: readonly Entry[]): number {
    return Math.round(entries.reduce((n, e) => n + EncyclopediaManual.weight(e), 0) / 3.5);
  }
  static rows(rows: readonly (readonly string[])[]): number {
    return 40 + rows.reduce((n, r) => n + 12 + 22 * Math.ceil(r.join(' ').length / 90), 0);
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
