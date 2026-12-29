import { ReckonSample } from './reckon-sample';

// A question answered yes or no by fights played out, asked as far as so many of them (at): its answer once so many
// settle it or it is kept already, else none yet. Asked further, it goes on from where it was (DangerSense.open).
// Several are asked as one, answered by whichever is plain the soonest (OR-13453). Whether a site is one to go into
// turned on its bands in the order they are come to: the household of a howe, a fight near a line of its odds, had been
// played out to the last, 192 fights and four seconds, before the crew behind it, whom six fights settle, was looked
// at; and theirs was the answer. So each is played a little way before any is played further, and the answer is the one
// it was: each is answered the same however far the others are played (its fights kept by its own key, in their order).
export class OpenQuestion {
  // How far each is played before the next is looked at, and so on again: first by none, what is known already.
  private static readonly looks = [0, 12, 24, 48, 96, ReckonSample.most];
  static readonly no = new OpenQuestion(() => false);
  private said?: boolean | undefined;
  constructor(private readonly ask: (upto: number) => boolean | undefined) {}
  at(upto: number): boolean | undefined { return this.said ??= this.ask(upto); }
  answer(): boolean {
    for (const upto of OpenQuestion.looks) {
      const said = this.at(upto);
      if (said !== undefined) { return said; }
    }
    throw new Error('A question of fights is settled by the most of them that are played');
  }
  // The same, asked no further than so many fights: not so, where they leave it open.
  within(most: number): OpenQuestion {
    return new OpenQuestion(upto => this.at(Math.min(upto, most)) ?? (upto < most ? undefined : false));
  }
  get not(): OpenQuestion {
    return new OpenQuestion(upto => {
      const said = this.at(upto);
      return said === undefined ? undefined : !said;
    });
  }
  // Whether it is so of every one: not, at the first it is plainly not so of.
  static every(parts: readonly OpenQuestion[]): OpenQuestion {
    return new OpenQuestion(upto => {
      let open = false;
      for (const part of parts) {
        const said = part.at(upto);
        if (said === false) { return false; }
        open ||= said === undefined;
      }
      return open ? undefined : true;
    });
  }
  // Whether it is so of any.
  static some(parts: readonly OpenQuestion[]): OpenQuestion { return this.every(parts.map(part => part.not)).not; }
  // Which of these it is so of: the one it is plainest of, the soonest shown, not the first of them; or none.
  static which<T>(all: readonly T[], ask: (one: T) => OpenQuestion): T | undefined {
    const parts = all.map(one => ({ one, part: ask(one) }));
    for (const upto of this.looks) {
      const so = parts.find(({ part }) => part.at(upto) === true);
      if (so) { return so.one; }
    }
    return undefined;
  }
}
