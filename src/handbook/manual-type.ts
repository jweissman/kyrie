// The facing index carries the nearby entries. The reading leaf keeps the figures from their own source table.
export class ManualType {
  static readonly css = `
.folio { max-width: 96rem; margin-inline: auto; }
.head { border-top: 3px solid var(--ink); }
.landing .masthead { letter-spacing: -.025em; }
.masthead-line { border-color: var(--ink); }
.books-three { gap: clamp(14px, 2.4vw, 36px); }
.books-three .card.big { border: 1px solid var(--ink); border-inline-start: 6px double var(--ink);
  padding: clamp(12px, 1.7vw, 24px); box-shadow: 2px 2px 0 var(--rule); }
.books-three .card.big h2 { font-weight: 700; letter-spacing: -.012em; }
.books-three .card .frontispiece { width: 100%; max-height: 32vh; }
.books-three .card .n { padding-top: .5em; border-top: 1px solid var(--rule); }
.volume-title { border-color: var(--ink); }
.volume-title h1, .chapter-name h1 { letter-spacing: -.025em; }
.subjects .card h2 { font-weight: 600; }
.subjects .card { align-content: start; }
.toc { border-inline-end: 1px solid var(--rule); padding-inline-end: clamp(12px, 2vw, 24px); }
.toc input[type=search], .landing input[type=search] { background: transparent; border: 0;
  border-bottom: 2px solid var(--ink); border-radius: 0; padding-inline: 2px; }
.toc input:focus-visible, .landing input:focus-visible { outline: 2px solid var(--rubric); outline-offset: 3px; }
.chapter-head { border-top: 2px solid var(--ink); padding-block-start: .5em; }
.sec > h2 { border-block-end: 3px double var(--ink); }
.chapter-text :is(td, th), .comparison :is(td, th) { font-variant-numeric: tabular-nums; }
.scroll:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
.reading-spread { display: grid; grid-template-columns: minmax(0, 1fr); gap: .7em; }
main.reading { min-width: 0; width: 100%; max-width: 64rem; margin-inline: auto; }
.reading-margin { min-width: 0; color: var(--ink); }
.reading-margin details { border-block: 1px solid var(--rule); }
.reading-margin summary { cursor: pointer; padding: .5em .1em; color: var(--rubric);
  font: 700 1em/1.25 var(--told); font-variant-caps: small-caps; }
.reading-margin ol { margin: 0; padding: 0; list-style: none; }
.reading-margin li a, .reading-margin .section-link { display: block; padding: .4em .1em; overflow-wrap: anywhere;
  font: 400 1rem/1.3 var(--told); }
.reading-margin li + li { border-top: 1px solid var(--hair); }
.reading-margin [aria-current] { font-weight: 700; border-inline-start: 3px solid var(--ink); padding-inline-start: .6em; }
.reading-margin .section-link { margin: .35em 0; text-decoration: underline; text-underline-offset: .2em; }
main.reading > article.entry > h1 { color: var(--ink); font-size: clamp(32px, 4.2vw, 64px); letter-spacing: -.015em;
  border-block: 3px double var(--ink); padding-block: .13em .18em; text-wrap: balance; }
main.reading > article.entry { font-size: clamp(17px, 1.4vw, 19px); line-height: 1.48; }
main.reading > article.entry > .seen { max-width: 62ch; text-wrap: pretty; }
main.reading .statblock { border-block: 1px solid var(--ink); padding-block: .45em; }
main.reading .statblock .lines > div + div { margin-top: .13em; }
main.reading .statblock .six { padding-block-end: .4em; font-variant-numeric: tabular-nums; }
main.reading .statblock .six b { color: var(--rubric); }
main.reading .painting { max-height: min(26rem, 45vh); max-width: 100%; object-fit: contain; }
main.reading .rules > .label, .comparison caption { letter-spacing: .08em; }
.comparison { margin-top: 1.25em; }
.comparison table { width: 100%; }
.comparison caption { text-align: left; padding-bottom: .25em; font: 700 1.15em/1.4 var(--told);
  font-variant-caps: small-caps; color: var(--rubric); }
.comparison .compared :first-child { font-weight: bold; }
.comparison .compared > :first-child { box-shadow: inset 3px 0 var(--ink); padding-inline-start: .6em; }
main.reading .illustrated-study, main.reading .short-account { column-span: all; display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(16px, 3vw, 42px); align-items: start; margin: .75em 0 1em; }
main.reading .illustrated-study > .painting { width: 100%; max-height: 23rem; margin: 0 auto; }
main.reading :is(.illustrated-study, .short-account) > .statblock { margin: 0; }
main.reading :is(.illustrated-study, .short-account) .lines { padding-block: .2em; }
main.reading .short-account > div > :first-child { margin-top: 0; }
main.reading .lexicon .lines > div { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: baseline; padding: .2em 0; border-bottom: 1px dotted var(--rule); text-indent: 0; }
main.reading .lexicon .lines dt::after { content: ''; }
main.reading .lexicon .lines dd { font-weight: 600; }
.calling-page .levels caption { text-align: left; color: var(--rubric); font-weight: 700; font-variant-caps: small-caps; }
.page-turns { border-color: var(--ink); }
@media (min-width: 960px) {
  .reading-spread:has(.reading-margin) { grid-template-columns: minmax(9.5rem, 13rem) minmax(0, 64rem);
    justify-content: center; column-gap: clamp(24px, 4vw, 64px); }
  .reading-margin { position: sticky; top: .75rem; align-self: start; padding-right: 1.2rem; border-right: 1px solid var(--rule); }
  .reading-margin details { border-top: 2px solid var(--ink); }
}
@media (max-width: 1024px) { .toc { border-inline-end: 0; } }
@media (max-width: 760px) {
  .chapter-name { padding-top: .3em; border-top: 2px solid var(--ink); }
  .books-three .card.big { padding: 10px; }
  .scroll table :is(th, td):first-child { position: sticky; left: 0; z-index: 1; max-width: 36vw;
    white-space: normal; background: var(--paper); border-right: 1px solid var(--rule); padding-right: .55em; }
  .scroll table :is(th, td):nth-child(2) { padding-left: .55em; }
  .reading-spread { gap: .5em; }
  main.reading .illustrated-study, main.reading .short-account { grid-template-columns: minmax(0, 1fr); gap: .75em; }
  main.reading .illustrated-study > .painting { max-height: 26vh; width: auto; max-width: 100%; }
  main.reading > p:first-child { margin-bottom: .4em; }
}
`;
}
