// What an aim waits on, worded (said) only where it is told: whether a band is beyond the company, or could only fell
// one of it, is a word of the telling and no part of whether the aim waits, and had been played out, up to 126 fights
// and four seconds, for every aim held that a page only passed over (OR-13453).
// room: where it is held, if at one place; away: of a place across the hex, and none that is here; hands: by somebody
// beyond the company, whom more of it would get past.
export class AimReason {
  constructor(private readonly words: () => string, readonly room = '', readonly away = false,
    readonly hands = false) {}
  get said(): string { return this.words(); }
  static held(words: () => string, room = ''): AimReason { return new AimReason(words, room, false, true); }
  // One whose words are to hand; none without any.
  static of(said: string | undefined, away = false): AimReason | undefined {
    return said === undefined ? undefined : new AimReason(() => said, '', away);
  }
}
