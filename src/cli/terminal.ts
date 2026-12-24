import { TerminalPlace } from './terminal-place';
import { TerminalLens } from './terminal-lens'; import { Config } from '../ports/config';
import { RailMarks } from '../frame/rail-marks';
import { TerminalInput, type Asking, type Picking } from './terminal-input';
import { TerminalFight } from './terminal-fight'; import { FightStopped } from '../ui/fight-stopped';
import { TerminalBooks } from './terminal-books';
import { TerminalWidth } from './terminal-width';
import { TerminalSlots } from './terminal-slots';
import { TravelQuestion, type Asked } from '../presentation/travel-question';
import { Itineraries } from '../presentation/itinerary';
import { TerminalMenus, type Journeyed } from './terminal-menus';
import { TerminalScene } from './terminal-scene';
import { TerminalColour } from './terminal-colour';
import { TerminalEnding } from './terminal-ending';
import { TerminalSigns, type Signed } from './terminal-signs';
import { Stopwatch } from '../stopwatch';
import { TerminalDoable } from './terminal-doable';
import { TerminalMarks } from './terminal-marks';
import type { Leaf } from '../presentation/fold';
import { Typography } from '../presentation/typography';
import { writeFile } from 'node:fs/promises';
import { Campaign } from '../campaign/campaign';
import { Battle } from '../battle';
import { ActionTime } from '../time/action-time';
import type { BattleState, Command } from '../model';
import { Tactics } from '../tactics'; import { Foregone } from '../ui/foregone'; import { Pressing } from '../pressing';
import { BandNames } from '../narrative/band-names';
import { CombatTelling } from '../ui/combat-telling';
import { PlaySession } from '../session/play-session';
import { RepeatGuard } from '../session/repeat-guard';
import { PlayerView } from '../presentation/player-view';
import { PlayerFrame } from '../presentation/player-frame';
import { ScreenModel } from '../ui/screen-model';
import { Narrator, type Told } from '../presentation/narrator';
import type { Commanded } from '../session/command-coordinator';
import type { Screen } from '../presentation/screen-types';
import { SceneModel } from '../presentation/scene';
import { Focusing } from '../session/focus';
import type { Question } from '../frame/talk-question';
import { QuestionAsked } from '../frame/question-asked';
import { TerminalDepths } from './terminal-depths';
import type { Glance, Lens, Successor } from '../presentation/glance-types';
import type { ActType } from '../presentation/offer';
import { Oracle, type OracleAct } from '../presentation/oracle';
import { BuildStamp } from '../session/build-stamp';
import { PlayCensus } from '../presentation/play-census';
import { TerminalGame } from './terminal-game';

const quitPlay = 'The player left the encounter.';
// A choice as the terminal lists it, and what the page draws on it in words.
// journey: set out on over the map, not a way from here, and which of the map's kinds it is (see Journeyed).
// opens: an opener's, the commands of its rows (see TerminalDoable): taken, it lists them.
// intent, look: what it is printed as where that is shorter than its name, and what asking about it says (its title
// and why it bears its colours: TerminalDepths, OR-2223).
export interface Listed {
  id: string; name: string; time: number; targets?: string[]; leaves?: Leaf[]; gilded?: boolean; signed?: Signed;
  journey?: Journeyed; type?: ActType; told?: string[]; opens?: string[]; says?: string; intent?: string;
  // turns: a row of a lens's page that turns the lens (TerminalLens), the page it turns to (LensQuestion.key).
  look?: string[]; spent?: boolean; turns?: string }
// What a turn offers: every act, the few led with (or said to whoever is spoken with), and the lens they come through.
// rest: where the few are a surface's own (a lens, a talk), the rest of its own, as the page's All or Something
// else… has them.
// next: at the place, Something else… (PlaceQuestion.next): its command, typed as next; back: the way back
// (PlaceQuestion.previous, the compass's), typed as back; self: the person lens (PlaceQuestion.personal), typed as you.
export interface Offered { all: Listed[]; first: Listed[]; talk?: boolean; more?: number; rest?: Listed[];
  next?: { command: string; label: string; at: number; of: number; leaves: Leaf[] };
  back?: { command: string; label: string; at: number; of: number; leaves: Leaf[] };
  self?: { command: string; label: string; at: number; of: number; leaves: Leaf[]; on: boolean };
  lens?: { name: Lens; more: number }; opened?: string; says?: string;
  // On the place's page after the four, the engine's headings, each over the row of first at its index (OR-8080).
  headings?: { label: string; at: number }[] }
