import type { PlaySession } from '../session/play-session';
import { Narrator } from '../presentation/narrator';
import { ScreenModel } from '../ui/screen-model';
import { Undertakings } from '../presentation/undertakings';

// Following an aim, as a player does it (the owner, 15 November: gold is only for an aim chosen), and whether the page
// then guides: with an aim followed, one of the acts the glance leads with is its next step (Promoted.continues). A
// step with an aim followed and no such act is unguided: a promise out of sight (counted; a baseline to hold).
export class Guidance {
  // The gold walker takes up the first aim held when none is followed.
  static async follow(s: PlaySession): Promise<void> {
    const c = s.campaign;
    if (Undertakings.followed(c)) { return; }
    const held = Undertakings.held(c)[0];
    if (held) { await s.command({ key: `follow:${held.id}`, quiet: true, unsealed: true }); }
  }
  // Whether the page guides now: true or false where an aim is followed, undefined where none is.
  static guided(s: PlaySession): boolean | undefined {
    const c = s.campaign;
    if (!Undertakings.followed(c)) { return undefined; }
    return !!Narrator.leaf(c, ScreenModel.build(c)).glance?.acts.some(a => a.continues);
  }
  // How many times a walk undid its last step and then did it again (A, B, A, B): a promise that loops.
  static alternations(commands: string[]): number {
    return commands.filter((c, i) => this.again(commands, i) && c !== commands[i - 1]).length;
  }
  private static again(commands: string[], i: number): boolean {
    return i >= 3 && commands[i] === commands[i - 2] && commands[i - 1] === commands[i - 3];
  }
}
