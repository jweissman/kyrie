import { OpeningPages, type Settings } from '../../src/creation/opening-pages';

// How the page is read: at what size, whether the dice are told, and how it is rendered (painted, or in the
// Spectrum's dress: OR-2222). The engine's settings (OpeningPages.settings), kept in this browser, and set on the page
// as attributes its stylesheets read (data-size, data-rolls, data-render). The address may ask for a rendering for
// the visit, kept nowhere (?render=spectrum or ?client=spec for a quick look; ?client=mono, the painted page).
export type Options = Settings;

export class ReaderOptions {
  static readonly key = 'kyr-options';
  static readonly usual: Options = { size: 'usual', rolls: 'shown', render: 'spectrum', sound: 'on' };
  static read(query?: URLSearchParams): Options {
    const render = ReaderOptions.asked(query);
    try {
      const kept = JSON.parse(localStorage.getItem(this.key) ?? '{}') as Partial<Options>;
      return { size: kept.size ?? this.usual.size, rolls: kept.rolls ?? this.usual.rolls,
        render: render ?? kept.render ?? this.usual.render, sound: kept.sound === 'off' ? 'off' : 'on',
        ...ReaderOptions.coloured(query, kept.colour), ...ReaderOptions.moved(query, kept.motion) };
    } catch {
      return { ...this.usual, ...render ? { render } : {}, ...ReaderOptions.coloured(query),
        ...ReaderOptions.moved(query) };
    }
  }
  // The Spectrum's motion kept, or asked by the address for the visit (?motion=swept|cut|none: a frame sequence's).
  static moved(query?: URLSearchParams, kept?: string): Pick<Options, 'motion'> {
    const asked = query?.get('motion') ?? kept;
    return asked === 'swept' || asked === 'cut' || asked === 'none' ? { motion: asked } : {};
  }
  // The Spectrum's colour kept, or asked by the address for the visit (?colour=light|land|border|plain: a sheet's).
  static coloured(query?: URLSearchParams, kept?: string): Pick<Options, 'colour'> {
    const asked = query?.get('colour') ?? kept;
    return asked === 'world' || asked === 'light' || asked === 'land' || asked === 'border' || asked === 'plain'
      ? { colour: asked } : {};
  }
  // The client the address asks for the visit: by the setting's own values (?render=painted|spectrum) or by the
  // clients' names (?client=mono|spec), the render first where both are asked.
  static asked(query?: URLSearchParams): Options['render'] {
    const render = query?.get('render'), client = query?.get('client');
    if (render === 'spectrum' || render === 'painted') { return render; }
    return client === 'mono' ? 'painted' : client === 'spec' ? 'spectrum' : undefined;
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
