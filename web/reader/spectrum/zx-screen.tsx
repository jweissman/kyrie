import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Tone } from '../../../src/presentation/emphasis';
import { PageFrame } from '../page-frame';
import { ZxPainting } from './zx-painting';
import { ZxRows, type ZxRow } from './zx-rows';
import { ZxGrids, type ZxGrid } from './zx-grid';
import { ZxKeys, type ZxNow } from './zx-keys';
import { ZxConsole } from './zx-console';
import { ZxSky } from './zx-sky';
import { ZxField, type ZxFieldParts } from './zx-field';

// The Spectrum's one frame (OR-2222; the owner, 28 November: "basically 3-5 view templates, just rendering the content,
// image, narration and options"; 29 November: "make the image take up the entire background. No transparency or any
// effects that couldn't be made on ZX spectrum"): the screen a grid of character cells (ZxGrid), the painting filling
// it, a status line across its top (where, and what the template keeps in view: the purse, the company's state), one
// solid box of words on whole cells of it (the title, the words, the rows, the line that says what the lit row is, the
// keys), and the diamond in the cell at the bottom right, in the engine's colour, on every page. Every template (scene,
// talk, trade, fight, page, book) is these parts filled from the engine's rows; the frame lays them out the same way
// at every size and keeps nothing but which row is lit, which held row is armed, and which page of a long list is up.
// Hovering or lighting a row changes no size (OR-2550): the line that says it is reserved, two lines high. A template
// that divides the screen (the fight: ZxField) gives its regions in place of the one box, the rows and the lines under
// them drawn in its actions' region, each region fixed by the grid.
export interface ZxLine { text: string; kind?: string }
// Its own six, and a registered template's id (ZxTemplates).
export type ZxKind = 'scene' | 'talk' | 'trade' | 'fight' | 'page' | 'book' | (string & {});
// A fighter, or a quality, as a line of its own: a name, a bar of blocks (0 to 1), a value.
export interface ZxGauge { id: string; name: string; value: string; bar?: number; kind?: string }
export interface ZxParts {
  kind: ZxKind;
  // What the screen is: its light, its armed row and its page are let go when this changes.
  id: string;
  picture?: { src: string; focus?: number };
  head?: string[]; status?: string; diamond?: { tone?: Tone; words: string[] };
  title?: string; lines: ZxLine[]; rows: ZxRow[];
  // What a template lays out under the words (a spread of cards, a table): its own, drawn in the box.
  body?: ReactNode;
  // Lines of names and bars (the fighters, the character's qualities), drawn under the words.
  gauges?: ZxGauge[];
  // The screen divided (the fight): the foes and the log in regions of their own, the words and rows in the actions'.
  field?: ZxFieldParts;
  // The row lit as the screen comes, if any; something under way; what stands under the rows (a name being written).
  lit?: number; busy?: string; under?: ReactNode;
  back?: () => void;
}
export class ZxScreen {
  static View({ parts }: { parts: ZxParts }) {
    return <ZxScreen.Keyed key={parts.id} parts={parts} />;
  }
  private static Keyed({ parts }: { parts: ZxParts }) {
    // A trade is paged by the engine (TradeQuestion, OR-2551): its page drawn whole.
    const grid = ZxGrids.use(), per = parts.kind === 'trade' ? Math.max(1, parts.rows.length) : ZxGrids.per(grid);
    const [lit, light] = useState(parts.lit ?? -1), [armed, arm] = useState<string>(), [said, say] = useState<string>();
    const [page, turn] = useState(() => Math.max(0, Math.floor((parts.lit ?? 0) / per)));
    const paged = ZxScreen.paged(parts.rows, { per, page });
    const shown = { ...paged, rows: paged.rows.map(r => r.id === 'zx-more'
      ? { ...r, go: () => { turn(paged.page + 1); light(0); say(undefined); } } : r) };
    const latest = useRef<ZxNow>({ parts, rows: shown.rows, lit, armed, pages: shown.pages, page: shown.page });
    latest.current = { parts, rows: shown.rows, lit, armed, pages: shown.pages, page: shown.page };
    useEffect(() => ZxKeys.listen(latest, { light, arm, say, turn }), []);
    useEffect(() => ZxPainting.warm(), []);
    const considered = lit >= 0 ? shown.rows[lit]?.say : undefined;
    const air = ZxSky.asked(useContext(ZxSky.Air), parts.kind);
    const text = <ZxScreen.Words parts={parts} />;
    const menu = <ZxScreen.Menu parts={parts} grid={grid} shown={shown} at={{ lit, armed, light,
      said: said ?? considered ?? '' }} />;
    // The fighter the lit row is aimed at, as its row says it: lit among the foes.
    const aimed = lit >= 0 ? shown.rows[lit]?.aims : undefined;
    const vars = { '--zx-font': `${8 * grid.k}px`, '--zx-cell': `${grid.cell}px`,
      width: `${grid.cols * grid.cell}px`, height: `${grid.rows * grid.cell}px` } as CSSProperties;
    return <div className={`zx zx-${parts.kind}${parts.picture ? ' pictured' : ''}${grid.phone ? ' phone' : ''}`} id="page"
      data-page={parts.kind} data-template={parts.kind} aria-busy={parts.busy ? true : undefined} style={vars}>
      {parts.picture && <ZxPainting.View src={parts.picture.src} grid={grid} kind={parts.kind} {...air ? { air } : {}}
        {...parts.picture.focus !== undefined ? { focus: parts.picture.focus } : {}} />}
      <header className="zx-head" {...PageFrame.slot('header')}>
        <span className="zx-where">{(parts.head ?? []).join(' · ')}</span>
        {parts.status && <span className="zx-status" data-region="status">{parts.status}</span>}
      </header>
      {parts.field
        ? <ZxField.View grid={grid} field={parts.field} {...aimed ? { aimed } : {}}>{text}{menu}</ZxField.View>
        : <ZxScreen.Box grid={grid} pictured={!!parts.picture}>{text}{menu}</ZxScreen.Box>}
      <p className="zx-console" data-region="console">{useContext(ZxConsole.Line)}</p>
      <ZxScreen.Diamond parts={parts} say={say} />
    </div>;
  }
  // The words: the title, the lines, the gauges and what the template lays out, and what is under way.
  private static Words({ parts }: { parts: ZxParts }) {
    const gauges = parts.gauges ?? [];
    return <div className="zx-text" {...parts.field ? {} : PageFrame.slot('narrative')}>
      {parts.title && <h1 className="zx-title">{parts.title}</h1>}
      {parts.lines.map((l, i) => <p key={i} className={`zx-line${l.kind ? ` zx-k-${l.kind}` : ''}`}>{l.text}</p>)}
      {gauges.length > 0 && <ZxScreen.Gauges gauges={gauges} />}
      {parts.body}
      {parts.busy && <p className="zx-busy" role="status">{parts.busy}</p>}
    </div>;
  }
  // The rows of the page shown, what stands under them, the line that says the lit row, and the keys.
  private static Menu({ parts, grid, shown, at }: { parts: ZxParts; grid: ZxGrid; shown: { rows: ZxRow[]; pages: number };
    at: { lit: number; armed?: string; said: string; light: (n: number) => void } }) {
    return <>
      <ol className="zx-rows" {...PageFrame.slot('menu')} aria-label="What you can do">
        {shown.rows.map((row, i) => <li key={row.id}><ZxRows.Row row={row} n={i + 1} lit={at.lit === i}
          armed={at.armed === row.id} onLight={() => at.light(i)} /></li>)}
      </ol>
      {parts.under}
      <p className="zx-said" aria-live="polite">{at.said}</p>
      <p className="zx-foot">{grid.phone ? '' : ZxScreen.foot(parts, shown.pages)}</p>
    </>;
  }
  // The box of words, on whole cells: its width and place by the grid, its height its words' in cells (measured as
  // they are laid out, before they are painted), no more than the grid allows; its words scroll inside it past that.
  private static Box({ grid, pictured, children }: { grid: ZxGrid; pictured: boolean; children: ReactNode }) {
    const inner = useRef<HTMLDivElement>(null), [cells, size] = useState(3);
    const place = ZxGrids.place(grid, pictured, cells);
    useLayoutEffect(() => {
      const el = inner.current;
      if (!el) { return; }
      const measure = () => size(Math.max(3, Math.ceil((el.getBoundingClientRect().height - 0.5) / grid.cell)));
      measure();
      const watch = new ResizeObserver(measure);
      watch.observe(el);
      return () => watch.disconnect();
    }, [grid.cell]);
    const h = Math.min(cells, place.most);
    return <section className="zx-box" data-region="box" style={{ left: `${place.left * grid.cell}px`,
      top: `${place.top * grid.cell}px`, width: `${place.width * grid.cell}px`, height: `${h * grid.cell}px` }}>
      <div className="zx-inner" ref={inner} style={{ maxHeight: `${place.most * grid.cell}px` }}>{children}</div>
    </section>;
  }
  // Names and bars in columns: a fighter's hurt, a quality's score.
  private static Gauges({ gauges }: { gauges: ZxGauge[] }) {
    return <div className="zx-gauges" data-region="gauges">{gauges.map(g => <p key={g.id}
      className={`zx-gauge${g.kind ? ` zx-g-${g.kind}` : ''}`} data-gauge={g.id}>
      <span className="zx-gauge-name">{g.name}</span>
      {g.bar !== undefined && <span className="zx-gauge-bar" aria-hidden="true">{ZxField.bar(g.bar)}</span>}
      <span className="zx-gauge-value">{g.value}</span></p>)}</div>;
  }
  // The diamond: one character cell at the bottom right, its ink the first colour of what the folded lenses hold as
  // the engine says it; dim where nothing does (and before play, where there is no engine of play to say).
  private static Diamond({ parts, say }: { parts: ZxParts; say: (s?: string) => void }) {
    const d = parts.diamond;
    return <button type="button" className={`rail-mark zx-diamond${d?.tone ? ` tone-${d.tone}` : ' dim'}`} data-action="diamond"
      aria-label={d?.words.length ? `What stands out here: ${d.words.join('; ')}` : 'Nothing stands out here'}
      {...d?.tone ? {} : { 'aria-hidden': true, tabIndex: -1 }} onClick={() => say(ZxKeys.why(parts))}>{d?.tone ? '◆' : ''}</button>;
  }
  static foot(parts: ZxParts, pages: number): string {
    const n = Math.min(parts.rows.length, ZxRows.most);
    return [n > 1 ? 'Q A move  ENTER take' : n ? 'ENTER takes' : '', pages > 1 ? 'O P page' : '',
      parts.back ? 'ESC back' : '', 'D why', 'M sound'].filter(Boolean).join('  ');
  }
  // A long list a page at a time: per rows, then More… where there are more pages (O and P turn them too). The four
  // and the rest a page on (the owner's ruling: one menu, at most four promoted), never a fifth choice beside them.
  static paged(rows: ZxRow[], at: { per: number; page: number }): { rows: ZxRow[]; pages: number; page: number } {
    if (rows.length <= at.per) { return { rows, pages: 1, page: 0 }; }
    const each = at.per, pages = Math.ceil(rows.length / each), page = ((at.page % pages) + pages) % pages;
    const more: ZxRow = { id: 'zx-more', label: `More… (${page + 1} of ${pages})`, go: () => undefined };
    return { rows: [...rows.slice(page * each, page * each + each), more], pages, page };
  }
}
