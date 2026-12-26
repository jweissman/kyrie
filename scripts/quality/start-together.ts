// The first frame and the first act read together (OR-9361; the owner's review of 21 December, item 5.7: "measure
// first frame and first act together. A faster frame followed by a slower first act is not a gain"): to the frame; to
// the act as one who reads first meets it (what the world held through the frame taken up while reading); and the act
// pressed at once, the take-up waited for (EngineTakeUp.soon: a press that goes where what was held stands waits for
// it; one that may go before it, PendingPlacements.first, is answered sooner than this says). Every reading of a first
// frame the experience gate keeps has its first act beside it (pairs).
export class StartTogether {
  static readonly pairs: readonly (readonly [string, string])[] = [['start', 'first'], ['start', 'atOnce'],
    ['ahead', 'aheadFirst'], ['packless', 'packlessFirst']];
  static read(begun: number, held: number, act: number): { start: number; first: number; atOnce: number } {
    return { start: Math.round(begun), first: Math.round(begun + act), atOnce: Math.round(begun + held + act) };
  }
}
