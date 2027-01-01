import { BeastList } from './beast-list';
import { BeastsPage } from './beasts-page';

// Every creature, read as the site is built (src/cli/creatures-told.ts).
declare const KYRIE_CREATURES: ConstructorParameters<typeof BeastList>[0];

// The script of the page that every beast and people is looked at on (/arenas/beasts/, OR-14320). It leads back to the
// arena that it was come from.
class BeastsMain {
  static start(): void {
    const from = new URLSearchParams(location.search).get('from') ?? '';
    new BeastsPage(document.getElementById('beasts')!, new BeastList(KYRIE_CREATURES),
      () => { location.href = `../index.html#${from}`; });
    window.focus();
  }
}
BeastsMain.start();
