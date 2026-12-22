import { useEffect, useRef, type ReactNode } from 'react';
import type { ReaderApp } from '../reader-app';
import { ChoiceRow } from './choice-row';
import { PageFrame } from '../page-frame';
import { PressGuard } from '../press-guard';
import type { Meeting } from '../../../src/presentation/prologue';
import type { OpeningAsked, OpeningPage } from '../../../src/frame/opening-question';
import type { Choice } from '../../../src/presentation/choice-list';
import { Focusing } from '../../../src/session/focus';
import { Scenery } from '../../../src/ui/scenery';
import { Typography } from '../../../src/presentation/typography';
import { Likeness } from '../../../src/paintings/likeness';

// Which page of the opening is up, and its rows, are the engine's question (OpeningQuestion, OR-2412): a beat (the
// last of them, where no one is met, closing it), the meeting on the road with its answers, or what came of the answer.
// The page keeps no count of its own; it draws the page asked and sends each row's command.

// A new game's opening, before the first place (the owner's OWN-17): the way in painted over the whole screen, and on
// it nothing but the chapter, small and gold, and one paragraph at a time in the origin's own words: why you came,
// then the town coming into sight. A touch anywhere, or Enter, brings the next (said quietly, under the beat, to one
// who has waited on it a while, not knowing the page goes on). Then whoever is met on the road, their likeness in its
// ring, what is going on with them, and what can be done about it, each answer the same key that play's choices are
// (the owner, 7 November: a decision on the road that reveals your character early, and the phases of one design):
// what is chosen is done by the engine as any choice is, and what came of it told. Last, one Go on, the way on as it
// is everywhere. The first aim is no line of the opening: it had come up after the words, faded in over 1.4 s, a notice
// told as if it were narration (the owner's play, 1 December, OR-5140); it is the log's (Prologue.entry) and the
// first place's, which says it once, at once. No book, no ways, nothing of
// yourself: the first page of a story, not of a website. The engine says what it tells (see Prologue); the page only
// draws it, and automation is spared it unless the address asks (?opening), as it is spared the studio's mark.
export class PrologueStage {
  static View({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, { told, page } = PrologueStage.asked(app)!;
    // The way in as its words tell it, and the country the life was chosen over where that is one of its kind, now
    // in focus (see Scenery.approach, and Shell.plate, which draws it); one who begins under a roof walked in by it too.
    const country = Scenery.country(s.setting?.terrain, s.seed);
    // Told over the dark (the lines told while the world was drawn, Told.dark), nothing painted under it.
    const view = frame.screen.dark || told.dark ? undefined : Scenery.approach(frame.screen, country);
    // A page goes on only when the player says so, by its one held Continue (the owner, 16 November: some sign on the
    // screen that input is wanted; nothing goes on by itself, nor at a touch anywhere); a meeting is answered.
    const credit = view && Likeness.credits[view];
    // Its first page's way on, already seen waiting while the world was made (LoadingPage.Waiting), stands as it was.
    const waited = PrologueStage.stood(page) ? ' waited' : '';
    return <PageFrame.View kind="opening" body="prologue-body"
      className={`prologue-page page-${page.kind}${page.kind === 'beat' && !page.last ? '' : ' last'}${waited}`}
      attrs={{ 'data-beat': page.kind === 'beat' ? String(page.at) : page.kind, 'aria-label': 'The opening' }}
      header={page.kind !== 'after' && <p className="kicker chapter kind-opening" data-id="chapter">{Typography.curl(told.title)}</p>}
      narrative={page.kind === 'beat' ? <><p key={page.at} className="beat" data-id="beat" aria-live="polite">
        {told.beats[page.at]}</p></>
        : page.kind === 'meeting' ? <PrologueStage.Met meeting={told.meeting!} /> : <PrologueStage.After app={app} />}
      menu={PrologueStage.menu(app, page)}
      over={credit && <p className="credit" aria-hidden="true">{credit}</p>} />;
  }
  // The opening's painting is the shell's, behind the page (Shell.plate): it rose once, over the dark, as the last step
  // of setting out ran, and is not put up again here (the owner, 18 November, OR-77; M22's second review, OR-43: on a
  // phone the country behind creation had shown, then been replaced).
  // The page's one menu: a meeting's answers, else the engine's one way on (Told.on, OR-1682: "There's no interaction
  // on the introduction page, even an 'okay…'"), on every page read, the last one too. While what was answered on the
  // road is still being told it stands, waiting, and is pressed once it is told (it had not been drawn at all).
  private static menu(app: ReaderApp, page: OpeningPage): ReactNode {
    const asked = PrologueStage.asked(app)!, on = asked.rows[0]!;
    if (page.kind === 'meeting') { return <PrologueStage.Answers app={app} rows={asked.rows} />; }
    if (page.kind === 'beat' && !page.last) {
      return <PrologueStage.Continue key={`on${page.at}`} action="beat" label={on.label}
        then={() => PrologueStage.next(app)} />;
    }
    return <PrologueStage.Continue action={on.id} label={on.label} waiting={!!app.state.pending}
      then={() => PrologueStage.done(app, true)} />;
  }
  // The opening as the engine asks it, while it is told (Question.opening).
  static asked(app: ReaderApp): OpeningAsked | undefined {
    const asked = app.state.phase === 'play' ? app.state.frame?.question?.opening : undefined;
    if (asked) { PrologueStage.seen(asked.page, !!app.state.pending); }
    return asked;
  }
  // When each page of the opening was first drawn ready to be gone on from, so that it is read before it is gone on
  // from (OR-7269; the owner's play, 2 December: the opening's last page "says something but I completely miss it; it's
  // way too quick"): the hold was counted from the press that asked for the page, never from its coming, and what came
  // of the answer on the road had no hold at all, so that a second click of the hand that answered took its Go on as
  // soon as the answer came.
  private static shown = { page: '', at: 0 };
  private static seen(page: OpeningPage, pending: boolean) {
    const key = page.kind === 'beat' ? `beat:${page.at}` : pending ? '' : page.kind;
    if (key && key !== PrologueStage.shown.page) { PrologueStage.shown = { page: key, at: performance.now() }; }
  }
  // Whether the page up has been shown long enough to have been read (its first page, already seen waiting while the
  // world was made, has been).
  static read(app: ReaderApp): boolean {
    const page = PrologueStage.asked(app)?.page;
    if (PrologueStage.stood(page)) { return performance.now() - PrologueStage.since >= PrologueStage.instant; }
    return performance.now() - PrologueStage.shown.at >= PrologueStage.held();
  }
  static page(app: ReaderApp): OpeningPage { return PrologueStage.asked(app)!.page; }
  // What is going on with whoever is met, as narration: prose, no portrait or name set over it (OR-6401); the answers
  // under it, the keys' digits theirs, as in play.
  private static Met({ meeting }: { meeting: Meeting }) {
    return <p className="beat meeting" data-id="meeting" aria-live="polite">{meeting.text}</p>;
  }
  private static Answers({ app, rows }: { app: ReaderApp; rows: Choice[] }) {
    return <ol className="answers acts column" aria-label="What you do">
      {rows.map((c, i) => <li key={c.command}>
        <ChoiceRow.Button data={{ choice: c.command!, action: 'answer' }} act={c.command!}
          onClick={() => PrologueStage.answer(app, c)} label={Typography.curl(c.label)} number={i + 1} />
      </li>)}
    </ol>;
  }
  // What came of the answer, told as the engine told it, under what was chosen; then the way on.
  private static After({ app }: { app: ReaderApp }) {
    const s = app.state, exchange = s.pending ? undefined : s.frame?.leaf.exchange;
    // One account of what was done (the owner, 17 November, D): the act's own telling, not what was chosen said again
    // over it, nor the state it left told after it (the cart square on the road, after the telling of its coming out of
    // the ditch); its dice the engine's log's, never a die of the page's own to open (OR-2081); what is known now the
    // Book's news (News), not a line here.
    const lines = exchange?.lines ?? [], told = lines.some(l => l.kind === 'telling' || l.kind === 'speech');
    const said = lines.filter(l => l.kind !== 'roll' && !(told && l.kind === 'change'));
    return (<>
      {s.pending && <p className="said waiting">{Typography.curl(s.pending.said)}</p>}
      {said.map((l, i) => <p key={i} className={`beat outcome ${l.kind}`}>{l.text}</p>)}
    </>);
  }
  // The one way on from a page of the opening, in the engine's words: a row taken at a press (OR-169: no long presses;
  // it had been held), the keys on it from the start, and nothing goes on by itself (the owner, 16 November). Waiting,
  // it stands and cannot yet be pressed.
  static Continue({ action, then, label, waiting }: { action: string; then: () => void; label: string;
    waiting?: boolean }) {
    const ref = useRef<HTMLButtonElement>(null);
    useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
    return <ChoiceRow.Button ref={ref} className="go-on" data={{ action }}
      own={{ 'data-nav': true, ...waiting ? { disabled: true, 'aria-busy': true } : PressGuard.once(then) }}
      plain="neutral" label={label} />;
  }
  // An answer to the meeting, done as any choice is (and timed so); the engine's next page is what came of it.
  static answer(app: ReaderApp, choice: Choice) {
    if (app.state.pending || PrologueStage.asked(app)?.page.kind !== 'meeting') { return; }
    app.setState({ beat: performance.now() });
    app.act(choice.command!, choice.label);
  }
  // How long a beat is shown before anything goes on from it: as long as its way on takes to appear (see stage.css),
  // so that it is read (two Enters, or two taps, had gone past the second beat unread: the opening's critique); where
  // motion is unwanted, and the way on is there at once, only long enough that one press is not taken for two.
  static readonly hold = 1400;
  // Whether the opening's first page was shown waiting while the world was made, its row seen (LoadingPage.Waiting).
  static waited = false;
  // Or drawn at the press that set out, from a first frame kept (KeptStart, OR-10400): its words and its way on stand
  // together at once, as they do when the page has waited, and a press on it is taken as soon as it cannot be the
  // press that set out, made twice. since: when it was drawn so.
  private static since = 0;
  static standing(): void { PrologueStage.waited = true; PrologueStage.since = performance.now(); }
  private static stood(page?: OpeningPage): boolean {
    return PrologueStage.waited && page?.kind === 'beat' && page.at === 0;
  }
  static readonly instant = 300;
  // The next page, the engine's (its row's command); after the last, the place. A meeting is answered, not passed by a
  // touch (Esc still goes on).
  static next(app: ReaderApp) {
    const s = app.state, asked = PrologueStage.asked(app), page = asked?.page;
    const held = PrologueStage.stood(page) ? 0 : PrologueStage.held();
    if (!asked || performance.now() - (s.beat ?? 0) < held || !PrologueStage.read(app)
      || page?.kind === 'meeting' || s.pending) {
      return;
    }
    PrologueStage.waited = false;
    if (page?.kind === 'beat' && !page.last) {
      app.setState({ beat: performance.now() });
      app.act(asked.rows[0]!.command!, asked.rows[0]!.label);
    } else { PrologueStage.done(app, true); }
  }
  // Straight on into play, whatever page it is at (Esc): the engine's focus:place, which tells the place without what
  // came of the answer on the road (told on the opening's last page).
  // pressed: by its way on, which waits until the page is read (Esc goes on at once: it is meant).
  static done(app: ReaderApp, pressed = false) {
    const asked = PrologueStage.asked(app);
    if (!asked || app.state.pending || (pressed && !PrologueStage.read(app))) { return; }
    PrologueStage.waited = false;
    // What it told, and whether its last page said the first goal, the session keeps as it goes on (Focus.opened), the
    // first place telling neither again (SceneTold, OR-2413).
    app.act(`${Focusing.prefix}place`, asked.told.on.label);
  }
  // The opening's keys: on, a digit for an answer, Esc straight on; nothing reaches the place's choices under it.
  static key(app: ReaderApp, key: string, held: boolean): boolean {
    const page = PrologueStage.page(app), n = Number(key);
    // Going on is the Continue's: Enter or Space on it is its own press (the button's), and a key elsewhere puts the
    // keys on it, and does nothing.
    if (/^(Enter| |ArrowRight|ArrowDown)$/.test(key)) {
      const on = document.querySelector<HTMLElement>('.prologue-page .go-on');
      if (on && document.activeElement === on && (key === 'Enter' || key === ' ')) { return false; }
      if (on && document.activeElement !== on && !held) { on.focus({ preventScroll: true }); }
      return true;
    }
    if (key === 'Escape') { PrologueStage.done(app); return true; }
    const choice = page.kind === 'meeting' && n >= 1 ? PrologueStage.asked(app)!.rows[n - 1] : undefined;
    if (choice) { PrologueStage.answer(app, choice); }
    return /^([1-9]|ArrowUp|ArrowLeft)$/.test(key);
  }
  private static held(): number {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? PrologueStage.instant
      : PrologueStage.hold;
  }
}
