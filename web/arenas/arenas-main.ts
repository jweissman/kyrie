import type { ArenaLayer } from './arena-layer';
import type { Arena } from './arena-types';
import { ArenaPage } from './arena-page';

// The arenas' own script, loaded with their page when the title's sword is pressed. The arenas themselves are drawn as
// the site is built (scripts/arenas/kept.ts) and come beside it, in made/arenas.js. Left for the title it was opened
// over (EncyclopediaOverlay), which stands as it was; opened by itself, for the title's own address.
class ArenasMain {
  static leave(this: void): void {
    if (parent === window) { location.href = '../mono.html'; } else { parent.postMessage({ kyrie: 'arenas-away' }, '*'); }
  }
  // What is laid over an arena's picture, in this order (web/effects).
  private static layers(): ArenaLayer[] { return []; }
  static start(): void {
    const { kyrieArenas = [] } = window as { kyrieArenas?: Arena[] };
    new ArenaPage(document.getElementById('arenas')!, kyrieArenas, ArenasMain.leave, ArenasMain.layers());
    window.focus();
  }
}
ArenasMain.start();
