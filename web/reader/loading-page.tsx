import { useEffect, type CSSProperties } from 'react';
import type { ReaderApp } from './reader-app';
import { Toast } from './toast';
import { Backdrop } from './embers';
import { ReaderOpening } from './reader-opening';
import { PageFrame } from './page-frame';
import { Typography } from '../../src/presentation/typography';
import { OpeningPages, type EnginePage } from '../../src/creation/opening-pages';
import { PrologueStage } from './stage/prologue-stage';
import { WhoYouAre } from '../../src/presentation/who-you-are';

// While the engine draws the country or finds where you left off: what it is doing, said once. Setting out from the
// choice of a life, only that, over the country chosen in: the country's question ("Who comes to Acornweald?") had
// been asked again of one who had just answered it, over the engine's own steps (the opening's critique).
export class LoadingPage {
  static View({ app }: { app: ReaderApp }) {
    const s = app.state, heading = s.setting?.pitch.heading ?? app.savedGame?.title;
    // Drawing a country after the title, and setting out from the choice of a life, under what stood behind the page
    // before (the title's embers, or the sky they are let go into): one passage from the title into play, not a black
    // page between, nor a blurred photograph while the world is drawn (TO-03, IG-05; the owner, 15 November: just
    // embers, no background).
    // Setting out on a life whose opening its origin tells (OR-23): while the world is made, that opening's first page,
    // the chapter and why the company came, over its painting; not a checklist, nor a dark frame. When the world is
    // ready the opening's own first page is this one, the same words on the same painting, and goes on from it.
    // And it says it waits (OR-2104: the page had stood with no row and nothing said): the opening's way on stands under
    // its first page, waiting, the engine's words beside it (OpeningPages.waiting); setting out, they are said too.
    const opening = LoadingPage.opening(app), page = OpeningPages.waiting(s.stage || undefined);
    if (opening) {
      return <PageFrame.View kind="opening" body="prologue-body" className="prologue-page page-beat loading"
        attrs={{ 'data-mode': 'loading', 'data-beat': '0', 'aria-busy': 'true', 'aria-label': 'The opening' }}
        header={<p className="kicker chapter kind-opening" data-id="chapter">{Typography.curl(opening.title)}</p>}
        narrative={<p className="beat" data-id="beat" aria-live="polite">{Typography.curl(opening.beats[0]!)}</p>}
        menu={<LoadingPage.Waiting page={page} />} />;
    }
    return (
      <div className={`opening loading sky-page${s.leaving ? ' leaving' : ''}`} data-mode="loading" aria-busy="true">
        <Backdrop.View kind={Backdrop.standing()} />
        <main>
          {!s.leaving && heading && <h1>{heading}</h1>}
          <p className="stage" role="status" aria-live="polite">{s.leaving ? 'Setting out' : s.stage || 'Opening'}…</p>
          {s.leaving && <LoadingPage.Steps stage={s.stage} step={s.step} />}
          {s.leaving && <p className="waits">{page.waits}</p>}
        </main>
        <Toast.View app={app} />
      </div>
    );
  }
  // The page's one row, waiting (it cannot yet be pressed), and what the engine says of the wait.
  static Waiting({ page }: { page: EnginePage }) {
    const row = page.rows[0]!;
    // Its row already seen, the opening's first page takes it up as it stands, with no fade in again (PrologueStage).
    useEffect(() => { PrologueStage.waited = true; }, []);
    return <><PrologueStage.Continue action={row.id} label={row.label} waiting then={LoadingPage.nothing} />
      <p className="waits" data-id="waits" role="status">{page.waits}</p></>;
  }
  private static nothing(): void { /* a row waiting does nothing */ }
  // The opening shown while setting out: the life's origin's, as the country gives it (Setting.origins), where the
  // page tells openings apart (ReaderOpening.apart) and the painting is up (ReaderOpening.rising).
  // A stock opening's own first lines (dark: OR-8078) are told over the dark, no painting up: its first page, as the
  // opening's own pages then tell them all, read until gone on from (Prologue.darkly, OR-10160).
  static opening(app: ReaderApp): { title: string; beats: string[]; dark?: true } | undefined {
    const s = app.state;
    if (s.phase !== 'loading' || !s.leaving || !app.opening.apart()) { return undefined; }
    const opening = ReaderOpening.told(s.setting, app.opening.origin(), s.party[0]?.perk);
    return opening?.beats.length && (opening.dark || s.approach)
      ? { ...opening, beats: WhoYouAre.beats(opening.beats, app.opening.unmet) } : undefined;
  }
  // What the engine is doing while the company sets out, step by step as it reports each beginning (M19-49): no
  // share of the whole is guessed at.
  static readonly steps = ['Drawing the world', 'Placing its people', 'Telling where you are'];
  // The step under way is lit, those done are ticked as the engine reports each, and nothing blinks (OR-13518); where
  // the engine says how far through it is (so many parts of the world of so many), a thin line fills: a twenty-second
  // wait on an iPad had looked like a page that had stopped (the owner, 11 November).
  static Steps({ stage, step }: { stage: string; step?: [number, number] }) {
    const at = LoadingPage.steps.indexOf(stage);
    if (at < 0) { return null; }
    return <ol className="steps" aria-hidden="true">{LoadingPage.steps.map((name, i) =>
      <li key={name} className={i < at ? 'done' : i === at ? 'now' : ''}>{name}
        {i === at && step && <span className="step-of" style={{ '--of': `${Math.round(100 * step[0] / step[1])}%` } as
          CSSProperties}><i /></span>}</li>)}</ol>;
  }
}
