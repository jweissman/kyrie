import hall from './made/great-hall.json';
import type { Arena } from './arena-types';
import { ArenaPage } from './arena-page';

// The arenas' own script, loaded with their page when the title's sword is pressed. Left for the title it was opened
// over (EncyclopediaOverlay), which stands as it was; opened by itself, for the title's own address.
class ArenasMain {
  static leave(this: void): void {
    if (parent === window) { location.href = '../mono.html'; } else { parent.postMessage({ kyrie: 'arenas-away' }, '*'); }
  }
  static start(): void {
    new ArenaPage(document.getElementById('arenas')!, [hall as unknown as Arena], ArenasMain.leave);
    window.focus();
  }
}
ArenasMain.start();
