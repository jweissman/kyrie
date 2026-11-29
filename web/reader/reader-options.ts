import { OpeningPages, type Settings } from '../../src/creation/opening-pages';

// How the page is read: at what size, whether the dice are told, and how it is rendered (painted, or in the
// Spectrum's dress: OR-2222). The engine's settings (OpeningPages.settings), kept in this browser, and set on the page
// as attributes its stylesheets read (data-size, data-rolls, data-render). The address may ask for a rendering for
// the visit, kept nowhere (?render=spectrum, for a quick look).
export type Options = Settings;

export class ReaderOptions {
  static readonly key = 'kyr-options';
  static readonly usual: Options = { size: 'usual', rolls: 'shown', render: 'spectrum', sound: 'off' };
  static read(query?: URLSearchParams): Options {
    const asked = query?.get('render'), render = asked === 'spectrum' || asked === 'painted' ? asked : undefined;
    try {
      const kept = JSON.parse(localStorage.getItem(this.key) ?? '{}') as Partial<Options>;
      return { size: kept.size ?? this.usual.size, rolls: kept.rolls ?? this.usual.rolls,
        render: render ?? kept.render ?? this.usual.render, sound: kept.sound === 'on' ? 'on' : 'off' };
    } catch { return { ...this.usual, ...render ? { render } : {} }; }
  }
  // Kept if the browser will keep it; worn for this visit either way.
  static write(options: Options) {
    try { localStorage.setItem(this.key, JSON.stringify(options)); } catch { /* not kept: a private window */ }
    this.apply(options);
  }
  // The page's attributes; and the application's theme, as the engine's settings make it (OpeningPages.theme), which
  // the frame applies to every page.
  static apply(options: Options) {
    const root = document.documentElement;
    root.dataset.size = options.size;
    root.dataset.rolls = options.rolls;
    const theme = OpeningPages.theme(options);
    if (theme) { root.dataset.render = theme; } else { delete root.dataset.render; }
  }
}
