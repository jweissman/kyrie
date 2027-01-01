import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { PageFrame } from '../page-frame';
import { Scrolled } from '../stage/scrolled';
import { ZxGrids, type ZxGrid, type ZxRect } from './zx-grid';
import { ZxFighters, type ZxFighter } from './zx-fighter';
import { ZxStand, type ZxStanding } from './zx-stand';
import { ZxCompany, type ZxOurs } from './zx-company';

// The fight broken apart into three regions on whole cells (the owner, 29 November: "the spectrum forces us to make
// some useful decisions about placement of information ... The combat window needs to be completely broken apart
// (enemies at top left, actions at top right, history at wide log along the bottom)"): the foes, each a small
// figure with its words beside it (ZxFighters), the one the lit row is aimed at lit; the company, drawn as they are;
// the actions, whose turn, its rows,
// the line that says the lit row and the keys (the frame's own, drawn in this region); and the log the whole width
// along the foot, the fight's telling in order, the newest last, scrolling within its height by whole lines. Where
// each region stands is the grid's (ZxGrids.field), never its words': lighting a row or telling a line moves no box.
// The painting shows only in the cells outside them.
export interface ZxFieldParts {
  // over: of a fight that has ended, how many rows there are to go on by.
  over?: number; foes: ZxFighter[]; log: { text: string; kind?: string }[]; company?: ZxFighter[];
}
export class ZxField {
  // aimed: the fighter the lit row is aimed at, as the engine's row says it; children: the actions' own.
  static View({ grid, field, aimed, children }: { grid: ZxGrid; field: ZxFieldParts; aimed?: string; children: ReactNode }) {
    const ours = field.company ?? [], at = ZxGrids.field(grid, ours.length, field.over);
    const stand = ZxStand.foes(field.foes, at.foes);
    const foes = useRef<HTMLUListElement>(null);
    Scrolled.useCue(foes, field.foes.map(f => [f.id, f.at, f.harm, ...f.marks].join(' ')).join());
    const mine = ZxStand.company(ours, at.company, grid.phone), letters = ZxStand.chars(at.company, mine.abreast, mine.width);
    return <>
      <ZxField.Region name="foes" rect={at.foes} grid={grid}>
        <ul {...ZxField.band(stand)} aria-label="Whom you face" ref={foes}>
          {field.foes.map(f => <ZxFighters.Card key={f.id} one={f} aimed={aimed === f.id} stand={stand}
            letters={ZxStand.chars(at.foes, stand.abreast, stand.width)} />)}</ul>
      </ZxField.Region>
      <ZxField.Region name="actions" rect={at.actions} grid={grid}>{children}</ZxField.Region>
      <ZxField.Region name="log" rect={at.log} grid={grid}><ZxField.Log lines={field.log} /></ZxField.Region>
      {ours.length > 0 && <ZxField.Region name="company" rect={at.company} grid={grid}>
        <ul {...ZxField.band(mine)} aria-label="Your company" data-region="status">
          {ours.map(o => <ZxFighters.Card key={o.id} one={o} aimed={aimed === o.id} stand={mine} letters={letters} ours />)}</ul></ZxField.Region>}
    </>;
  }
  // How a band stands (ZxStand), as the sheet is told it.
  private static band({ abreast, room, width, height, card }: ZxStanding) {
    return { className: `zx-foes${abreast > 1 ? ' ranked' : ''}${room === 'whole' ? '' : ` ${room}`}`, style: { '--abreast': String(abreast),
      '--figure-w': String(width), '--figure-h': String(height), '--card-h': String(card) } as CSSProperties };
  }
  // The company on a page of its own, with nobody against it.
  static Gathered({ grid, ours }: { grid: ZxGrid; ours: readonly ZxOurs[] }) {
    const at = ZxGrids.gathered(grid, ours.length);
    return <ZxField.Region name="company" rect={at} grid={grid}><ZxCompany.View ours={ours} at={at} /></ZxField.Region>;
  }
  // A region: solid paper on whole cells, its place and size the grid's.
  private static Region({ name, rect, grid, children }: { name: string; rect: ZxRect; grid: ZxGrid; children: ReactNode }) {
    const style = { left: `${rect.left * grid.cell}px`, top: `${rect.top * grid.cell}px`,
      width: `${rect.width * grid.cell}px`, height: `${rect.height * grid.cell}px`,
      '--zx-h': `${rect.height * grid.cell}px` } as CSSProperties;
    return <section className={`zx-region zx-${name}-region`} data-region={name} style={style}>
      <div className="zx-region-inner">{children}</div></section>;
  }
  // A bar of eight cells (or as many as given), whole blocks and the rest dotted.
  static bar(part: number | undefined, cells = 8): string {
    if (part === undefined) { return '\u00a0'.repeat(cells); }
    const n = Math.max(0, Math.min(cells, Math.round(part * cells)));
    return `${'█'.repeat(n)}${'░'.repeat(cells - n)}`;
  }
  // The telling, in order, the newest last and in view: scrolled to its foot as the page comes and as a line is told,
  // but never past the head of what is new, which is read from there down (a phone's threshold had opened in the middle
  // of a sentence).
  private static readonly fresh = new Set(['latest', 'stands', 'after']);
  private static Log({ lines }: { lines: ZxFieldParts['log'] }) {
    const ref = useRef<HTMLDivElement>(null), fresh = lines.findIndex(l => ZxField.fresh.has(l.kind ?? ''));
    const from = lines[fresh - 1]?.kind === 'round' ? fresh - 1 : fresh;
    Scrolled.useCue(ref, lines.length);
    useLayoutEffect(() => {
      const el = ref.current, head = el?.children[from];
      if (!el) { return; }
      el.scrollTop = el.scrollHeight;
      if (head) { el.scrollTop += Math.min(0, head.getBoundingClientRect().top - el.getBoundingClientRect().top); }
    }, [lines.length, from]);
    return <div className="zx-log" ref={ref} {...PageFrame.slot('narrative')} aria-live="polite">
      {lines.map((l, i) => <p key={i} className={`zx-line${l.kind ? ` zx-k-${l.kind}` : ''}`}>{l.text}</p>)}</div>;
  }
}
