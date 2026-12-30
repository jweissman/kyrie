import { BookContent } from './book-content';
import type { ReaderApp } from './reader-app';
import { ReaderOptions, type Options } from './reader-options';
import { OpeningPages, type OptionsAt, type PageAct, type PageRow } from '../../src/creation/opening-pages';
import { PageBall } from './page-ball';
import { SerialSet } from './serial-set';

// What a row before play does, as the engine says it (PageRow.act, OR-2410), sent by both of the page's clients alike
// (the painted page's title, New Game, Options and the end of a life; the Spectrum's pages of them): no client maps a
// row's id to what it does. The acts are the engine's; how a browser does each is this one place's.
export class PageActs {
  static take(app: ReaderApp, row: PageRow): () => void {
    return PageActs.send.bind(PageActs, app, row.act);
  }
  static send(app: ReaderApp, act: PageAct): void {
    const opening = app.opening;
    switch (act.kind) {
      case 'continue': opening.way('continue'); return;
      case 'new': if (act.letGo) { opening.anew(undefined, true); } else { opening.anew(); } return;
      case 'begin': opening.beginAs(act.how); return;
      case 'world': void opening.pick(act.campaign); return;
      case 'again': opening.again(); return;
      case 'options': PageActs.options(app, act.at); return;
      case 'quit': opening.quit(); return;
      case 'title': opening.title(); return;
      // Back into play as it stood; or, before play, to the page Options was opened over.
      case 'play': app.setState({ phase: app.state.frame ? 'play' : app.state.over ?? 'title' }); return;
      case 'set': PageActs.set(app, act); return;
      // The file is chosen through the page's own hidden field (#load), as a label had opened it.
      case 'file': document.getElementById('load')?.click(); return;
      // The encyclopedia's own front door, over the page it is opened from, in either client (EncyclopediaOverlay): a
      // window of its own is refused without a word where the page is an app's or framed in another's (OR-8653).
      case 'read': app.setState({ entry: act.href }); return;
      // A page of the encyclopedia in the frame (BookPages, OR-2514): where in it, the engine's to say.
      // Its content fetched as the books open (BookContent, OR-8504).
      case 'book': BookContent.load(app); app.setState({ phase: 'book', book: act.at }); return;
      case 'wait': return;
      // The party's aside, unfolded beside play or put away (PartyAside, DR-382).
      case 'aside': app.aside(); return;
      case 'standing': app.setState({ standing: act.at === 'away' ? undefined : act.at, help: false }); return;
      case 'opens': app.choose({ id: act.command, label: '', tone: 'company', command: act.command }); return;
      case 'ball': PageBall.open(app); return;
      case 'copy': PageBall.copy(app); return;
      case 'record': PageBall.record(app); return;
      case 'export': app.download(); return;
      case 'serial': SerialSet.take(app, act); return;
    }
  }
  // Options, or a part of it: opened from a page before play that is not the title (a life being made), that page is
  // kept, and Back is to it as it stood (OpeningPages.options, over).
  private static options(app: ReaderApp, at?: OptionsAt) {
    const from = app.state.phase, own = from === 'options' || from === 'ball';
    app.setState({ phase: 'options', optionsAt: at,
      ...own ? {} : { over: from === 'title' || from === 'play' ? undefined : from } });
  }
  private static set(app: ReaderApp, act: Extract<PageAct, { kind: 'set' }>) {
    const options = OpeningPages.set(app.state.options, { id: '', label: '', act }) as Options | undefined;
    if (!options) { return; }
    ReaderOptions.write(options);
    app.setState({ options });
  }
}
