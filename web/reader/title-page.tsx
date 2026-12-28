import { useEffect, useState, type ChangeEvent } from 'react';
import type { ReaderApp } from './reader-app';
import { Toast } from './toast';
import { Identity } from '../../src/presentation/identity';
import { Ident } from './ident';
import { createPortal } from 'react-dom';
import { ChoiceRow } from './stage/choice-row';
import { PageFrame } from './page-frame';
import { BeginMenu } from './begin-menu';
import { PressGuard } from './press-guard';
import { OpeningPages, type PageRow } from '../../src/creation/opening-pages';
import { Embers } from './embers';
import { Glyphs } from './creation/glyphs';
import { PageActs } from './page-acts';

type Beat = 'ident' | 'reveal' | 'ready';

// The title, the first page of the game's own language (the owner, 14 November, TO-01..03: "a quiet, extremely
// legible foreground over a deeper, more complex, subtly moving background"). Once a session the studio's stab, the
// prismatic wizard (Ident), plays and goes out to the dark; then the title is simply there, whole, at once: its name,
// its rows and its rail never one before another and never faded up (the owner's play, 30 November, night: "I saw
// options before the rest of the UI faded in … animation should be sparing and transparency double so — fine to fade
// the painting from black"; OR-4852), and only the embers come up out of the dark behind it. The title is the engine's
// page (OpeningPages.title, OR-382), drawn in the one frame as any page is: the embers its backdrop, low on the page, and
// on the screen's middle the game's name over its two rows, New Game and Continue where a kept game can be taken up
// (OR-4850: "New and Continue should be the stars of the show"), in words with no box about them, lit at once by its
// mark when the hand or the keys are on it; a kept game that could not be opened said under them in
// a plain line; and on the rail at the corner, where a player's book sits in play, the engine's two quiet marks, Options
// (a hammer) and the encyclopedia (a book). Any key or touch skips the stab straight to the way in.
// One who asks for less motion is shown the title at once. Nothing here says how a country is made; a save brought
// from elsewhere is Options'; the campaigns for testing are the address's (?campaign=), no list of the title's. The
// names shown are the game's (src/presentation/identity.ts).
export class TitlePage {
  static View({ app }: { app: ReaderApp }) {
    const s = app.state, query = app.props.query;
    const named = Identity.named(query), [beat, skip] = TitlePage.useBeat(query.has('ident'));
    // The title is the engine's page (OpeningPages.title, OR-382): its rows, its heading and its backdrop.
    const page = OpeningPages.title(app.opening.kept()), first = page.chosen, [active, activate] = useState(first);
    // The way the hand or the keys are on, marked at once by the reticule, the one sign of focus; the sky is still.
    const item = (way: string) => ({ 'data-nav': true, onMouseEnter: () => activate(way), onFocus: () => activate(way),
      'data-considered': active === way || undefined, 'aria-current': active === way || undefined, 'data-way': way });
    // The keys are on Play as soon as it is offered, not one Tab away: Enter on it plays (M22: Enter on the lit row
    // had done nothing). And again on coming back from how a new game begins (Escape).
    useEffect(() => {
      if ((beat === 'reveal' || beat === 'ready') && s.phase === 'title') { TitlePage.focus(first); }
    }, [beat, first, s.phase]);
    // A new game asks first how it begins, where Play stood (see BeginMenu).
    // Quit's page is the dark alone (OpeningPages.closed): the embers gone out.
    const over = ['begin', 'closed', 'ball'].includes(s.phase), asked = over ? BeginMenu.page(app) : page;
    return <PageFrame.View kind="title" className={`opening title-page beat-${beat}`}
      attrs={{ 'data-mode': over ? s.phase : 'title' }}
      body="title-main" hidden={beat === 'ident'}
      backdrop={beat !== 'ident' ? asked.hints.backdrop : undefined} sparks={asked.hints.sparks}
      background={beat === 'ident' && !TitlePage.early() && <Ident.View game={named.game} studio={named.studio} />}
      // The game's name, and the ways in under it, in words: nothing else (the owner, 27 December: "a very simple layout,
      // it's currently too noisy and chaotic"; OR-12571). How a new game begins asks in its place (BeginMenu), the name
      // not kept over it.
      menu={over ? <BeginMenu.View app={app} /> : <nav className="title-menu simple" aria-label={page.ask}>
        {page.hints.heading === 'name' && <TitlePage.Name game={named.game} />}
        <ul>{page.rows.map(row => <li key={row.id}>{TitlePage.row(app, row, item)}</li>)}</ul>
        {page.told && <p className="title-told" data-id="refused" role="status">{page.told}</p>}
      </nav>}
      // The engine's rail (OpeningPages.rail): Options and the encyclopedia, marks at the corner, never rows.
      rail={!over && page.rail?.length ? <nav className="title-rail" aria-label="Options and the encyclopedia">
        {page.rail.map(row => TitlePage.mark(app, row, item))}</nav> : undefined}
      over={<>{beat === 'ident' && <TitlePage.Skip skip={skip} />}
        <Toast.View app={app} /></>} />;
  }
  // The game's name as the title sets it: in lower case with its stop, in the serif, and a name longer than the game's
  // (?name=) set smaller, so that none runs past the window.
  static Name({ game }: { game: string }) {
    const name = `${game.toLowerCase()}.`, size = Math.floor(Math.min(1, Identity.game.length / game.length) * 100);
    return <h1 className="mark" aria-label={Identity.spoken(game)}><span style={{ fontSize: `${size}%` }}>{name}</span></h1>;
  }
  // A row of the title's page as the engine gives it, a way in, sending its act (PageActs); what it does said to a
  // pointer and a reader only, never a line of its own.
  static row(app: ReaderApp, row: PageRow, item: (way: string) => Record<string, unknown>) {
    const own = { ...item(row.id), ...row.said ? { 'aria-label': row.said } : {} };
    return <ChoiceRow.Button className="way-in" data={{ action: row.id }} label={row.label}
      plain={row.every ? 'every' : 'neutral'} own={{ ...PressGuard.once(PageActs.take(app, row)), ...own }} />;
  }
  // A mark of the title's rail (OpeningPages.rail): the engine's row drawn as play's rail draws its book, its emblem in
  // a quiet round, its words said to a pointer and a reader, sending its act. Neutral: it is no opportunity.
  static mark(app: ReaderApp, row: PageRow, item: (way: string) => Record<string, unknown>) {
    return <button type="button" key={row.id} className="rail-mark title-mark" data-control="title-mark"
      data-action={row.id} {...item(row.id)} aria-label={row.said ?? row.label}
      {...PressGuard.once(PageActs.take(app, row))}>
      {row.glyph && <Glyphs.View id={row.glyph} className="rail-glyph" />}</button>;
  }
  static focus(way: string) {
    if (!document.activeElement || document.activeElement === document.body) {
      document.querySelector<HTMLElement>(`[data-way="${way}"]`)?.focus({ preventScroll: true });
    }
  }
  // The title's embers (see Embers), by its old name: what the specs and the loading page draw.
  static readonly Motes = Embers.View;
  // How long the embers take to come up behind the title (the title itself is there at once).
  static readonly reveal = 2600;
  // Where the opening has got to: the stab once a session (and when the address asks, ?ident), going out to the
  // dark, then the title, there at once, its embers coming up behind it; skipped by any key or touch, and never shown
  // to one who asks for less motion or to automation. Coming back to the title within the page (from Options) it is
  // simply there. The key or touch that skips does nothing else: the ways in are under a finger before they are seen (Begin's row is the menu's width,
  // just below the screen's middle, where a thumb falls), and a touch's click comes after its pointerdown whatever
  // that pointerdown's handler does, so the click is swallowed too (TitlePage.swallow).
  static useBeat(asked: boolean): [Beat, () => void] {
    const [beat, go] = useState<Beat>(() => TitlePage.first(asked));
    useEffect(() => {
      // The page's own mark is the title's to put away: as the mark ends, or at once where it is not being played.
      if (beat !== 'ident' || !TitlePage.early()) { document.getElementById('pre-ident')?.remove(); }
      if (beat === 'ready') { return; }
      // The mark drawn by the page before the script (SiteBuild.mark) has been playing since it was first painted:
      // what is left of it, by its own animation's clock, not the whole again (and never by the page's age: on a slow
      // or cold load it was painted a second or more after the page began, and the title had cut it short).
      const left = TitlePage.left();
      const next: Record<Beat, [Beat, number]> = { ident: ['reveal', left], reveal: ['ready', TitlePage.reveal],
        ready: ['ready', 0] };
      const [to, after] = next[beat], timer = setTimeout(() => go(to), after);
      // A touch on a way in already coming up (the reveal) is that way, at once (the owner, 6 November: New Game in
      // one click); anything else only brings the ways in.
      const skip = (e: Event) => {
        // The studio's mark plays whole unless it is skipped on purpose: held at its Skip, or Escape (the owner, 17
        // November: a stray touch had cut it, or landed on New game).
        if (beat === 'ident' && !(e instanceof KeyboardEvent && e.key === 'Escape')) { return; }
        if (beat === 'reveal' && e.type === 'pointerdown' && TitlePage.reveals(e)) {
          go('ready'); return;
        }
        // And the keys' Enter or Space on the way they are on, as it comes up: that way's press, as a hand's would be.
        if (beat === 'reveal' && e instanceof KeyboardEvent && (e.key === 'Enter' || e.key === ' ')
          && document.activeElement?.closest('.way-in')) { go('ready'); return; }
        e.stopImmediatePropagation(); e.preventDefault();
        if (e.type === 'pointerdown') { TitlePage.swallow(); }
        go('ready'); };
      window.addEventListener('keydown', skip, { capture: true });
      window.addEventListener('pointerdown', skip, { capture: true });
      return () => { clearTimeout(timer); window.removeEventListener('keydown', skip, { capture: true });
        window.removeEventListener('pointerdown', skip, { capture: true }); };
    }, [beat]);
    return [beat, () => { TitlePage.swallow(); go('ready'); }];
  }
  // Skip: a small reticle at the foot of the corner and the word, quiet, done at a press (OR-169: no long presses; it
  // had been held). A touch anywhere else leaves the studio's mark playing (see useBeat), so nothing meant for
  // anything else cuts it short.
  // On the page itself, beside the early mark (which is the page's, not the app's: SiteBuild.mark), so that it stands
  // above it.
  static Skip({ skip }: { skip: () => void }) {
    const button = <button type="button" className="skip-mark" data-action="skip" aria-label="Skip"
      {...PressGuard.once(skip)}><i className="skip-ring" aria-hidden="true" /><span>Skip</span></button>;
    return typeof document === 'undefined' ? button : createPortal(button, document.body);
  }
  // The click that follows a pointerdown which skipped the opening, wherever it lands, is the skip's, however long the
  // press was held: it is eaten if it comes before a moment after the press is let go (or the touch is cancelled), and
  // a new press ends the watch at once.
  private static swallow() {
    let timer = setTimeout(() => done(), 5000);
    const eat = (e: Event) => { e.stopImmediatePropagation(); e.preventDefault(); done(); };
    const soon = () => { clearTimeout(timer); timer = setTimeout(() => done(), TitlePage.swallowed); };
    const watch: [string, (e: Event) => void][] = [['click', eat], ['pointerup', soon], ['pointercancel', soon],
      ['pointerdown', () => done()]];
    const done = () => {
      clearTimeout(timer);
      for (const [type, on] of watch) { window.removeEventListener(type, on, true); }
    };
    for (const [type, on] of watch) { window.addEventListener(type, on, true); }
  }
  // How much of the studio's mark is still to play: by the early mark's own animations (the furthest along of them),
  // the whole where none has started yet, or where there is no early mark.
  static left(): number {
    const el = TitlePage.early(), played = el?.getAnimations?.({ subtree: true })
      .map(a => Number(a.currentTime ?? 0)).reduce((m, t) => Math.max(m, t), 0) ?? 0;
    return Math.max(0, Ident.length - played);
  }
  // The studio's mark drawn by the page itself before the script, where it is being played (see SiteBuild.mark).
  static early(): HTMLElement | null {
    const el = typeof document === 'undefined' ? null : document.getElementById('pre-ident');
    return el && !document.documentElement.classList.contains('no-pre-ident') ? el : null;
  }
  // How long after the press is let go its click may still come, in milliseconds.
  static readonly swallowed = 350;
  // The reveal may leave the title's ways under a hand. A rail mark is a way too: let its click answer the mark, rather
  // than swallowing the first press as though it had only skipped the reveal.
  static reveals(e: Event): boolean {
    return !!(e.target as Element | null)?.closest?.('.way-in, .title-mark');
  }
  private static shown = false;
  // The beat the title begins at, by the engine's rule (OpeningPages.stabbed): the studio's mark where the engine is
  // starting with the page and the mark is to be played; the title coming up where it is starting but the mark was
  // seen this session; at once where the engine is running already (the title come back to) or less motion is asked
  // for, or automation drives it unasked.
  private static first(asked: boolean): Beat {
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const starting = !TitlePage.shown, automation = !!navigator.webdriver;
    TitlePage.shown = true;
    if (!starting || still || (automation && !asked)) { return 'ready'; }
    let seen = false;
    try { seen = sessionStorage.getItem('kyrie.ident') === '1'; sessionStorage.setItem('kyrie.ident', '1'); } catch { /* no storage */ }
    return OpeningPages.stabbed({ starting, seen, asked, still, automation }) ? 'ident' : 'reveal';
  }
  static load(app: ReaderApp, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) { void file.text().then(text => app.opening.resume(text)); }
  }
}
