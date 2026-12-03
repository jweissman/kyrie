// The backstage's one theme (OR-502, the coordinator's call on the owner's playtest of 24 November): every page
// read rather than lived (the company, the notes, the pack, the story, the Encyclopedia, the handbooks) is a parchment
// folio laid on the dark table, a margin of the dark about it, and none goes full-bleed bright. Set here once, for
// every client: the page's frame reads `theme` (the shell's data-backstage) and the folio's inks from `ink`; the
// Encyclopedia, built beside the game, is laid on the table by `book` as the Book's pages are (OR-1830), and the
// handbooks, the authors' instruments, by `css`. A page never chooses its own.
// Its paper is toned down from the bright sheet it had been (the owner, 26 November: the Encyclopedia's "way too
// sharp"; luminance .80 to .69, its lit middle a third as bright), its inks darkened with it and measured on it: the
// body ink 10.8:1, the dim ink 6.2:1, the faint 5.4:1, the link 7.2:1, the sepia 6.1:1.
export type BackstageTheme = 'folio';
export class Folio {
  static readonly theme: BackstageTheme = 'folio';
  // Aged vellum (OR-1090, OR-1118, the owner and the second review, 26 November: the paper had been "a flashlight in
  // the dark", one flat cream under pure black ink): its luminance lowered again, .69 to .57, and its inks a dark brown
  // measured on it: the body ink 9.2:1, the dim 6.0, the faint 5.4, the link 6.5, the sepia 5.9 (and each above 4.5 on
  // the deeper ground). And lowered once more (the external review of 29 November, OR-2483: the step from the dark
  // stage to the parchment was still a jump), .57 to .51, its edges falling off softly into the table (Folio.falloff),
  // its inks darkened again so that the body ink reads no lower than it did: 9.4:1, the dim 6.0, the faint 5.6, the
  // link 6.6, the sepia 6.0 (each above 4.5 on the deeper ground too).
  // And darkened to a dusk parchment (the owner, 29 November: "too bright to sit on dark glass … it also needs to clash
  // less … a darkened parchment hue"), .51 to .34, laid over the whole page rather than a leaf lit on the table; the
  // body ink at WCAG AAA (7.25:1, where no ink could keep 9.25 on paper this dark), the dim 5.7, the faint 5.3, the
  // link 5.6, the sepia 5.35 (each above 4.5 on the deeper ground too).
  static readonly ink = { table: '#0A0B0E', paper: '#AE9C7C', deep: '#A39173', ink: '#120C08', dim: '#2E241A',
    faint: '#33291F', link: '#4A140C', sepia: '#3A2614', rule: 'rgba(30, 22, 14, .3)', hair: 'rgba(30, 22, 14, .16)' };
  // The leaf's edge falling off into the dark table (OR-2483): a soft shade inside its edge, so that the paper's light
  // is met gradually rather than at a hard line; with the shadow it casts on the table.
  static readonly falloff = 'inset 0 0 56px rgba(52, 36, 16, .3), inset 0 0 12px rgba(30, 20, 8, .22)';
  // The grain: fractal noise drawn by the browser (no image file), laid over the paper by multiplying, faint.
  static readonly grain = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'220\' '
    + 'height=\'220\'%3E%3Cfilter id=\'g\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.85\' '
    + 'numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix values=\'0 0 0 0 .36 0 0 0 0 .27 0 0 0 0 .14 '
    + '0 0 0 .14 0\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23g)\'/%3E%3C/svg%3E")';
  // The paper itself: that grain, faint, and the laid lines very faint, on its one flat tone; never a glow (the
  // external review weighed by the lead, 1 December, OR-5145: no light pooled toward its middle, no shading at its
  // edges).
  // (No binding's shadow at the left since it covers the whole page: a leaf's binding, drawn on a screen's edge, read
  // as a smudge.)
  static readonly paper = `${Folio.grain}, `
    + `repeating-linear-gradient(0deg, rgba(92, 66, 32, .025) 0 1px, rgba(0, 0, 0, 0) 1px 3px), ${Folio.ink.paper}`;
  // The table's inks, the game's own on its dark ground (web/reader/foundations.css: --ivory, --dim, --accent, --edge,
  // held equal by test/small/encyclopedia-register): what a book built beside the game writes on the table about its
  // paper (its head) is written in them, as the Book's head is.
  static readonly table = { ivory: '#E8E0D5', dim: '#B3ADA2', accent: '#EFE6D1', edge: 'rgba(236, 230, 217, .10)' };
  // The game's two faces (foundations.css: --do and --told, held equal), from the site's fonts beside the book: Source
  // Sans 3 names what can be done and where one is, Newsreader tells.
  static readonly faces = {
    do: "'Source Sans 3', 'Source Sans Pro', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    told: "'Newsreader', 'Iowan Old Style', 'Charter', Georgia, serif" };
  static readonly fonts = `
@font-face { font-family: 'Source Sans 3'; src: url(../fonts/source-sans-3-normal-latin.woff2) format('woff2'); font-weight: 200 900; font-display: swap; }
@font-face { font-family: 'Source Sans 3'; font-style: italic; src: url(../fonts/source-sans-3-italic-latin.woff2) format('woff2'); font-weight: 200 900; font-display: swap; }
@font-face { font-family: 'Newsreader'; src: url(../fonts/newsreader-normal-latin.woff2) format('woff2'); font-weight: 300 700; font-display: swap; }
@font-face { font-family: 'Newsreader'; font-style: italic; src: url(../fonts/newsreader-italic-latin.woff2) format('woff2'); font-weight: 300 700; font-display: swap; }
:root { --do: ${Folio.faces.do}; --told: ${Folio.faces.told}; }
`;
  // A book read beside the game laid as the Book's pages are (web/reader/folio.css; the owner, 27 November: "a UI that
  // actually harmonizes well with itself (the change in tone for the encyclopedia is really galling)"): the dark table
  // under the whole screen; its head a quiet line on the table at the safe zone, the way back a quiet word with its
  // sign and the pages its tabs, in the Book's words and inks; one parchment leaf under it that scrolls, the paper
  // filling it, its words beginning where the Book's do. Opened over the game (.within: EncyclopediaOverlay), the way
  // back is the game's own head's, and the book's head starts at the top of its frame.
  static readonly book = `${Folio.fonts}
:root { --safe-t: max(10vh, calc(env(safe-area-inset-top) + 8px)); --safe-r: max(10vw, calc(env(safe-area-inset-right) + 8px));
  --safe-l: max(10vw, calc(env(safe-area-inset-left) + 8px)); --folio-x: clamp(18px, 3.4vw, 48px);
  --ease: cubic-bezier(.2, .7, .2, 1); }
html, body { margin: 0; height: 100%; background: ${Folio.ink.paper}; }
/* The paper under the whole page (the owner, 29 November: "it needs to take up the whole page"), its head on it. */
body { display: grid; grid-template-rows: auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); height: 100dvh;
  overflow: hidden; color: ${Folio.ink.ink}; background: ${Folio.paper}; color-scheme: light; }
.head { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin: 0;
  padding: var(--safe-t) var(--safe-r) 12px var(--safe-l); font: 400 13px/1.35 var(--do); }
.within .head { padding-top: 0; flex-wrap: nowrap; }
.within .head .sheets { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
/* A line of tabs that scrolls fades at its ends rather than cutting a word at the edge. */
.within .head .sheets { -webkit-mask-image: linear-gradient(90deg, transparent, #000 28px, #000 calc(100% - 28px), transparent);
  mask-image: linear-gradient(90deg, transparent, #000 28px, #000 calc(100% - 28px), transparent); }
.head .back-to { min-height: 40px; display: inline-flex; align-items: center; gap: 8px; padding: 0 18px 0 0;
  margin-right: 6px; border-right: 1px solid ${Folio.ink.rule}; color: ${Folio.ink.ink}; text-decoration: none; }
.head .back-sign { font-size: 15px; opacity: .7; }
.within .head .back-to { display: none; }
.head .sheets { display: flex; flex: 1 1 0; flex-wrap: wrap; gap: 0 4px; min-width: 0; }
.head .sheet-key { position: relative; display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px;
  color: ${Folio.ink.dim}; text-decoration: none; white-space: nowrap; transition: color 120ms; }
.head .sheet-key::after { content: ''; position: absolute; left: 14px; right: 14px; bottom: 4px; height: 1px;
  background: ${Folio.ink.ink}; transform: scaleX(0); transition: transform 220ms var(--ease); }
.head .sheet-key:hover, .head .sheet-key:focus-visible { color: ${Folio.ink.ink}; outline: none; text-decoration: none; }
.head .sheet-key[aria-current] { color: ${Folio.ink.ink}; } .head .sheet-key[aria-current]::after { transform: scaleX(1); }
.leaf { min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column;
  border-top: 1px solid ${Folio.ink.hair}; scrollbar-width: thin; scrollbar-color: ${Folio.ink.rule} transparent; }
.folio { flex: 1 0 auto; box-sizing: border-box; width: 100%; margin: 0;
  padding: clamp(22px, 3vw, 40px) var(--safe-r) 56px var(--safe-l); }
/* No entrance animated on the leaf: an animated leaf is a layer of its own, and the plates multiply into the paper
   under it (Folio.plates). */
@media (prefers-reduced-motion: reduce) { .head .sheet-key::after { transition: none; } }
`;
  // The plates settled onto the paper (the owner, 29 November: the yellower illustrations "look stranded … favor making
  // the images feel settled and 'bound off' with as few borders as we can"). Each sheet was painted on a ground of its
  // own: the beasts' and monsters' apricot (253, 207, 140 at the median of their edges), the plants' cream (249, 229,
  // 193), each even across its family (scripts/animal-portraits.py cuts them whole, ground and all). Keyed by that
  // ground (each channel raised by the ground's inverse, so the ground goes to white), then multiplied, the ground
  // becomes the page's paper and the subject keeps its colours; no frame, and no fade at its edge.
  // No feathering at the plate's edge (the owner, 2 December: "should never be faded out/feathered on top"): the
  // ground is lifted a little past white (lift), so that a ground a few points off its family's still goes to the paper
  // and no box shows where the plate ends; the one family laid on a deeper ground (menagerie viii's, a darker margin
  // about a lighter card: data/paintings/animals.json, ground: deep) keyed by that ground. Emblems are the paper's ink
  // itself (emblem-ink: every pixel the sepia, its alpha the drawing).
  private static readonly lift = 1.04;
  static readonly keys = '<svg class="keys" width="0" height="0" aria-hidden="true" focusable="false">'
    + Folio.key('plate-warm', [253, 207, 140]) + Folio.key('plate-cream', [249, 229, 193])
    + Folio.key('plate-deep', [222, 168, 102]) + Folio.inked() + '</svg>';
  private static inked(): string {
    const [r, g, b] = [1, 3, 5].map(i => (parseInt(Folio.ink.sepia.slice(i, i + 2), 16) / 255).toFixed(3));
    return `<filter id="emblem-ink" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 ${r} `
      + `0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 1 0"/></filter>`;
  }
  private static key(id: string, ground: [number, number, number]): string {
    const [r, g, b] = ground.map(c => (255 * Folio.lift / c).toFixed(3));
    // Then one ink for every plate (the owner: "a uniform monochrome treatment of illustrations"): its lightness
    // drawn from the page's sepia (dark) to white (the paper, once multiplied), a duotone printed in the book's ink.
    const [ir, ig, ib] = [1, 3, 5].map(i => (parseInt(Folio.ink.sepia.slice(i, i + 2), 16) / 255).toFixed(3));
    return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${r} 0 0 0 0 `
      + `0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0"/><feColorMatrix type="saturate" values="0"/>`
      // Its middle tones deepened, so that a plate holds its weight on the darker paper.
      + '<feComponentTransfer><feFuncR type="gamma" exponent="1.45"/><feFuncG type="gamma" exponent="1.45"/>'
      + `<feFuncB type="gamma" exponent="1.45"/></feComponentTransfer><feComponentTransfer>`
      + `<feFuncR type="table" tableValues="${ir} 1"/><feFuncG type="table" tableValues="${ig} 1"/>`
      + `<feFuncB type="table" tableValues="${ib} 1"/></feComponentTransfer></filter>`;
  }
  static readonly plates = `
.keys { position: absolute; width: 0; height: 0; overflow: hidden; }
.entry .painting { float: right; width: 168px; height: 168px; margin: -2px -10px 6px 14px; padding: 0; border: 0;
  background: none; mix-blend-mode: multiply; filter: url(#plate-warm); }
.entry .painting[src*="/plants/"] { filter: url(#plate-cream); }
.entry .painting[data-ground="deep"] { filter: url(#plate-deep); }
@media (max-width: 560px) { .entry .painting { width: 112px; height: 112px; margin: 0 -6px 4px 10px; } }
`;
  // A book built beside the game, the handbooks: on the paper across the whole page, as the encyclopedia is (the owner,
  // 29 November: "it needs to take up the whole page"), its words within a measure in the middle of it.
  static readonly css = `
html, body { background: ${Folio.ink.paper}; }
body { min-height: 100vh; margin: 0; padding: clamp(10px, 3vw, 40px) clamp(10px, 3vw, 40px) clamp(16px, 4vw, 56px);
  box-sizing: border-box; background: ${Folio.paper}; background-attachment: fixed; color-scheme: light; }
.folio { max-width: 1240px; margin: 0 auto; color: ${Folio.ink.ink}; }
`;
}
