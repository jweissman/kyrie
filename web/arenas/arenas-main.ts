import type { ArenaPainter } from './arena-painter';
import type { Rules } from './arena-person';
import type { Arena } from './arena-types';
import type { Act } from './arena-uses';
import { HallPainter } from '../effects/hall-painter';
import { WalkedWays } from '../reader/walked-ways';
import { ArenaLife } from './arena-life';
import { ArenaPage, type Given } from './arena-page';
import { FigurePlayed } from './figure/figure-played';
import { HallBelow } from './hall/hall-below';

// The arenas' own script, loaded with their page when the title's sword is pressed, or a little before (ArenasAhead).
// The arenas themselves are drawn as the site is built (scripts/arenas/kept.ts) and come beside it, in made/arenas.js.
// Left for the title it was opened over (EncyclopediaOverlay), which stands as it was; opened by itself, for the
// title's own address.
class ArenasMain {
  static leave(this: void): void {
    if (parent === window) { location.href = '../mono.html'; } else { parent.postMessage({ kyrie: 'arenas-away' }, '*'); }
  }
  // Whoever draws an arena before the plain floor does: the next is tried where one cannot (web/effects).
  private static painters(): (() => ArenaPainter)[] { return [ArenasMain.hall]; }
  private static hall(this: void): ArenaPainter { return new HallPainter(gl => new FigurePlayed(gl)); }
  // What a pressed thing comes to. Here each way is only gone through; a life would be told of it first (OR-14184).
  private static page?: ArenaPage;
  private static life?: ArenaLife;
  private static does(this: void, act: Act): void { 
    const { page } = ArenasMain;
    if (ArenasMain.life?.does(act) || act.does === 'speaks' || act.does === 'within') { return; }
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
  // A life put ashore at the Salt Quay, which is walked (WalkedReader): the storybook's page has it, and its address.
  private static ashore(this: void): void {
    if (parent === window) { location.href = `../${WalkedWays.city}`; } else { parent.postMessage({ kyrie: 'life-begins' }, '*'); }
  }
  private static opens(page: HTMLElement, arenas: readonly Arena[], given: Given): ArenaPage {
    const made = ArenasMain.page = new ArenaPage(page, arenas, given);
    // For whoever measures the page or walks it by script.
    Object.assign(window, { kyrieArenasPage: made });
    return made;
  }
  static start(): void {
    const { kyrieArenas = [], kyrieRules } = window as { kyrieArenas?: Arena[]; kyrieRules?: Rules };
    const page = document.getElementById('arenas')!, given = { leave: ArenasMain.leave, rules: kyrieRules,
      painters: ArenasMain.painters(), acted: ArenasMain.does };
    if (ArenaLife.asked()) {
      page.toggleAttribute('data-life', true);
      ArenasMain.life = new ArenaLife(kyrieArenas, first => ArenasMain.opens(page, kyrieArenas, { ...given, first }));
      return;
    }
    const { ahead } = ArenasMain;
    const made = ArenasMain.opens(page, kyrieArenas, { ...given, ahead, first: location.hash.slice(1),
      runs: new HallBelow(),
      places: [{ name: 'Beasts and peoples', goes: ArenasMain.beasts }, { name: 'Dun Rierdan', goes: ArenasMain.ashore }] });
    if (ahead) { ArenasMain.waits(made); } else { window.focus(); }
  }
  // Laid out unseen behind the title (ArenasAhead), it makes ready all that it needs and takes no key, and begins as it
  // is shown.
  private static get ahead(): boolean {
    try { return !!frameElement?.closest('[data-ahead]'); } catch { return false; }
  }
  private static waits(made: ArenaPage): void {
    window.addEventListener('message', ({ source, data }: MessageEvent<{ kyrie?: string }>) => {
      if (source !== parent || data.kyrie !== 'arenas-shown') { return; }
      made.begins();
      window.focus();
    });
  }
}
ArenasMain.start();
