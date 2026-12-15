// A way on from where the company stands: where it goes, whether nothing open crosses it, and then what bars it, where
// a thing does (the speaking door, sealed; the winch's wheel); or, crossed but at a risk (a snare on it to handle in
// place first), risk.
export interface StandWay { to: string; barred: boolean; bars?: string; risk?: boolean }
// Where the company stands and the ways on from it (OR-8712): all the aim's lead reads of a place (AimLeading), never
// the page's rows. Read from the world's ways (KnownWays.stand), the page's as every reader's (AimLeading.stand).
export interface Stand { here: string; ways: StandWay[] }
