import { HallPainter } from '../../effects/hall-painter';
import type { ArenaPainter } from '../arena-painter';
import type { Arena } from '../arena-types';
import { HallBeasts } from './hall-beasts';
import { FigurePlayed } from '../figure/figure-played';
import { HallPage } from './hall-page';
import { HallRoom, type Room } from './hall-room';
import { HallRules, type Far } from './hall-rules';
import { HallStage } from './hall-stage';

// The plain hall's own script (OR-13983). The rules are begun before anything else is, and nothing waits for them.
class HallMain {
  static start(): void {
    const room = HallMain.room(), key = HallMain.asked('key') ?? HallRules.key();
    const rules = new HallRules(HallMain.worker(), key, HallRoom.floor(room));
    document.getElementById('hall-away')!.addEventListener('click', HallMain.leave);
    const stage = new HallStage(document.getElementById('hall')!, [HallMain.full]);
    const page = new HallPage(stage, { rules, room, leaves: HallMain.leave });
    // Before the things of whoever plays hear of it themselves, and let go of what is in the hand.
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !e.repeat && !page.escapes()) { HallMain.leave(); }
    }, { capture: true });
    // For whoever measures the page or plays it by script, as the reader's own page has (kyrieMono).
    Object.assign(window, { kyrieHall: page });
    window.focus();
  }
  // The hall of the tree, or any other arena that is asked for by its kind; and the plain one, of squares, where that
  // is asked for (in=plain) or there is no picture of any.
  private static room(): Room {
    const { kyrieArenas = [] } = window as { kyrieArenas?: Arena[] }, of = HallMain.asked('in') ?? 'hall-of-the-tree';
    const arena = kyrieArenas.find(a => a.kind === of);
    return arena ? HallRoom.of(arena) : HallRoom.room();
  }
  // A page opened from a file may begin no worker. It can still be walked about in.
  private static worker(): Far | undefined {
    try { return new Worker('hall/hall-rules.js'); } catch { return undefined; }
  }
  // Whoever draws it with every effect, asked for by X (web/effects). The play knows nothing of it.
  private static full(this: void): ArenaPainter {
    return new HallPainter(gl => new FigurePlayed(gl, ['mage', 'rat', ...HallBeasts.names]));
  }
  private static asked(what: string): string | null { return new URLSearchParams(location.search).get(what); }
  // To the arenas, and the one of them that it was come from.
  private static leave(this: void): void { location.href = `index.html#${HallMain.asked('from') ?? ''}`; }
}
HallMain.start();
