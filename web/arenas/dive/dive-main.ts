import { HallPainter } from '../../effects/hall-painter';
import type { ArenaPainter } from '../arena-painter';
import type { Arena } from '../arena-types';
import { FigurePlayed } from '../figure/figure-played';
import { HallRoom, type Room } from '../hall/hall-room';
import { HallRules } from '../hall/hall-rules';
import { DivePage, type DiveFar } from './dive-page';
import { DivePlaces } from './dive-places';
import { DiveScene } from './dive-scene';

// The dive's own script (OR-14300): a page of the arenas', where four people go down by themselves and are told who
// bears what.
class DiveMain {
  static start(): void {
    const { kyrieArenas = [] } = window as { kyrieArenas?: Arena[] };
    const arena = kyrieArenas.find(a => a.kind === DivePlaces.arena);
    const room: Room = arena ? HallRoom.of(arena) : HallRoom.room();
    const page = new DivePage(document.getElementById('dive')!, { far: DiveMain.worker(), room, full: DiveMain.full,
      leaves: DiveMain.leave, key: DiveMain.key });
    document.getElementById('dive-away')!.addEventListener('click', DiveMain.leave);
    // For whoever measures the page or plays it by script, as the hall's own page has.
    Object.assign(window, { kyrieDive: page });
    window.focus();
  }
  // The dive that the address asks for, once, and after it another each time.
  private static given = DiveMain.asked('key');
  private static key(this: void): string {
    const { given } = DiveMain;
    DiveMain.given = null;
    return given ?? HallRules.key();
  }
  private static worker(): DiveFar | undefined {
    try { return new Worker('dive/dive-rules.js'); } catch { return undefined; }
  }
  private static full(this: void): ArenaPainter { return new HallPainter(gl => new FigurePlayed(gl, DiveScene.who)); }
  private static asked(what: string): string | null { return new URLSearchParams(location.search).get(what); }
  private static leave(this: void): void { location.href = `index.html#${DiveMain.asked('from') ?? ''}`; }
}
DiveMain.start();
