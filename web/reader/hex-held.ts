import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { Message } from '../../src/creation/protocol';
import type { HexDrawn, RegionChart } from '../../src/presentation/screen-types';
import type { ReaderApp } from './reader-app';

// What the aside draws of the hex: the hex, none on no drawn land, and the land it is framed on.
export interface HexLaid { hex?: HexDrawn; region?: RegionChart }
type Sent = Extract<Message, { kind: 'hex' }>;
// The hex the engine last sent for the aside (the hex message, EngineHex), asked for while the aside is open in play
// and held here, apart from the page's state, so that only the aside is drawn again as it comes. It goes with the frame
// of the place it was laid at: the one drawn last stays until that frame is up (a journey's is up only once the mark
// has walked it), and until the first has come there is none (undefined: the aside keeps its room).
export class HexHeld {
  private static sent?: Sent;
  private static readonly drawing = new Set<() => void>();
  static take(sent?: Sent): void {
    HexHeld.sent = sent;
    for (const draw of HexHeld.drawing) { draw(); }
  }
  private static subscribe(this: void, draw: () => void): () => void {
    HexHeld.drawing.add(draw);
    return HexHeld.drawing.delete.bind(HexHeld.drawing, draw);
  }
  private static now(this: void): Sent | undefined { return HexHeld.sent; }
  private static ask(app: ReaderApp, open: boolean) {
    void app.engine.request({ kind: 'hex', open }).catch(() => undefined);
  }
  private static shut(this: void, app: ReaderApp, last: { current?: HexLaid }) {
    HexHeld.take(); last.current = undefined;
    HexHeld.ask(app, false);
  }
  static use(app: ReaderApp, open: boolean): HexLaid | undefined {
    const sent = useSyncExternalStore(HexHeld.subscribe, HexHeld.now, HexHeld.now), last = useRef<HexLaid>(undefined);
    useEffect(() => {
      if (!open) { return; }
      HexHeld.ask(app, true);
      return HexHeld.shut.bind(undefined, app, last);
    }, [app, open]);
    const screen = app.state.frame?.screen;
    if (open && sent && sent.at === screen?.place.id) {
      last.current = { ...sent.hex ? { hex: sent.hex } : {}, ...screen.region ? { region: screen.region } : {} };
    }
    return open ? last.current : undefined;
  }
}
