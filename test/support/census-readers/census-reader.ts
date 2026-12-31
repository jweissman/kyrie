import type { Runner } from '../../../src/cli/runner';
import type { PlaySession } from '../../../src/session/play-session';

// What test/census-walks reads of a walk as it is played, each reading of one thing (OR-13824: eight specs had played
// the census's walks again, each for its own). A reader says what is wrong and how much it looked at; what one throws
// is its own wrong, and the walk and the other readers go on.
export interface Turn { s: PlaySession; r: Runner; turn: number; line: string }
export abstract class CensusReader {
  readonly wrong: string[] = [];
  looked = 0;
  // Before the walk, and after it.
  begin(): void { /* most ask for nothing */ }
  end(): void { /* most ask for nothing */ }
  // As a line is done, before anything else is read of the world it left.
  done(_: Turn): void { /* most read the page */ }
  // Of the page, before the first line and after each.
  read(_: Turn): void | Promise<void> { /* some read as the line is played */ }
}
