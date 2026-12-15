// A way on from where the company stands: where it goes, whether nothing open crosses it, and then what bars it, where
// a thing does (the speaking door, sealed; the winch's wheel).
export interface StandWay { to: string; barred: boolean; bars?: string }
// Where the company stands and the ways on from it (OR-8712): all the aim's lead reads of a place (AimLeading), never
// the page's rows themselves. The page's is read from its exits (AimLeading.stand); one read from the world's ways
// (KnownWays' status and AimLeading.bar) is the oracle's candidate (scripts/aim-stand-oracle.ts), to take its place.
export interface Stand { here: string; ways: StandWay[] }
