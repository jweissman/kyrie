import { useEffect } from 'react';
import type { ReaderApp } from '../reader-app';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { Stage } from '../stage/stage';
import { Notices } from '../notices';
import { Toast } from '../toast';
import { ZxScreen } from './zx-screen';
import { ZxPages } from './zx-pages';
import { ZxCreation } from './zx-creation';
import { ZxOpening } from './zx-opening';
import { ZxSerial } from './zx-serial';
import { ZxPlay } from './zx-play';
import { ZxMap } from './zx-map';
import { ZxSides } from './zx-sides';
import { ZxPainting } from './zx-painting';
import { ZxTrade } from './zx-trade';
import { ZxSound } from './zx-sound';
import { ZxTemplates } from './zx-templates';
import { ZxConsole, type ZxWarning } from './zx-console';
import { ZxStanding } from './zx-standing';
import { ZxSky } from './zx-sky';
import { ZxColour } from './zx-colour';
import { ZxJuice } from './zx-juice';
import { TitlePage } from '../title-page';
import type { Atmosphere } from '../../../src/presentation/atmosphere';
// Templates of their own, each registering itself (ZxTemplates): imported here.
import './zx-cards';

// The Spectrum (the owner, 28 and 29 November: "even a rough version of the zx spectrum client up and playable?
// Ideally just a rendering option in the main kyrie player";
// doc/design/direction-2026-11-28-spectrum.md (archived: docs-prune-2026-12-28), OR-2222):
// the same app, the same engine and the same state, drawn by five templates in one frame (ZxScreen) when the engine's
// settings make the Spectrum the application's theme (OpeningPages.theme), which the frame applies to every page, the
// title too. What the Spectrum cannot draw simply is drawn by the painted page as it is, and each such place is a
// separation finding (draws): an authored campaign's company and the campaigns for testing (OR-2414). Never a page of
// play: the map raised over the land is its own page (ZxMap, OR-7813: it had bounced play into the painted map). The
// end of a life is the engine's page (EndingPage, OR-2416), drawn as a page.
export class Spectrum {
  // Whether the frame dresses the page in the Spectrum: the engine's settings make it the application's theme, and
  // the Spectrum draws this page.
  static dressed(app: ReaderApp): boolean {
    return OpeningPages.theme(app.state.options) === 'spectrum' && Spectrum.draws(app);
  }
  // Whether the Spectrum draws the page now: every page but those it leaves to the painted page.
  static draws(app: ReaderApp): boolean {
    const s = app.state;
    return !(s.phase === 'campaigns' || (s.phase === 'company' && !s.setting?.generated));
  }
  static View({ app }: { app: ReaderApp }) {
    // The studio's stab (Ident, OR-4851), drawn by the page before the script, is the one stab of both clients: it plays
    // out over the Spectrum's title as it does over the painted one, and is put away as it ends or at a key or touch
    // (Spectrum.useStab); the machine's own boot is gone with the Kyr studio's mark.
    Spectrum.useStab();
    ZxSound.use(app);
    const pulse = ZxJuice.use(Spectrum.levelled(app), ZxJuice.ms.pulse);
    const template = Spectrum.template(app);
    const air = ZxSky.of(app), mode = ZxColour.mode(app.state.options);
    const colour = { mode, at: { ...air ? { air } : {}, depth: app.state.frame?.screen.place.depth ?? 0 } };
    const warned = Spectrum.warned(app), line = warned.find(w => w.line)?.line ?? ZxConsole.status(app, template);
    Spectrum.useRead(app);
    return <div className="zx-app" data-render="spectrum" data-template={template} data-pulse={pulse || undefined}
      data-weather={air?.weather} data-light={air?.light} data-colour={mode}>
      <ZxConsole.Line.Provider value={line}><ZxSky.Air.Provider value={air}>
        <ZxConsole.Named.Provider value={Spectrum.named(app)}><ZxConsole.Warned.Provider value={warned}>
          <ZxColour.Asked.Provider value={air ? colour : undefined}><Spectrum.Page app={app} /></ZxColour.Asked.Provider>
        </ZxConsole.Warned.Provider></ZxConsole.Named.Provider>
      </ZxSky.Air.Provider></ZxConsole.Line.Provider></div>;
  }
  // The stab drawn by the page before its script, put away as it ends (what is left of it by its own clock:
  // TitlePage.left), at once where it is not being played, or sooner at Escape or a touch on its Skip (as the painted
  // title's: TitlePage.useBeat).
  static useStab() {
    useEffect(() => {
      const early = TitlePage.early(), gone = () => document.getElementById('pre-ident')?.remove();
      if (!early) { gone(); return; }
      const timer = setTimeout(gone, TitlePage.left());
      const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { gone(); } };
      addEventListener('keydown', key);
      return () => { clearTimeout(timer); removeEventListener('keydown', key); };
    }, []);
  }
  // What a press on where one is does: the page of how the company stands (StandingPage, DR-630), over any page of play
  // but itself; nothing before play, nor on a page with no game of its own (ReaderApp.apart).
  static named(app: ReaderApp): (() => void) | undefined {
    const s = app.state;
    return s.phase === 'play' && s.frame && !s.standing && !app.apart ? app.standAt.bind(app, 'first') : undefined;
  }
  // What is amiss, each said once in the page: the engine answering no more, and the one thing to do but wait; an act it
  // refused; and, on every page of play, that the game can no longer be kept, and the save to take instead (OR-11910).
  static warned(app: ReaderApp): ZxWarning[] {
    const s = app.state, said = s.phase === 'play' ? Notices.unkept(s) : undefined;
    const { stalled } = Toast;
    return [...s.stalled ? [{ id: 'stalled', said: stalled.said, line: 'NO ANSWER',
      act: { id: 'begin-again', label: stalled.act, go: app.beginAgain } }] : [],
    ...s.error && !s.stalled ? [{ id: 'error', said: ZxPages.plain(s.error) }] : [],
    ...said ? [{ id: 'unkept', said: ZxPages.plain(said), line: 'NOT KEPT',
      act: { id: 'download', label: Notices.save, go: app.download } }] : []];
  }
  // What was refused is read by the next press, wherever it is, and goes with it: it has no cross of its own.
  private static useRead(app: ReaderApp) {
    const { error } = app.state;
    useEffect(() => {
      if (!error) { return; }
      // From the next press on: never the one it came of, still on its way up the page.
      const read = setTimeout(() => { addEventListener('click', app.dismiss); addEventListener('keydown', app.dismiss); });
      return () => { clearTimeout(read); removeEventListener('click', app.dismiss); removeEventListener('keydown', app.dismiss); };
    }, [error]);
  }
  // A level gained in what was just told, as the engine types the line (Typed's levelled): the console's line pulses
  // once (OR-3057), as a Spectrum game's border answered its moment.
  static levelled(app: ReaderApp): string | undefined {
    const frame = app.state.phase === 'play' ? app.state.frame : undefined;
    return frame?.leaf.exchange?.lines.some(l => l.levelled) ? `level:${frame.screen.elapsed}` : undefined;
  }
  // Which template draws the page now (its status line says it).
  static template(app: ReaderApp): string {
    const s = app.state;
    if (s.phase !== 'play' && s.phase !== 'loading') { return 'page'; }
    if (!s.frame || s.standing || Stage.prologue(app)) { return 'page'; }
    const registered = ZxTemplates.for(app);
    if (registered) { return registered.id; }
    if (ZxMap.raised(app)) { return 'map'; }
    const mode = Stage.mode(app), talk = s.frame.question?.talk;
    return mode === 'fallen' ? 'page' : mode === 'combat' ? 'fight' : mode === 'book' ? 'book' : mode === 'talk' && talk ? talk.trading ? 'trade' : 'talk'
      : 'scene';
  }
  private static Page({ app }: { app: ReaderApp }) {
    const s = app.state;
    switch (s.phase) {
      case 'title': return <ZxScreen.View parts={ZxPages.title(app)} />;
      case 'begin': case 'closed': case 'ball': return <ZxScreen.View parts={ZxPages.begin(app)} />;
      case 'options': return <ZxScreen.View parts={ZxPages.options(app)} />;
      case 'book': return <ZxScreen.View parts={ZxPages.book(app)} />;
      case 'serial': return <ZxSerial.View app={app} />;
      case 'company': return <ZxCreation.View app={app} />;
      case 'loading': return <ZxScreen.View parts={ZxPages.loading(app)} />;
      default: return <Spectrum.Play app={app} />;
    }
  }
  private static Play({ app }: { app: ReaderApp }) {
    if (!app.state.frame) { return <ZxScreen.View parts={ZxPages.loading(app)} />; }
    if (app.state.help) { return <ZxScreen.View parts={ZxPages.keys(app)} />; }
    if (app.state.standing) { return <ZxStanding.View app={app} />; }
    if (Stage.prologue(app)) { return <ZxScreen.View parts={ZxOpening.parts(app)} />; }
    const registered = ZxTemplates.for(app);
    if (registered) { return <registered.View app={app} />; }
    if (ZxMap.raised(app)) { return <ZxScreen.View parts={ZxMap.parts(app)} />; }
    switch (Stage.mode(app)) {
      case 'fallen': return <ZxScreen.View parts={ZxPages.ending(app)} />;
      case 'combat': return <ZxSides.Fight app={app} />;
      case 'book': return <ZxSides.Book app={app} />;
      case 'talk': return <ZxScreen.View parts={!app.state.frame.question?.talk ? ZxPlay.scene(app)
        : app.state.frame.question.talk.trading ? ZxTrade.parts(app) : ZxPlay.talk(app)} />;
      default: return <ZxScreen.View parts={ZxPlay.scene(app)} />;
    }
  }
  // What automation may read of it: each painting filtered, and how long it took (kyrieMono.spectrum); the air drawn,
  // and how long each drawing of it took.
  static inspect() {
    return { timings: [...ZxPainting.timings], sound: ZxSound.inspect(), air: { shown: ZxSky.shown,
      timings: [...ZxSky.timings] } };
  }
  // A capture's (kyrieMono.spectrumSky): an atmosphere held over the engine's, or none to let go.
  static hold(held: Atmosphere | null, lapse = 1) { ZxSky.held = held ?? undefined; ZxSky.lapse = lapse; }
}
