import type { ArenaPainter } from './arena-painter';
import type { Rules } from './arena-person';
import type { Arena, Messenger } from './arena-types';
import type { Act } from './arena-uses';
import { HallPainter } from '../effects/hall-painter';
import { ArenaDress } from './arena-dress';
import { ArenaMessenger } from './arena-messenger';
import { ArenaPage } from './arena-page';
import { FigurePlayed } from './figure/figure-played';

// The arenas' own script, loaded with their page when the title's sword is pressed. The arenas themselves are drawn as
// the site is built (scripts/arenas/kept.ts) and come beside it, in made/arenas.js. Left for the title it was opened
// over (EncyclopediaOverlay), which stands as it was; opened by itself, for the title's own address.
class ArenasMain {
  static leave(this: void): void {
    if (parent === window) { location.href = '../mono.html'; } else { parent.postMessage({ kyrie: 'arenas-away' }, '*'); }
  }
  // Whoever draws an arena before the plain floor does: the next is tried where one cannot (web/effects).
  private static painters(): (() => ArenaPainter)[] { return [ArenasMain.hall]; }
  private static hall(this: void): ArenaPainter {
    return new HallPainter(gl => new FigurePlayed(gl, ArenaDress.round));
  }
  // What a pressed thing comes to. Here each way is only gone through; a life would be told of it first (OR-14184).
  private static page?: ArenaPage;
  private static does(this: void, act: Act): void { 
    const { page } = ArenasMain;
    if (act.does === 'become') { page?.becomes(act.of); }
    else if (act.does === 'errand') { page?.errand(act.errand); }
    else if (act.does === 'letter') { page?.letter(act); }
    else if (act.does === 'read') { page?.reads(act.thing, act.held); }
    else { void page?.comes(act.to); }
  }
  // What is played on a page of its own: a run in the practice hall (OR-14057). It leads back to the arena it was left
  // from, by its kind (HallMain.leave).
  private static rats(this: void, from = ''): void { location.href = `hall/index.html?from=${from}`; }
  // Opened again as another: an arena by its kind, or the king's messenger.
  private static again(this: void, kind: string): void { location.hash = kind; location.reload(); }
  static start(): void {
    const { kyrieArenas = [], kyrieRules, kyrieMessenger } = window as { kyrieArenas?: Arena[]; kyrieRules?: Rules;
      kyrieMessenger?: Messenger }, { again, does, leave, rats } = ArenasMain, { kind, named } = ArenaMessenger;
    const first = location.hash.slice(1), game = first === kind ? kyrieMessenger : undefined;
    const arenas = game ? ArenaMessenger.of(kyrieArenas, game) : kyrieArenas;
    ArenasMain.page = new ArenaPage(document.getElementById('arenas')!, arenas, { leave, rules: kyrieRules,
      painters: ArenasMain.painters(), acted: does, game, opens: again, first: game?.begins.place ?? first,
      places: [...kyrieMessenger ? [{ name: named, on: !!game, goes: again.bind(undefined, kind) }] : [],
        { name: 'Rats in the hall', goes: rats }] });
    window.focus();
  }
}
ArenasMain.start();
