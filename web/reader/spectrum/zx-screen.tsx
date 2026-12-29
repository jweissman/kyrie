import { Pressable } from '../pressable';
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PageFrame } from '../page-frame';
import { CommitHold } from '../commit-hold';
import { PressGuard } from '../press-guard';
import { Notices } from '../notices';
import { ZxPainting } from './zx-painting';
import { ZxRows, type ZxRow } from './zx-rows';
import { ZxGrids, type ZxGrid } from './zx-grid';
import { ZxKeys, type ZxNow } from './zx-keys';
import { ZxAttention } from './zx-attention';
import { ZxConsole } from './zx-console';
import { ZxSky } from './zx-sky';
import { ZxField, type ZxFieldParts } from './zx-field';
import type { ZxOurs } from './zx-company';
import { ZxColour } from './zx-colour';
import { ZxJuice } from './zx-juice';
import { ZxEmbers } from './zx-embers';
import { ZxTold } from './zx-told';
import { ZxSaid } from './zx-said';
import type { Backdrop } from '../../../src/creation/opening-pages';

// The Spectrum's one frame (OR-2222; the owner, 28 November: "basically 3-5 view templates, just rendering the content,
// image, narration and options"; 29 November: "make the image take up the entire background. No transparency or any
// effects that couldn't be made on ZX spectrum"): the screen a grid of character cells (ZxGrid), the painting filling
// it, a status line across its top (where, and what the template keeps in view: the purse, the company's state), one
// solid box of words on whole cells of it (the title, the words, the rows, the line that says what the lit row is, the
// keys), and the diamond in the cell at the bottom right, in the engine's colour, on every page. Every template (scene,
// talk, trade, fight, page, book) is these parts filled from the engine's rows; the frame lays them out the same way
// at every size and keeps nothing but which row is lit, which held row is armed, and which page of a long list is up.
// Hovering or lighting a row changes no size (OR-2550): the line that says it is reserved (ZxSaid). A template
// that divides the screen (the fight: ZxField) gives its regions in place of the one box, the rows and the lines under
// them drawn in its actions' region, each region fixed by the grid.
// sure: a line the company knows for sure, its mark beside it (the Atlas's deep blue: OR-4915); now: a line the last
// press was answered by, never out of sight (ZxTold).
export interface ZxLine { text: string; kind?: string; sure?: true; now?: true }
// Its own six, and a registered template's id (ZxTemplates).
export type ZxKind = 'scene' | 'talk' | 'trade' | 'fight' | 'page' | 'book' | (string & {});
// A fighter, or a quality, as a line of its own: a name, a bar of blocks (0 to 1), a value.
// short: the name said short, where a line is too narrow for it whole (a quality's, the engine's: STR).
export interface ZxGauge { id: string; name: string; value: string; bar?: number; kind?: string; short?: string }
export interface ZxPicture { src: string; focus?: number; across?: number; sitter?: boolean }
// A mark of the page's rail (the title's Options and encyclopedia, OR-4850): the engine's row, drawn in the console
// line by its emblem as the machine would draw it, one cell of eight by eight (ZxScreen.udg), its words said to a
// pointer and a reader; its words themselves where it has no emblem (the making's Set out now and Back).
export interface ZxMark { id: string; label: string; said?: string; glyph?: string; on?: boolean; go: () => void }
export interface ZxParts {
  kind: ZxKind;
  // What the screen is: its light, its armed row and its page are let go when this changes.
  id: string;
  // focus and across: where the face sits in it (percentages of its height and width); sitter: a likeness, held with
  // its face in the middle of the cells the boxes leave (ZxGrids.clear), not the painting's middle.
  picture?: ZxPicture;
  head?: string[]; emblem?: string; status?: string; diamond?: { tone?: string; words: string[] };
  title?: string; lines: ZxLine[]; rows: ZxRow[];
  // The page is its title and its rows alone, on the screen's middle, the title in the machine's letters several times
  // their size (PageHints.heading 'name', the game's own; OR-12571): no line that says the lit row, and no keys.
  named?: true;
  // Lines read from their end, the newest at the foot and the older scrolled back to (the log), as a telling's are.
  newest?: true;
  // What a grave act chosen once asks before it is done: the newest of what is told, whole, its row saying only that it
  // is chosen again (Grave.again; the painted page's: SceneTold.asking).
  asked?: string;
  // What the last act came to, between the words and the rows: whole, on as many lines as it takes, and no row moved by
  // it, since the box stands at the screen's foot and grows upward (ZxGrids.place); never scrolled away with the words.
  toast?: string;
  // What a template lays out under the words (a spread of cards, a table): its own, drawn in the box.
  body?: ReactNode;
  // Lines of names and bars (the fighters, the character's qualities), drawn under the words.
  gauges?: ZxGauge[];
  // The screen divided (the fight): the foes and the log in regions of their own, the words and rows in the actions'.
  field?: ZxFieldParts;
  // The company standing together in the room beside the words, in a picture's place.
  company?: readonly ZxOurs[];
  // The row lit as the screen comes, if any; something under way; what stands under the rows (a name being written).
  lit?: number; busy?: string; under?: ReactNode;
  // The offer its rows are of (Frame.revision): a screen that stands while an act is done comes with new rows, and its
  // light is the new offer's (ZxAttention.anew). Kept at the height it was, it had come to rest on whatever row had
  // moved up there: a way back past the gold, and a shop an hour and more away (impatient-presser-v3-9; OR-12675).
  offer?: number;
  // A heavy blow taken, as the engine says it (CombatScreen's struck, heavy): the moment's key, the painting shaken once.
  shake?: string;
  // Its rows a page the engine has paged already (the place's question, a talk's, a trade's, a step of the making's),
  // drawn as they are and never paged again by the frame (OR-2542, OR-2844: two More… rows on one screen).
  paged?: boolean;
  // Where the frame turns a list the engine hints (doc/design/menu-items.md rule 10: a trade's side), how many rows
  // after the list stand under every page of it (the turn to the other side, Back): the list one item, turned within
  // itself, never paged among the rows beside it (OR-9020).
  fixed?: number;
  // What its page of the list is kept by while the screen itself is drawn anew (a counter bought from, OR-12070: each
  // purchase had turned nine pages of wares back to the first); none, a new screen begins at its lit row's page.
  keeps?: string;
  back?: () => void;
  // The page's rail (the title's; the person lens, in play): marks in the console line, by the diamond.
  rail?: ZxMark[];
  // What the engine hints stands behind the page (PageHints.backdrop): the embers drawn in the Spectrum's dress where
  // it is 'embers' (ZxEmbers, OR-4490), and those let go into stars where it is the 'sky' (DR-533); any other, the
  // black paper.
  backdrop?: Backdrop;
}
export class ZxScreen {
  static View({ parts }: { parts: ZxParts }) {
    const kept = useRef<{ by?: string; page: number }>({ page: 0 });
    return <ZxScreen.Keyed key={parts.id} parts={parts} kept={kept.current} />;
  }
  // The page of its list a screen opens on: the one kept, no further than the list now goes, else its lit row's.
  static opens(parts: Pick<ZxParts, 'rows' | 'fixed' | 'keeps' | 'lit'>, per: number, kept: { by?: string; page: number }): number {
    if (!parts.keeps || kept.by !== parts.keeps) { return Math.max(0, Math.floor((parts.lit ?? 0) / per)); }
    const { pages } = ZxScreen.paged(parts.rows, { per, page: 0, fixed: parts.fixed ?? 0 });
    return Math.min(kept.page, pages - 1);
  }
  private static Keyed({ parts, kept }: { parts: ZxParts; kept: { by?: string; page: number } }) {
    const grid = ZxGrids.use(), per = ZxScreen.per(parts, grid);
    const [armed, arm] = useState<string>(), [said, say, asked] = ZxSaid.use(parts);
    const [taken, takes] = useState<{ id: string; n: number }>();
    const take = (id: string) => takes(t => ({ id, n: (t?.n ?? 0) + 1 }));
    const [page, turn] = useState(() => ZxScreen.opens(parts, per, kept));
    const paged = ZxScreen.paged(parts.rows, { per, page, fixed: parts.fixed ?? 0 }), [pressed, press] = useState<string>();
    const first = ZxRows.lights(paged.rows, parts.lit ?? -1), [lit, light] = useState(first);
    const to = (n: number) => ({ go: () => { turn(n); light(0); say(undefined); } });
    const shown = { ...paged, rows: paged.rows.map(r => r.id === 'zx-more' ? { ...r, ...to(paged.page + 1) }
      : r.id === 'zx-earlier' ? { ...r, ...to(paged.page - 1) } : ZxScreen.pressed(r, press)) };
    useEffect(() => { if (parts.keeps) { Object.assign(kept, { by: parts.keeps, page: paged.page }); } });
    const now: ZxNow = { parts, rows: shown.rows, lit, armed, pages: shown.pages, page: shown.page, said }, latest = useRef(now);
    latest.current = now;
    useEffect(() => ZxKeys.listen(latest, { light, arm, say, turn, take }), []);
    // A screen drawn, or a page of it turned, under a hand at rest.
    useLayoutEffect(() => { PressGuard.rest(); light(n => ZxRows.lights(paged.rows, n)); }, [page]);
    ZxAttention.use(shown.rows, { lit, first, offer: parts.offer },
      n => { light(n); arm(undefined); say(undefined); }, light);
    // What the lit row is, else what a key said; and where a page held for a long press's answer was let go with none
    // (CommitHold), that, in the same line.
    const considered = lit >= 0 && shown.rows[lit] ? ZxRows.said(shown.rows[lit]) : undefined, late = PageFrame.useUnanswered();
    const air = ZxSky.asked(useContext(ZxSky.Air), parts.kind), colour = useContext(ZxColour.Asked);
    const ink = colour ? ZxColour.ink(colour.mode, colour.at, parts.kind) : undefined;
    const text = <ZxScreen.Words parts={parts} grid={grid} />;
    // The hand come to another row: what was said of the last one goes with it.
    const attend = (n: number) => { if (n !== lit) { say(undefined); } light(n); };
    const menu = <ZxScreen.Menu parts={parts} grid={grid} shown={shown} at={{ lit, armed, light: attend, pressed,
      read: (row, n) => ZxKeys.read(row, n, { light, arm, say }), ...taken ? { taken } : {},
      said: late ? CommitHold.said : said ?? considered ?? '', ...asked ? { asked } : {} }} />;
    // The fighter the lit row is aimed at, as its row says it: lit among the foes.
    const aimed = lit >= 0 ? shown.rows[lit]?.aims : undefined;
    const shaking = ZxJuice.steps(parts.shake, ZxJuice.shake.length, ZxJuice.ms.shake), shaken = ZxJuice.shake[shaking];
    const vars = { '--zx-font': `${8 * grid.k}px`, '--zx-cell': `${grid.cell}px`, '--zx-sx': `${grid.sx ?? 0}px`,
      '--zx-sy': `${grid.sy ?? 0}px`,
      width: `${grid.cols * grid.cell}px`, height: `${grid.rows * grid.cell}px` } as CSSProperties;
    return <div className={`zx zx-${parts.kind}${parts.picture ? ' pictured' : ''}${parts.named ? ' named' : ''}${grid.phone ? ' phone' : ''}`} id="page"
      data-page={parts.kind} data-template={parts.kind} aria-busy={parts.busy ? true : undefined} style={vars}>
      {parts.picture && <ZxPainting.View src={parts.picture.src} grid={ZxGrids.bleed(grid)} kind={parts.kind} {...air ? { air } : {}}
        {...ink ? { ink } : {}}
        {...parts.picture.focus !== undefined ? { focus: parts.picture.focus } : {}}
        {...parts.picture.sitter ? { sitter: ZxPainting.held(parts.picture, ZxGrids.bled(ZxGrids.clear(grid, !!parts.field)),
          ZxGrids.bleed(grid)) } : {}}
        {...shaken ? { shaken: [shaken[0] * grid.cell, shaken[1] * grid.cell] as [number, number] } : {}} />}
      {(parts.backdrop === 'embers' || parts.backdrop === 'sky')
        && <ZxEmbers.View grid={grid} low={!!parts.named} stars={parts.backdrop === 'sky'} />}
      {/* No bar where it would say nothing (Options, the ball: OR-8548, under one line or none). */}
      {(!!parts.head?.length || !!parts.status || !!parts.emblem) && <header className="zx-head" {...PageFrame.slot('header')}>
        {parts.emblem && ZxScreen.udg[parts.emblem] && <svg className="zx-emblem" viewBox="0 0 8 8" aria-hidden="true"
          focusable="false" shapeRendering="crispEdges"><path d={ZxScreen.cells(ZxScreen.udg[parts.emblem]!)} /></svg>}
        <span className="zx-where">{ZxScreen.where(parts, grid)}</span>
        {parts.status && <span className="zx-status" data-region="status">{parts.status}</span>}
      </header>}
      {parts.company && <ZxField.Gathered grid={grid} ours={parts.company} />}
      {parts.field
        ? <ZxField.View grid={grid} field={parts.field} {...aimed ? { aimed } : {}}>{text}{menu}</ZxField.View>
        : <ZxScreen.Box grid={grid} pictured={!!parts.picture || !!parts.company} {...parts.named ? { named: parts.title ?? '' } : {}}>{text}
          {parts.toast !== undefined && <p className="zx-toast" data-id="toasts" role="status">{parts.toast}</p>}
          <ZxScreen.Unkept />{menu}</ZxScreen.Box>}
      <p className="zx-console" data-region="console"><span className="zx-console-line">{useContext(ZxConsole.Line)}</span>
        {parts.rail?.map(m => <ZxScreen.Mark key={m.id} mark={m} />)}
        <ZxScreen.Save />
        <ZxScreen.Aside /></p>
      <ZxScreen.Diamond parts={parts} say={say} />
    </div>;
  }
  // What the status line says of where one is: of a fight whose round and place are longer than it, the place alone (its
  // sword says that it is a fight, and the log which round).
  private static where({ kind, head = [], emblem }: ZxParts, grid: ZxGrid): string {
    const all = head.join(' · '), place = head.at(-1) ?? '';
    return kind === 'fight' && all.length + (emblem ? 4 : 2) > grid.cols * 2 ? place.charAt(0).toUpperCase() + place.slice(1) : all;
  }
  // The way to the party's aside (DR-382), in the console line's right: three lines in a cell of the machine's own
  // graphics, no word.
  private static Aside() {
    const mark = useContext(ZxConsole.Aside);
    if (!mark) { return null; }
    return <Pressable.Own className="zx-mark zx-game" data-control="game-mark"
      data-action="aside" aria-label={mark.said} aria-expanded={false}
      onClick={e => { PressGuard.unfocused(e); mark.go(); }}>
      <svg viewBox="0 0 8 8" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
        <path d={ZxScreen.cells(ZxScreen.udg.the_aside!)} /></svg></Pressable.Own>;
  }
  // That the game can no longer be kept, over the rows as what an act came to is; and the save to take instead, a mark in
  // the console line on every page, the fight's among them (Notices.Unkept, OR-11910).
  private static Unkept() {
    const unkept = useContext(ZxConsole.Unkept);
    return unkept ? <p className="zx-toast" data-id="unkept" role="alert">{unkept.said}</p> : null;
  }
  private static Save() {
    const unkept = useContext(ZxConsole.Unkept);
    return unkept ? <ZxScreen.Mark mark={{ id: 'download', label: Notices.save, said: `${Notices.save}. ${unkept.said}`,
      go: unkept.go }} /> : null;
  }
  // A mark of the rail: its emblem a cell of the machine's own graphics (a UDG: ZxScreen.udg), in the dim ink, bright
  // under the hand or the keys; its words said to a pointer and a reader.
  private static Mark({ mark }: { mark: ZxMark }) {
    const cell = mark.glyph ? ZxScreen.udg[mark.glyph] : undefined;
    return <Pressable.Own className={`zx-mark${cell ? '' : ' words'}`} data-control="rail-mark" data-action={mark.id}
      aria-label={mark.said ?? mark.label} aria-pressed={mark.on} onClick={mark.go}>
      {cell ? <svg viewBox="0 0 8 8" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
        <path d={ZxScreen.cells(cell)} /></svg> : mark.label.toUpperCase()}</Pressable.Own>;
  }
  // The rail's emblems as the machine draws them, a character cell of eight rows of eight pixels each (# lit): the
  // book open, its two pages meeting at the spine; the hammer from the side, its face at the left of its head, its
  // claw split at the right, its handle under it; yourself, a head over shoulders.
  static readonly udg: Readonly<Record<string, readonly string[]>> = {
    the_book: ['........', '.##..##.', '###..###', '###..###', '###..###', '###..###', '.######.', '........'],
    yourself: ['...##...', '..####..', '..####..', '...##...', '.######.', '.######.', '.######.', '........'],
    the_aside: ['........', '.######.', '........', '.######.', '........', '.######.', '........', '........'],
    away: ['........', '.#...#..', '..#.#...', '...#....', '..#.#...', '.#...#..', '........', '........'],
    // The fight's sword (RoundsTold.head's emblem), point up and to the right: blade, guard, grip and pommel.
    fight: ['......##', '.....###', '....###.', '#..###..', '.####...', '..##....', '.#.##...', '#...#...'],
    // The die a hand of names is dealt again by.
    die: ['.######.', '#......#', '#.#..#.#', '#......#', '#..##..#', '#.#..#.#', '#......#', '.######.'],
    // The set, its aerial up; and its marks: held, going on, said aloud or not, turned away from.
    the_set: ['.#....#.', '..#..#..', '########', '#.....##', '#.....##', '#.....##', '########', '.#....#.'],
    hold: ['........', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '........'],
    play: ['.#......', '.###....', '.#####..', '.#######', '.#####..', '.###....', '.#......', '........'],
    aloud: ['...#..#.', '..##.#.#', '####.#.#', '####.#.#', '####.#.#', '..##.#.#', '...#..#.', '........'],
    hushed: ['...#....', '..##....', '####.#.#', '####..#.', '####.#.#', '..##....', '...#....', '........'],
    back: ['...#....', '..##....', '.#######', '########', '.#######', '..##....', '...#....', '........'],
    the_tools: ['........', '#####.#.', '######..', '#####.#.', '..##....', '..##....', '..##....', '..##....'] };
  // A cell's lit pixels as one path of unit squares.
  static cells(rows: readonly string[]): string {
    return rows.flatMap((r, y) => [...r].map((c, x) => c === '#' ? `M${x} ${y}h1v1h-1z` : '')).join('');
  }
  // The words: the title, the lines, the gauges and what the template lays out, and what is under way.
  // While an act is answered its words stand in the lines' place, held at the height the words had (HeldPlace,
  // OR-7183): set after them, the box had grown a line and the rows had moved under the still hand.
  private static Words({ parts, grid }: { parts: ZxParts; grid: ZxGrid }) {
    const gauges = parts.gauges ?? [], at = useRef<HTMLDivElement>(null), busy = !!parts.busy?.trim();
    ZxTold.use(at, parts, busy);
    return <div className="zx-text" ref={at} {...parts.field ? {} : PageFrame.slot('narrative')}>
      {parts.title && <h1 className="zx-title">{parts.title}</h1>}
      {busy ? <p className="zx-busy" role="status">{parts.busy}</p> : <ZxTold.Lines parts={parts} />}
      {gauges.length > 0 && <ZxScreen.Gauges gauges={gauges} grid={grid} />}
      {parts.body}
    </div>;
  }
  // The rows of the page shown, what stands under them, the line that says the lit row, and the keys. A row pressed
  // holds the light while the engine answers (src/presentation/attention: committed, nothing else attended until the
  // next screen; OR-7182): the line of what is under way set over the rows had moved them down a line under the still
  // pointer, and the row above the one pressed had taken the light.
  private static Menu({ parts, grid, shown, at }: { parts: ZxParts; grid: ZxGrid; shown: { rows: ZxRow[]; pages: number };
    at: { lit: number; armed?: string; said: string; asked?: string; light: (n: number) => void; read: (row: ZxRow, n: number) => void;
      taken?: { id: string; n: number }; pressed?: string } }) {
    const out = ZxGrids.outset(grid, !!parts.field);
    return <>
      <ol className="zx-rows" {...PageFrame.slot('menu')} aria-label="What you can do"
        // Fractional cells round down at 4/3 scale. Leave half a CSS pixel each side for the last glyph.
        style={{ marginInline: out ? `calc(-${out}ch - 0.5px)` : 0 }}>
        {shown.rows.map((row, i) => <li key={row.id}><ZxRows.Row row={row} n={i + 1} lit={at.lit === i}
          armed={at.armed === row.id} taken={at.taken?.id === row.id ? at.taken.n : 0} pressed={at.pressed === row.id}
          onLight={() => { if (!at.pressed && !parts.busy) { at.light(i); } }} onRead={() => at.read(row, i)} /></li>)}
      </ol>
      {parts.under}
      {!parts.named && <ZxSaid.View said={at.said} asked={at.asked} rows={shown.rows} fixed={!!parts.field} />}
      {!grid.phone && !parts.named && !(parts.field && ZxGrids.low(grid)) && <p className="zx-foot">{ZxScreen.foot(parts, shown)
        .map(k => <span key={k} className={`zx-foot-item${k === ZxScreen.asks && !ZxKeys.why(parts, shown.rows[at.lit]) ? ' off' : ''}`}>{k}</span>)}</p>}
    </>;
  }
  // The box of words, on whole cells: its width and place by the grid, its height its words' in cells (measured as
  // they are laid out, before they are painted), no more than the grid allows, but what the last press was answered by
  // is never cut for the painting's sake (need: ZxTold); its words scroll inside it past that.
  // A page that is its name and its rows (named) has the box on the screen's middle, as wide as the name.
  private static Box({ grid, pictured, named, children }: { grid: ZxGrid; pictured: boolean; named?: string;
    children: ReactNode }) {
    const inner = useRef<HTMLDivElement>(null), [cells, size] = useState(3), [need, needs] = useState(0);
    const place = named === undefined ? ZxGrids.place(grid, pictured, cells, need) : ZxGrids.middle(grid, named, cells);
    const measure = useCallback(() => {
      const el = inner.current;
      if (!el) { return; }
      size(Math.max(3, Math.ceil((el.getBoundingClientRect().height - 0.5) / grid.cell)));
      needs(ZxTold.need(el, grid));
    }, [grid]);
    useLayoutEffect(() => {
      const watch = new ResizeObserver(measure);
      if (inner.current) { watch.observe(inner.current); }
      return () => watch.disconnect();
    }, [measure]);
    // Measured again as each screen's words are laid out, before they are painted (OR-7183): left to the watch alone,
    // a new screen's first frame stood on the last one's height, and its rows came a line or two off and jumped back.
    useLayoutEffect(measure);
    const h = Math.min(cells, place.most);
    return <section className="zx-box" data-region="box" style={{ left: `${place.left * grid.cell}px`,
      top: `${place.top * grid.cell}px`, width: `${place.width * grid.cell}px`, height: `${h * grid.cell}px`,
      ...named === undefined ? {} : { '--zx-name': String(ZxGrids.named(grid, named)) } } as CSSProperties}>
      <div className="zx-inner" ref={inner} style={{ maxHeight: `${place.most * grid.cell}px` }}>{children}</div>
    </section>;
  }
  // A gauge as the line has room for it (OR-2544: a phone's line had left the names four letters, HEAL, STRE): at a
  // desk its name whole and a bar of eight; on a phone its short name where the engine gives one (a quality's STR,
  // DEX) and a bar of four, so that the longest name, its bar and the longest word and score fit a phone's narrowest
  // line (fifteen cells, at one or two device pixels to one).
  static named(g: ZxGauge, short: boolean): string { return short && g.short ? g.short : g.name; }
  static bar(phone: boolean): number { return phone ? 4 : 8; }
  // Whether the names are said short, with a bar of four: on a phone, and at a desk where the columns the lines share
  // (the longest name, the bar, the longest value, a character apart) run past the box's line (two characters a cell,
  // less one each side): at 1024 by 768 and 820 by 1180 the box is sixteen and eighteen cells, and CONSTITUTION, its
  // bar and the longest value ("−2 LANGUOROUS") had cut the names (OR-8748).
  static short(gauges: readonly ZxGauge[], grid: ZxGrid): boolean {
    if (grid.phone) { return true; }
    const longest = (of: (g: ZxGauge) => string) => Math.max(0, ...gauges.map(g => of(g).length));
    const bar = gauges.some(g => g.bar !== undefined) ? ZxScreen.bar(false) + 1 : 0;
    return longest(g => g.name) + bar + 1 + longest(g => g.value) > ZxGrids.column(grid) * 2 - 2;
  }
  // Names and bars in columns: a fighter's hurt, a quality's score; one with no bar keeps its place.
  private static Gauges({ gauges, grid }: { gauges: ZxGauge[]; grid: ZxGrid }) {
    const short = ZxScreen.short(gauges, grid), barred = gauges.some(g => g.bar !== undefined);
    return <div className="zx-gauges" data-region="gauges">{gauges.map(g => <p key={g.id}
      className={`zx-gauge${g.kind ? ` zx-g-${g.kind}` : ''}`} data-gauge={g.id}>
      <span className="zx-gauge-name">{ZxScreen.named(g, short)}</span>
      {barred && <span className="zx-gauge-bar" aria-hidden="true">{ZxField.bar(g.bar, ZxScreen.bar(short))}</span>}
      <span className="zx-gauge-value">{g.value}</span></p>)}</div>;
  }
  // The diamond: one character cell at the bottom right, its ink the first colour of what the folded lenses hold as
  // the engine says it; dim where nothing does (and before play, where there is no engine of play to say).
  private static Diamond({ parts, say }: { parts: ZxParts; say: (s?: string) => void }) {
    const d = parts.diamond;
    return <Pressable.View form="mark" className={`zx-diamond${d?.tone ? ` tone-${d.tone}` : ' dim'}`} data-action="diamond"
      aria-label={d?.words.length ? `What stands out here: ${d.words.join('; ')}` : 'Nothing stands out here'}
      onPointerEnter={() => say(ZxKeys.held(parts))} onPointerLeave={() => say(undefined)}
      {...d?.tone ? {} : { 'aria-hidden': true, tabIndex: -1 }} onClick={() => say(ZxKeys.held(parts))}>{d?.tone ? '◆' : ''}</Pressable.View>;
  }
  // The keys, each whole (a key and what it does never parted at a line's end): as many lines as the box's width
  // needs, so that none is cut at its right (it had read "… D why M s" in the scene's box and the fight's actions). D is
  // offered where it answers (ZxKeys.why), and asks nothing on the rest (the title's, the serial's: OR-11199): last, its
  // room kept on a page with any row it answers of, and drawn while such a row is lit, so that no key moves (OR-12950).
  static readonly asks = 'D why';
  static foot(parts: ZxParts, { rows, pages }: { rows: readonly ZxRow[]; pages: number }): string[] {
    const n = Math.min(parts.rows.length, ZxRows.most);
    return [...n > 1 ? ['Q A move', 'ENTER take'] : n ? ['ENTER takes'] : [], ...pages > 1 ? ['O P page'] : [],
      ...parts.back ? ['ESC back'] : [], 'M sound', ...rows.some(r => ZxKeys.why(parts, r)) ? [ZxScreen.asks] : []];
  }
  // How many rows a page of the screen shows: the grid's four, or every row where they are a page the engine has paged
  // already (PlaceQuestion, TalkQuestion, TradeQuestion, a step of the making): the frame pages only what no engine
  // question has (the character's and a fight's lists, OR-2414), never a page again (OR-2542, OR-2844).
  static per(parts: ZxParts, grid: ZxGrid): number {
    return parts.paged ? Math.max(1, parts.rows.length) : ZxGrids.per(grid);
  }
  // A row taken by a press drawn pressed for a frame before it is taken (OR-3057: the row in the BRIGHT inverse, once,
  // as a key's press shows on a machine's screen), by the keys or the hand alike; a row the engine holds is drawn by
  // its hold, and nothing under reduced motion.
  static pressed(row: ZxRow, press: (id?: string) => void): ZxRow {
    if (ZxRows.held(row) || row.shut || row.href) { return row; }
    return { ...row, go: () => {
      if (ZxSky.still()) { row.go(); return; }
      press(row.id);
      requestAnimationFrame(() => requestAnimationFrame(() => { press(undefined); row.go(); }));
    } };
  }
  // A long list a page at a time: per rows, More… among them where there are more pages (O and P turn them too; OR-8548:
  // four and a More… had been five rows). The four and the rest a page on (the owner's ruling: one menu, at most four promoted), never a fifth choice beside them.
  // fixed: the rows after a list that stand under every page of it, the list's entries alone turned (ZxParts.fixed).
  static paged(rows: ZxRow[], at: { per: number; page: number; fixed?: number }):
    { rows: ZxRow[]; pages: number; page: number } {
    const fixed = Math.min(at.fixed ?? 0, rows.length), list = rows.slice(0, rows.length - fixed);
    if (list.length <= at.per && (fixed || rows.length <= at.per)) { return { rows, pages: 1, page: 0 }; }
    // The list's entries four a page (rule 10: a list more than four, by the engine's hint; the frame's four a page of
    // its entries), the rows beside it under them.
    const under = rows.slice(rows.length - fixed), each = Math.max(1, fixed ? at.per : at.per - 1);
    const pages = Math.ceil(list.length / each), page = ((at.page % pages) + pages) % pages;
    const more: ZxRow = { id: 'zx-more', label: `More… (${page + 1} of ${pages})`, go: () => undefined };
    // A list's own pages turn back as well, by the hand as by the keys (OR-12070).
    const earlier: ZxRow[] = fixed && page > 0 ? [{ id: 'zx-earlier', label: 'Earlier…', go: () => undefined }] : [];
    return { rows: [...list.slice(page * each, page * each + each), ...pages > 1 ? [more] : [], ...earlier, ...under],
      pages, page };
  }
}
