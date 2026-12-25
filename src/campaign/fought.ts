import type { Battle } from '../battle';

// A command and the fights in it, as Campaign.carried gives them: each fight handed out as it is met, to be fought by
// whoever asked for the command, and the command gone on with after it (DR-429, OR-11502). A fight that throws is
// thrown into the command where it stands, which undoes itself and throws the same. There had been two accounts of a
// command, alike to the letter but for the awaiting of its fights.
export class Fought {
  // Fought at once: a session's walk, a spec, a forecast.
  static through<T>(command: Generator<Battle, T, void>, play: (battle: Battle) => void): T {
    let at = command.next();
    while (!at.done) {
      try { play(at.value); } catch (error) { at = command.throw(error); continue; }
      at = command.next();
    }
    return at.value;
  }
  // Fought as the player fights it, a turn at a time.
  static async during<T>(command: Generator<Battle, T, void>, play: (battle: Battle) => Promise<void>): Promise<T> {
    let at = command.next();
    while (!at.done) {
      try { await play(at.value); } catch (error) { at = command.throw(error); continue; }
      at = command.next();
    }
    return at.value;
  }
}
