import { Tiny } from './tiny';
import { Hythe } from './hythe';

// The terminal's awkward cases in one tiny world (the owner, 14 November: TP-05), for cheap regressions and for
// looking at directly. A green at Hythe on the fifth of Haysel, with:
// - more legal acts than the four led with (three people, a door, a stair down, the company's gear);
// - one act that is several things at once (the companion's asking, the aim's question once it is followed);
// - a question too long for a narrow terminal;
// - two instruments, both bearing on the moment once night comes on;
// - acts that change once one is done (a question asked once, a companion who will come along once asked).
// - rats in the cellar that fight to the last (the cellar waits on their fall, so that they do not lose heart: the
//   fight comes down to one foe, the move made at it without asking at whom).
// Creation goes through the same picker from the engine's own steps (see TerminalCreation.menu).
export class Awkward {
  // Three rats, where the hythe has two: engaged in active time, as a fight is reckoned (OR-13041), two are no match
  // for them, and such a fight is played through in one act (Foregone).
  static readonly kyr = Hythe.kyr.replace('Species rat. Numbers 2.', 'Species rat. Numbers 3.');
  static start(): Promise<Tiny> {
    // On the earned stage (OR-1245): its specs press the lenses' keys, which a first-level company has not earned.
    return Tiny.start(this.kyr, { calendar: Hythe.calendar, earned: true, party: Hythe.party });
  }
}