// How a play is shown: its scene (a walk keeps its own), with profile, and saved as asked.
interface Played { scene?: TerminalScene; profile?: boolean; saveAs?: boolean }
// What was last told, the scene, and the question asked of it (whom the company speaks with is the session's focus:
// OR-1451).
interface Turn {
  // commanded: the last command's own result (OR-9503), whose projection the scene's screen is built on.
  told?: Told; commanded?: Commanded;
  current?: { screen: Screen; leaf: ReturnType<typeof Narrator.leaf>; question?: Question };
  scene?: TerminalScene; helped?: boolean; attended?: boolean; profile?: { world?: number };
  // The page of the lens the turn stands on (LensQuestion.key), turned by its rows (TerminalLens); none, its first.
  lensAt?: string;
  // The last act and how long the engine took over it, for the oracle (OR-1151).
  last?: OracleAct;
  // An opener taken: its rows listed, until anything is done (TerminalDoable).
  opened?: Listed;
  // Whether the line between what was told and the picker has been given since the scene was told; whether a save
  // asks for a path (--save-as).
  spaced?: boolean; saveAs?: boolean;
  // The terminal's width, where the scene is broken at its words to it (the human mode).
  width?: () => number;
}

// A text client over the same public projection and command path as the browser. It decides layout and input only:
// PlayerView decides what is legal, ScreenModel/Narrator what the player knows, and PlaySession performs every act.
export class Terminal {
  static readonly commands = 'Commands: a number · things · people · places · time · here · all · look · map · character · you · back'
    + ' · aims · follow <n> · about <n> · journeys · save [path] · party · ball · oracle · q';
  static readonly lenses = new Set(['things', 'people', 'places', 'time', 'here']);
  // A fight's turn, as TerminalFight takes it (typed, or picked in the human mode).
  static command(state: BattleState, legal: Command[], input: Asking, onward?: () => void): Promise<Command | null> {
    return TerminalFight.command(state, legal, input, onward);
  }
  static async battle(battle: Battle, input: Asking): Promise<Command[] | null> {
    const commands: Command[] = [];
    while (!battle.state.outcome) {
      const state = battle.state;
      const actor = state.combatants.find(f => f.id === state.actor)!;
      const legal = battle.legalCommands();
      const command = actor.team === 'fighters' ? await Terminal.command(state, legal, input) :
        Tactics.choose(state, legal);
      if (!command) { return null; }
      const events = battle.step(command);
      commands.push(command);
      CombatTelling.since(battle.events, battle.events.length - events.length, battle.state)
        .forEach(t => console.log(t.text));
    }
    console.log(`Encounter: ${battle.state.outcome ?? 'active'}`);
    return commands;
  }
  // whole: looked at deliberately, with what the glance leaves out (Narrator's held: three sentences at a glance).
  // Coming somewhere (or first), the place briefly; after an act, what came of it; looked at, the place whole (see
  // TerminalScene: what has not changed is not said again).
  private static scene(session: PlaySession, turn: Turn, whole = false) {
    const began = performance.now();
    const c = session.campaign, screen = ScreenModel.of(session.framed(turn.commanded));
    const scene = turn.scene ??= new TerminalScene();
    // The terminal lists the map's journeys among its choices, so it asks the map's question (TravelQuestion) of the
    // screen as the page's frame is (Itineraries.framed: charted where the map is earned).
    const leaf = TravelQuestion.on(scene.leaf(c, screen, turn.told), Itineraries.framed(c, screen), c);
    // Following an aim or letting it go changes what is led with, not where the company is (attended).
    const turned = whole ? 'look' : turn.attended ? 'act' : !turn.told || turn.told.moved ? 'arrive' : 'act';
    turn.attended = false;
    // Picked at a terminal, each line broken at its words to the terminal's width, not where the terminal breaks it.
    const width = turn.width?.();
    for (const line of scene.lines(screen, leaf, turned)) {
      for (const l of width && line ? TerminalWidth.wrap(line, width - 1) : [line]) { console.log(l); }
    }
    if (turn.profile) {
      const world = turn.profile.world === undefined ? '' : `the world ${Stopwatch.seconds(turn.profile.world)} · `;
      console.log(`  (${world}the telling ${Stopwatch.seconds(performance.now() - began)})`);
      turn.profile.world = undefined;
    }
    // The question asked of the turn told (a talk's rows, as every client has them).
    // With the resting scene's menu, so that the place's pages are asked of it as the page's are (OR-1494).
    return { screen, leaf, question: QuestionAsked.settle(session, { screen, leaf }) };
  }
  // What a turn offers (read by test/support/three-clients too, beside the page's and the runner's: OR-1450).
  static foreground(session: PlaySession, glance: ReturnType<typeof Narrator.leaf>['glance'], screen: Screen,
    at: { question?: Question; lens?: Lens; opened?: Listed; travel?: Asked; lensAt?: string } = {}): Offered {
    const { question, lens } = at;
    // Each choice's minutes, as the page says them (ActionTime.minutes), not its ticks: "Bury him · 1 min" had taken
    // two hours, a way into the next stretch of country listed in minutes took ninety (cold review A, 12 November).
    const world = session.campaign.world;
    const minutes = new Map(PlayerFrame.of(session.campaign).rows
      .map(r => [r.choice.id, ActionTime.minutes(r.action, world)]));
    const all: (ReturnType<typeof PlayerView.observe>['choices'][number] & { journey?: Journeyed })[] = PlayerView
      .observe(session.campaign).choices.map(c => ({ ...c, time: minutes.get(c.id) ?? c.time * 10 }));
    // Where the company may set out for, as the engine asks it for every client (TravelQuestion, TB-09): the terminal
    // plans none of its own. It had made travel: rows of the screen's destinations, the town's places and the roads,
    // crossings of LandCrossing's and the glance's onward ways; the engine's rows are the page's map's.
    for (const t of (at.travel?.rows ?? []).filter(r => !all.some(c => c.id === r.command))) {
      all.push({ id: t.command, name: t.label, time: t.minutes, encounter: false, category: 'travel',
        targets: [t.place], journey: t.kind });
    }
    // An aim to follow is an act of the glance like any other, done by the session's own command (HeldActs.follow).
    for (const a of glance?.acts ?? []) {
      if (a.command?.startsWith('follow:') && !all.some(c => c.id === a.command)) {
        all.push({ id: a.command, name: a.label, time: 0, encounter: false, category: 'other', targets: [] });
      }
    }
    const signs = new TerminalSigns(screen, glance, question?.ways);
    // What kind of act each is, by what it is listed by (TerminalDoable), and what it is to the company: the leaves the
    // engine's question holds for its row (TerminalMarks), none reckoned here.
    const key = TerminalDoable.keyed(glance, screen), { types } = TerminalDoable.kinds(glance, screen);
    const marks = new TerminalMarks(question, glance, key);
    for (const c of all) { Object.assign(c, { signed: signs.on(c.id), type: types.get(c.id) ?? 'other', ...marks.of(c.id) }); }
    const byId = new Map<string, Listed>([...all, ...TerminalDoable.listed(glance, screen, types)].map(c => [c.id, c]));
    // What the page leads with inside a talk (the question the aim waits on, Promoted.inside) is offered as itself:
    // "Talk to Odo" had led the terminal's foreground, and "Ask Odo about the road your father took" was only under
    // `all`, eight times in one cold review (12 November); the page shows it as the talk's own line.
    const ids = TerminalDoable.led(glance, screen);
    // An opener taken: its rows, the four first.
    // One with a focus reads it out, and every row of it is among the first: a riddle and all its answers (CL-34).
    const o = at.opened, opened = o?.opens && TerminalDoable.unfolded(o.opens.flatMap(k => byId.get(k) ?? []), o.says);
    if (o && opened) { return { all, ...opened, first: opened.first.map(c => marks.first(c)), opened: o.name }; }
    const talked = question?.talk && this.talk(question, byId, marks);
    if (talked) { return { all, ...talked }; }
    // At the place, its page of the question (OR-1494): the four and Something else…, or a page after them, as the
    // page draws it; every other act under all.
    // Through a lens, its own few, ranked as the scene's are, from the same acts (Glance.lenses): attention, not time.
    const lensed = lens && glance?.lenses[lens];
    // Its page of the engine's question, as the page plays it (OR-8960): never its acts flat.
    const paged = lens && lensed && TerminalLens.offered(lens, question?.lenses?.[lens], { all, byId, key, marks },
      at.lensAt);
    if (paged) { return paged; }
    const chosen = lensed ? lensed.promoted.map(a => key(a)) : [...new Set(ids)];
    const first = chosen.flatMap(id => byId.get(id) ?? []).slice(0, 4);
    const more = lensed ? lensed.promoted.length + lensed.rest.length - first.length : 0;
    const shown = (first.length || lensed ? first : all.slice(0, 4)).map(c => marks.first(c));
    const after = lensed ? lensed.rest.flatMap(a => byId.get(key(a)) ?? []) : [];
    // At the place, its page of the question (OR-1494), as the page draws it (TerminalPlace).
    const placed = !lensed && question?.place && TerminalPlace.offered(question.place, byId, { all, shown });
    if (placed) { return placed; }
    return { all, first: shown,
      ...lensed ? { lens: { name: lens, more }, rest: after } : { more: all.length - shown.length } };
  }
  // As an aim is seen through, what pulls next (see Succession, PL-06): offered, as the choice to type or the aim to
  // follow, never followed for the player.
  private static next(next: Successor | undefined, screen: Screen, { all, human }: { all: Listed[]; human: boolean }) {
    if (!next) { return; }
    const n = (screen.aims ?? []).findIndex(a => a.id === next.aim) + 1;
    const typed = all.find(c => c.id === next.command)?.name ?? next.label;
    console.log(`\nNext: ${Typography.plain(next.text)}${next.at ? ` (${next.at})` : ''}`
      + `${next.aim ? human ? ' · a to follow' : ` · follow ${n}` : typed ? ` · ${Typography.plain(typed)}` : ''}`);
  }
  // While someone is spoken with, what can be put to them: the engine's question (OR-1451), each row as the turn lists
  // its act, marked as the question marks it, the question's own rows (Trade, the next page, Back) by their commands.
  // "Talk to the wagoner" had been drawn blue, and opened onto nothing to ask him (M21's playability investigation).
  private static talk(question: Question, byId: Map<string, Listed>, marks: TerminalMarks):
    Omit<Offered, 'all'> | undefined {
    const talk = question.talk!;
    const first = talk.rows.flatMap(r => !r.command ? [] : [{ ...byId.get(r.command) ?? { id: r.command, name: r.label,
      time: 0 }, ...marks.of(r.command), ...r.teaches ? { told: ['teaches'] } : {} } as Listed]);
    return first.length ? { first, talk: true, rest: [] } : undefined;
  }
  // A choice typed as it is printed, or without its notes: what comes before the first " · " (its minutes, its odds),
  // without its signal in brackets, stress or curled quotes, in any case. "Read the notice on the well-post · 1 min",
  // typed as shown, had been refused (round 12, B: T10, T24-19).
  static same(name: string, typed: string): boolean { return this.bare(name) === this.bare(typed); }
  private static bare(text: string): string {
    return Typography.plain(text).replace(/\s+\[[^\]]*\]\s*$/, '').split(' · ')[0]!.replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"').trim().toLowerCase();
  }
  // Each by its number alone: the numpad's 7/9/1/3 beside them had made "1" the third choice, not the first (the
  // headless review, 12 November).
  // Each choice, numbered, its tones at its left edge (or said, without colour: TerminalColour).
  // The engine's headings, where it gives them, each on its own line over the rows under it (OR-8080).
  private static choices(rows: Listed[], headings: NonNullable<Offered['headings']> = []) {
    const depth = TerminalColour.depth();
    rows.forEach((c, i) => {
      for (const h of headings.filter(x => x.at === i)) { console.log(`${h.label}:`); }
      console.log(TerminalColour.choice(i + 1, `${Typography.plain(c.intent ?? c.name)}${c.time ? ` · ${c.time} min` : ''}`,
        { ...c.signed ? { signed: c.signed } : {}, mark: TerminalMarks.mark(c), ...c.spent ? { spent: true } : {} },
        depth));
    });
  }
  // A walk passes its own input and scene, to answer as a player would and read what was told (TerminalWalk); with
  // profile, each act says what it took: the world's turn and the telling of it. Ended, begun again (TerminalEnding).
  static async play(session: PlaySession, o: Played & { input?: Asking } = {}) {
    const input = o.input ?? TerminalInput.open();
    try {
      for (let at: PlaySession | undefined = session; at;) { at = await this.played(at, input, o); }
    } finally { input.close(); }
  }
  private static async played(session: PlaySession, input: Asking, o: Played): Promise<PlaySession | undefined> {
    const human = TerminalInput.picks(input);
    // The human mode shows the instruments that bear on the moment in its picker, each to be read on asking.
    const scene = o.scene ?? new TerminalScene(TerminalColour.depth(), { instruments: !human, picked: human });
    const turn: Turn = { scene, ...o.profile ? { profile: {} } : {}, ...o.saveAs ? { saveAs: true } : {},
      ...human ? { width: Terminal.columns } : {} };
    while (session.campaign.running) {
      if (!turn.current) { turn.current = this.scene(session, turn); turn.spaced = false; }
      const { screen, leaf } = turn.current;
      const offered = TerminalDepths.deepened(this.foreground(session, leaf.glance, screen,
        { ...turn.current.question ? { question: turn.current.question } : {}, lens: session.lens, opened: turn.opened,
          travel: leaf.travel, ...turn.lensAt ? { lensAt: turn.lensAt } : {} }), turn.current.question);
      this.next(leaf.glance?.next, screen, { all: offered.all, human });
      const answer = human ? await this.picked(input, offered, { turn, session })
        : await this.typed(input, offered, turn);
      if (answer === null) { return undefined; }
      if (typeof answer === 'string' && (TerminalDepths.about(answer, offered.first)
        || await this.aside(session, answer, offered.all, { turn, input }))) { continue; }
      const choice = typeof answer === 'string' ? this.chosen(offered, answer) : answer;
      if (!choice) {
        console.log('Choose a number, or type a choice as it is written (all lists every one; ? the commands).');
        continue;
      }
      // A row of a lens's page that turns it: the lens at that page, no act (TerminalLens).
      if (choice.turns) { turn.lensAt = choice.turns; continue; }
      // Picked again at once, the act just done (Enter struck twice): not taken, and said so (OR-2226; RepeatGuard).
      if (human && session.repeats.refuses(choice.id)) { console.log(RepeatGuard.said); continue; }
      session.attention.taken(choice.id);
      if (!await this.act(session, choice, turn, input)) { return undefined; }
    }
    this.scene(session, turn);
    return TerminalEnding.told(session, input);
  }
  // A measure a person reads at, on a wide terminal too.
  static columns(): number { return Math.min(process.stdout.columns || 80, 100); }
  // Headless: the choices as numbered lines, where the rest lies, and the answer typed; null to leave.
  private static async typed(input: Asking, offered: Offered, turn: Turn): Promise<string | null> {
    const glance = turn.current?.leaf.glance;
    console.log('');
    TerminalDoable.heading(offered).forEach(l => console.log(l));
    if (offered.lens) { console.log(TerminalLens.said(offered.lens.name, offered.lens.more)); }
    this.choices(offered.first, offered.headings);
    if (offered.more) { console.log(TerminalLens.more(glance, offered.all, offered.more)); }
    if (offered.next) { console.log(TerminalPlace.said(offered.next, TerminalColour.depth())); }
    if (offered.back) { console.log(TerminalPlace.said(offered.back, TerminalColour.depth(), 'back')); }
    if (offered.self) { console.log(TerminalPlace.said(offered.self, TerminalColour.depth(), 'you')); }
    // The commands when asked, and a word of where they are once: a line said the same after every act, and a
    // heading over the choices, are static context (the owner, 14 November: TM-02).
    if (!turn.helped) { console.log('(? for commands)'); turn.helped = true; }
    let answer = await input.ask('> ');
    while (answer === '') { answer = await input.ask('> '); }
    return answer === null || answer === 'q' || answer === 'quit' ? null : answer;
  }
  // The human mode: the same four and every legal act behind More, picked (TerminalMenus); a choice by its id, or a
  // command (a lens, the map) as it would have been typed.
  private static async picked(input: Picking, offered: Offered, { turn, session }: { turn: Turn; session: PlaySession })
    : Promise<Listed | string | null> {
    if (!turn.spaced) { console.log(''); turn.spaced = true; }
    if (offered.says) { TerminalDoable.heading(offered).forEach(l => console.log(l)); }
    // What is attended is the session's (OR-7613): the cursor comes back to it, and each move is told it.
    const folded = this.folded(offered.all), attention = session.attention;
    attention.offered([...offered.first, ...offered.all].map(c => c.id));
    const menu = TerminalMenus.scene({ first: offered.first,
      all: offered.rest ? [...offered.first, ...offered.rest] : offered.all.filter(c => !folded.has(c.id)),
      ...offered.lens ? { lens: offered.lens.name } : {}, instruments: turn.current?.leaf.instruments,
      ...turn.current?.screen.surfaces ? { surfaces: turn.current.screen.surfaces } : {},
      ...turn.current ? { marks: [...RailMarks.of(turn.current).marks, ...RailMarks.asided(turn.current)] } : {},
      ...session.focus.kind === 'talk' ? { with: this.whom(turn.current?.screen, session.focus.with) } : {},
      ...attention.attended ? { focus: attention.attended } : {} });
    const picked = await input.pick({ ...menu, attend: attention.attend.bind(attention) });
    if (!picked) { return null; }
    if ('command' in picked) {
      return picked.command === 'map' ? this.journeys(input, offered, session, turn.current?.leaf.glance) : picked.command;
    }
    return [...offered.all, ...offered.first].find(c => c.id === picked.choice) ?? picked.choice;
  }
  // The map in the human mode: the places known, and the journeys and crossings it offers picked among, as the page's
  // map sets out on them (the owner: the map is the basic navigation). Back, and nothing is done.
  // Every way the map sets out by is among them, as the page's board offers it (MapWays: a hex, across the country,
  // toward country not made out; OR-7610), the engine's words and commands.
  private static async journeys(input: Picking, offered: Offered, session: PlaySession, glance?: Glance)
    : Promise<Listed | string | null> {
    TerminalBooks.map(session, false);
    const all = [...offered.all.filter(c => c.journey), ...TerminalBooks.ways(session, glance, offered.all)];
    const ways = TerminalMenus.grouped(all);
    if (!ways.length) { console.log('No journey is known from here.'); return 'here'; }
    const picked = await input.pick({ title: TravelQuestion.asked, rows: ways, back: 'here' });
    if (!picked) { return null; }
    return 'command' in picked ? 'here' : all.find(c => c.id === picked.choice) ?? 'here';
  }
  // The journeys folded out of the whole list, there through journeys and the map, as the page's map keeps them
  // (CL-33): every one the engine asks of the map, but those the glance leads with.
  private static folded(all: Listed[]): Set<string> {
    return new Set(all.filter(c => c.journey && c.journey !== 'onward').map(c => c.id));
  }
  // Whom the company is speaking with, by the name the screen gives them.
  private static whom(screen: Screen | undefined, id: string): string | undefined {
    return screen && SceneModel.build(screen).subjects.find(x => x.id === id)?.name;
  }
  // A choice typed: by its number among those led with, by its id, or by its words as printed.
  private static chosen(offered: Offered, answer: string): Listed | undefined {
    const numbered = Number(answer) - 1;
    return numbered >= 0 && numbered < offered.first.length ? offered.first[numbered]
      : [...offered.all, ...offered.first].find(c => c.id === answer || Terminal.same(c.name, answer)
        || (!!c.intent && Terminal.same(c.intent, answer)));
  }
  // What is not an act in the story: looking again, the map, the sheet, the aims, the whole list, a save.
  private static async aside(session: PlaySession, answer: string, all: Listed[],
    { turn, input }: { turn: Turn; input: Asking }): Promise<boolean> {
    if (answer === 'look') { turn.told = undefined; turn.current = this.scene(session, turn, true); return true; }
    if (await TerminalPlace.next(session, answer, turn)) { return true; }
    if (answer === 'help' || answer === '?') { console.log(Terminal.commands); return true; }
    // A lens: what is led with, by kind (things, people, places, time); here, the scene's own. It takes no time.
    if (Terminal.lenses.has(answer)) {
      session.lens = answer === 'here' ? undefined : answer as Lens; turn.opened = undefined; turn.lensAt = undefined;
      return true;
    }
    if (answer === 'map') { TerminalBooks.map(session); return true; }
    // What a developer needs to reproduce what is seen, as the page's oracle says it (the engine's report, OR-1151).
    if (answer === 'oracle') { console.log(Terminal.oracle(session, turn)); return true; }
    // The party's aside and the crystal ball; a row of the aside's is a command, as it would have been typed.
    const then = TerminalGame.words.has(answer) ? await TerminalGame.asked(session, answer, input, turn) : undefined;
    if (then !== undefined) { return !then || this.aside(session, then, all, { turn, input }); }
    if (answer === 'character' || answer === 'dossier') { TerminalBooks.dossier(session); turn.spaced = false; return true; }
    if (answer === 'aims' && TerminalInput.picks(input)) {
      return this.aside(session, await this.aim(session, input), all, { turn, input });
    }
    if (answer === 'aims') { await TerminalBooks.aims(session, answer); return true; }
    if (/^(follow \d+|unfollow)$/.test(answer)) {
      await TerminalBooks.aims(session, answer);
      turn.current = undefined; turn.told = undefined; turn.attended = true;
      return true;
    }
    if (answer === 'all' || answer === 'more' || answer === 'journeys') {
      const folded = this.folded(all), every = answer === 'journeys';
      console.log(every ? '\nJourneys' : '\nAll legal interactions');
      this.choices(all.filter(c => every ? c.journey : !folded.has(c.id)));
      if (folded.size && !every) { console.log(`(+${folded.size} more journeys: journeys)`); }
      return true;
    }
    if (answer === 'save' && turn.saveAs) {
      return this.aside(session, `save ${await input.ask('Save to (a path): ') ?? ''}`, all, { turn, input });
    }
    // Kept in the engine's one slot, as the page keeps its game (TerminalSlots); a path only where one is given.
    if (answer === 'save') {
      if (TerminalSlots.keep(session)) { console.log('Kept. bin/kyrie resume takes it up again.'); }
      return true;
    }
    if (!answer.startsWith('save ')) { return false; }
    const path = answer.slice(5).trim();
    if (!path) { console.log('Name a save path.'); return true; }
    await writeFile(path, JSON.stringify(session.checkpoint(), null, 2));
    console.log(`Saved ${path}.`);
    return true;
  }
  // An aim picked to follow, or the one followed let go, as the Notes do (the human mode's aims).
  private static async aim(session: PlaySession, input: Picking): Promise<string> {
    const aims = ScreenModel.build(session.campaign).aims ?? [];
    if (!aims.length) { console.log('No aim is held.'); return 'here'; }
    const picked = await input.pick(TerminalMenus.aims(aims));
    return picked && 'choice' in picked ? picked.choice : 'here';
  }
  // One act, its fight the player's; false if the player left the game in a fight.
  private static async act(session: PlaySession, choice: Listed, turn: Turn, input: Asking): Promise<boolean> {
    // An opener taken opens: its rows listed, no time; anything done lets it go. One with a focus is asked in place of
    // the four (OR-1301): the engine's question, as the page and the runner ask it.
    if (choice.opens && choice.says) { return this.act(session, { ...choice, id: `focus:ask:${choice.id}`, opens: undefined }, turn, input); }
    turn.opened = choice.opens ? choice : undefined;
    if (choice.opens) { return true; }
    // A command of the focus (a page of the talk, its wares, turning to someone): the session's own, no time.
    // Asked to go on, what is said next is told, a paragraph of its own (SpeechOwed).
    if (Focusing.is(choice.id)) {
      try {
        const done = turn.commanded = await session.command({ key: choice.id, quiet: true });
        const said = done.result.response;
        if (said) { console.log(TerminalColour.italic(Typography.plain(said), TerminalColour.depth())); }
      } catch (error) { console.log(Terminal.refused(error, choice.id)); }
      turn.told = undefined; turn.attended = true; turn.current = undefined;
      return true;
    }
    try {
      const began = performance.now();
      // A foregone fight is one act, fought through by the company's tactics unless it turns, as the page's host
      // fights it (see Foregone; BP-01).
      // Pressed on to its end (TerminalFight's end) is the same, from the turn it was asked for (HP-05).
      // Either stops where the engine's one rule says (PressOn), and says why.
      let pressing = Foregone.is(turn.current?.screen, choice.id);
      const pressed = new Pressing();
      // What came of each exchange since the company's last turn, told before it chooses again, as the page's fight
      // tells it (CombatTelling): only the hurts had shown between turns, the blows told after the fight.
      const told = new Map<Battle, number>(), rounds = new Map<Battle, number>();
      // What was perceived before it and after it, and what came of it, are the command's own telling (OR-9503).
      const done = turn.commanded = await session.command({ key: choice.id }, async battle => {
        const press = pressed.next(battle, pressing ||= Foregone.met(battle), BandNames.of(session.campaign));
        if (press.command) { return press.command; }
        if (press.halted) { console.log(`${FightStopped.why(pressed, battle)} Choose again.`); pressing = false; }
        const called = BandNames.of(session.campaign);
        TerminalFight.told(battle, { told, rounds, called });
        const command = await Terminal.command(battle.state, battle.legalCommands(), input, () => {
          pressing = true;
        });
        if (!command) { throw new Error(quitPlay); }
        return command;
      });
      if (turn.profile) { turn.profile.world = performance.now() - began; }
      turn.last = { label: choice.name, command: choice.id, timing: { engine: Math.round(performance.now() - began) } };
      if (choice.id.startsWith('travel:')) { TerminalBooks.legs(session); }
      turn.told = done.telling().told(choice.name);
      // The lens is the player's till they put it away (PlaySession.lens, OR-8539); another place, its first page.
      if (turn.told.moved) { turn.lensAt = undefined; }
      turn.current = undefined;
    } catch (error) {
      if (error instanceof Error && error.message === quitPlay) { return false; }
      console.log(Terminal.refused(error, choice.id));
    }
    return true;
  }
  // An act the engine could not carry out, never its error (the owner, 30 November: doc/architecture/rca): the
  // refusal in the world's words, counted (PlayCensus); the error itself after it, quietly, only where it is asked for
  // (KYRIE_DEBUG), as an author's terminal wants it.
  static refused(error: unknown, command: string): string {
    const said = PlayCensus.counted(error, 'terminal', command);
    return Config.current.debug ? `${said} (${PlayCensus.said(error)})` : said;
  }
  // The oracle's report (Oracle.of, as the page's host answers { kind: 'about' }), the commit the checkout's.
  static oracle(session: PlaySession, turn: { current?: { screen: Screen }; last?: OracleAct }): string {
    const git = Bun.spawnSync(['git', 'rev-parse', '--short=8', 'HEAD']);
    const commit = BuildStamp.commit !== 'dev' || !git.success ? BuildStamp.commit : git.stdout.toString().trim();
    const screen = turn.current?.screen ?? ScreenModel.build(session.campaign);
    return Oracle.text(Oracle.of({ commit, stamp: BuildStamp.current }, session, screen, turn.last));
  }
  // Compatibility for the legacy `campaign` command; new play uses a session checkpoint end to end.
  static playCampaign(campaign: Campaign, input?: Asking) {
    return this.play(PlaySession.fromSave(campaign.save(), 'campaign'), input ? { input } : {});
  }
}
