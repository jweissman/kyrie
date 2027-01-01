import type { ArenaPainter } from './arena-painter';
import type { Rules } from './arena-person';
import type { Arena } from './arena-types';
import type { Act } from './arena-uses';
import { HallPainter } from '../effects/hall-painter';
import { ArenaPage } from './arena-page';
import { FigurePlayed } from './figure/figure-played';
import type { Town } from './folk/folk-types';

// The arenas' own script, loaded with their page when the title's sword is pressed. The arenas themselves are drawn as
// the site is built (scripts/arenas/kept.ts) and come beside it, in made/arenas.js. Left for the title it was opened
// over (EncyclopediaOverlay), which stands as it was; opened by itself, for the title's own address.
class ArenasMain {
  static leave(this: void): void {
    if (parent === window) { location.href = '../mono.html'; } else { parent.postMessage({ kyrie: 'arenas-away' },
      '*'); }
  }
  // Whoever draws an arena before the plain floor does: the next is tried where one cannot (web/effects).
  private static painters(): (() => ArenaPainter)[] { return [ArenasMain.hall]; }
  private static hall(this: void): ArenaPainter { return new HallPainter(gl => new FigurePlayed(gl)); }
  // What a pressed thing comes to. Here each way is only gone through; a life would be told of it first (OR-14184).
  private static page?: ArenaPage;
  private static does(this: void, act: Act): void { 
    const { page } = ArenasMain;
    if (act.does === 'become') { page?.becomes(act.of); }
    else if (act.does === 'errand') { page?.errand(act.errand); }
    else if (act.does === 'read') { page?.reads(act.thing, act.held); }
    else { void page?.comes(act.to); }
  }
  // What is played on a page of its own: a run in the practice hall (OR-14057). It leads back to the arena it was left
  // from, by its kind (HallMain.leave).
  private static rats(this: void, from = ''): void { location.href = `hall/index.html?from=${from}`; }
  // And every beast and people there is, to be turned about one by one (OR-14320).
  private static beasts(this: void, from = ''): void { location.href = `beasts/index.html?from=${from}`; }
  static start(): void {
    const { kyrieArenas = [], kyrieRules, kyrieTown } = window as { kyrieArenas?: Arena[]; kyrieRules?: Rules;
      kyrieTown?: Town };
    ArenasMain.page = new ArenaPage(document.getElementById('arenas')!, kyrieArenas,
      { leave: ArenasMain.leave, rules: kyrieRules, town: kyrieTown,
      painters: ArenasMain.painters(), acted: ArenasMain.does, first: location.hash.slice(1),
      places: [{ name: 'Rats in the hall', goes: ArenasMain.rats },
        { name: 'Beasts and peoples', goes: ArenasMain.beasts }] });
    window.focus();
  }
}
ArenasMain.start();
