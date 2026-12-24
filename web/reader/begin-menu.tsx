import { useEffect, useState } from 'react';
import type { ReaderApp } from './reader-app';
import { ChoiceRow } from './stage/choice-row';
import { HeldPress } from './held-press';
import type { Press } from '../../src/presentation/press';
import { Typography } from '../../src/presentation/typography';
import { OpeningPages, type EnginePage, type PageRow } from '../../src/creation/opening-pages';
import { PageActs } from './page-acts';
import { SaidLine } from './said-line';

// A question the title's own dark asks where its rows stood (OR-120, OR-1072, OR-1072): New Game (OpeningPages.begin:
// Create a character, A new life at once, where a country is kept the World it begins in, and Back), or the game put
// away by Quit (OpeningPages.closed: what is kept said under it, and Back to the title). The engine's page, its
// question and its rows, drawn as the title's are (ChoiceRow: a mark at the left and the words, one line each, what it
// is now beside a row that has one), taken at a press (OR-169), unless the engine says it is held (PageRow.press,
// OR-1975: a new life at once, over a game kept here, which it replaces): then a press reads it, its sentence said under
// the rows, and a hold takes it. That sentence's room is the longest of them all (SaidLine: OR-6600), so that no row moves as the hand goes over them. Reached by the keys at once, the first lit. What the row the hand or the keys are on means is said under them in a sentence, never as a second line of the
// row (the owner, 15 November: no row with a subheader); a page with a line of its own says that instead. Escape goes
// back to the title.
export class BeginMenu {
  // The page asked now: New Game's, or the closing page's.
  static page(app: ReaderApp): EnginePage {
    const phase = app.state.phase;
    const playing = !!app.state.frame;
    return phase === 'closed' ? OpeningPages.closed(!!app.opening.kept())
      : phase === 'ball' ? OpeningPages.ball(app.state.ball?.report ?? [], playing, app.state.ball?.done, app.state.ball?.from)
        : OpeningPages.begin(app.opening.where());
  }
  // Each row as the engine asks it, and what pressing it does, its act sent (PageActs): the page draws these and
  // nothing else, and a spec presses one by its id as the row would (test/begin-flow).
  static rows(app: ReaderApp): { id: string; label: string; say: string; aside?: string; said?: string; every: boolean;
    go: () => void; press?: Press }[] {
    return BeginMenu.drawn(app, BeginMenu.page(app).rows);
  }
  // Rows of the engine's as they are drawn here: these pages', and the aside's foot (AsideView.Foot).
  static drawn(app: ReaderApp, rows: readonly PageRow[]): ReturnType<typeof BeginMenu.rows> {
    return rows.map(row => ({ id: row.id, label: row.label, say: row.say ?? '',
      ...row.aside ? { aside: row.aside } : {}, ...row.said ? { said: row.said } : {}, every: !!row.every,
      go: PageActs.take(app, row), ...row.press ? { press: row.press } : {} }));
  }
  static View({ app }: { app: ReaderApp }) {
    const step = BeginMenu.page(app), rows = BeginMenu.rows(app), [lit, consider] = useState(step.chosen);
    useEffect(() => {
      if (!document.activeElement || document.activeElement === document.body) {
        document.querySelector<HTMLElement>(`[data-action="${step.chosen}"]`)?.focus({ preventScroll: true });
      }
    }, [step.chosen]);
    const line = step.line ?? rows.find(r => r.id === lit)?.say ?? '';
    const cls = `title-menu begin-menu${step.id === 'closed' ? ' closed-menu' : step.id === 'ball' ? ' ball-menu' : ''}`;
    return <nav className={cls} aria-label={Typography.plain(step.ask)}>
      <p className="begin-ask">{Typography.curl(step.ask)}</p>
      {step.report && <div className="ball-report" data-id="ball-report">
        {step.report.map((l, i) => <p key={i}>{l}</p>)}</div>}
      <ul>{rows.map(row => <li key={row.id}><BeginMenu.Row row={row} lit={lit === row.id} consider={consider} /></li>)}</ul>
      <SaidLine.View className="begin-line" said={line} all={step.line ? [step.line] : rows.map(r => r.say)}
        render={Typography.curl} />
    </nav>;
  }
  static Row({ row, lit, consider }: { row: ReturnType<typeof BeginMenu.rows>[number]; lit: boolean;
    consider: (id: string) => void }) {
    const pressed = HeldPress.use(row.press, { read: () => consider(row.id), take: row.go });
    return <ChoiceRow.Button className="way-in" data={{ action: row.id }}
      label={row.label} plain={row.every ? 'every' : 'neutral'} {...row.aside ? { aside: row.aside } : {}}
      own={{ ...pressed, 'data-nav': true, 'data-way': row.id,
        ...row.said ? { 'aria-label': row.said } : {},
        'data-considered': lit || undefined, 'aria-current': lit || undefined,
        onMouseEnter: consider.bind(null, row.id), onFocus: consider.bind(null, row.id) }} />;
  }
}
