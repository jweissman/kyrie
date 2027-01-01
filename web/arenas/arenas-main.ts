import type { ArenaLayer } from './arena-layer';
import type { Rules } from './arena-person';
import type { Arena } from './arena-types';
import type { Act } from './arena-uses';
import { FireLayer } from '../effects/fire-layer';
import { ArenaPage } from './arena-page';

// The arenas' own script, loaded with their page when the title's sword is pressed. The arenas themselves are drawn as
// the site is built (scripts/arenas/kept.ts) and come beside it, in made/arenas.js. Left for the title it was opened
// over (EncyclopediaOverlay), which stands as it was; opened by itself, for the title's own address.
class ArenasMain {
  static leave(this: void): void {
    if (parent === window) { location.href = '../mono.html'; } else { parent.postMessage({ kyrie: 'arenas-away' }, '*'); }
  }
  // What is laid over an arena's picture, in this order (web/effects).
  private static layers(): ArenaLayer[] { return [new FireLayer()]; }
  // What a pressed thing comes to. Here each way is only gone through; a life would be told of it first (OR-14184).
  private static page?: ArenaPage;
  private static does(this: void, act: Act): void { 
    const { page } = ArenasMain;
    if (act.does === 'become') { page?.becomes(act.of); }
    else if (act.does === 'read') { page?.reads(act.thing, act.held); }
    else { void page?.comes(act.to); }
  }
  static start(): void {
    const { kyrieArenas = [], kyrieRules } = window as { kyrieArenas?: Arena[]; kyrieRules?: Rules };
    ArenasMain.page = new ArenaPage(document.getElementById('arenas')!, kyrieArenas, { leave: ArenasMain.leave, rules: kyrieRules,
      layers: ArenasMain.layers(), acted: ArenasMain.does });
    window.focus();
  }
}
ArenasMain.start();
