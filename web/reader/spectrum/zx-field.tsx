import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { PageFrame } from '../page-frame';
import { Scrolled } from '../stage/scrolled';
import { ZxGrids, type ZxGrid, type ZxRect } from './zx-grid';
import { ZxSprite, type ZxBy, type ZxCut } from './zx-sprite';
import { FigureMark } from '../../../src/presentation/figure-mark';
import type { FigureCell } from '../../../src/ports/presentation-resources';
import { ZxBar } from './zx-bar';
import { ZxStand, type ZxStanding } from './zx-stand';
import { ZxCompany, type ZxOurs } from './zx-company';
import { ZxCost, type ZxStruck } from './zx-cost';
import { ZxJuice } from './zx-juice';

// The fight broken apart into three regions on whole cells (the owner, 29 November: "the spectrum forces us to make
// some useful decisions about placement of information ... The combat window needs to be completely broken apart
// (enemies at top left, actions at top right, history at wide log along the bottom)"): the foes, each a small
// figure told by its outline (ZxSprite, ZxStand; DR-631), its name, its bar and how hurt it is, its conditions and
// whom it goes for, the one the lit row is aimed at lit, the one acting marked; the actions, whose turn, its rows,
// the line that says the lit row and the keys (the frame's own, drawn in this region); and the log the whole width
// along the foot, the fight's telling in order, the newest last, scrolling within its height by whole lines. Where
// each region stands is the grid's (ZxGrids.field), never its words': lighting a row or telling a line moves no box.
// The painting shows only in the cells outside them.
export interface ZxFoe {
  // bar: how much of it is left, none of one who is whole or whom the company cannot see (its cells then blank, nothing
  // moved).
  id: string; name: string; value: string; bar?: number;
  // Its conditions as the engine names them (those that hurt and those that help), in a line under its name.
  marks: string[];
  // What it is, where it is known and its name has not said it (CombatantRow.line), and whom it goes for and what that
  // costs them where it lands (FightTold.meant; OR-11901), each a line of its own; next: its blow is the next to fall.
  line?: string; at?: string; harm?: string; next?: boolean;
  // great: the engine's hint (CombatantRow.great), a foe drawn as large as its region allows, where it is alone there.
  down?: boolean; acting?: boolean; great?: true;
  // Its kind's painting (the engine's: CreaturePortraits, the foe's face), drawn as its sprite (ZxSprite; OR-3052);
  // face: a person's portrait, and where their face sits on it, which has no parchment to be told from.
  // figure: the figure alone, where they are one of the owner's sitters; mirrored: turned about (a double of one of the
  // company's).
  // calling: a person's calling's small figure, drawn before their portrait, which at this size is nobody.
  sprite?: string; face?: [number, number]; figure?: string; mirrored?: boolean; calling?: FigureCell;
  // In active time, how near it is to acting, of eight parts.
  ready?: number;
  // Struck by the last exchange: its sprite in inverse a moment, and what it cost (ZxCost).
  struck?: ZxStruck;
}
export interface ZxFieldParts {
  foes: ZxFoe[]; log: { text: string; kind?: string }[]; company?: ZxOurs[];
}
export class ZxField {
  // aimed: the fighter the lit row is aimed at, as the engine's row says it; children: the actions' own.
  static View({ grid, field, aimed, children }: { grid: ZxGrid; field: ZxFieldParts; aimed?: string; children: ReactNode }) {
    const ours = field.company ?? [], at = ZxGrids.field(grid, ours.length);
    const stand = ZxStand.foes(field.foes, at.foes);
    const foes = useRef<HTMLUListElement>(null);
    Scrolled.useCue(foes, field.foes.map(f => [f.id, f.at, f.harm, ...f.marks].join(' ')).join());
    const size = { '--abreast': String(stand.abreast), '--figure-w': String(stand.width),
      '--figure-h': String(stand.height), '--card-h': String(stand.card) } as CSSProperties;
    return <>
      <ZxField.Region name="foes" rect={at.foes} grid={grid}>
        <ul className={`zx-foes${stand.abreast > 1 ? ' ranked' : ''}${stand.room === 'whole' ? '' : ` ${stand.room}`}`} aria-label="Whom you face" ref={foes} style={size}>
          {field.foes.map(f => <ZxField.Foe key={f.id} foe={f} aimed={aimed === f.id} stand={stand} />)}</ul>
      </ZxField.Region>
      <ZxField.Region name="actions" rect={at.actions} grid={grid}>{children}</ZxField.Region>
      <ZxField.Region name="log" rect={at.log} grid={grid}><ZxField.Log lines={field.log} /></ZxField.Region>
      {ours.length > 0 && <ZxField.Region name="company" rect={at.company} grid={grid}>
        <ZxCompany.View ours={ours} at={at.company} {...aimed ? { aimed } : {}} /></ZxField.Region>}
    </>;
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
  // A foe: its figure; its name, bright while it acts; whom it goes for and what that costs them; its bar and how near it is
  // to acting, how hurt it is, and its conditions. What of it is whole stands blank under the rest. Its words lit (ink and
  // paper swapped, nothing moved) where the lit row is aimed at it.
  private static Foe({ foe, aimed, stand }: { foe: ZxFoe; aimed: boolean; stand: ZxStanding }) {
    const ref = useRef<HTMLLIElement>(null);
    useLayoutEffect(() => { if (aimed) { ref.current?.scrollIntoView?.({ block: 'nearest' }); } }, [aimed]);
    const hit = ZxJuice.use(foe.struck?.key, ZxJuice.ms.struck);
    return <li ref={ref} className={`zx-foe${aimed ? ' lit' : ''}${foe.down ? ' down' : ''}${foe.acting ? ' acting' : ''}${foe.mirrored ? ' mirrored' : ''}`}
      data-foe={foe.id} {...aimed ? { 'aria-current': true } : {}}>
      <span className="zx-foe-sprite" aria-hidden="true">
        {(foe.calling ?? foe.sprite) && <ZxSprite.View {...ZxField.drawn(foe)} inverse={hit} {...foe.down ? { down: true } : {}}
          size={[stand.width * ZxSprite.fine, stand.height * ZxSprite.fine]} />}
        <ZxCost.View struck={foe.struck} /></span>
      <span className="zx-foe-words"><span className="zx-gauge-name">{foe.name}</span>
        {foe.line && <span className="zx-foe-line">{foe.line}</span>}
        {foe.at && <span className="zx-foe-means">{foe.next && <span className="zx-foe-next">next</span>}
          <span className="zx-foe-at">→{'\u00a0'}{foe.at}</span>{foe.harm && <span className="zx-foe-harm">{foe.harm}</span>}</span>}
        <span className="zx-foe-stands"><ZxBar.View part={foe.bar} ready={foe.down ? undefined : foe.ready} said={stand.abreast > 1 || stand.room === 'low' ? foe.value : undefined} />
          <span className="zx-gauge-value">{foe.value || '\u00a0'}</span></span>
        {foe.marks.length > 0 && <span className="zx-foe-marks">{ZxField.marks(foe.marks)}</span>}</span>
    </li>;
  }
  // What a foe is drawn from, and how: a person by their calling's figure; a double by the cut-out of whose they are; anyone
  // else of a face by their portrait; a creature by its plate.
  private static drawn({ calling, figure, face, sprite = '' }: ZxFoe): { src: string; by?: ZxBy; cut?: ZxCut; at?: [number, number] } {
    if (calling) { return { src: FigureMark.src(calling.sheet), by: 'light', cut: ZxSprite.cell(calling) }; }
    if (figure) { return { src: figure, by: 'outline' }; }
    return face ? { src: sprite, by: 'portrait', at: face } : { src: sprite };
  }
  // What someone is under, in a line of words, a count never parted from the name it counts.
  static marks(marks: readonly string[]): string {
    return marks.map(m => m.replace(/ (\d+)$/, '\u00a0$1')).join(', ');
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
