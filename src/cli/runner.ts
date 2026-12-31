import { appendFile } from 'node:fs/promises'; import { Config } from '../ports/config';
import { StandingAhead } from '../campaign/standing-ahead';
import type { PlaySession } from '../session/play-session'; import { Costs } from '../costs';
import { PlayerFrame } from '../presentation/player-frame';
import { Narrator, type Exchange, type Leaf, type Told } from '../presentation/narrator';
import type { Lens, Successor } from '../presentation/glance-types';
import type { ActType, Bearing } from '../presentation/offer';
import { ScreenModel } from '../ui/screen-model';
import type { Screen } from '../presentation/screen-types';
import { Typography } from '../presentation/typography';
import { AimSaid } from '../presentation/aim-said';
import { ReckonedAhead } from '../presentation/reckoned-ahead';
import { Pursuit } from '../session/pursuit';
import { Promises } from '../presentation/promises';
import { TerminalScene, type Turned } from './terminal-scene';
import { PlayTool } from './play-tool';
import { TerminalWalk, type Presented } from './terminal-walk';
import { RunnerFight } from './runner-fight';
import { RunnerCreation } from './runner-creation';
import { SetOut } from './set-out';
import { RunnerLines } from './runner-lines';
import { RunnerAmid } from './runner-amid';
import { RunnerPayoff } from './runner-payoff';
import { RunnerLed } from './runner-led';
import { Glance } from '../presentation/glance';
import { TerminalMarks } from './terminal-marks';
import { RunnerOffer, type Kept, type Railed } from './runner-offer';
import { DoableJourneys } from '../presentation/doable-journeys';
import { Itineraries } from '../presentation/itinerary';
import { RunnerTalks } from './runner-talks';
import { MenuTree } from '../frame/menu-tree';
import { PlaceQuestion, type Turns } from '../frame/place-question';
import { SpeechOwed } from '../presentation/speech-owed';
import { QuestionAsked } from '../frame/question-asked';
import type { Question } from '../frame/talk-question';
import { PackSaid } from '../presentation/pack-said';
import { RunnerAgain } from './runner-again';
import { AttentionReads } from '../presentation/attention-reads';
import { RunnerEnding } from './runner-ending'; import { RunnerSaid } from './runner-said';
import { RunnerLens } from './runner-lens'; import { Travel } from '../session/travel';
import type { Commanded } from '../session/command-coordinator';
import { FightBegun } from '../presentation/fight-begun';
import { ChoiceIds } from '../presentation/choice-ids'; import { ScreenViews } from '../presentation/screen-views';
import { PlayCensus } from '../presentation/play-census'; import { FourWhys } from '../presentation/four-why';

// One choice as the runner offers it: its id is the command that does it, the real choice id (PlayerView), so that an
// agent acts on what the page and the terminal would have it act on.
// opens: an opener's rows, where it is one: taken, it opens (it does nothing of its own: TB-12).
// says: an opener's focus, what opening it reads out whole (the speaking door's riddle: Doable's Row.says).
// aside: what the row says before it is chosen, of a fight that could be lost: its odds and the help to be had (CL-52).
// id: the engine's own row's (Doable's), as every client names it (MT-18, AT-13); does: the command taking it does,
// which may be asked for in its place (the cold plays' kept lines ask by command). An opener does nothing: it opens.
// note: what is said beside it, as the page says it (Row.note): who takes it, its price, its time (OR-687).
export interface Offered { id: string; label: string; does?: string; aspects: string[]; type: ActType; minutes?: number;
  step?: true; to?: string;
  marks: string[]; bearing?: Bearing; opens?: Offered[]; says?: string; aside?: string; note?: string;
  // Done here with nothing new to give, for now (Spent, OR-6700): what the page draws grey.
  spent?: true; leaves?: true /* a site's way out added as a journey (Row.leaves), last of all (Leaving) */;
  // The witnesses its mark was made of, where the frame's fold marks it (Fold: each issued by the glance, Attest), by
  // id: a mark borne toward where it leads (a talk's leave bearing the aim's step: OR-9501) is witnessed by the step's.
  witnessed?: string[];
  // A row of a lens's page that turns the lens (a thing gathered by focus, More…, Leave it for now: RunnerLens): taken
  // (by its id, or as {"lens", "page"}), the lens is looked through at that page; no time.
  turns?: { lens: Lens; page: string } }
