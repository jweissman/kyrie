import { FigurePage } from './figure-page';

// The script of the page that one figure is looked at on (/arenas/figure/).
class FigureMain {
  static start(): void {
    new FigurePage(document.getElementById('figure')!, () => { location.href = '../index.html'; });
    window.focus();
  }
}
FigureMain.start();
