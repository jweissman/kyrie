// An offer refused, since the game has moved on from the frame it was made in: nothing is done, nothing kept.
export class StaleOffer extends Error {
  constructor(readonly at: number, readonly now: number) {
    super(`This was offered at revision ${at}, and the game is at ${now}`);
  }
}
