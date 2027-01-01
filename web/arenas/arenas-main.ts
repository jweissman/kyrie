import type { ArenaPainter } from './arena-painter';
import type { Rules } from './arena-person';
import type { Arena } from './arena-types';
import type { Act } from './arena-uses';
import { HallPainter } from '../effects/hall-painter';
import { ArenaPage } from './arena-page';
import { FigurePlayed } from './figure/figure-played';
import { HallBelow } from './hall/hall-below';

// The arenas' own script, loaded with their page when the title's sword is pressed. The arenas themselves are drawn as
// the site is built (scripts/arenas/kept.ts) and come beside it, in made/arenas.js. Left for the title it was opened
// over (EncyclopediaOverlay), which stands as it was; opened by itself, for the title's own address.
class ArenasMain {
  static leave(this: void): void {
    if (parent === window) { location.href = '../mono.html'; } else { parent.postMessage({ kyrie: 'arenas-away' }, '*'); }
  }
  // Whoever draws an arena before the plain floor does: the next is tried where one cannot (web/effects).
  private static painters(): (() => ArenaPainter)[] { return [ArenasMain.hall]; }
  private static hall(this: void): ArenaPainter { return new HallPainter(gl => new FigurePlayed(gl)); }
  // What a pressed thing comes to. Here each way is only gone through; a life would be told of it first (OR-14184).
  private static page?: ArenaPage;
  private static does(this: void, act: Act): void { 
    const { page } = ArenasMain;
    if (act.does === 'become') { page?.becomes(act.of); }
    else if (act.does === 'keeps') { page?.keeps(); }
    else if (act.does === 'gives back') { page?.gives(); }
    else if (act.does === 'errand') { page?.errand(act.errand); }
    else if (act.does === 'read') { page?.reads(act.thing, act.held); }
    else { void page?.comes(act.to); }
  }
  // On a page of its own, which leads back to the arena it was left from: every beast and people there is, to be turned
  // about one by one (OR-14320).
  private static beasts(this: void, from = ''): void { location.href = `beasts/index.html?from=${from}`; }
  static start(): void {
    const { kyrieArenas = [], kyrieRules } = window as { kyrieArenas?: Arena[]; kyrieRules?: Rules };
    ArenasMain.page = new ArenaPage(document.getElementById('arenas')!, kyrieArenas, { leave: ArenasMain.leave, rules: kyrieRules,
      painters: ArenasMain.painters(), acted: ArenasMain.does, first: location.hash.slice(1),
      runs: new HallBelow(),
      places: [{ name: 'Beasts and peoples', goes: ArenasMain.beasts }] });
    // For whoever measures the page or walks it by script.
    Object.assign(window, { kyrieArenasPage: ArenasMain.page });
    window.focus();
  }
}
ArenasMain.start();
