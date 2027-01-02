import type { Point } from 'kyr-cartographer';
import type { ArenaLens } from './arena-lens';
import type { Frame, Tile } from './arena-painter';
import type { ArenaStanding } from './arena-standing';
import type { ArenaStoreys } from './arena-storeys';

// What a frame has of the place that it is in, whether somebody walks there or a fight goes on (DR-772): its storeys,
// as they are seen from as high as whoever plays stands (or is, as they leap: up), and whatever is loose in it where it
// is made of solids.
export class ArenaPlaced {
  static laid({ storeys, standing }: { storeys?: ArenaStoreys | undefined; standing: ArenaStanding },
    seen: { lens: ArenaLens; size: readonly [number, number]; points: number; at: Point;
      up?: number | undefined },
    ms: number, laid: readonly Tile[] = []): { more: boolean; place?: Pick<Frame, 'storeys' | 'loose'> } {
    if (!storeys) { return { more: false }; }
    const { stairs, arena: { storeyed } } = standing.play, { at } = seen, stair = stairs.on(at);
    const up = seen.up ?? storeyed!.up + stairs.lift(at);
    const about = storeys.laid(seen, { at, up, ...stair && { stair } }, ms, laid);
    return { more: about.more, place: { storeys: about.storeys,
      ...storeyed!.solids && { loose: standing.lying() } } };
  }
}
