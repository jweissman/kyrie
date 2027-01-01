import { useEffect, useState, type CSSProperties } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ZxGrids } from '../../reader/spectrum/zx-grid';
import type { Asked, Ended, Row, Stands } from '../../../src/dive/dive-told';

// What there is to say just now: the room, the four, what was done of late, and what is asked, or how it ended.
export interface Saying { title: string; stands: readonly Stands[]; lines: readonly string[]; asked?: Asked;
  ended?: Ended; none?: boolean }
interface Does { takes(id: string): void; again(): void; leaves(): void }
interface Act extends Partial<Row> { id: string; label: string; go: () => void }

// The words of the dive, in the Spectrum's dress and by its own sheet (spectrum.css), in one box that stands where its
// words always do (ZxGrids.place); the arena goes on behind it. Its rows are drawn here: the reader's own (ZxRows)
// bring the whole of the engine with them, four megabytes of it, and the page of an arena has none of that.
export class DiveWords {
  readonly box = Object.assign(document.createElement('div'), { className: 'dive-words' });
  private readonly root: Root;
  private was = '';
  constructor(private readonly does: Does) { this.root = createRoot(this.box); }
  says(how: Saying): void {
    const now = JSON.stringify(how);
    if (now === this.was) { return; }
    this.was = now;
    this.root.render(<DiveWords.Page how={how} does={this.does} />);
  }
  private static bar(part: number): string {
    const n = Math.round(part * 8);
    return `${'█'.repeat(n)}${'░'.repeat(8 - n)}`;
  }
  private static rows({ asked, ended }: Saying, does: Does): Act[] {
    const told = (ended ?? asked)?.rows.map(({ id, label, aside }) => ({ id, label, aside, go: () => { does.takes(id); } }));
    if (ended) {
      return [...told!, { id: 'again', label: 'Go down again', go: does.again },
        { id: 'back', label: 'Back to the arenas', go: does.leaves }];
    }
    return told ?? [];
  }
  private static readonly Page = ({ how, does }: { how: Saying; does: Does }) => {
    const grid = ZxGrids.use(), rows = DiveWords.rows(how, does), [lit, light] = useState(0);
    const asks = how.asked?.title ?? how.ended?.title ?? '';
    useEffect(() => { light(0); }, [asks]);
    useEffect(() => {
      const key = (e: KeyboardEvent) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], n = Number(e.key);
        if (!rows.length || e.repeat) { return; }
        if (step) { e.preventDefault(); light(l => (l + step + rows.length) % rows.length); }
        if (n && rows[n - 1]) { rows[n - 1]!.go(); }
        if (e.key === 'Enter') { e.preventDefault(); rows[lit]?.go(); }
      };
      window.addEventListener('keydown', key);
      return () => { window.removeEventListener('keydown', key); };
    });
    const place = ZxGrids.place(grid, true, grid.rows), { cell } = grid;
    const at: CSSProperties = { left: place.left * cell, width: place.width * cell,
      [grid.phone ? 'bottom' : 'top']: cell };
    return <div className="zx-app"><div className={`zx${grid.phone ? ' phone' : ''}`} style={{
      width: grid.cols * cell, height: grid.rows * cell, '--zx-font': `${grid.k * 8}px`, '--zx-cell': `${cell}px`,
      '--zx-sx': `${grid.sx ?? 0}px` } as CSSProperties}>
      <section className="zx-box" style={at}><div className="zx-inner">
        <h1 className="zx-title">{asks || how.title}</h1>
        <DiveWords.Said how={how} />
        {!how.ended && <div className="zx-gauges">{how.stands.filter(s => s.ours).map(s => <p key={s.id}
          className={`zx-gauge${s.hp ? '' : ' zx-g-down'}`}>
          <span className="zx-gauge-name">{s.name}{s.bears.length ? `, ${s.bears.join(' and ')}` : ''}</span>
          <span className="zx-gauge-bar" aria-hidden="true">{DiveWords.bar(s.hp / s.most)}</span>
          <span className="zx-gauge-value">{s.hp ? `${s.hp}/${s.most}` : 'down'}</span></p>)}</div>}
        {rows.length > 0 && <ul className="zx-rows">{rows.map((row, i) => <li key={row.id}>
          <button type="button" className={`zx-row${lit === i ? ' lit' : ''}`} onClick={row.go} onMouseMove={() => { light(i); }}
            onFocus={() => { light(i); }}><i className="row-mark zx-bar" aria-hidden="true" />
            <span className="zx-words">{row.label}{row.aside && <span className="zx-aside">{row.aside}</span>}</span>
          </button></li>)}</ul>}
      </div></section></div></div>;
  };
  // The last of what was done while it goes on; or what is asked, whole.
  private static readonly Said = ({ how: { asked, ended, lines, none } }: { how: Saying }) => {
    if (ended?.twice) { return <DiveWords.Twice twice={ended.twice} />; }
    const says = none ? ['The rules are not to be had here.'] : ended?.says ?? asked?.says ?? lines.slice(-4);
    return <div className="zx-text dive-lines" data-asked={!!(asked ?? ended) || undefined}>
      {says.map((line, i) => <p key={`${i}:${line}`} className="zx-line">{line}</p>)}</div>;
  };
  // Two dives told together: each room's two lines, one under the other.
  private static readonly Twice = ({ twice: { was, now, rooms, ends } }: { twice: NonNullable<Ended['twice']> }) => (
    <div className="zx-text dive-lines dive-twice" data-asked>{rooms.map(({ name, ...told }) => <section key={name}>
      <h2 className="zx-line">{name}</h2>
      {told.was === told.now ? <p className="zx-line">{told.was}</p>
        : ([[was, told.was], [now, told.now]] as const).map(([who, line]) => <p key={who} className="zx-line">
          <b>{who}</b> {line}</p>)}</section>)}
    {ends.map(line => <p key={line} className="zx-line">{line}</p>)}</div>);
}
