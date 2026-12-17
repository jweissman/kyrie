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
    const from: BallFrom = app.state.phase === 'options' ? 'options' : 'game';
    // The flight record after the engine's report (OR-9661): how the last session ended, read after a reload, and the
    // record whole, copied with it. Opened though the engine does not answer (a few seconds given it): a page that
    // hung is what the record is for.
    const flight = FlightRecorder.told().split('\n'), head = `page ${Build.commit} · client ${
      app.state.options.render === 'painted' ? 'mono' : 'spec'}`;
    void Promise.race([app.engine.request<OracleReport>({ kind: 'about' }), PageBall.late()])
      .then(report => Oracle.text(report, OracleMark.page()).split('\n'))
      .catch((e: unknown) => [`the engine did not answer: ${e instanceof Error ? e.message : String(e)}`])
      .then(engine => { app.setState({ phase: 'ball', ball: { report: [head, ...engine, '', ...flight], from } }); });
  }
  private static late(): Promise<never> {
    return new Promise((_, fail) => setTimeout(() => { fail(new Error('no answer in 3 s')); }, 3000));
  }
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
