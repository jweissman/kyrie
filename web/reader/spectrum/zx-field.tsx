import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { PageFrame } from '../page-frame';
import { Scrolled } from '../stage/scrolled';
import { ZxGrids, type ZxGrid, type ZxRect } from './zx-grid';
import { ZxSprite } from './zx-sprite';
import { ZxJuice } from './zx-juice';

// The fight broken apart into three regions on whole cells (the owner, 29 November: "the spectrum forces us to make
// some useful decisions about placement of information ... The combat window needs to be completely broken apart
// (enemies at top left, actions at top right, history at wide log along the bottom)"): the foes, each a name and its
// numbers over its bar and its conditions, the one the lit row is aimed at lit, the one acting marked, and under them
// what they mean to do; the actions, whose turn, its rows, the line that says the lit row and the keys (the frame's
// own, drawn in this region); and the log the whole width along the foot, the fight's telling in order, the newest
// last, then how the fight stands, scrolling within its height by whole lines. Where each region stands is the grid's (ZxGrids.field), never its words': lighting a
// row or telling a line moves no box. The painting shows only in the cells outside them.
export interface ZxFoe {
  // bar: how much of it is left, none of one the company cannot see (its cells then blank, nothing moved).
  id: string; name: string; value: string; bar?: number;
  // Its conditions as the engine names them (those that hurt and those that help), in a line under its name.
  marks: string[];
  // What it is, where it is known and its name has not said it, and whom it goes for and what that costs them where it
  // lands, in a line of its own under its state (CombatantRow.line, FightTold.meant; OR-11901).
  means?: string;
  down?: boolean; acting?: boolean;
  // Its kind's painting (the engine's: CreaturePortraits, the foe's face), drawn as its sprite (ZxSprite; OR-3052).
  sprite?: string;
  // Struck by the last exchange, as the engine says it (CombatScreen's struck): by how much, and the moment's key.
  struck?: { amount: number; key: string };
}
export interface ZxFieldParts {
  foes: ZxFoe[]; log: { text: string; kind?: string }[];
  // What the other side means to do, said under the foes.
  coming?: { text: string; kind?: string }[];
}
export class ZxField {
  // aimed: the fighter the lit row is aimed at, as the engine's row says it; children: the actions' own.
  static View({ grid, field, aimed, children }: { grid: ZxGrid; field: ZxFieldParts; aimed?: string;
    children: ReactNode }) {
    const at = ZxGrids.field(grid), coming = field.coming ?? [], many = ZxField.many(field.foes.length, at.foes);
    const foes = useRef<HTMLUListElement>(null);
    Scrolled.useCue(foes, field.foes.map(f => `${f.id} ${f.means ?? ''}`).join());
    return <>
      <ZxField.Region name="foes" rect={at.foes} grid={grid}>
        <ul className={`zx-foes${many ? ' many' : ''}`} aria-label="Whom you face" ref={foes}>{field.foes.map(f =>
          <ZxField.Foe key={f.id} foe={f} aimed={aimed === f.id} many={many} />)}</ul>
        {/* What is coming gives way before the foes do: it scrolls within its own room (OR-4284: at 1366 by 650 three
            banshees' intents had squeezed the foes' list out of sight). */}
        {coming.length > 0 && <ZxField.Coming lines={coming} />}
      </ZxField.Region>
      <ZxField.Region name="actions" rect={at.actions} grid={grid}>{children}</ZxField.Region>
      <ZxField.Region name="log" rect={at.log} grid={grid}><ZxField.Log lines={field.log} /></ZxField.Region>
    </>;
  }
  // Its lines whole, a sign at its foot where more of it is told than its room shows (Scrolled.useCue).
  private static Coming({ lines }: { lines: NonNullable<ZxFieldParts['coming']> }) {
    const ref = useRef<HTMLDivElement>(null);
    Scrolled.useCue(ref, lines.map(l => l.text).join('\n'));
    return <div className="zx-coming" ref={ref}>
      {lines.map((l, i) => <p key={i} className="zx-line zx-k-coming">{l.text}</p>)}</div>;
  }
  // A region: solid paper on whole cells, its place and size the grid's.
  private static Region({ name, rect, grid, children }: { name: string; rect: ZxRect; grid: ZxGrid;
    children: ReactNode }) {
    const style = { left: `${rect.left * grid.cell}px`, top: `${rect.top * grid.cell}px`,
      width: `${rect.width * grid.cell}px`, height: `${rect.height * grid.cell}px`,
      '--zx-h': `${rect.height * grid.cell}px` } as CSSProperties;
    return <section className={`zx-region zx-${name}-region`} data-region={name} style={style}>
      <div className="zx-region-inner">{children}</div></section>;
  }
  // A foe: the cell that says it acts, its name and numbers; under them its bar and its conditions. Lit (ink and paper
  // swapped, nothing moved) where the lit row is aimed at it.
  private static Foe({ foe, aimed, many }: { foe: ZxFoe; aimed: boolean; many: boolean }) {
    const ref = useRef<HTMLLIElement>(null);
    useLayoutEffect(() => { if (aimed) { ref.current?.scrollIntoView?.({ block: 'nearest' }); } }, [aimed]);
    // Struck: its sprite in inverse a moment, and what it cost rising over the sprite (never over its words).
    const hit = ZxJuice.use(foe.struck?.key, ZxJuice.ms.struck);
    const rose = ZxJuice.steps(foe.struck && `${foe.struck.key}#n`, ZxField.rise, ZxJuice.ms.number);
    return <li ref={ref} className={`zx-foe${aimed ? ' lit' : ''}${foe.down ? ' down' : ''}${foe.acting ? ' acting' : ''}${
      foe.sprite ? ' sprited' : ''}`} data-foe={foe.id} {...aimed ? { 'aria-current': true } : {}}>
      {foe.sprite && <span className="zx-foe-sprite" aria-hidden="true">
        <ZxSprite.View src={foe.sprite} inverse={aimed !== hit} {...foe.down ? { down: true } : {}}
          {...many ? { size: ZxField.small } : {}} />
        {rose >= 0 && foe.struck && <span className="zx-hit" data-step={rose}
          style={{ transform: `translateY(-${rose * 0.25}em)` }}>-{foe.struck.amount}</span>}</span>}
      <span className="zx-foe-turn" aria-hidden="true">{foe.acting ? '>' : ''}</span>
      <span className="zx-gauge-name">{foe.name}</span><span className="zx-gauge-value">{foe.value}</span>
      <span />
      <span className="zx-foe-state"><span className="zx-gauge-bar" aria-hidden="true">{ZxField.bar(foe.bar)}</span>
        {foe.marks.length > 0 && <span className="zx-foe-marks">{ZxField.marks(foe.marks)}</span>}</span>
      {foe.means && <span className="zx-foe-means">{foe.means}</span>}
    </li>;
  }
  // How many foes are drawn at their whole size; where there are more each is drawn smaller, in the same proportions
  // (three cells by three and a half: spectrum.css), so that what they mean to do has room under them (OR-11631).
  // Three too, where the region is narrow and has not five cells of height for each of them (1024 by 768: OR-12272).
  static readonly whole = 3;
  static many(foes: number, room: ZxRect): boolean {
    return foes > ZxField.whole || (room.width <= ZxGrids.foes && room.height < foes * 5);
  }
  static readonly small: [number, number] = [24, 28];
  // What someone is under, in a line of words, a count never parted from the name it counts.
  static marks(marks: readonly string[]): string {
    return marks.map(m => m.replace(/ (\d+)$/, '\u00a0$1')).join(', ');
  }
  // The steps the number a blow cost rises by, a quarter of a line each, its ink stepping down after the third.
  static readonly rise = 6;
  // A bar of eight cells (or as many as given), whole blocks and the rest dotted.
  static bar(part: number | undefined, cells = 8): string {
    if (part === undefined) { return '\u00a0'.repeat(cells); }
    const n = Math.max(0, Math.min(cells, Math.round(part * cells)));
    return `${'█'.repeat(n)}${'░'.repeat(cells - n)}`;
  }
  // The telling, in order, the newest last and in view: scrolled to its foot as the page comes and as a line is told.
  private static Log({ lines }: { lines: ZxFieldParts['log'] }) {
    const ref = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => { const el = ref.current; if (el) { el.scrollTop = el.scrollHeight; } }, [lines.length]);
    return <div className="zx-log" ref={ref} {...PageFrame.slot('narrative')} aria-live="polite">
      {lines.map((l, i) => <p key={i} className={`zx-line${l.kind ? ` zx-k-${l.kind}` : ''}`}>{l.text}</p>)}</div>;
  }
}