// What the runner says on each turn: how it was come to (arriving somewhere, what came of an act, or looked at on
// purpose), the scene's lines as the terminal tells them, the four led with and the rest, the aim and what is needed.
// scene.prose: of its lines, the narration alone (not the heading nor the aim and what is needed), as the scene
// budget counts it (TerminalWalk).
export interface Said { turn: number; moment: 'arrive' | 'outcome' | 'inspect' | 'fight';
  scene: { lines: string[]; prose: string[] };
  // lenses: the rest as the page keeps it (RunnerOffer: the place's own first, the gear and the journeys last), the
  // rest that, flat, in the same order.
  // more: how many of a lens are folded out of the rest, there to be looked at through it ({"lens":"journeys"}: CL-33;
  // {"lens":"pack"}, what is done with the things carried: CL-67).
  // page: at the place, the page of its question offered, Something else… (OR-1494), its act the command next; the
  // way back (the compass's), its act the command back; and the person lens, its act the command self (OR-8198).
  offer: { primary: Offered[]; rest: Offered[]; lenses?: Partial<Record<Kept, Offered[]>>;
    more?: Partial<Record<Kept, number>>; page?: Turns };
  aim?: string; aims?: Aim[]; askedAfter?: Omit<Aim, 'followed'>[]; need?: string[]; next?: Next;
  amid?: true; broken?: string[]; end?: true; ending?: { title: string; lines: string[] };
  // How the aim followed goes on from here (Glance.continuance): its step, or what stands, in words, never nothing.
  going?: { kind: string; act?: string; said?: string };
  // What the company has to spend, every turn (cold play 2, CL-06: no turn had said what was in the purse).
  purse?: { coin: number; rations: number };
  // Who goes with the one who plays, each by their calling and how hurt: a hireling's calling had been met first in a
  // fight's menu (cold play 2, CL-08).
  company?: string[];
  // And the one who plays, as the page's own card says them: a cold player had not been told who they were beyond the
  // drove (cold play 3, CL-26).
  you?: string;
  // Whom the company holds a bond with, as the character's page says them (the book's bonds: BondsShown).
  bonds?: string[];
  // Of the four, those that act on the aim followed's next step (the glance's lead, US-07; see RunnerLed).
  led?: string[];
  // Instruments (the experience measures): where the company stands, what the act just done changed beyond time and
  // position, and, come back where a bond was made or a fact learned, how much of it still holds.
  at?: string; changed?: string[]; kept?: { held: number; of: number };
  // why, asked for: why the four are the four, and every duty not met (FourWhys.lines); rail: its marks (OR-8296).
  why?: string[]; rail?: Railed[] }
// What pulls once an aim is seen through (Succession): its words, and the act that takes it up, or the aim to follow.
export interface Next { text: string; act?: string; label?: string; follow?: string }
// An aim held, as the Notes list it: following one (as Follow this does) takes no time.
// story: the title of the adventure it is part of; none, a miscellaneous aim (see Stories).
export interface Aim { id: string; text: string; story?: string; followed?: true }
// What an agent may send: an act by its id, a lens to look through, the place looked at whole, every choice, or an aim
// to follow (none, to follow none).
// follow: an aim by its id, or by the number the scene says it by ("· follow 1": cold play 2, CL-11).
export type Asked = { act: string } | { lens: Lens | 'journeys' | 'pack'; page?: string } | { look: true } | { more: true }
  | { follow: string | number | null } | { why: true };

