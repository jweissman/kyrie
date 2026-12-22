import type { WayOn } from '../process';

// Where the company stands and the ways on from it (OR-8712): all the aim's lead reads of a place (AimLeading), never
// the page's rows. The world's ways (Ways.on), in the page's order (KnownWays.stand), as every reader's
// (AimLeading.stand).
export interface Stand { here: string; ways: WayOn[] }
