import type { Frame } from '../../../src/creation/protocol';
import type { View } from '../../../src/frame/menu-model';

// The page a frame holds the player to, whatever they were attending to: a fight, to its last blow and how it ended,
// even a fight that ended the story; and then the end. The end had come first, so that the act last chosen in a fight
// that ended the story, and what came of it, went unseen (the cold playtest: "my last strike's result never shown",
// the register's CMB-02). A page opened over the report of a fight that has ended (someone's, from the party's aside:
// OR-11070) stands over it, and put away leaves it as it was.
export class Held {
  static page(frame: Frame, view: View = 'here'): 'combat' | 'fallen' | undefined {
    if (frame.combat) { return Held.over(frame, view) ? undefined : 'combat'; }
    return frame.screen.running ? undefined : 'fallen';
  }
  // Whether a page stands over the report of a fight that has ended.
  static over(frame: Frame, view: View): boolean { return !!frame.combat?.outcome && view !== 'here'; }
}
