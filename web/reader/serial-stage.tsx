import type { CSSProperties } from 'react';
import type { ReaderApp } from './reader-app';
import type { Figure, Moment, Side } from '../../src/presentation/serial';
import { Typography } from '../../src/presentation/typography';
import { ChoiceRow } from './stage/choice-row';
import { PageFrame } from './page-frame';
import { PageActs } from './page-acts';
import { PressGuard } from './press-guard';
import { SerialSet } from './serial-set';
import { TitlePage } from './title-page';

// The serial as the painted page stages it (DR-393): the place full frame behind (Shell.plate), whoever speaks standing
// in it as on the talk page, whoever they speak with across from them in less light, and the words at the foot. What
// each moment is, is the engine's (SerialStage); its marks and its rows are the engine's page (SerialPage).
export class SerialStageView {
  static View({ app }: { app: ReaderApp }) {
    SerialSet.use(app);
    const page = SerialSet.page(app), now: Partial<Moment> = SerialSet.moment(app) ?? { card: '' };
    return <PageFrame.View kind="serial" className={`serial${now.side ? ' speaking' : ''}`}
      attrs={{ 'data-at': String(app.state.serial?.at ?? 0), 'aria-label': page.ask }}
      background={<>{now.left && <SerialStageView.Figure side="left" figure={now.left} />}
        {now.right && <SerialStageView.Figure side="right" figure={now.right} />}<div className="serial-shade" /></>}
      header={now.where && now.card === undefined && <p className="serial-where">{Typography.curl(now.where)}</p>}
      narrative={now.card !== undefined ? <div className="serial-card" key={now.card}><p>{page.line}</p>
        {now.card && <h1>{Typography.curl(now.card)}</h1>}</div>
        : now.words && <SerialStageView.Words words={now.words} side={now.side} />}
      menu={page.rows.length > 0 && <nav className="title-menu serial-menu" aria-label={page.ask}><ul>{page.rows.map(row =>
        <li key={row.id}><ChoiceRow.Button className="way-in" data={{ action: row.id }} label={row.label} plain="neutral"
          own={{ 'data-nav': true, ...PressGuard.once(PageActs.take(app, row)) }} /></li>)}</ul></nav>}
      rail={page.rail && <nav className="title-rail" aria-label={page.ask}>
        {page.rail.map(row => TitlePage.mark(app, row, () => ({ 'data-nav': true })))}</nav>} />;
  }
  private static Figure({ side, figure }: { side: Side; figure: Figure }) {
    const [x, y] = figure.whole ?? [50, 0];
    return <div key={figure.who} className={`serial-figure ${side}${figure.whole ? ' whole' : ''}${figure.silent ? ' silent' : ''}`}
      style={{ '--x': `${x}%`, '--y': `${y}%` } as CSSProperties}><img src={figure.src} alt="" decoding="async" /></div>;
  }
  private static Words({ words, side }: { words: NonNullable<Moment['words']>; side?: Side }) {
    // Its kind under a name of the stage's own: called "aside", a stage direction was drawn as the side panel is, the
    // whole height of the screen (the owner, 24 December: "skinny but tall … during certain (but not all) narration").
    return <div className={`serial-words heard-${words.kind}${side ? ` by-${side}` : ''}`} aria-live="polite">
      {words.who && <p className="who">{Typography.curl(words.who.toLowerCase())}</p>}
      <p className="said">{Typography.curl(words.text)}</p></div>;
  }
}
