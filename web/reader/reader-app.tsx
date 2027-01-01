import { PlanTold } from '../../src/frame/plan-told';
import { RehearsalRows } from '../../src/presentation/rehearsal-view';
import { Followed } from './followed';
import type { BookData } from '../../src/presentation/books';
import { BooksSeasoned } from './books-seasoned';
import type { OptionsAt } from '../../src/creation/opening-pages';
import { Failure } from './failure';
import { News, type Item } from './news';
import { MapView } from './map-view';
import { Component, type ReactNode } from 'react';
import type { Choice } from '../../src/presentation/choice-list';
import type { Glance } from '../../src/presentation/glance-types';
import type { Catalog, CompanyView, Entry, Frame, Member, Message, Setting } from '../../src/creation/protocol';
import { EngineClient } from './engine-client';
import { ZxAttention } from './spectrum/zx-attention';
import { JourneyCourse } from './journey-course';
import { MenuModel, type Menu, type Travel, type View } from '../../src/frame/menu-model';
import { WorldStage } from './stage/world-stage';
import { Explorer, type Part } from './stage/explorer';
import { LensHeld } from './stage/lens-held';
import { Held } from './stage/held';
import type { Lens } from '../../src/presentation/glance-types';
import { TalkLines } from '../../src/frame/talk-lines';
import { TalkQuestion } from '../../src/frame/talk-question';
import { StandingRow } from '../../src/frame/standing-row';
import type { StandingAt } from '../../src/creation/standing-page';
import { WayOut } from '../../src/frame/way-out';
import { ThingAsked } from '../../src/frame/thing-asked';
import { Focusing } from '../../src/session/focus';
import { Grave } from '../../src/presentation/grave';
import type { Attention } from '../../src/presentation/attending';
import { Surfaces } from '../../src/presentation/surfaces'; import { Earned } from 'kyr-lang';
import type { Screen } from '../../src/presentation/screen-types';
import { ReaderStore, type SavedGame } from './reader-store';
import { WorldVault } from './world-vault';
import { ReaderKeys } from './reader-keys';
import { PressGuard } from './press-guard';
import { KeyLabels } from './key-labels';
import { Tone } from './instrument/tone';
import { ReaderOpening } from './reader-opening'; import { KeptStart } from './kept-start';
import { Timings } from './timings'; import { FightRefresh } from './fight-refresh';
import { TitlePage } from './title-page';
import { CampaignPage } from './campaign-page';
import { CompanyPage } from './company-page';
import { ComposedCreation } from './creation/composed-creation';
import { LoadingPage } from './loading-page';
import { PlayPage } from './play-page';
import { OptionsPage } from './options-page';
import { BookPage } from './book-page';
import { ReaderOptions, type Options } from './reader-options';
import { EncyclopediaOverlay } from './encyclopedia-overlay';
import { Shell } from './shell';
import { Spectrum } from './spectrum/spectrum';
import { ZxPlay } from './spectrum/zx-play';
import { PageActs } from './page-acts';
import { Stage } from './stage/stage';
import { FightPlay } from './stage/fight-play';
import { Attending } from '../../src/presentation/attending';
import { ArmedRow } from '../../src/frame/armed-row';
import { OpeningPages } from '../../src/creation/opening-pages';
import { QuestionMenu } from '../../src/frame/question-menu';
import { HeroPage } from '../../src/frame/hero-page';
import { SheetApart } from '../../src/frame/sheet-apart';
import { AsideStands } from './aside-stands';
import { AsideView } from './aside-view';
import { SheetRows } from './sheet-rows';
import { GlanceStage } from './stage/glance';
import { Folds } from './folds';
import { FlightRecorder } from './flight-recorder';
import { ChartHeld } from './chart-held'; import { HexHeld } from './hex-held';
import type { Stall } from './engine-watchdog';
import { AuthorLink } from './author-link';
import { SerialSet, type SerialOn } from './serial-set';
import { SerialStageView } from './serial-stage';
import type { Authoring } from '../../src/presentation/source-links';

