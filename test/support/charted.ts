import type { Campaign } from '../../src/campaign/campaign';
import { Itineraries } from '../../src/presentation/itinerary';
import { ScreenModel } from '../../src/ui/screen-model';
import type { Screen } from '../../src/presentation/screen-types';
import type { EngineHost } from '../../web/engine/engine-host';
import type { Frame } from '../../src/creation/protocol';
import { ChartLaid, type ChartSent } from '../../src/frame/chart-laid';

// The screen as the map has it: charted, the map's journeys laid (Itineraries.charted), where an ordinary turn's lays
// only the aim's (routes on demand, OR-633). For a spec that reads the map's journeys, as the page's map does.
export class Charted {
  static screen(c: Campaign): Screen { return Itineraries.charted(c, ScreenModel.build(c)); }
  // A frame of the page's host with the map's chart laid on it, asked for there and then, as the page has it where the
  // map is opened (ChartHeld.had, OR-11326); the frame as it came where there is no chart for it.
  static async frame(host: EngineHost, frame: Frame): Promise<Frame> {
    const chart = await host.handle({ kind: 'chart' }) as ChartSent | null;
    return chart && ChartLaid.on(frame, chart) || frame;
  }
}
