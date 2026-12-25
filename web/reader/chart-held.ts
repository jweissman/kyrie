import type { Frame } from '../../src/creation/protocol';
import { ChartLaid, type ChartSent } from '../../src/frame/chart-laid';
import type { ReaderApp } from './reader-app';

// The map's chart the engine last sent (the chart message, EngineChart), held here, apart from the page's state, so
// that nothing is drawn again as it comes. It is laid on the frame as the map goes up (OR-11326), and asked for there
// and then where it has not come yet, so that the map is never drawn without it.
export class ChartHeld {
  private sent?: ChartSent;
  constructor(private readonly app: ReaderApp) {}
  take(sent?: ChartSent): void { this.sent = sent; }
  // The frame as the map is drawn from it; undefined where its chart has not come.
  laid(frame: Frame): Frame | undefined {
    return !ChartLaid.wanted(frame) ? frame : this.sent && ChartLaid.on(frame, this.sent);
  }
  // The same, waited for; or as it is where the engine has none for it (it could not be laid, or an act is under way
  // that the page will be told of).
  async had(frame: Frame): Promise<Frame> {
    const laid = this.laid(frame);
    if (laid) { return laid; }
    const sent = await this.app.engine.request<ChartSent | null>({ kind: 'chart' }).catch(() => null);
    if (sent) { this.take(sent); }
    return this.laid(frame) ?? frame;
  }
}