// begin: how a new game begins, asked over the title (see FirstChoice); closed: the game put away by Quit
// (OpeningPages.closed); book: a page of the encyclopedia in the frame (BookPages, OR-2514).
export type Phase = 'title' | 'begin' | 'closed' | 'ball' | 'options' | 'book' | 'serial' | 'campaigns' | 'company' | 'loading' | 'play';
// Where the company last chose in a fight: how many exchanges had been told, and how each fighter then stood, so the
// page can show what happened since and what each blow took; and how the company stood as it began, for what the fight
// cost it (see FightStage.Aftermath).
// low: the least each of the company came to in it, so that one hurt and healed is not said to be unhurt.
export interface FightMark {
  seen: number; hp: Record<string, number>; first: boolean; began?: Record<string, number>; low?: Record<string, number>;
  // The aim followed as the fight began (see FightStage.Aftermath).
  aim?: string;
  // Which fight it is of those come to one upon another (a rehearsal begun again): each opens its page anew (Stage).
  bout?: number;
}
export interface AppState {
  // The engine stalled, as the watchdog tells it (OR-9661): said over the page, with a way to begin again.
  stalled?: Stall;
  phase: Phase; catalog?: Catalog; saved?: SavedGame; options: Options;
  campaign: string; seed: string; setting?: Setting; party: Member[]; preview?: CompanyView; editing: number;
  origin?: string;
  // Where making a life stands, as the engine holds it (EngineCreation, TB-09): its steps, their cards (the four it
  // leads with first), which is chosen, and whom the choices have made. In a drawn country the page shows it and
  // sends back each choice; it decides no step, no card's place and nothing a choice settles.
  creation?: import('../engine/engine-creation').CreationState;
  // The card committed at a step whose next hangs on it, held taken until the engine answers: no other press is taken
  // meanwhile (the owner, 18 November: the sign and the life needed several long presses; "long-press commitment
  // should feel secure").
  waiting?: string;
  // An encyclopedia entry open over the game, by its address (see EncyclopediaOverlay).
  entry?: string;
  // Where in the encyclopedia's own pages the book phase stands, as the engine's act said (BookPages.page).
  book?: string;
  // The encyclopedia's content, every entry a page of its own, once fetched (BookContent, OR-8504).
  bookData?: BookData;
  // Where the author's checkout is, as the author's own server told it (AuthorLink, OR-9994); never on Pages.
  authoring?: Authoring;
  // The part of Options turned to (OpeningPages.options, OR-8546): its first page where none is said.
  optionsAt?: OptionsAt;
  // The page before play Options was opened over, where that is not the title: its Back's (PageActs.options).
  over?: Phase;
  // The crystal ball's report, as the engine read it (CrystalBall), and what was last done with it.
  ball?: { report: string[]; done?: 'copy' | 'record' };
  // The episode on the set, while the serial is the page (SerialSet, DR-393).
  serial?: SerialOn;
  // The party's aside unfolded: play's, or the one before play, each put away or left open apart (AsideStands).
  aside?: 'play' | 'before';
  // The frame whose words opened it at the aim (AsideStands.at): the aim is lit in it until play goes on.
  lit?: Frame;
  // The page of how the company stands, up over play in a dress with no aside (StandingPage, DR-630).
  standing?: StandingAt;
  // Whether the protagonist's name is one the player wrote: a name drawn for them is drawn again for a new people.
  named?: boolean;
  // Someone who died in this country before, whom it will remember when it is begun again.
  memorial?: import('../../src/memorial').Memorial;
  frame?: Frame; view: View; cursor: number; hovered?: string; member: string;
  // The page of the open sheet's own menu that is shown (SheetMenu, OR-8545): its first where none is said.
  sheet?: string;
  // The aim the player follows, chosen in the Notes (see Followed).
  // When the page of a new game's opening up came (its page and the opening itself are the engine's question:
  // OpeningQuestion, OR-2412), so that it is read before it is gone on from (see PrologueStage.next).
  beat?: number;
  // Whether the company is setting out from the choice of a life: the page says only that, over the country.
  leaving?: boolean;
  // The way in, coming up behind the last of setting out before the opening begins over it (see Shell.plate).
  approach?: string;
  // Whether the world map is up: the one map, the whole stage. Play begins on it; coming into open country raises it;
  // entering a place, or doing anything where the company is, puts it away (the owner, 4 November, late: one map,
  // never a second view of it with a sidebar).
  outdoors?: boolean;
  // What is chosen on the map, and where the company stood when it was chosen (a choice made at one place is let go
  // of at the next): chosen on the map itself, or by the Notes, opening it on an aim's place (see chart).
  charted?: { at: string; id?: string };
  // The page of the map's menu's places shown (MapMenu: More places…, OR-152).
  mapPage?: number;
  // What is opened over a place at rest, if anything (see Explorer): the wayfinder, what is at hand, a wait, or
  // everyone here the picture has no room for; and whether what is told in it is what came of something done there
  // (it stays open over what was done to a thing or a wait, and closes on going anywhere).
  // carried: it is the lens the player had on already, turned on again over what the engine tells next (LensHeld).
  exploring?: Part; kept?: boolean; carried?: boolean;
  // What is focused in the lens turned on, outermost first: a thing that did not fit its four, then a run of its acts
  // alike (a riddle's words): see LensFocus.
  focused?: string[];
  // The page of the lens's question shown, at what is focused (LensQuestion.key): the first where none is said.
  paged?: number;
  // A journey made on the map: the way it went, to the hex it came to (the town, or where on the road it was stopped),
  // your mark walking it before what came of it is told, and told when it has (see JourneyCourse).
  walking?: { way: number[]; done: () => void; known?: number[] };
  // The choices that are open, showing what can be done with them (what to say to someone, what to buy).
  open: string[];
  // Whether the keys are being used: only then is the choice they are on shown.
  keyed?: boolean;
  // What is under way, as it is said; a journey, by what way (where it is known), and that it is one.
  // taken: the choice it was, drawn taken while the engine answers.
  pending?: { said: string; travel?: Travel; going?: boolean; taken?: string };
  // Whether the likenesses of who is here are shown (the talk lens, see SceneRail.Talk): put away while Go or Look is
  // open, whose lenses stand where they do.
  talking?: boolean;
  // The place where the folded lenses were taken up (Folded, OR-1084), or folded where the engine had them unfolded
  // (OR-1880): the engine's word holds again at another.
  rail?: string; folded?: string;
  fight?: FightMark;
  stage: string; error: string; help: boolean;
  // How far through the stage the engine has got, where it can say (see the progress message).
  step?: [number, number];
  // The whole story so far, asked for when the Story is opened (frames carry only its last entries).
  story?: Entry[];
  // What the Book holds that has not been read there (see News), and what it opened on when last opened.
  news?: Item[]; reading?: Item[];
  // That the last game could not be kept: in the engine's words where the engine could not keep it (KeepFailure),
  // else this browser's storage refused it (see ReaderStore.write).
  unkept?: string | true;
}

