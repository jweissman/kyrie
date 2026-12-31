import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Choice } from '../../src/presentation/choice-list';
import { Act } from '../reader/stage/act';
import { ChoiceRow } from '../reader/stage/choice-row';
import { GlanceStage } from '../reader/stage/glance';
import { Elements } from './elements';
import type { LookbookRowSet } from './lookbook-app';
import { RowStates } from './specimen';
import { Specimens } from './specimens';

export type Density = 'today' | 'close' | 'line' | 'play';
interface Shown { id: string; title: string; says: string; row?: keyof LookbookRowSet['states']['rows']; state?: string }
interface Room { line: number; heights: Partial<Record<Density, { four: number; row: number }>> }

// The menu's row as it was, two closer ones and the one ruled for play, side by side (OR-14111, DR-682): the game's own row, drawn by the
// game's own menu from the engine's rows, set closer by the lookbook's sheet alone ([data-density], lookbook.css), no
// page of the game's naming a density; the last as place.css has it by a mouse. What is measured is the page's own, in
// the window it is open in: how high the four stand, and how many lines of a place's telling they take.
export class RowsSheet {
  static readonly densities: { id: Density; name: string; says: string }[] = [
    { id: 'today', name: 'Under a finger', says: 'And in a fight: 46 px high and 8 between; 48 px on a phone.' },
    { id: 'close', name: 'Closer', says: '38 px high and 2 between; 44 and 4 under a finger.' },
    { id: 'line', name: 'A line of the telling', says: 'As high as a line of what is told; 44 px under a finger.' },
    { id: 'play', name: 'By a mouse', says: 'At a place and in a talk: 32 px, touching, no ground at rest.' }];
  static readonly shown: Shown[] = [
    { id: 'neutral', title: 'At rest', says: 'Its mark a faint line.', row: 'neutral' },
    { id: 'keyed', title: 'The keyboard’s', says: 'The keys’ own row: by a mouse it has an outline too, a shape and no colour.',
      row: 'neutral', state: 'keyed' },
    { id: 'lit', title: 'Lit', says: 'Considered: a ground under this row alone.', row: 'neutral', state: 'considered' },
    { id: 'taken', title: 'Pressed', says: 'The engine answering: a deeper ground.', row: 'neutral', state: 'taken' },
    { id: 'shut', title: 'Shut', says: 'Its reason in words beside it.', row: 'shut' },
    { id: 'aside', title: 'With an aside', says: 'What it takes and risks.', row: 'aside' },
    { id: 'cost', title: 'With a cost', says: 'Its coin, among its words.', row: 'cost' },
    { id: 'figure', title: 'With a figure', says: 'A calling’s, in the making of a life.' }];
  static start(rows: LookbookRowSet) {
    const el = document.getElementById('rows');
    if (el) { createRoot(el).render(<RowsSheet.View rows={rows} />); }
  }
  // How many lines of the telling so much room is, to a tenth.
  static lines(px: number, line: number): number { return Math.round(px / line * 10) / 10; }
  static View({ rows }: { rows: LookbookRowSet }) {
    const at = useRef<HTMLDivElement>(null), [room, tell] = useState<Room>();
    useLayoutEffect(() => { void RowsSheet.measure(at.current!).then(tell); }, []);
    return <div ref={at}>
      <p className="lb-kicker"><a href="lookbook/index.html">The lookbook</a> · the menu&apos;s row</p>
      <h1>The menu&apos;s row, and three closer</h1>
      <p className="lb-lead">The game&apos;s own row, from the engine&apos;s own rows, at four distances.
        The first and the last are in play; the last is the third, once it was looked at hard over the paintings.</p>
      <div className="lb-dense" data-part="four">{RowsSheet.densities.map(d => <section key={d.id} data-density={d.id}>
        <h2>{d.name}</h2><p>{d.says}</p>
        <RowsSheet.Taken id={d.id} room={room} />
        {Elements.four(rows.frames.followed)}</section>)}</div>
      {RowsSheet.shown.map(s => <section key={s.id} data-state={s.id}>
        <h3>{s.title}</h3><p>{s.says}</p>
        <div className="lb-dense">{RowsSheet.densities.map(d => <div key={d.id} data-density={d.id}>
          <small>{d.name}</small>
          <RowsSheet.One rows={rows} shown={s} /></div>)}</div></section>)}
    </div>;
  }
  // What the four take, said in the page's own words once it is measured.
  static Taken({ id, room }: { id: Density; room?: Room }) {
    const own = room?.heights[id];
    if (!room || !own) { return <p role="status">Measuring.</p>; }
    return <p className="lb-taken"><b>{RowsSheet.lines(own.four, room.line)} lines</b> of the telling for four rows:
      {' '}{Math.round(own.four)} px, {Math.round(own.row)} px a row.</p>;
  }
  // One row in one state, by the menu that draws it in play; the figure's by the row the making of a life draws.
  static One({ rows, shown }: { rows: LookbookRowSet; shown: Shown }) {
    const at = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => { RowsSheet.set(at.current!, shown.state); }, [shown.state]);
    return <div ref={at}><Elements.Mono>{shown.row ? <RowsSheet.Row rows={rows} row={rows.states.rows[shown.row]} />
      : <RowsSheet.Figured rows={rows} />}</Elements.Mono></div>;
  }
  // The state set as the game's handlers set it; the keys' row by the class the page's cursor gives it.
  private static set(at: HTMLElement, state?: string) {
    if (state === 'keyed') { at.querySelector('.choice-row')!.classList.add('sel'); } else if (state) { RowStates.set(at, state); }
  }
  static Row({ rows, row }: { rows: LookbookRowSet; row: Choice }) {
    const frame = rows.frames.followed, place = { ...frame.question!.place!, depths: rows.states.depths, marks: {} };
    const app = Elements.app({ ...frame, question: { ...frame.question!, place } });
    return <ol className="led"><GlanceStage.Asked app={app} draw={Act.draw(app)} row={row} n={1} /></ol>;
  }
  static Figured({ rows }: { rows: LookbookRowSet }) {
    const card = Elements.calling(rows).find(c => c.figure)!;
    return <ol className="led"><li><ChoiceRow.Button data={{ option: card.id }} label={card.name} figure={card.figure} /></li></ol>;
  }
  // The four's height, from the first row's head to the last row's foot, and a line of the telling as the resting
  // scene sets it in a window of this size.
  static async measure(at: HTMLElement): Promise<Room> {
    await document.fonts.ready;
    const line = await RowsSheet.line();
    const heights = Object.fromEntries(RowsSheet.densities.map(({ id }) => {
      const four = [...at.querySelectorAll(`[data-part="four"] [data-density="${id}"] .choice-row`)].slice(0, 4)
        .map(r => r.getBoundingClientRect());
      return [id, { four: four.at(-1)!.bottom - four[0]!.top, row: four[0]!.height }];
    }));
    document.documentElement.dataset.measured = 'true';
    return { line, heights };
  }
  // Read from the resting scene drawn by the game's own page, out of sight.
  private static line(): Promise<number> {
    const frame = document.createElement('iframe');
    Object.assign(frame.style, { position: 'fixed', left: '-20000px', top: '0', width: `${window.innerWidth}px`,
      height: `${window.innerHeight}px`, border: '0', visibility: 'hidden' });
    frame.src = Specimens.href(Specimens.find('scene')!, 'mono');
    document.body.append(frame);
    return new Promise(done => {
      const look = () => {
        const doc = frame.contentDocument, shell = doc?.querySelector('.shell');
        if (doc?.documentElement.dataset.drawn !== 'true' || !shell) { window.setTimeout(look, 100); return; }
        // The lookbook's place tells nothing of itself: a line set where the telling stands, read, and gone with the page.
        const told = Object.assign(doc.createElement('div'), { className: 'setting', innerHTML: '<p class="lead"></p><p></p>' });
        shell.append(told);
        const line = parseFloat(frame.contentWindow!.getComputedStyle(told.lastElementChild!).lineHeight);
        frame.remove();
        done(line);
      };
      look();
    });
  }
}
