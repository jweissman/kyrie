import { useEffect } from 'react';
import type { ReaderApp } from '../reader-app';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { Stage } from '../stage/stage';
import { Toast } from '../toast';
import { ZxScreen } from './zx-screen';
import { ZxPages } from './zx-pages';
import { ZxCreation } from './zx-creation';
import { ZxOpening } from './zx-opening';
import { ZxPlay } from './zx-play';
import { ZxSides } from './zx-sides';
import { ZxPainting } from './zx-painting';

// The Spectrum (the owner, 28 and 29 November: "even a rough version of the zx spectrum client up and playable?
// Ideally just a rendering option in the main kyrie player"; doc/design/direction-2026-11-28-spectrum.md, OR-2222):
// the same app, the same engine and the same state, drawn by five templates in one frame (ZxScreen) when the engine's
// settings make the Spectrum the application's theme (OpeningPages.theme), which the frame applies to every page, the
// title too. What the Spectrum cannot draw simply is drawn by the painted page as it is, and each such place is a
// separation finding (draws): an authored campaign's company and the campaigns for testing (OR-2415), the world map
// raised over the land (OR-2416), and the end of a life (OR-2417).
export class Spectrum {
  // Whether the frame dresses the page in the Spectrum: the engine's settings make it the application's theme, and
  // the Spectrum draws this page.
  static dressed(app: ReaderApp): boolean {
    return OpeningPages.theme(app.state.options) === 'spectrum' && Spectrum.draws(app);
  }
  // Whether the Spectrum draws the page now: every page but those it leaves to the painted page.
  static draws(app: ReaderApp): boolean {
    const s = app.state;
    if (s.phase === 'campaigns' || (s.phase === 'company' && !s.setting?.generated)) { return false; }
    if (s.phase !== 'play' || !s.frame) { return true; }
    if (Stage.prologue(app)) { return true; }
    const mode = Stage.mode(app);
    return mode !== 'fallen' && !(mode === 'explore' && Stage.overworld(app)) && !Stage.mapped(app);
  }
  static View({ app }: { app: ReaderApp }) {
    // The studio's mark drawn by the page before the script is the painted title's to put away; here, at once.
    useEffect(() => { document.getElementById('pre-ident')?.remove(); }, []);
    return <div className="zx-app" data-render="spectrum"><Spectrum.Page app={app} /><Toast.View app={app} /></div>;
  }
  private static Page({ app }: { app: ReaderApp }) {
    const s = app.state;
    switch (s.phase) {
      case 'title': return <ZxScreen.View parts={ZxPages.title(app)} />;
      case 'begin': case 'closed': return <ZxScreen.View parts={ZxPages.begin(app)} />;
      case 'options': return <ZxScreen.View parts={ZxPages.options(app)} />;
      case 'company': return <ZxCreation.View app={app} />;
      case 'loading': return <ZxScreen.View parts={ZxPages.loading(app)} />;
      default: return <Spectrum.Play app={app} />;
    }
  }
  private static Play({ app }: { app: ReaderApp }) {
    if (!app.state.frame) { return <ZxScreen.View parts={ZxPages.loading(app)} />; }
    if (Stage.prologue(app)) { return <ZxScreen.View parts={ZxOpening.parts(app)} />; }
    switch (Stage.mode(app)) {
      case 'combat': return <ZxSides.Fight app={app} />;
      case 'book': return <ZxSides.Book app={app} />;
      case 'talk': return <ZxScreen.View parts={app.state.frame.question?.talk ? ZxPlay.talk(app) : ZxPlay.scene(app)} />;
      case 'examine': return <ZxScreen.View parts={ZxPlay.examined(app)} />;
      default: return <ZxScreen.View parts={ZxPlay.scene(app)} />;
    }
  }
  // What automation may read of it: each painting filtered, and how long it took (kyrieMono.spectrum).
  static inspect() { return { timings: [...ZxPainting.timings] }; }
}
