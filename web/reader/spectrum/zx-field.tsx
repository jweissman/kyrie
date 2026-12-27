import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { PageFrame } from '../page-frame';
import { Scrolled } from '../stage/scrolled';
import { ZxGrids, type ZxGrid, type ZxRect } from './zx-grid';
import { ZxSprite } from './zx-sprite';
import { ZxStand, type ZxStanding } from './zx-stand';
import { ZxJuice } from './zx-juice';

// The fight broken apart into three regions on whole cells (the owner, 29 November: "the spectrum forces us to make
// some useful decisions about placement of information ... The combat window needs to be completely broken apart
// (enemies at top left, actions at top right, history at wide log along the bottom)"): the foes, each its figure lit
// out of the dark (ZxSprite) as large as its band allows (ZxStand), its name, its bar and numbers, its conditions and
// whom it goes for, the one the lit row is aimed at lit, the one acting marked; the actions, whose turn, its rows,
// the line that says the lit row and the keys (the frame's own, drawn in this region); and the log the whole width
// along the foot, the fight's telling in order, the newest last, scrolling within its height by whole lines. Where
// each region stands is the grid's (ZxGrids.field), never its words': lighting a row or telling a line moves no box.
// The painting shows only in the cells outside them.
export interface ZxFoe {
  // bar: how much of it is left, none of one the company cannot see (its cells then blank, nothing moved).
  id: string; name: string; value: string; bar?: number;
  // Its conditions as the engine names them (those that hurt and those that help), in a line under its name.
  marks: string[];
  // What it is, where it is known and its name has not said it (CombatantRow.line), and whom it goes for and what that
  // costs them where it lands (FightTold.meant; OR-11901), each a line of its own; next: its blow is the next to fall.
  line?: string; at?: string; harm?: string; next?: boolean;
  down?: boolean; acting?: boolean;
  // Its kind's painting (the engine's: CreaturePortraits, the foe's face), drawn as its sprite (ZxSprite; OR-3052);
  // face: a person's portrait, and where their face sits on it, which has no parchment to be told from.
  sprite?: string; face?: [number, number];
  // In active time, how near it is to acting, of eight parts.
  ready?: number;
  // Struck by the last exchange, as the engine says it (CombatScreen's struck): by how much, and the moment's key.
  struck?: { amount: number; key: string };
}
// One of the company: their name and what is left of them, and how many letters the two could ever take in this fight.
export interface ZxOurs { name: string; value: string; widest: number; down?: boolean; acting?: boolean }
export interface ZxFieldParts {
  foes: ZxFoe[]; log: { text: string; kind?: string }[]; company?: ZxOurs[];
}
export class ZxField {
  // aimed: the fighter the lit row is aimed at, as the engine's row says it; children: the actions' own.
  static View({ grid, field, head = [], aimed, children }: { grid: ZxGrid; field: ZxFieldParts; head?: readonly string[];
    aimed?: string; children: ReactNode }) {
    const at = ZxGrids.field(grid), ours = field.company ?? [], per = ZxField.apart(grid, head, ours), stand = ZxStand.of(field.foes.length, at.foes), foes = useRef<HTMLUListElement>(null);
    Scrolled.useCue(foes, field.foes.map(f => [f.id, f.at, f.harm, ...f.marks].join(' ')).join());
    const size = { '--abreast': String(stand.abreast), '--figure-w': String(stand.width),
      '--figure-h': String(stand.height), '--card-h': String(stand.card) } as CSSProperties;
    return <>
      <ZxField.Region name="foes" rect={at.foes} grid={grid}>
        <ul className={`zx-foes ${stand.under ? 'under' : 'beside'}${stand.brief ? ' brief' : ''}`} aria-label="Whom you face" ref={foes} style={size}>
          {field.foes.map(f => <ZxField.Foe key={f.id} foe={f} aimed={aimed === f.id} stand={stand} />)}</ul>
      </ZxField.Region>
      <ZxField.Region name="actions" rect={at.actions} grid={grid}>{children}</ZxField.Region>
      <ZxField.Region name="log" rect={at.log} grid={grid} over={per && Math.ceil(ours.length / per)}>
        {per > 0 && <ul className="zx-company" aria-label="Your company" data-region="status"
          style={{ gridTemplateColumns: `repeat(${per}, minmax(0, 1fr))` }}>
          {ours.map((o, i) => <li key={i} className={o.acting ? 'acting' : o.down ? 'down' : ''}>{o.name} {o.value}</li>)}</ul>}
        <ZxField.Log lines={field.log} /></ZxField.Region>
    </>;
  }
  // The company's numbers stand in the status line where it holds them all beside the page's head; else over the log
  // (OR-12541: on a phone they had been "DUNSTAN 5/5 NAI…", and the head "Roun…"), so many to a line. By how long they
  // could ever be in this fight, never by how they stand now, so that no line of the log moves as someone is hurt.
  static apart(grid: ZxGrid, head: readonly string[], ours: readonly ZxOurs[]): number {
    const line = grid.cols * 2, all = ours.reduce((n, o) => n + o.widest + 2, 0);
    const widest = ours.reduce((n, o) => Math.max(n, o.widest), 0);
    return !ours.length || head.join(' · ').length + 4 + all <= line ? 0
      : Math.max(1, Math.floor(line / (widest + 2)));
  }
  // A region: solid paper on whole cells, its place and size the grid's.
  private static Region({ name, rect, grid, over, children }: { name: string; rect: ZxRect; grid: ZxGrid;
    over?: number; children: ReactNode }) {
    const style = { left: `${rect.left * grid.cell}px`, top: `${rect.top * grid.cell}px`,
      width: `${rect.width * grid.cell}px`, height: `${rect.height * grid.cell}px`,
      '--zx-h': `${rect.height * grid.cell}px`, ...over ? { '--zx-over': String(over) } : {} } as CSSProperties;
    return <section className={`zx-region zx-${name}-region`} data-region={name} style={style}>
      <div className="zx-region-inner">{children}</div></section>;
  }
  // A foe: its figure; its name, bright while it acts; its bar and how near it is to acting, its numbers and conditions;
  // whom it goes for. Its words lit (ink and paper swapped, nothing moved) where the lit row is aimed at it.
  private static Foe({ foe, aimed, stand }: { foe: ZxFoe; aimed: boolean; stand: ZxStanding }) {
    const ref = useRef<HTMLLIElement>(null);
    useLayoutEffect(() => { if (aimed) { ref.current?.scrollIntoView?.({ block: 'nearest' }); } }, [aimed]);
    // Struck: its sprite in inverse a moment, and what it cost rising over the sprite (never over its words).
    const hit = ZxJuice.use(foe.struck?.key, ZxJuice.ms.struck);
    const rose = ZxJuice.steps(foe.struck && `${foe.struck.key}#n`, ZxField.rise, ZxJuice.ms.number);
    return <li ref={ref} className={`zx-foe${aimed ? ' lit' : ''}${foe.down ? ' down' : ''}${foe.acting ? ' acting' : ''}`}
      data-foe={foe.id} {...aimed ? { 'aria-current': true } : {}}>
      <span className="zx-foe-sprite" aria-hidden="true">
        {foe.sprite && <ZxSprite.View src={foe.sprite} inverse={hit} {...foe.down ? { down: true } : {}}
          size={[stand.width * ZxSprite.fine, stand.height * ZxSprite.fine]}
          {...foe.face ? { by: 'portrait' as const, at: foe.face } : {}} />}
        {rose >= 0 && foe.struck && <span className="zx-hit" data-step={rose}
          style={{ transform: `translateY(-${rose * 0.25}em)` }}>-{foe.struck.amount}</span>}</span>
      <span className="zx-foe-words"><span className="zx-gauge-name">{foe.name}</span>
        {foe.line && <span className="zx-foe-line">{foe.line}</span>}
        <span className="zx-foe-bar" aria-hidden="true">
          {foe.bar !== undefined && <i className="zx-left" style={{ width: ZxField.eighths(8 * foe.bar) }} />}
          {foe.ready !== undefined && !foe.down && <i className="zx-ready" style={{ width: ZxField.eighths(foe.ready) }} />}</span>
        <span className="zx-gauge-value">{foe.value}</span>
        {foe.marks.length > 0 && <span className="zx-foe-marks">{ZxField.marks(foe.marks)}</span>}
        {foe.next && <span className="zx-foe-next">next</span>}
        {foe.at && <span className="zx-foe-at">→{'\u00a0'}{foe.at}</span>}
        {foe.harm && <span className="zx-foe-harm">{foe.harm}</span>}</span>
    </li>;
  }
  // A bar's part in steps of an eighth, as the machine draws one by its characters.
  private static eighths(n: number): string { return `${Math.max(0, Math.min(8, Math.round(n))) * 12.5}%`; }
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
