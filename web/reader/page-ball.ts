import type { ReaderApp } from './reader-app';
import { Build } from './build';
import { OracleMark } from './oracle-mark';
import { FlightRecorder } from './flight-recorder';
import type { BallFrom } from '../../src/creation/opening-pages';
import { Oracle, type OracleReport } from '../../src/presentation/oracle';

// The crystal ball in a browser (OR-1151, the oracle; OpeningPages.ball): the engine's report ({ kind: 'about' }) with
// the page's own facts after it, copied as one block of text, and the game's record saved as a file the replay tools
// read ({ kind: 'record' }). Nothing leaves the browser.
export class PageBall {
  // The page it was opened from is kept as it opens (OpeningPages.ball's Back, OR-7620), before the report comes.
  static open(app: ReaderApp) {
    const from: BallFrom = app.state.phase === 'options' ? 'options' : 'aside', over = app.state.phase;
    // The flight record with the engine's report (OR-9661): how the last session ended first, read after a reload, and
    // the record whole after the report, all of it copied. Opened at once, the engine's part filled in when it answers:
    // a page whose engine never answers is what the record is for.
    const head = `page ${Build.commit} · client ${app.state.options.render === 'painted' ? 'mono' : 'spec'}`;
    app.setState({ phase: 'ball', ball: { report: PageBall.drawn(head, [PageBall.asking]), from, over } });
    void app.engine.request<OracleReport>({ kind: 'about' }).then(report => {
      if (app.state.phase !== 'ball') { return; }
      app.setState({ ball: { ...app.state.ball, report: PageBall.drawn(head, Oracle.text(report, OracleMark.page()).split('\n')),
        from } });
    }).catch((e: unknown) => {
      if (app.state.phase === 'ball') {
        app.setState({ ball: { ...app.state.ball, report: PageBall.drawn(head, [`the engine did not answer: ${String(e)}`]), from } });
      }
    });
  }
  private static drawn(head: string, engine: string[]): string[] {
    return [head, ...FlightRecorder.summary(), '', ...engine, ...FlightRecorder.whole()];
  }
  static readonly asking = 'asking the engine for its report…';
  static copy(app: ReaderApp) {
    const report = app.state.ball?.report ?? [];
    void OracleMark.copy(report.join('\n')).then(done => { if (done) { app.setState({ ball: { ...app.state.ball, report, done: 'copy' } }); } });
  }
  static record(app: ReaderApp) {
    const report = app.state.ball?.report ?? [];
    void app.engine.request<string | null>({ kind: 'record' }).then(text => {
      if (!text) { return; }
      const a = document.createElement('a'), seed = /seed (\S+)/.exec(report.join(' '))?.[1] ?? 'game';
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      a.download = `kyrie-${seed.replace(/[^\w-]/g, '')}.transcript.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      app.setState({ ball: { ...app.state.ball, report, done: 'record' } });
    }).catch(() => undefined);
  }
}