// The page. The engine decides everything that happens; this keeps what is on show, which choice the keys are on,
// what is open, and what is under way, and turns keys, clicks and the engine's frames into state.
export class ReaderApp extends Component<{ query: URLSearchParams }, AppState> {
  // The lens the player holds over the scene, as the session last had it (LensHeld, OR-8539).
  lens?: Lens;
  readonly engine = new EngineClient(this.listen.bind(this));
  readonly keys = new ReaderKeys(this);
  readonly opening = new ReaderOpening(this);
  readonly charts = new ChartHeld(this);
  // The page's own start (the catalog read, the new game's country asked for), which automation waits on before the
  // engine's own idle (OR-121: the title is up before the country is asked for).
  booted: Promise<void> = Promise.resolve();
  override state: AppState = ReaderApp.initial(ReaderStore.read(), this.props.query);
  protected static initial(saved?: SavedGame, query?: URLSearchParams): AppState {
    // A world of its own named in the address opens on its own way in, never first on this game's title (OR-8618).
    const opening = !!query?.get('campaign');
    return { phase: opening ? 'loading' : 'title', options: ReaderOptions.read(query), campaign: '', seed: '', party: [],
      editing: -1, view: 'here', cursor: 0, open: [],
      member: '', stage: opening ? 'Opening the campaign' : '', error: '', help: false, ...saved ? { saved } : {} };
  }
  override componentDidMount() {
    window.addEventListener('keydown', this.keys.press);
    this.engine.watchdog.onStall = stalled => { this.setState({ stalled }); };
    // The row the Spectrum lights told to the session's attention, and drawn from it (OR-8430).
    ZxAttention.tell = this.engine.request.bind(this.engine);
    // A press taken once, on the screen it was made on (IG-17, IG-18).
    // The screen a press is taken on: the frame, or the phase before one; a page of the opening is a screen of its own
    // (they share one frame).
    PressGuard.attach(() => {
      const opening = this.state.frame?.question?.focus;
      return opening?.kind === 'opening' ? `opening:${opening.page}${opening.answered ? ':answered' : ''}`
        : ReaderApp.shown(this.state.frame) ?? this.state.phase;
    });
    // The keys' labels shown to a hand that can press them, on every page (OR-1560).
    KeyLabels.attach();
    ReaderOptions.apply(this.state.options);
    AuthorLink.probe(this);
    this.booted = this.boot();
  }
  override componentWillUnmount() { window.removeEventListener('keydown', this.keys.press); }
  // What a page opened from another, with no game of its own in it, does otherwise (TrialReader): how it begins, a row
  // that is its own to take, and that there is somewhere it is left for, in place of the party's aside.
  readonly apart: boolean = false;
  protected boot(): Promise<void> { return this.opening.boot(); }
  protected taken(row: Choice): boolean { return !row; }
  leave(): void { if (Spectrum.dressed(this)) { this.standAt('first'); } else { this.aside(); } }
  private lit?: number | undefined;
  // A new place opens at the top; what came of something done at the same place is in view where it is told; the
  // choice the keys are on is brought into view with them.
  override componentDidUpdate(_props: unknown, prev: AppState) {
    const frame = this.state.frame;
    if (frame && ReaderApp.shown(prev.frame) !== ReaderApp.shown(frame)) {
      performance.mark('page:drawn'); FlightRecorder.presented();
      Timings.painted(frame);
      PressGuard.changed();
      // The keys rest on what the page marks first, not on whatever is drawn first (the owner, 4 November: the first
      // option lit while another was the aim's).
      const top = this.state.keyed ? GlanceStage.top(this) : -1;
      if (top > 0 && this.state.cursor === 0) { this.lit = top; this.setState({ cursor: top }); }
      if (!prev.frame || frame.combat || prev.frame.combat || prev.frame.screen.place.id !== frame.screen.place.id) {
        ReaderApp.top();
      }
    }
    // So does someone or something turned to (a phone kept the place's scroll, and opened a portrait at its chest).
    const [was, now] = [ReaderApp.attending(prev), this.attention];
    if (now.kind !== 'place' && (was.kind !== now.kind || was.id !== now.id)) { ReaderApp.top(); }
    if (was.kind !== now.kind || ('id' in was && 'id' in now && was.id !== now.id)) { PressGuard.changed(); }
    if (prev.cursor !== this.state.cursor && prev.frame === frame && this.state.keyed && !this.state.hovered) {
      // On the sheet raised over a place, when it is there too (a way rowed under the glance and among every way).
      const at = `[data-action="choice"][data-index="${this.state.cursor}"]`;
      const chosen = document.querySelector<HTMLElement>(`[aria-modal="true"] ${at}`) ?? document.querySelector<HTMLElement>(at);
      chosen?.focus({ preventScroll: true });
      // Lit by the page as it came, it moves nothing: a talk whose last row was the aim's had opened with its first words
      // off the top (OR-11372).
      if (this.lit !== this.state.cursor) { chosen?.scrollIntoView({ block: 'nearest' }); }
      this.lit = undefined;
    }
  }
  // What is drawn anew when a frame comes, and stands while its map's chart is laid on it (ChartHeld).
  static shown(frame?: Frame): unknown { return FightPlay.page(frame?.combat) ?? frame?.combat ?? frame?.leaf; }
  // The page, and each leaf of it that scrolls, back at its top.
  static top() {
    window.scrollTo({ top: 0 });
    const leaves = '.leaves, .verso, .recto, .scene, .on-pane, .ways-all, .book, .lines, .told-col';
    for (const leaf of document.querySelectorAll<HTMLElement>(leaves)) { leaf.scrollTop = 0; }
  }
  protected listen(message: Message) {
    if (message.kind === 'saved') {
      // Kept in order: a world going into the vault is waited on before the states after it (see WorldVault).
      this.keeping = this.keeping.then(() => this.keep(message)).catch(() => undefined);
    } else if (message.kind === 'noted') {
      this.keeping = this.keeping.then(() => { this.held(ReaderStore.note(message.note, message.summary, this.savedGame)); });
    } else if (message.kind === 'unkept') { if (!this.state.unkept) { this.setState({ unkept: message.said }); } }
    else if (message.kind === 'hex') { HexHeld.take(message); } else if (message.kind === 'chart') { this.charts.take(message.chart); }
    else if (message.kind === 'progress') { this.setState({ stage: message.stage, step: message.step }); }
    else if (message.kind === 'frame' && this.state.frame && FightRefresh.is(this.state.frame, message.frame, message.refresh)) {
      // Only its standing reckoned again: the keyboard's place kept (OR-1351).
      const s = this.state, cursor = FightRefresh.cursor(s.frame!, message.frame, s);
      this.setState({ frame: message.frame, cursor });
    } else if (message.kind === 'frame') {
      BooksSeasoned.mark(message.frame);
      const combat = message.frame.combat, was = this.state.frame?.combat;
      if (FightRefresh.endedUnasked(this.state.frame, message.frame)) { PressGuard.cameUnasked(); }
      const fight = combat ? was && !was.outcome ? this.state.fight
        : ReaderApp.begun(message.frame, this.state.fight) : undefined;
      const news = [...this.state.news ?? [], ...News.of(message.frame, this.state.news)];
      this.setState({ frame: message.frame, pending: undefined, cursor: 0, open: [], hovered: undefined, fight, news,
        charted: undefined, view: combat ? 'here' : this.state.view, outdoors: false }, () => {
        LensHeld.told(this);
        if (message.frame.screen.region?.land && !combat && Surfaces.has(message.frame.screen, 'the_map')) { this.outdoor(true); }
      });
      if (this.props.query.has('earned') && message.frame.screen.surfaces?.length !== Earned.surfaces.length) {
        void this.earn();
      }
    }
  }
  // A fight as it opens: nothing seen of it yet, and how the company stood.
  protected static begun(frame: Frame, before?: FightMark): FightMark {
    return { seen: 0, hp: {}, first: true, bout: (before?.bout ?? 0) + 1,
      began: Object.fromEntries(frame.combat!.allies.map(f => [f.id, f.hp])), ...ReaderApp.aimed(frame) };
  }
  private static aimed(frame: Frame): { aim?: string } {
    const aim = Followed.of(frame.screen);
    return aim ? { aim } : {};
  }
  private keeping: Promise<void> = Promise.resolve();
  // Every game the engine sent kept as far as it goes: what Continue opens is the last of them (see carryOn).
  keptAll(): Promise<void> { return this.keeping; }
  // The game last kept in play (see keep), and the one the title offers to carry on with: that, else the one read.
  private lastKept?: SavedGame;
  get savedGame(): SavedGame | undefined { return this.lastKept ?? this.state.saved; }
  private held(saved?: SavedGame) {
    if (saved) { this.lastKept = saved; if (this.state.phase !== 'play') { this.setState({ saved }); } }
  }
  private async keep(message: Extract<Message, { kind: 'saved' }>) {
    const started = performance.now(), size = message.save.length + (message.world?.text.length ?? 0);
    // A state is kept only beside the world it was kept against; the engine is told whether its world is kept here,
    // so that one not kept goes again with the next (the architecture review's A3). A new world goes into the
    // browser's IndexedDB where it has one: three megabytes of it no longer fit in localStorage beside the game.
    const vaulted = message.world && WorldVault.available()
      ? await WorldVault.put(message.world.key, message.world.text) ? message.world.key : undefined : undefined;
    const beside = !!message.world || ReaderStore.holds(message.key);
    const saved = !beside ? undefined : vaulted ? ReaderStore.write(message.save, message.summary, undefined, vaulted)
      : ReaderStore.write(message.save, message.summary, message.world);
    if (message.world || !beside) {
      void this.engine.request({ kind: 'kept', key: message.key, ok: !!saved }).catch(() => undefined);
    }
    // In play the game kept is held, not drawn (only the title draws it): drawn, it had been the page rebuilt whole a
    // second time after every answer, as the player began to read it and might press again (OR-91).
    // Held as the last kept wherever the page stands: a game kept once the title was back (a take-up between frames,
    // its world grown) had put a new world in the vault in place of the one the held game was played in, and Continue
    // opened the held game without its world (OR-8827: "no longer kept in this browser", the scene never come).
    if (saved) { this.lastKept = saved; }
    if (saved && this.state.phase === 'play' && !this.state.unkept) {
      Timings.kept(performance.now() - started, size);
    } else if (saved) { this.setState({ saved, unkept: undefined }, () => Timings.kept(performance.now() - started, size)); }
    // Not kept (the browser's storage is full, or refused): the player is told, and given the save to take.
    else if (!this.state.unkept) { this.setState({ unkept: true }); }
  }
  private built?: { frame?: Frame; view: View; open: string[]; member: string; sheet?: string; railless: boolean; menu: Menu };
  // What can be chosen now, drawn once for each frame, view, member and page shown and open choices:
  // the engine's question as it is (QuestionMenu.drawn, OR-2803: a talk's rows, the resting scene's, a fight's hand,
  // the pack and the company's pages), as every client has it.
  get menu(): Menu {
    const { frame, view, open, member, sheet } = this.state, b = this.built;
    const railless = OpeningPages.theme(this.state.options) === 'spectrum';
    if (b && b.frame === frame && b.view === view && b.open === open && b.member === member
      && b.sheet === sheet && b.railless === railless) { return b.menu; }
    this.built = { frame, view, open, member, sheet, railless,
      menu: QuestionMenu.drawn(frame, view, open, { member, page: sheet, railless }) };
    return this.built.menu;
  }
  // A choice made: what it opens is shown beneath it (or put away again); a fight goes on; or the company does it.
  // An aim chosen to follow, by the action the observation offers for it (Screen.aims[].follow), done as any act is;
  // resolves when it is done.
  async take(command: string): Promise<void> {
    if (this.state.pending) { return; }
    await this.perform({ id: command, label: 'Follow this', tone: 'company', command }, 'Follow this');
  }
  // again: a repeat meant, the act just done held to be done again (Frame.repeat, OR-2226).
  readonly choose = (pressed: Choice, again = false) => {
    const { frame, pending } = this.state;
    if (pending || pressed.disabled || !frame || this.taken(pressed)) { return; }
    const book = MenuModel.book(pressed.command);
    // A fight's report goes on by its one row; a page opened over it is opened as from anywhere (OR-11070), and a
    // rehearsal's ways on are the engine's.
    if (frame.combat?.outcome && this.state.view === 'here' && !book && !RehearsalRows.move(pressed.command)) {
      this.onward(); return;
    }
    // Someone talked to, or left, is the engine's, by the row's command (talk_to or focus:talk, and focus:place).
    // A thing of several acts is the engine's focus, asked in place of the four in the one frame (OR-8669), never a
    // page of the page's own; one of one act is that act (OR-8049).
    const choice = ThingAsked.pressed(frame, pressed);
    if (ThingAsked.asks(choice)) { void this.perform(choice, choice.label); return; }
    if (TalkLines.turns(choice) && choice.command) { void this.perform(choice, choice.label); return; }
    if (SheetRows.take(this, choice)) { return; }
    if (choice.children) { Folds.toggle(this, choice); return; }
    if (!choice.command) { return; }
    // A pointer to a book (a development to spend is spent in the character).
    // The map at a place (a row led with across the country: Row.chart), charted there.
    if (book?.view === 'map' && book.at) { this.chart(book.at); return; }
    if (book?.view === StandingRow.view) { this.standAt('first'); return; }
    if (book) { this.show(book.view as View, book.at, book.page); return; }
    // Nothing that cannot be undone is done by a slip: it is said first, and done when chosen again. So is a fight the
    // company could lose, as it reckons it (see Marks). Which is chosen once is the session's (Grave.press: armed by
    // its focus, the question saying it, OR-2802), in a fight within the battle's turn.
    const command = Grave.press(choice, frame.question);
    if (command !== choice.command) { void this.arm(command!); return; }
    const said = MenuModel.said(this.menu, choice);
    Timings.chosen(said);
    Tone.play('commit');
    // The fight's pace (ChoiceList.pace): its own requests.
    if (choice.command === 'fight:auto') { this.auto(); return; }
    if (choice.command === 'fight:through') { this.through(); return; }
    if (frame.combat && !frame.combat.outcome) {
      this.setState({ pending: { said, taken: choice.id }, fight: ReaderApp.mark(frame, this.state.fight) });
      this.engine.request({ kind: 'fight', choice: choice.command }).catch(this.failed);
      return;
    }
    void this.perform(choice, said, { again });
  };
  // A grave act chosen once (OR-2802): the session arms it, taking no time, and the frame comes again with its question
  // saying it; the page's own state (its view, what is open, the keys' place) is kept, the same rows drawn.
  private arming = false;
  private async arm(command: string) {
    if (this.arming) { return; }
    this.arming = true;
    try { await this.told(this.engine.request<Frame>(MenuModel.request(command, undefined, this.state.frame?.revision))); }
    catch (error) { this.failed(error); } finally { this.arming = false; }
  }
  // The same page told again: with its chart, where the map is up.
  private async told(asked: Promise<Frame | null>, state: Partial<AppState> = {}) {
    const next = await asked;
    if (next) { this.setState({ ...state, frame: this.state.outdoors ? await this.charts.had(next) : next } as AppState); }
  }
  // What the page attends to: whom the engine's focus talks with (Frame.question), else the place.
  get attention(): Attention { return ReaderApp.attending(this.state); }
  static attending(s: Pick<AppState, 'frame'>): Attention {
    const focus = s.frame?.question?.focus;
    return focus?.kind === 'talk' ? { kind: 'person', id: focus.with } : { kind: 'place' };
  }
  // Automation (kyrieMono.act): a command done by its id, as choosing it would, and timed as a choice is.
  readonly act = (command: string, said: string) => {
    if (this.state.pending || !this.state.frame) { return; }
    Timings.chosen(said);
    void this.perform({ id: command, label: said, command } as unknown as Choice, said);
  };
  // Let the companion whose turn it is fight this turn on their own.
  readonly auto = () => {
    if (!this.state.frame?.combat?.ours || this.state.pending) { return; }
    this.setState({ pending: { said: 'Fighting on' }, fight: ReaderApp.mark(this.state.frame, this.state.fight) });
    void this.engine.request({ kind: 'fight' });
  };
  // A fight decided pressed on to its end at once, each turn by the company's own tactics, unless it turns (REV-16).
  readonly through = () => {
    if (!this.state.frame?.combat?.ours || this.state.pending) { return; }
    this.setState({ pending: { said: 'Pressing on' }, fight: ReaderApp.mark(this.state.frame, this.state.fight) });
    void this.engine.request({ kind: 'fight', through: true });
  };
  // On from a fight that has ended, to the place it was fought in; from a rehearsal, by the last of its ways on.
  private onward() {
    const frame = this.state.frame!, back = frame.combat?.onward?.at(-1);
    if (back) { this.choose(back); return; }
    this.setState({ frame: { ...frame, combat: undefined }, fight: undefined, cursor: 0, open: [], hovered: undefined },
      () => { LensHeld.settle(this); });
  }
  protected static mark(frame: Frame, prev?: FightMark): FightMark {
    const c = frame.combat!, began = prev?.began;
    const low = Object.fromEntries(c.allies.map(f => [f.id, Math.min(f.hp, prev?.low?.[f.id] ?? began?.[f.id] ?? f.hp)]));
    return { seen: (c.exchanges.at(-1)?.n ?? -1) + 1, first: false,
      hp: Object.fromEntries([...c.foes, ...c.allies].map(f => [f.id, f.hp])), ...began ? { began } : {}, low,
      ...prev?.aim ? { aim: prev.aim } : {}, ...prev?.bout ? { bout: prev.bout } : {} };
  }
  protected readonly failed = (error: unknown) => {
    if (!Failure.past(error)) { this.setState({ pending: undefined, error: Failure.said(error) }); }
  };
  // The page an act leaves open. Told to wait or parted with on a page of their own, somebody answers at the place, and
  // it is there the company is (OR-13997: the Spectrum had stayed on a sheet, the parting told behind it).
  static pageAfter({ view, sheet }: Pick<AppState, 'view' | 'sheet'>, next: Pick<Frame, 'rehearsal' | 'combat'>,
    going: boolean): Pick<AppState, 'view' | 'sheet'> {
    if (next.rehearsal) { return { view: 'company', sheet: SheetApart.gathered(sheet) }; }
    if (HeroPage.hubs(sheet)) { return { view: 'here', sheet: undefined }; }
    return { view: !going && !next.combat && ['map', 'company'].includes(view) ? view : 'here', sheet };
  }
  // hand: chosen by the player's hand, which the engine refuses as the act just done, again back to back, unless again.
  private async perform(choice: Choice, said: string, hand?: { again: boolean }) {
    performance.mark('page:perform');
    // What the row asks of the engine (MenuModel.request): a journey set out on, or anything else.
    const frame = this.state.frame!, travel = MenuModel.travel(choice, frame), asked = MenuModel.request(choice.command!, hand, frame.revision);
    const going = asked.kind === 'travel';
    // A command of the focus (the talk's page, its wares, turning to someone) is not said: nothing is said by it.
    const focus = Focusing.is(choice.command!);
    this.setState({ pending: { said: focus ? '' : said, taken: choice.id, ...travel ? { travel } : {},
      ...going ? { going } : {} }, error: '' });
    try {
      const next = await this.engine.request<Frame>(asked);
      // Every crossing of a hex is walked on the map, to the hex it came to, before what came of it is told: a journey
      // wherever it was set out from (the map, or the menu that proposed it), and what the world carried the company
      // over by (a wagon ridden on, a way found out of the lost: see Crossing). Set out on from the scene, the walk is
      // shown and then the scene is back, at the place come to, with nothing else to press: the map is looked at, not
      // a grammar of its own for going (the owner, 15 November), and no hex is crossed unseen (TR-20, 19 November: "I
      // got from my quest destination back to town without the map").
      const fromScene = !this.state.outdoors && this.state.view !== 'map';
      const walked = JourneyCourse.of(frame, next);
      performance.mark('page:answered');
      if (walked && Surfaces.has(next.screen, 'the_map')) { await this.walk(walked, next.screen.region?.land?.known); }
      performance.mark('page:walked');
      // Whom the company is talking with, and what was said, is the engine's (Frame.question): what is done from the
      // pack or the company page in the middle of a conversation is the session's to put aside (Focusing.after).
      const keeps = ReaderApp.keeps(this.state.exploring, frame, next);
      // A journey across the land (from one hex to another) is told on the map, and come to a town the company is at
      // its gate, not yet in it: entering is the player's. Set out on from the scene, the scene is back once the walk
      // is shown. A walk within a town or a site never raises the map (the
      // owner, 5 November: the inn to the smithy had gone by way of the whole country's map).
      // Only a journey stays on the map it was walked on; anything else that crossed comes back as it would have
      // (inside Tessary an act about the Landgate had left the map up: the scratch full run of 20 November).
      // Gone on from the opening, play begins where it left the company (WorldStage.begins).
      // A rehearsal's pages are the company's, over whatever they were gathered on.
      const outdoors = next.rehearsal ? !!this.state.outdoors || WorldStage.begins(next) : frame.question?.opening && !next.question?.opening ? WorldStage.begins(next)
        : Surfaces.has(next.screen, 'the_map') && (walked && going ? !fromScene && !next.combat
          : going && fromScene ? false : ReaderApp.outdoors(frame, next));
      const told = outdoors ? await this.charts.had(next) : next;
      performance.mark('page:frame');
      if (next.screen.place.id !== frame.screen.place.id) { PressGuard.left(choice.id, next.question?.place?.rows ?? []); }
      this.setState({ frame: told, pending: undefined, cursor: 0,
        open: keeps ? this.state.open : this.kept(next), hovered: keeps ? this.state.hovered : undefined,
        // Set out from the map, the journey is told where it arrives; anything else done from the map or the company
        // leaves it open.
        ...ReaderApp.pageAfter(this.state, next, going), stage: '',
        outdoors, walking: undefined,
        // One lens at a time (OR-9216): the person lens turned to puts away whichever was open over the scene.
        exploring: keeps && !ReaderApp.selfTurned(frame, next) ? this.state.exploring : undefined, kept: keeps,
        // And what it holds is read from its first page: it is drawn of a place the act has changed (OR-14231).
        paged: undefined, ...next.screen.place.id === frame.screen.place.id ? {} : { focused: undefined },
        // Talk is a lens on one place: gone on to another, it is put away (the contact sheet, 12 November: the rats
        // lay dead in the next room's foot, Talk still on).
        talking: next.screen.place.id === frame.screen.place.id && !ReaderApp.selfTurned(frame, next)
          ? this.state.talking : undefined },
        () => { Explorer.settle(this); if (next.serial) { SerialSet.open(this, next.serial); } });
    } catch (error) { this.failed(error); }
  }
  // Whether the map is up after a command: come into open country, it is; come into a town or a site, or brought there by
  // an act that tells of it (WorldStage.brought), or anything done where the company already was, the place is shown.
  static outdoors(before: Frame, after: Frame): boolean {
    return after.screen.place.id !== before.screen.place.id && !after.combat && WorldStage.wild(after.screen)
      && Surfaces.has(after.screen, 'the_map') && !WorldStage.brought(after);
  }
  // What is opened over the place (see Explorer), or put away.
  readonly explore = (part?: Part) => { Explorer.open(this, part); };
  // What stays open over what was done in it: a thing's pane, a wait, while the company is where it was and no fight
  // has come.
  // Whether the person lens's page has just been turned to (PlaceAsked.self).
  static selfTurned(before: Frame, after: Frame): boolean {
    return !!after.question?.place?.self?.on && !before.question?.place?.self?.on;
  }
  static keeps(part: Part | undefined, before: Frame, after: Frame): boolean {
    return (part === 'look' || part === 'wait') && !after.combat && after.screen.place.id === before.screen.place.id;
  }
  // The map up, or put away (entering where the company stands, or backing out of it to the map). Up, it is drawn from
  // the frame with its chart laid (ChartHeld), and where that has not come yet, it goes up as soon as it has.
  // choose: the place on it chosen as it opens, if any.
  readonly outdoor = (up: boolean, choose?: (screen: Screen) => string | undefined) => {
    const { frame } = this.state, laid = up && frame ? this.charts.laid(frame) : frame;
    if (laid || !frame) { this.raise(up, laid, choose); return; }
    void this.charts.had(frame).then(f => { if (this.state.frame === frame) { this.raise(up, f, choose); } });
  };
  private raise(up: boolean, frame?: Frame, choose?: (screen: Screen) => string | undefined) {
    const id = frame && choose?.(frame.screen);
    this.setState({ outdoors: up, view: 'here', cursor: 0, open: [], hovered: undefined, exploring: undefined,
      ...frame ? { frame } : {}, ...id ? { charted: { at: frame.screen.place.id, id } } : {} },
    () => { LensHeld.settle(this); });
  }
  // The map up with a place on it chosen, brought into view clear of the card that says it: "A lone tower, on the
  // map", in the Notes, had opened the map on the town, the tower neither chosen nor in sight (the fresh playtest of 7
  // November). A country with no land drawn has its own map, the Map in the books.
  readonly chart = (id: string) => {
    const at = this.state.frame?.screen.place.id;
    if (!Surfaces.has(this.state.frame?.screen, 'the_map')) { return; }
    if (!at || !this.state.frame?.screen.region?.land) { this.show('map'); return; }
    this.outdoor(true, () => id);
  };
  // The map up and your mark walked there, for as long as the board takes to walk it (no time at all where it does
  // not move: no drawing, or reduced motion), and never longer than a board that is slow to come up is waited for.
  private walk(way: number[], known?: number[]): Promise<void> {
    const { promise, resolve } = Promise.withResolvers<void>();
    setTimeout(resolve, ReaderApp.longest);
    const { frame } = this.state, laid = frame && this.charts.laid(frame);
    this.setState({ ...laid && laid !== frame ? { frame: laid } : {}, outdoors: true, view: 'here', exploring: undefined,
      walking: { way, done: resolve, ...known ? { known } : {} } });
    return promise;
  }
  static readonly longest = 6000;
  // A conversation goes on: what was open with someone (what to buy from them) stays open, if they are still there
  // with more to offer. Anything else is put away.
  private kept(next: Frame): string[] {
    const subjects = QuestionMenu.drawn(next, 'here', []).scene?.subjects ?? [];
    return this.state.open.filter(id => subjects.some(s => s.kind !== 'thing' && s.choices.some(c => c.id === id && c.children)));
  }
  readonly back = () => { ReaderApp.backOf(this); };
  // A book page up (the character, the pack, the notes) is put away first, the scene coming back as it stood beneath
  // it: a row unfolded under the book (the lenses opened before the character was) had been folded by the book's own
  // way back, out of sight, so that "← the oubliette under the mill" did nothing (careful-reader-v3-3, P35: OR-10121).
  // From a page of the sheet's menu, to the page it was turned to from, as its Back row does (SheetPage.back).
  static backOf(app: ReaderApp): void {
    const s = app.state;
    if (s.standing) { app.standAt(s.standing === 'company' ? 'first' : 'away'); }
    else if (s.frame?.combat?.outcome && s.view === 'here') { app.onward(); }
    else if (s.help) { app.setState({ help: false }); }
    else if (s.exploring) { LensHeld.hold(app); app.setState({ exploring: undefined }); }
    else if (s.view !== 'here' && s.view !== 'map') {
      const up = s.view === 'hero' && s.sheet ? app.menu.choices.find(c => c.id === HeroPage.back) : undefined;
      if (up) { app.choose(up); return; }
      const page = app.menu.page, back = page?.back, last = page?.rehearsal && page.rows.at(-1);
      if (last && (RehearsalRows.move(last.command) || MenuModel.book(last.command)?.at)) { app.choose(last); }
      else if (back === undefined) { app.setState({ view: 'here', sheet: back, cursor: 0 }); }
      else { SheetRows.turn(app, back); }
    }
    else if (s.frame?.question?.focus.kind === 'talk' && s.frame.question.focus.trading && app.menu.talk) {
      app.choose(s.frame.question.talk?.dismiss ?? TalkQuestion.away);
    }
    else if (s.open.length) { app.setState({ open: s.open.slice(0, -1), cursor: 0 }); }
    // The map raised over a town or a building: a hex chosen on it let go of, then the map put away (a cold player could
    // not leave it by Escape: Mission 20's third round). Out in the wild country the map is the place itself.
    else if (s.outdoors && s.frame && !WorldStage.wild(s.frame.screen)) { app.outdoor(false); app.setState({ charted: undefined }); }
    else if (s.outdoors && s.charted?.id) { app.setState({ charted: undefined }); }
    else if (s.view !== 'here') { app.setState({ view: 'here', cursor: 0 }); }
    else if (app.attention.kind === 'person' && app.menu.talk) { app.choose(TalkQuestion.away); }
    // From a page of the place turned to, or what is asked in place of the four (a thing's acts, a riddle's words), by
    // the engine's own way out of it.
    else if (WayOut.back(s.frame?.question)) { app.choose(WayOut.back(s.frame?.question)!); }
    // The rail's talk lens, open over the place: put away as its mark puts it away (OR-7131: it was passed over, and
    // Escape with it open brought up the aside). Never in a fight, whose page draws no rail: the lens is kept through
    // one begun where it was open, and the press would have done nothing to be seen.
    else if (s.talking && !s.frame?.combat) { LensHeld.hold(app); app.setState({ talking: false }); }
    // Nothing nearer to go back to: the party's aside, the game's own rows at its foot (PartyAside, OR-4480), or the
    // page of how the company stands where the dress has no aside.
    else { app.leave(); }
  }
  // The page of how the company stands, come to or put away, where the dress has no aside (DR-630).
  standAt(at: StandingAt | 'away'): void { PageActs.send(this, { kind: 'standing', at }); }
  // The party's aside unfolded, or put away, as its mark and Escape do (DR-382): play goes on beside it.
  readonly aside = () => { this.setState(AsideStands.toggled(this)); };
  // A page of the Book, or the map; who: the one of the company it is of, asked for by name, whose page is shown
  // wherever it is asked from (asked for again without one, the page is put away); page: the page of its menu.
  show(asked: View, who?: string, page?: string) {
    // Never in a fight; over the report of one that has ended, any but the map (OR-11070).
    const fight = this.state.frame?.combat;
    if (fight && asked !== 'here' && (!fight.outcome || asked === 'map')) { return; }
    // Only what is earned (Surfaces): no map yet, and the notes and the story only with the journal; else the company.
    const screen = this.state.frame?.screen, view = ReaderApp.earned(Spectrum.dressed(this) ? HeroPage.sheet(asked) : asked, screen);
    if (!view) { return; }
    if (this.state.standing) { this.setState({ standing: undefined }); }
    News.read(this, view);
    // The map is the one map, wherever the company is in a country that has one: raised over the stage, not a page,
    // and left by entering where the company stands (its card's ENTER). Raised over a town or a building, asking for it
    // again puts it away, as Escape does: a player who pressed Map to close it pressed set-out instead (round 5).
    const s = this.state;
    if (view === 'map' && s.outdoors && s.frame && !WorldStage.wild(s.frame.screen)) {
      this.outdoor(false); this.setState({ charted: undefined }); return;
    }
    // Under the ground, or in a building whose plan is kept, it is the plan of the floor they are on, and the country a touch from it (BookStage, OR-13725).
    if (view === 'map' && screen?.region?.land && !PlanTold.inside(screen)) {
      // Opened for the aim followed, the map has it chosen, its way and set-out on the card (the owner, 8 November: the
      // map lit for the road the father went out by, and opened on where the company stood).
      this.outdoor(true, on => this.state.charted?.at === on.place.id ? undefined : MapView.aimed(this, on)); return;
    }
    // "Your character" is the player's own, whoever's page was open last (OR-13997).
    const own = screen?.party[0]?.id ?? '', member = who ?? (asked === 'hero' ? own : this.state.member || own);
    this.setState({ view: this.state.view === view && who === undefined ? 'here' : view, cursor: 0, open: [],
      hovered: undefined, member, sheet: view === asked ? page : HeroPage.hubbed(screen, asked, member, page) });
    if (view !== 'here') { void this.unmirrored(); }
    if (view === 'story' && this.state.view !== 'story') {
      this.setState({ story: undefined });
      void this.engine.request<Entry[]>({ kind: 'story' }).then(story => { this.setState({ story }); });
    }
  }
  // The person lens put away behind a page opened from it, so that the page's way back is to the scene as it says: "Back
  // to the scene" had come to the lens's own "Your character" and Back (careful-reader-v3-11, P45).
  private async unmirrored(): Promise<void> {
    const { frame } = this.state, self = frame?.question?.place?.self;
    if (!self?.on || !self.command) { return; }
    try { await this.told(this.engine.request<Frame>(MenuModel.request(self.command, undefined, frame!.revision))); }
    catch (error) { this.failed(error); }
  }
  // Every surface earned at once (the oracle's; and ?earned, the stage a spec of an earned surface plays on: OR-1245).
  readonly earn = async () => {
    await this.told(this.engine.request<Frame | null>({ kind: 'earn' }), { cursor: 0, open: [], hovered: undefined });
  };
  // What the glance says stands where nothing is led (the aim's frontier), for the inspection a gold walk reads.
  // risked: the row the page says is the aim's way at a risk, or leads with plain and says why (the least danger ahead,
  // for a company penned in: AimPenned, OR-14089), neither ever drawn gold (GoldSaid.drawn). As the page draws it: the
  // way it came by is a row of its own there (place:came), by the same command.
  static frontier({ continuance: k, acts }: Pick<Glance, 'acts' | 'continuance'>, rows: readonly Choice[] = []):
    { frontier?: string; risked?: string } {
    if (k?.kind === 'frontier' && k.said) { return { frontier: k.said }; }
    if (k?.kind !== 'led' || !k.said || !(k.risk || k.need)) { return {}; }
    const command = acts.find(a => a.choice === k.witness)?.command;
    return { risked: rows.find(r => r.id === k.witness || (!!command && r.command === command))?.id ?? k.witness };
  }
  static earned(view: View, screen?: Screen): View | undefined {
    if (view === 'map') { return Surfaces.has(screen, 'the_map') || (screen && PlanTold.inside(screen)) ? view : undefined; }
    return ['journal', 'story'].includes(view) && !Surfaces.has(screen, 'the_journal') ? 'company' : view;
  }
  readonly hover = (id?: string) => { if (id !== this.state.hovered) { this.setState({ hovered: id }); } };
  readonly download = () => {
    void this.engine.request<string | null>({ kind: 'checkpoint' }).then(text => {
      if (text) { ReaderStore.download(text, `kyr-${this.state.frame?.screen.elapsed ?? 0}.json`); }
    });
  };
  readonly dismiss = () => { this.setState({ error: '' }); };
  // The engine stalled (EngineWatchdog): let go and the page begun again, on the game kept.
  readonly beginAgain = () => {
    FlightRecorder.record({ e: 'begin-again' }); FlightRecorder.flush(); this.engine.terminate(); location.reload();
  };
  // Every action identity in the observation now: what the page may draw a control for, and the host would accept.
  // A control of gameplay that names none of these bypasses the contract (see test/interaction-contract-browser).
  observed(): string[] {
    const ids = new Set<string>(), frame = this.state.frame;
    const add = (cs: Choice[] = []) => { for (const c of cs) { ids.add(c.id); if (c.command) { ids.add(c.command); } add(c.children); } };
    add(this.menu.choices); for (const sec of this.menu.sections) { add(sec.choices); }
    // And the engine's question's rows (the place's pages and its controls, Something else… and Back: PlaceQuestion; a
    // talk's).
    add(frame?.question?.place && [...ZxPlay.listed(frame.question), ...frame.question.place.self ? [frame.question.place.self] : []]); add(frame?.question?.talk?.rows);
    for (const a of frame?.leaf.glance?.acts ?? []) {
      ids.add(a.choice); if (a.command) { ids.add(a.command); }
      for (const x of a.inside ?? []) { ids.add(x.command); }
    }
    for (const a of frame?.screen.aims ?? []) { if (a.follow) { ids.add(a.follow); } }
    for (const d of frame?.screen.destinations ?? []) { ids.add(`travel:${d.id}`); }
    for (const x of frame?.screen.roads ?? []) { ids.add(`travel:${x.id}`); }
    return [...ids];
  }
  // Test and automation hook: the same semantic state the page draws.
  inspect() {
    const s = this.state, menu = this.menu, frame = s.frame, command = frame?.question?.armed?.command;
    const armed = command ? Attending.all(menu.choices).find(c => c.command === command)
      ?? ArmedRow.row(command, frame.question!)
      : undefined;
    const mode = s.standing && s.phase === 'play' ? 'standing' : s.phase !== 'play' ? { title: 'title', begin: 'begin', closed: 'closed', ball: 'ball', options: 'options', book: 'book', serial: 'serial',
      campaigns: 'campaigns', company: 'create', loading: 'create' }[s.phase]
      : Stage.prologue(this) ? 'prologue' : frame && Held.page(frame, s.view) === 'combat' ? 'combat' : s.view === 'here' && this.attention.kind !== 'place'
        ? 'talk' : { here: 'explore', hero: 'hero', company: 'party', pack: 'pack',
          journal: 'journal', map: 'map', story: 'story' }[s.view];
    return { mode, seed: s.seed, observed: this.observed(), place: frame?.screen.place, path: frame?.screen.path,
      attention: this.attention, talk: frame?.question?.talk?.lines ?? [],
      sections: menu.sections.map(sec => ({ id: sec.id, title: sec.title, choices: sec.choices.map(MenuModel.shape) })),
      choices: menu.choices.map(MenuModel.shape), selected: s.keyed ? menu.choices[s.cursor]?.id : undefined, trail: s.open,
      // The engine's question at the place: the rows it asks, the four first (PlaceQuestion), which the page draws.
      // elsewhere: the rows its other pages hold, and what is behind them (PlaceAsked.others).
      ...frame?.question?.place ? { asked: frame.question.place.rows.map(MenuModel.shape), lit: frame.question.place.lit,
        elsewhere: frame.question.place.others ?? [] } : {},
      // The thing, or the riddle, asked in place of the four (Focus.asking), where one is.
      ...frame?.question?.focus.kind === 'place' && frame.question.focus.asking ? { asking: frame.question.focus.asking } : {},
      // A place at a glance: how the company came, what it leads with and why, the ways it rows; where the rest is drawn;
      // and a choice chosen once that asks again before it is done.
      ...frame?.leaf.glance && menu.sheets && s.view === 'here' && this.attention.kind === 'place' && !frame.combat
        ? { glance: { arrival: frame.leaf.glance.arrival, sight: frame.leaf.glance.sight?.id,
          acts: frame.leaf.glance.acts.map(a => ({ choice: a.choice, why: a.why, marks: a.marks.map(m => m.kind),
            ...a.continues ? { continues: true } : {}, ...a.takes ? { takes: true } : {} })),
          ways: frame.leaf.glance.ways, ...ReaderApp.frontier(frame.leaf.glance, frame.question?.place?.rows) }, sheets: menu.sheets } : {},
      ...armed ? { armed: armed.id } : {}, lensing: Explorer.lensing(this),
      // The aims as the journal draws them, which is followed and by what (GR-24: a page cold play wrote none down).
      aims: (frame?.screen.aims ?? []).map(a => ({ id: a.id, text: a.text, ...a.followed ? { followed: true } : {},
        ...a.follow ? { follow: a.follow } : {} })),
      combat: frame?.combat, log: (frame?.entries ?? []).slice(-5), party: frame?.screen.party.map(m => ({ name: m.name,
        hp: m.hp })), pending: !!s.pending || this.arming || s.phase === 'loading', error: s.error, timings: Timings.list,
      ...s.stalled ? { stalled: s.stalled } : {},
      begun: s.frame?.timing, ...KeptStart.held === undefined ? {} : { first: KeptStart.held ? 'same' : 'other' },
      keeps: Timings.keeps };
  }
  exportTranscript() { return this.state.frame?.transcript; }
  // The frame: every page in the one shell, or, where the engine's settings make the Spectrum the application's theme
  // (OpeningPages.theme, OR-2222), every page the Spectrum draws in its dress, the title too (Spectrum.dressed), and
  // the rest as painted.
  override render(): ReactNode {
    return <>{Spectrum.dressed(this) ? <><Spectrum.View app={this} /><EncyclopediaOverlay.View app={this} /></>
      : <Shell.View app={this}>{this.page()}</Shell.View>}<AsideView.View app={this} /></>;
  }
  private page(): ReactNode {
    switch (this.state.phase) {
      case 'title': case 'begin': case 'closed': case 'ball': return <TitlePage.View app={this} />;
      case 'options': return <OptionsPage.View app={this} />;
      case 'book': return <BookPage.View app={this} />;
      case 'serial': return <SerialStageView.View app={this} />;
      case 'campaigns': return <CampaignPage.View app={this} />;
      case 'company': return !this.state.setting?.generated ? <CompanyPage.View app={this} />
        : <ComposedCreation.View app={this} />;
      case 'loading': return <LoadingPage.View app={this} />;
      case 'play': return <PlayPage.View app={this} />;
    }
  }
}