// A runner for agents playing blind (the owner, 14 November: TB-05): the terminal's own projection (the leaf, the
// glance, the terminal's scene) as JSON lines, one per turn, and acts taken by their real ids. Nothing of the world is
// given that the page and the terminal do not give; nothing is simulated apart. Errors are said, not thrown: an act
// that is not offered, a line that is not JSON.
//   bin/kyrie run --world a1 --origin debt --as human/warrior/Brann [--transcript out.jsonl]
export class Runner {
  private n = 0;
  private told?: Told;
  private payoff = new RunnerPayoff();
  private scene = new TerminalScene();
  private fight = new RunnerFight(() => this.campaign);
  private again = new RunnerAgain();
  // since: how long the story was as it began (see FightBegun), and its words.
  // The act's own result, as the session's one lifecycle returns it (Commanded, OR-9503): told from its telling.
  private doing?: { act: string; leg: Promise<Commanded>; since: number; label?: string };
  // The last command's own result, whose projection the runner's screen is built on (PlaySession.framed).
  private commanded?: Commanded;
  // Whom the company is talking with is the session's (PlaySession.focus, OR-1451), as for every client.
  private get with(): string | undefined {
    const focus = this.session.focus;
    return focus.kind === 'talk' ? focus.with : undefined;
  }
  // The turn as it stands: its frame, its screen and its leaf are readings of the player's revision, worked out once
  // for it and read by every client alike (OR-2060; OR-91: the screen had been built up to five times a turn), never
  // kept here. What the runner keeps is only the glance it told the turn with (its opening's, or a journey's end said
  // over it: see said), for as long as the campaign's reading it was told of stands. That reading is held weakly: it
  // holds its world, and a placement taken up between turns joins the world to a new module, so that holding the
  // reading kept the world before it, with its whole module, until the next turn (OR-9569: 20 MB on the golden walk).
  // Its rows are the frame's, read by the screen, the glance and the runner's own account alike (see PlayerFrame).
  private now?: { read: WeakRef<object>; glance?: { of: Leaf['glance'] } };
  // The narrator's leaf the last turn said was told from, for a review of the journey (src/cli/journey-review.ts).
  private leafed?: Leaf;
  // The lens's page last offered, by the rows on it that turn it (RunnerLens): one taken next turns the lens.
  private lensAt?: { lens: Lens; to: Record<string, string> };
  get leaf(): Leaf | undefined { return this.leafed; }
  // What came of the last act, as the turn was told from it (serve's view of the same turn: the parity measure).
  get last(): Told | undefined { return this.told; }
  constructor(private current: PlaySession, initialTurn = 0) { this.n = initialTurn; }
  get session(): PlaySession { return this.current; }
  // Include rows folded under openers and in the pack. Only the fight's hand is legal while a move is pending.
  choices(current: Said): Offered[] {
    return RunnerOffer.choices(current, this.fight.fighting, this.campaign.running, () => {
      const screen = this.standing.screen;
      return this.offer(screen, this.glanced(), this.asking(screen)).under;
    });
  }
  // Every presentation said so far, as a terminal walk keeps them, for the scene budget (TerminalWalk.budget).
  get scenes(): Presented[] { return this.scene.told.map(t => ({ ...t, sentences: TerminalWalk.count(t.lines) })); }
  private get campaign() { return this.session.campaign; }
  // A journey just made, said as the page's host says it (EngineHost.travel, Glance.came): where it came, or where it
  // was bound and why it stopped short, which the runner and the terminal had not said (GR-02, OR-11211).
  private seenJourney?: object;
  private journeyed(leaf: Leaf, screen: Screen): Leaf {
    const done = this.session.journeyed;
    if (!done || done === this.seenJourney || !leaf.glance) { return leaf; }
    this.seenJourney = done;
    const place = screen.place.name, to = Travel.named(this.campaign, done.to) ?? place;
    const travel = { to, arrived: done.arrived, legs: [{ place, at: screen.clock }], ...Travel.why(done) };
    return done.arrived ? leaf : { ...leaf, glance: Glance.came(leaf.glance, travel, leaf) };
  }
  // The turn as it stands: arriving (the first, and after a move), or what came of the last act.
  // Its frame projected, charged to the last command's receipt (PlaySession.spend), its leaf as narrated.
  said(turned: Turned = !this.told || this.told.moved ? 'arrive' : 'act'): Said {
    return this.session.spend('project', () => Costs.time('frame', () => this.saying(turned)));
  }
  private saying(turned: Turned): Said {
    const c = this.campaign, now = this.standing, screen = now.screen;
    const leaf = this.session.spend('narrate', () => this.journeyed(this.scene.leaf(c, screen, this.told), screen));
    now.told.glance = { of: leaf.glance }; this.leafed = leaf;
    // The question asked of the turn told (the session's focus: a talk's rows, as every client has them).
    // With the resting scene's menu, so that the place's pages are asked of it as the page's are (OR-1494).
    const question = c.running ? QuestionAsked.settle(this.session, { screen, leaf }) : undefined;
    // And what a focus asked in place of the four reads out (OR-1301: the speaking door's riddle), or a page of a talk.
    const lines = [...this.scene.lines(screen, leaf, turned), ...RunnerTalks.read(question)].filter(l => l.trim());
    const g = leaf.glance, aim = AimSaid.of(screen, g?.aim);
    const { offer } = c.running ? this.offer(screen, g, question) : { offer: RunnerEnding.offer(this.session) };
    const led = RunnerLed.of(now.frame, screen, offer.primary, { ...RunnerLed.glanced(g), rest: offer.rest });
    return { turn: this.n, moment: turned === 'arrive' ? 'arrive' : turned === 'act' ? 'outcome' : 'inspect',
      scene: { lines, prose: this.scene.told.at(-1)?.lines ?? [] }, offer, ...led.length ? { led } : {},
      purse: { coin: screen.purse.coin, rations: screen.purse.rations }, ...RunnerSaid.company(screen),
      ...aim ? { aim: Typography.plain(aim.text) } : {}, ...RunnerSaid.aims(screen),
      ...g?.need?.length ? { need: g.need } : {}, ...g?.continuance ? { going: RunnerSaid.going(g.continuance) } : {},
      ...g?.next ? { next: Runner.next(g.next) } : {}, ...RunnerOffer.railed({ screen, leaf, question }),
      ...RunnerAmid.of(c, screen) ? { amid: true as const } : {}, ...this.instruments(screen, turned),
      ...Runner.promised(screen), ...c.running ? {} : RunnerSaid.ended(c) };
  }
  // Whether the scene itself offers a row doing an act, or by its id (a journey the aim's, laid for the scene).
  private lays(act: string): boolean {
    const { offer: o, under } = this.offer(this.standing.screen, this.glanced());
    return RunnerOffer.flat([...o.primary, ...o.rest, ...under]).some(x => x.id === act || x.does === act);
  }
  private instruments(screen: Screen, turned: Turned): Pick<Said, 'at' | 'changed' | 'kept'> {
    const changed = this.told && turned !== 'look' ? RunnerPayoff.changed(this.told.event, this.told.said) : [];
    const kept = this.told?.moved && turned === 'arrive' ? this.payoff.back(this.campaign, screen.place.id) : undefined;
    return { at: screen.place.id, ...changed.length ? { changed } : {}, ...kept ? { kept } : {} };
  }
  // The glance's own offer (Offers.scene) as rows that can be done (RunnerOffer, from Doable): its four and its rest;
  // in a talk, the question's rows alone (RunnerTalks.asked), every act of the place still to be asked for.
  private offer(screen: Screen, g: Leaf['glance'], question?: Question) {
    const made = RunnerOffer.of(screen, g, this.names(), this.with);
    const rows = [...made.offer.primary, ...made.offer.rest, ...made.under], flat = RunnerOffer.flat(rows);
    const asked = question?.talk ? RunnerTalks.asked(question, flat) : undefined;
    // At the place, its page of the question (OR-1494), as the page and the terminal draw it: the four and Something
    // else…, or a page after them; every other row of the scene in the rest.
    // (The first page's four are the glance's offer, the runner's primary already: test/one-projection.)
    const paged = !asked && question?.place?.page.at ? RunnerTalks.placed(question.place, flat) : undefined;
    const shown = new Set(paged?.map(o => o.id) ?? []);
    // Asking the one who last spoke to go on, after the four, as the page and the terminal draw it (SpeechOwed).
    const on = !asked && !paged && question?.place?.rows.find(r => r.id === SpeechOwed.id);
    if (on && on.command) {
      made.offer.primary = [...made.offer.primary, { id: on.command, label: on.label, type: 'talk', marks: [],
        does: on.command, aspects: [] }];
    }
    const out = asked ? { ...made, offer: { primary: asked, rest: RunnerTalks.away(question!) }, under: rows }
      : paged ? { ...made, offer: { ...made.offer, primary: paged,
      rest: [...made.offer.primary, ...made.offer.rest].filter(o => !shown.has(o.id)), ...this.paging(question) } }
      : !asked && question?.place ? { ...made, offer: { ...made.offer, ...this.paging(question) } } : made;
    this.again.keep(RunnerOffer.flat([...out.offer.primary, ...out.offer.rest, ...out.under]));
    const greyed = RunnerOffer.greyed(out, g ?? undefined);
    return question?.marks ? RunnerOffer.marked(greyed, new TerminalMarks(question, g ?? undefined)) : greyed;
  }
  // The place's page, Something else… and Back (PlaceQuestion.turns), where it has more.
  private paging(question?: Question): { page?: Turns } {
    const page = question?.place && PlaceQuestion.turns(question.place);
    return page ? { page } : {};
  }
  // A row by its id, by what it does, or by the id an older build kept it by (its place among its siblings: ChoiceIds).
  static row<T extends { id: string; does?: string }>(all: T[], id: string): T | undefined {
    const kept = all.find(x => x.id === id) ?? all.find(x => x.does === id);
    if (kept) { return kept; }
    const now = ChoiceIds.resolve(id, all.map(x => x.id));
    return now === undefined ? undefined : all.find(x => x.id === now);
  }
  // The command a row offered now does, asked by the engine's id or by the command (as the step above finds it), for a
  // client given commands (a page's kyrieMono.act); the id as it is where nothing offered answers it.
  does(id: string): string {
    const screen = this.standing.screen, { offer: o, under } = this.offer(screen, this.glanced());
    const all = RunnerOffer.flat([...o.primary, ...o.rest, ...under]);
    return Runner.row(all, id)?.does ?? id;
  }
  // Why an act asked for is not offered, where the page knows (cold play 3, CL-21: talk_to the boy refused, saying
  // nothing): someone here is talked to by their row; one not here cannot be.
  private static why(screen: Screen, act: string): string {
    const p = /^talk_to\(([^)]+)\)$/.exec(act)?.[1];
    if (!p) { return ''; }
    return screen.people.some(x => x.id === p) ? ` (talk to them by talk:${p})` : ' (they are not here)';
  }
  private static next(n: Successor): Next {
    return { text: Typography.plain(n.text), ...n.command ? { act: n.command } : {},
      ...n.label ? { label: Typography.plain(n.label) } : {}, ...n.aim ? { follow: n.aim } : {} };
  }
  // What the screen shows and the game does not keep (Promises.broken, CO-15): a Gate 1 blocker, said with the turn.
  private static promised(screen: Screen): { broken?: string[] } {
    const broken = Promises.broken(screen);
    return broken.length ? { broken } : {};
  }
  // Every choice's words, by its id.
  private names(): Map<string, string> {
    return this.standing.frame.names;
  }
  private get standing(): { frame: PlayerFrame; screen: Screen; told: NonNullable<Runner['now']> } {
    const frame = this.session.framed(this.commanded);
    if (this.now?.read.deref() !== frame.revision.read) { this.now = { read: new WeakRef(frame.revision.read) }; }
    return { frame, screen: ScreenModel.of(frame), told: this.now };
  }
  // The turn as the map has it: its screen charted, glanced at as the page's map is (both the revision's readings:
  // Itineraries.charted, Narrator.leaf), worked out only where the map is asked for (its journeys looked through, or
  // one of them set out on): an ordinary turn's lays only the aim's.
  private chart(): { screen: Screen; glance: Leaf['glance'] } {
    const screen = Itineraries.charted(this.campaign, this.standing.screen);
    return { screen, glance: Narrator.leaf(this.campaign, screen, this.told).glance };
  }
  private glanced(): Leaf['glance'] {
    const now = this.standing;
    return (now.told.glance ??= { of: Narrator.leaf(this.campaign, now.screen, this.told).glance }).of;
  }
  // What came of the last act as the narrator types it (someone's words, the telling, an event, a change), for the
  // journey reader's step inspector (src/cli/journey-capture.ts); none on arriving at the start.
  exchange(): Exchange | undefined {
    const c = this.campaign;
    return this.told && Narrator.leaf(c, this.standing.screen, this.told).exchange;
  }
  // While the agent reads what was said: what the attention reads of every act worked out (AttentionReads.ready), and
  // the fights an act here could lead to reckoned ahead, as the page's host reckons them between frames (DangerAhead,
  // OR-4540), so that a step into a foe's room reads its danger kept, and a step into the room before it (two ways on,
  // as the host has reckoned since OR-10391: the runner's had stayed at one, so that the gate's walk timed fights no
  // one at a page waits for, OR-11924). Each fight is the one the turn would play, so nothing said changes; only when
  // it is played.
  idle(): void {
    const c = this.campaign;
    if (!c.running || this.fight.fighting || c.command) { return; }
    this.session.spend('background', () => {
      AttentionReads.ready(c);
      Array.from(ReckonedAhead.steps(c, (at, of) => StandingAhead.of(at, of)));
    });
  }
  // A line from an agent, answered by what the turn then says, or an error. Never thrown (the owner, 30 November;
  // doc/architecture/rca): an exception from the engine is the act refused in the world's words, counted
  // (PlayCensus), and the runner goes on; it had died on the first act at the reference shrine (OR-680).
  async ask(line: string): Promise<Said | { error: string }> {
    try { return await this.answer(line); } catch (error) {
      this.doing = undefined; this.now = undefined;
      return { error: PlayCensus.refused(error, 'runner', line) };
    }
  }
  private async answer(line: string): Promise<Said | { error: string }> {
    let asked: Asked;
    try { asked = JSON.parse(line) as Asked; } catch { return { error: `not JSON: ${line}` }; }
    if (!this.campaign.running) { return this.ended(asked); }
    // In a fight, a look, a lens or every choice is the fight, every move of it (OR-690: "every choice" had answered
    // the place out of the fight, with no rows).
    if (this.fight.fighting && !('act' in asked) && !('follow' in asked)) {
      return { turn: this.n, moment: 'fight', scene: { lines: this.fight.lines(), prose: [] }, offer: this.fight.offer() };
    }
    // A row of the lens's page that turns it (RunnerLens), taken by its id: the lens at the page it turns to.
    const paged = this.lensAt, to = 'act' in asked && paged?.to[asked.act];
    this.lensAt = undefined;
    if (paged && to) { return this.lensed(paged.lens, undefined, to); }
    if ('look' in asked) { return this.said('look'); }
    if ('why' in asked) { const why = this.glanced()?.why; return { ...this.said('look'), why: why ? FourWhys.lines(why) : [] }; }
    if ('lens' in asked) { return this.lensed(asked.lens, undefined, asked.page); }
    if ('more' in asked) { return this.said(); }
    if ('follow' in asked) { return this.follow(asked.follow); }
    if (!('act' in asked) || typeof asked.act !== 'string') { return { error: `nothing asked: ${line}` }; }
    if (this.fight.fighting) {
      return this.fight.choose(asked.act) ? this.went()
        : { error: `not offered in the fight: ${asked.act}${this.fight.whose(asked.act)}` };
    }
    // A journey asked for that the scene does not lay is the map's: asked of the turn charted (see chart).
    const mapped = /^(travel|map):/.test(asked.act) && !this.lays(asked.act) ? this.chart() : undefined;
    const screen = mapped?.screen ?? this.standing.screen, g = mapped?.glance ?? this.glanced();
    const { offer: o, under } = this.offer(screen, g, this.asking(screen));
    // What pulls next is offered too, by its own act.
    // And what is under each person's talk, offered as it is on the page (see RunnerTalks), and under an opener.
    const all = RunnerOffer.flat([...o.primary, ...o.rest, ...under]);
    const offered = all.flatMap(x => [x.id, ...x.does ? [x.does] : []]).concat(g?.next?.command ?? []);
    // The row asked for, by its id or by what it does; and what taking it does.
    // Asked by an id a turn offered, the same act as the turn offers it now (RunnerAgain: OR-686).
    const again = this.again.find(all, asked.act);
    if (again !== asked.act) { return this.ask(JSON.stringify({ act: again })); }
    const row = Runner.row(all, asked.act), act = row?.does ?? asked.act;
    // Turning to someone with acts held within their talk takes no time: by the engine's holder (<person>#talk) where
    // it does nothing of its own (a companion's, which only holds; one the four lead for an act does that act: TB-01),
    // or by talk:<person>, the cold plays' kept lines' (an alias of focus:talk:<person>, the session's own: OR-1451).
    const holder = row?.id === asked.act && !row.does ? /^(.+)#talk$/.exec(asked.act)?.[1] : undefined;
    const turned = /^talk:(.+)$/.exec(asked.act)?.[1] ?? holder;
    if (turned) { return this.focused(`focus:talk:${turned}`); }
    if (act.startsWith('focus:')) { return this.focused(act); }
    // Talking to the one already talked with greets no one again: it turns back to what is said (the owner's ruling,
    // OR-1451: "Talk to" turns and greets in one act only when not already talking).
    if (this.with && act === `talk_to(${this.with})`) { return this.focused(`focus:talk:${this.with}`); }
    // The map opens at any place a journey goes from here (map:<place>), led with or not, as the page's map does.
    const at = /^map:(.+)$/.exec(asked.act)?.[1];
    if (at && offered.includes(`travel:${at}`)) { return this.lensed('journeys', `travel:${at}`); }
    // A journey to where a way already goes is that way (one act, one row: Doable.once), asked for by either.
    const way = !offered.includes(asked.act) && asked.act.startsWith('travel:')
      ? all.find(x => x.does && DoableJourneys.reached(x) === asked.act) : undefined;
    if (way) { return this.ask(JSON.stringify({ act: way.id })); }
    if (!offered.includes(asked.act)) { return { error: `not offered: ${asked.act}${Runner.why(screen, asked.act)}` }; }
    // An opener taken opens: its rows offered, no time (the page draws them; the runner had done its first).
    // One with a focus is asked in place of the four (OR-1301): the engine's question, its words the rows.
    if (row?.opens) { return row.says ? this.focused(`focus:ask:${row.id}`) : this.opened(row, screen); }
    // One the four lead with across the country opens the map at where it goes, as the page charts it: the runner's
    // map is its journeys, that one first, set out on from there (DoableJourneys: chart).
    const charted = /^view:map(?::(.+))?$/.exec(act);
    if (charted) { return this.lensed('journeys', charted[1] && `travel:${charted[1]}`); }
    // An aim chosen to follow: the session's own command, no event of the world to be told.
    if (act.startsWith('follow:')) { this.now = undefined; await this.own(act); return this.turnedTo(); }
    // Whether the company goes on talking after it is the session's (Focusing.after: a plea to Wat, made in his talk,
    // is said in it by what came of it, its dice the log's: test/small/talk-roll-said).
    // The row's act sent with it, its id the command's key (CommandCoordinator, OR-8696): never found again by a frame.
    this.doing = { act, since: this.campaign.history.length, label: row?.label ?? this.names().get(act),
      leg: this.lead(act, this.standing.frame.row(act)?.action.id) };
    return this.went();
  }
  // Anything asked once the story has ended is answered with the ending, and what it offers done (CL-53: a look after
  // a death had never been answered).
  private async ended(asked: Asked): Promise<Said | { error: string }> {
    if (!('act' in asked) || asked.act !== RunnerEnding.again.id) { return this.said('look'); }
    if (!RunnerEnding.can(this.session)) { return { error: `not offered: ${asked.act}` }; }
    this.current = await RunnerEnding.begin(this.session);
    this.payoff = new RunnerPayoff(); this.scene = new TerminalScene();
    this.fight = new RunnerFight(() => this.campaign);
    this.told = undefined; this.now = undefined; this.doing = undefined; this.n++;
    return this.said('arrive');
  }
  // An act set going: what stood before it is let go.
  // What was perceived before it is read by the session as it begins (Commanded.telling).
  private lead(act: string, grounded?: string): Promise<Commanded> {
    this.now = undefined;
    return this.session.command({ key: act, ...grounded ? { act: grounded } : {} },
      this.fight.sets(this.standing.screen, act).controller);
  }
  // A command of the session's own (an aim followed, the focus), held as the last.
  private async own(command: string): Promise<Commanded> {
    return this.commanded = await this.session.command({ key: command, quiet: true });
  }
  // The act going on: its next turn of a fight, if one began, else what came of it.
  private async went(): Promise<Said | { error: string }> {
    const doing = this.doing!;
    let out: Awaited<ReturnType<RunnerFight['next']>>;
    try { out = await this.fight.next(doing.leg); }
    catch (e) {
      this.doing = undefined;
      const said = PlayCensus.counted(e, 'runner', doing.act);
      return { error: `could not be done: ${doing.act}: ${Config.current.debug ? PlayCensus.said(e) : said}` };
    }
    // Each turn of a fight chosen is a turn of the runner's: the number had stood still through a whole fight, so
    // that thirty fight turns were all turn 30 (cold play 2, CL-11).
    if ('turn' in out) {
      this.n++;
      const lines = this.fight.lines(() => FightBegun.lines(this.campaign, doing.since, doing.label));
      return { turn: this.n, moment: 'fight', scene: { lines, prose: [] }, offer: this.fight.offer() };
    }
    const done = this.commanded = out.done as Commanded, event = done.result, told = done.telling();
    const before = told.before;
    this.doing = undefined;
    this.told = { ...told.told(doing.label), feedback: this.fight.closed(told.feedback) };
    this.now = undefined;
    if (before.location?.id) { this.payoff.note(before.location.id, RunnerPayoff.changed(event, doing.act)); }
    this.n++;
    return this.said();
  }
  // An aim followed, or none: no world act, no time.
  // Not while a fight is on, as the page has no aims to follow in one: the session is busy with the fight, and a follow
  // there had thrown and ended the runner (the beat map replaying cold play 5, 19 November: CL-62).
  private async follow(by: string | number | null): Promise<Said | { error: string }> {
    if (this.fight.fighting) { return { error: 'not offered in the fight: an aim is followed once it is over' }; }
    const { aims = [], askedAfter = [] } = this.standing.screen, said = aims.filter(a => !a.unasked);
    const id = typeof by === 'number' ? said[by - 1]?.id ?? String(by) : by;
    if (id !== null && ![...aims, ...askedAfter].some(a => a.id === id)) { return { error: `no aim: ${id}` }; }
    this.now = undefined;
    if (id !== null) { await this.own(`follow:${id}`); } else { Pursuit.follow(this.campaign); }
    return this.said('look');
  }
  // A lens looked through: no world act, no time; its acts as the offer, each as the scene offers it (Offers ranks a
  // lens as it ranks any surface of its own).
  // The journeys' lens is every journey, those the rest keeps first, as the page's map holds them (CL-33); opened at a
  // place (first: a row led with across the country, Row.chart), its journey first.
  // page: a page of the lens's question (LensQuestion.key), as a row that turns it says (RunnerLens).
  private lensed(lens: Lens | 'journeys' | 'pack', first?: string, page?: string): Said | { error: string } {
    const screen = this.standing.screen, g = this.glanced();
    if (lens === 'pack') {
      const all = this.offer(screen, g).pack, lines = PackSaid.lines(screen);
      return { turn: this.n, moment: 'inspect', scene: { lines, prose: [] },
        offer: { primary: all.slice(0, 4), rest: all.slice(4) } };
    }
    if (lens === 'journeys') {
      const map = this.chart(), every = this.offer(map.screen, map.glance).journeys;
      const all = [...every.filter(o => o.does === first), ...every.filter(o => o.does !== first)];
      return { turn: this.n, moment: 'inspect', scene: { lines: [], prose: [] },
        offer: { primary: all.slice(0, 4), rest: all.slice(4) } };
    }
    if (!g?.lenses[lens]) { return { error: `no lens: ${String(lens)}` }; }
    // The things lens says what the company carries too, as the page's pack does (OR-688).
    const lines = lens === 'things' ? PackSaid.lines(screen) : [];
    // The page of the lens's question asked (OR-8960), as the page plays it: at most four, its turning rows among them.
    const question = QuestionAsked.settle(this.session, { screen, leaf: this.leafed ?? { glance: g } as Leaf });
    const { offer, level } = RunnerLens.paged(RunnerOffer.lensed(screen, g, this.names(), lens),
      question.lenses?.[lens], lens, page);
    if (level) { this.lensAt = { lens, to: level.to }; }
    return { turn: this.n, moment: 'inspect', scene: { lines, prose: [] }, offer };
  }
  // A command of the focus (focus:…: turned to someone, a page of the talk, its wares): the session's own, no time.
  // Turned to someone, as the page opens the talk: who is spoken to and what can be seen of them now, with what can
  // be said to them, not the place again ("Talk to the factor" had told the green whole: cold play 4, CL-49).
  // Asked to go on, what is said next is the scene's telling (SpeechOwed).
  private async focused(command: string): Promise<Said | { error: string }> {
    let spoken: string | undefined;
    try { spoken = (await this.own(command)).result.response; } catch (e) { return { error: `not offered: ${command}: ${e instanceof Error ? e.message : String(e)}` }; }
    if (spoken) { const s = this.said('act'), l = [Typography.plain(spoken)]; return { ...s, moment: 'outcome', scene: { lines: l, prose: l } }; }
    const said = this.turnedTo(), who = this.with, screen = this.standing.screen;
    const p = who && command.startsWith('focus:talk:') ? screen.people.find(x => x.id === who) : undefined;
    if (!p) { return said; }
    const seen = (p.says?.length ? p.says : [p.name]).map(l => Typography.plain(l));
    return { ...said, scene: { lines: [`${p.name.split(', ')[0]}:`, ...seen], prose: seen } };
  }
  // A menu of the place turned to, or an aim taken up, in no time: the place is not told whole again, as the page
  // leaves its telling where it was (OR-11699: Trade and Back told s0's shrine three times over). A look asked for is.
  private turnedTo(): Said { return RunnerSaid.turned(this.said('look')); }
  // The question the turn as it stands asks (the session's focus), its frame told as the turn was.
  private asking(screen: Screen): Question | undefined {
    if (!this.with) { return undefined; }
    // With the views its step draws laid on the screen, as every client asks it (QuestionAsked: a talk's counters).
    const focus = this.session.focus, laid = ScreenViews.drawn(this.campaign, screen, ScreenViews.drawing(focus));
    return MenuTree.question({ screen: laid, leaf: this.leafed ?? { glance: this.glanced() } as Leaf, rest: false },
      focus, this.session.conversation, this.session.campaign);
  }
  private opened(opener: Offered, screen: Screen): Said {
    const rows = opener.opens ?? [], g = this.glanced(), says = opener.says ? [Typography.plain(opener.says)] : [];
    const four = opener.says ? rows.length : 4, primary = rows.slice(0, four);
    const led = opener.says ? RunnerLed.of(this.standing.frame, screen, primary, { lead: g?.lead }) : [];
    return { turn: this.n, moment: 'inspect', scene: { lines: [`${opener.label}:`, ...says], prose: says },
      at: screen.place.id, offer: { primary, rest: rows.slice(four) }, ...led.length ? { led } : {},
      ...RunnerSaid.aims(screen), ...g?.continuance ? { going: RunnerSaid.going(g.continuance) } : {} };
  }
  // The runner on stdio: a turn said on starting and after every line read; the transcript kept, if asked for.
  static async main(args: string[]): Promise<number> {
    const options = PlayTool.parse(args.filter((a, i) => a !== '--transcript' && args[i - 1] !== '--transcript'));
    const kept = args.includes('--transcript') ? args[args.indexOf('--transcript') + 1] : undefined;
    if (!options.world && !options.campaign) { console.error(`${PlayTool.usage} [--create] [--transcript out.jsonl]`); return 1; }
    // --create on a world: the life made from the real entry point, through the engine's own requests (Gate 1).
    const lines = new RunnerLines(), creating = !!options.world && !options.as && args.includes('--create');
    // Nothing named: the page's own new life at once, creation's who and where (OB-21), not the wanderer.
    const session = creating ? await new RunnerCreation(lines, out => Runner.say(out, kept)).begin(options.world!)
      : SetOut.unnamed(options) ? await SetOut.begin(options.world!, options.earned)
        : (await PlayTool.start(options)).journey.session;
    const runner = new Runner(session);
    await Runner.say(runner.said(), kept);
    for (let line = await lines.next(); line !== null; line = await lines.next()) {
      const out = await runner.ask(line);
      await Runner.say(out, kept);
    }
    return 0;
  }
  // A turn said on stdout, and kept in the transcript, if one is asked for.
  private static async say(out: unknown, kept?: string) {
    const text = JSON.stringify(out);
    console.log(text);
    if (kept) { await appendFile(kept, `${text}\n`); }
  }
}
