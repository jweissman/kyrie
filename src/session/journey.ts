import { PlaySession, type CombatController } from './play-session'; import { Config } from '../ports/config';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import type { BundleSource } from '../campaign/bundle-source';
import type { CampaignEvent } from '../campaign/campaign';
import type { CreatureGenerationContext } from '../content';
import { ModuleWriter, ModuleParser, type World, type Predicate, ObservationText, EndingOrder, Chapters } from 'kyr-lang';
import { ScreenModel } from '../ui/screen-model';
import type { Screen } from '../presentation/screen-types';
import { ChoiceList } from '../presentation/choice-list';
import { JourneyChoices } from './journey-choices';
import { PlayerView, type PlayerSnapshot } from '../presentation/player-view';
import { Narrator } from '../presentation/narrator';
import { Narration } from '../presentation/narration';
import { ActionFeedbackView } from '../presentation/action-feedback';
import { Consequences } from '../campaign/consequences';
import type { TickHost } from '../campaign/campaign-tick';
import { RegionIds } from '../region-ids';
import { Itineraries } from '../presentation/itinerary';

// A choice the page offers, as an author names it in a step: its label ("Push and pull at it", "Pack › A torch ›
// Light", "a torch: Light"), and the same under the heading it is offered beneath ("the Sleeper's left eyelid: Push and
// pull at it"), so that two things' alike choices can be told apart by name.
// A choice that cannot be undone says so (grave): the page asks before it does it, and a journey says it was asked.
// A row laid out of a group since a step was written to it (PB-29) is found by the path it had there too (was: "Look at
// the third tread › Prod it with the pole"), read from its id, whose keys are that path (as ChoiceIds.bare reads them).
export interface Offered { label: string; full: string; command: string; act?: string; grave?: string; was?: string }
// One step taken: what was asked, the choice it took, what came back (told: the event's perceptions and response, the
// action's Result and what rules said, as the module wrote them), and what the page told of it (page: the narrator's
// lines, set as a book is, its quotes curled). JOURNEY_TRACE=1 prints each step as the page told it.
export interface Taken {
  label: string; command: string; told: string; page: string; event: CampaignEvent; grave?: string; chapter?: string;
  // An hour between of a long wait, its screen not built: its page is what it told (see untold).
  untold?: true;
}

// A game played by the labels a player sees, as every adventure's journeys are (Thrume, The House That Grows, The
// Road the Star Came Down, The Patient Star each wrote one of these before it was shipped). A step is a pattern for
// the choice to take, matched against each label and then each label under its heading, or one of:
//   ?step      take it if it can be taken, and go on if not: a choice not offered, nothing to wait by, no way there
//   @command   perform a command by its id
//   =N         wait until watch N, an hour at a time while six or more away, a while at a time after
//   =until C   wait a while at a time until a condition holds, as the module writes it (complete(reckoner),
//              not at(party, quay), approach(bowl) >= 1), or the book closes: a week at most
//   =+N        wait N watches more
//   ==…        any of these waits told only as it ends: its hours between played by the wait the page last offered,
//              their pages not built (half a long wait's cost in a drawn country), for a spec that reads the world
//              after days, not what each hour said (LC-04); the world and what it told are the same, step for step.
//              Every long wait is now waited so (Journey.untoldHours, 2 Dec); == still marks it in a spec
//   =!…        any of these waits with every hour's page built and kept, for a spec that reads a page from within it
//   =21:00     wait until that time comes, or =day 3 21:00 until that time of that day (the first is day 1); and
//              =sennet day 3 21:00 by the days of a module installed as the company went (see moduleDay)
//   ~N         wait until watch N by dark and first light (an hour when neither is offered)
//   ~pattern   a way that is not open yet: wait a while and try again, up to twelve times
//   >place     go to a place by the shortest way the world joins them, a way at a time (a place of a generated
//              world's first region by its own id, z3_deep; any other by its whole id); or to where someone is
// A pattern's straight quotes match the page's curled ones, and the other way about. A step that matches choices doing
// different things takes the first, and says so in `ambiguous`; a journey started strict, or run with
// JOURNEY_STRICT=1, fails there instead, naming them. (Low Water's 22 and 24: ?=+6 had been read as a label and passed
// over; its journeys grew loops of waits until something held; "what the Reckoner counts", meant for the census
// exhibit, asked a clerk.)
export class Journey {
  readonly taken: Taken[] = [];
  readonly ambiguous: string[] = [];
  // An ending reached while another held that could have been reached instead (see EndingOrder.rivals): each said,
  // naming both and which won by the order they are written in, and warned of as it happens, so that the author
  // learns of it from the journeys and not in play (the Grand Tour's friction 4, GTR-04).
  readonly contested: string[] = [];
  // The page as last built, and the world and log it was built of: a step reads the page to find its choice, and
  // again to tell what came of it, and a wait reads it up to three times; the page is the same until either changes.
  private built?: { world: World; length: number; last?: CampaignEvent; screen: Screen };
  private constructor(readonly session: PlaySession, private readonly strict: boolean) {}
  static async start(campaign: string, seed = 'journey', options: { source?: BundleSource;
    party?: CreatureGenerationContext[]; strict?: boolean } = {}): Promise<Journey> {
    const source = options.source ?? NodeBundleSource.shared;
    return Journey.of(await PlaySession.start(campaign, seed, source, options.party), options.strict);
  }
  static of(session: PlaySession, strict = Config.current.journeyStrict): Journey {
    return new Journey(session, strict);
  }
  get campaign() { return this.session.campaign; }
  // Every choice that can be taken now: what the page offers where the company stands, its pack, and each thing it
  // carries (the item panel).
  choices(): Offered[] {
    const screen = this.screen(), out: Offered[] = [];
    for (const section of ChoiceList.explore(screen)) {
      for (const c of JourneyChoices.leaves(section.choices)) { out.push({ ...c, full: `${section.title}: ${c.label}` }); }
    }
    for (const section of ChoiceList.pack(screen)) {
      for (const c of JourneyChoices.leaves(section.choices, 'Pack › ')) { out.push({ ...c, full: c.label }); }
    }
    for (const item of screen.items) {
      for (const c of JourneyChoices.acts(item.acts, `${item.name}: `)) { out.push({ ...c, full: c.label }); }
    }
    return out;
  }
  find(pattern: string): Offered | undefined { return this.matches(pattern)[0]; }
  // The choices a pattern matches: by label, else by label under its heading, else by a thing's name and what is done
  // with it.
  matches(pattern: string): Offered[] {
    const straight = Journey.straight(pattern), re = Journey.pattern(straight), all = this.choices();
    for (const key of ['label', 'full', 'was'] as const) {
      const found = all.filter(c => c[key] !== undefined && re.test(Journey.straight(c[key])));
      if (found.length) { return found; }
    }
    // The label as its action has it, without the notes the page adds after it (" · an even chance": WPC-20).
    const bare = all.filter(c => re.test(Journey.straight(c.label).replace(/ · .*$/, '')));
    if (bare.length) { return bare; }
    // A step that names someone by the name the page keeps from the player while they are known as something else
    // ("Talk to Tomas Pell", the page saying "Talk to a Crow clerk"): the author knows who it is (BOF-01).
    const masks = this.masks(), unmasked = masks.length ? all.filter(c => re.test(Journey.straight(masks
      .reduce((l, [mask, name]) => l.replaceAll(mask, name), c.label)))) : [];
    if (unmasked.length) { return unmasked; }
    const named = Journey.named(straight, all);
    if (named.length) { return named; }
    // Last, the words as they are written, not as a pattern: a label with a dash, a bracket or a question in it
    // (Quittance's friction 12: "To the foot of the Exchange stair — put your shoulders…" had to be escaped).
    const words = Journey.plain(straight);
    const written = all.filter(c => [c.label, c.full].some(l => Journey.plain(Journey.straight(l)).includes(words)));
    return written.length ? written : Journey.spoken(straight, all);
  }
  // What someone is known as now, and their name, longest first so that one mask within another is not undone.
  private masks(): [string, string][] {
    const world = this.campaign.world;
    return world.module.entities.filter(e => e.roles?.length).flatMap(e => {
      const mask = ObservationText.knownAs(world, e);
      return mask ? [[mask, e.name.split(', ')[0]!] as [string, string]] : [];
    }).sort((a, b) => b[0].length - a[0].length);
  }
  // "Kerensa: the night of the wreck": what someone is asked, by who is asked and any words of it, when nothing else
  // matched (Fair Weather's friction 15, FWR-15: "about the night of the wreck" took Jinny's topic, not Kerensa's, both
  // on the quay; their topics' labels begin "Ask", so the heading form needed the whole label).
  private static spoken(pattern: string, all: Offered[]): Offered[] {
    const at = pattern.indexOf(': ');
    if (at < 1) { return []; }
    const who = Journey.pattern(pattern.slice(0, at)), what = Journey.pattern(pattern.slice(at + 2));
    return all.filter(c => c.full !== c.label && who.test(Journey.straight(c.full.slice(0, -c.label.length - 2)))
      && what.test(Journey.straight(c.label)));
  }
  // A step written to a group's act ("Examine › Push") also finds that act offered alone ("Examine — Push and pull at
  // it"): a group left with one act is offered as itself (a thing's look is offered only where something answers it,
  // and Low Water's records, written when Examine held both, had stopped at the stones).
  // And one written to a group laid out since (PB-29: "Put in › A weight-stone", "Take › for Bran") finds its row, said
  // whole: run on ("Put in a weight-stone") or apart ("Risk foul air — Ama goes first").
  private static pattern(text: string): RegExp {
    const either = text.replaceAll(' › ', ' (?:[›—] )?');
    try { return new RegExp(either, 'i'); } catch { return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
  }
  private static plain(text: string): string { return text.replace(/[‐-―]/g, '-').toLowerCase(); }
  // And a step written to the wait's old opener ("Wait › A while") finds the flat row ("Wait a while"), so that what
  // was recorded before the waits were flat plays the same (PB-02).
  // So does one written to the tries' old opener ("Examine › Push", "the casket: Examine"), each try a row of its own
  // under the thing since ("Push and pull at it": PB-29).
  private static straight(text: string): string {
    return text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
      .replace(/Wait › (A while|An hour|Until|And watch)/g, (_, w: string) => `Wait ${w.toLowerCase()}`)
      .replace(/\bExamine [›—] /g, '').replace(/\bExamine$/, Journey.tries);
  }
  private static readonly tries = `(?:${ChoiceList.trying.join('|')})`;
  // "register: Take" for "the register of names: Take": a thing called by part of its name, then what is done with it
  // (a step had to quote an item's whole name: Liberty of the Ice friction 19).
  private static named(pattern: string, all: Offered[]): Offered[] {
    const at = pattern.indexOf(': ');
    if (at < 1) { return []; }
    const thing = new RegExp(pattern.slice(0, at), 'i'), act = new RegExp(`^${pattern.slice(at + 2)}`, 'i');
    return all.filter(c => [c.label, c.full].map(l => Journey.straight(l)).some(l => [...l.matchAll(/: /g)]
      .some(m => thing.test(l.slice(0, m.index)) && act.test(l.slice(m.index + 2)))));
  }
  offers(pattern: string): boolean { return !!this.find(pattern); }
  // Whether a way it names can be taken now: not only looked at (a shut way's Examine row matched its label, so
  // offers was true of a way that could not be gone through: Quittance's A06).
  takes(pattern: string): boolean { return this.matches(pattern).some(c => /^(go\(|travel:|enter\()/.test(c.command)); }
  // What the steps told, each step's perceptions and response after a space (as the journeys' own drivers said it).
  async play(...steps: string[]): Promise<string> {
    let told = '';
    this.played = this.taken.length;
    for (const step of steps) { told += await this.step(step); }
    return told;
  }
  async step(step: string): Promise<string> {
    if (step.startsWith('?')) { return this.optional(step.slice(1)); }
    if (/^=[=!]/.test(step)) { return this.waitedAs(step[1] === '=' ? 'quiet' : 'paged', '=' + step.slice(2)); }
    if (step.startsWith('=until ')) { return this.untilHolds(step.slice(7)); }
    const named = /^=(?:day (\d+) )?(\d{1,2}):(\d{2})$/.exec(step);
    if (named) { return this.until(Journey.watchAt(this.watch(), named.slice(1)), false); }
    const own = /^=(\w+) day (\d+) (\d{1,2}):(\d{2})$/.exec(step);
    if (own) { return this.until(Journey.watchAt(this.watch(), this.moduleDay(own[1]!, own.slice(2))), false); }
    const wait = /^(=\+|=|~)(\d+)$/.exec(step);
    if (wait) {
      const n = Number(wait[2]);
      return this.until(wait[1] === '=+' ? this.watch() + n : n, wait[1] === '~');
    }
    if (step.startsWith('@')) { return this.perform(step.slice(1), step); }
    if (step.startsWith('~')) { return this.through(step.slice(1)); }
    if (step.startsWith('>')) { return this.go(step.slice(1)); }
    if (step.startsWith('map:')) { return this.setOut(step.slice(4)); }
    const c = this.find(step) ? this.chosen(step) : await Itineraries.byQuarter(this, step) ?? this.chosen(step);
    return this.offer(c);
  }
  private async optional(step: string): Promise<string> {
    try { return await this.step(step); } catch (error) {
      if (error instanceof Error && error.name === 'Unoffered') { return ''; }
      throw error;
    }
  }
  // A step the page does not offer (no choice its pattern matches, nothing to wait by, no way there): passed over when
  // it was written ?step.
  private static unoffered(message: string): Error { return Object.assign(new Error(message), { name: 'Unoffered' }); }
  // The choice a step takes: the first it matches, and if it matched others that do something else, said so.
  private chosen(step: string): Offered {
    const matched = this.matches(step), c = matched[0];
    if (!c) {
      // (Not every Pack, Give or Set down row, which buried what was offered: Quittance's A14, the Tail-Race's OR-782.)
      const all = this.choices().map(x => x.label), kept = all.filter(l => !/^(Pack|Give|Unpack|Drop) |: Set/.test(l));
      const more = all.length > kept.length ? ` | and ${all.length - kept.length} to pack, give, set down or drop` : '';
      throw Journey.unoffered(`No /${step}/ at watch ${this.watch()} among ${kept.join(' | ')}${more}`);
    }
    if (new Set(matched.map(m => m.command)).size > 1) {
      const said = `/${step}/ matches ${matched.map(m => m.full).join(' | ')}`;
      if (this.strict) { throw new Error(`${said}: name the one meant by its heading`); }
      this.ambiguous.push(said);
    }
    return c;
  }
  // Performs a command, and keeps what came back and what the page told of it (and, for one that cannot be undone,
  // what the page asked before it: never tested, it executed on its first choice, Hessel friction 7).
  // A step whose fight is fought as the spec says (flee, defend, a scripted order: PlaySession.scripted), not as the
  // company's own tactics would: authors had read engagement.ts to drive the session by hand (register M19-186).
  async fight(step: string, how: CombatController = PlaySession.auto): Promise<string> {
    const c = this.chosen(step);
    return this.offer(c, how);
  }
  async perform(command: string, label = command, grave?: string, how?: CombatController): Promise<string> {
    return this.offer({ command, label, ...grave ? { grave } : {} }, how);
  }
  // A choice offered, done with the act its row carries (OR-8750), so the session need not find it again.
  async offer(c: Pick<Offered, 'command' | 'label' | 'act' | 'grave'>, how?: CombatController): Promise<string> {
    const before = PlayerView.observe(this.campaign), { command, label, grave } = c;
    return this.paged(before, await this.session.leg(command, how, c.act), { label, command, grave });
  }
  // What the page told of a command done, from what the company perceived before it.
  private paged(before: PlayerSnapshot, event: CampaignEvent, { command, label, grave }: Omit<Offered, 'full'>) {
    if (this.unpaged) { return this.told(event, { label, command, grave }); }
    const moved = before.location?.id !== this.at(this.campaign.playerActor ?? 'party');
    const leaf = Narrator.leaf(this.campaign, this.screen(),
      { event, feedback: ActionFeedbackView.read(this.campaign, event, before), said: label, moved });
    const told = JourneyChoices.told(event);
    // What the page says: the way there, a chapter opened, then as the stage sets it: coming somewhere, the place
    // and what has changed in it and then what happened there; staying, what happened (see Narration.placeFirst).
    const lines = leaf.exchange?.lines ?? [], opening = lines.filter(l => l.kind === 'opening').map(l => l.text);
    // A speaker's turn is three sentences (SpeechOwed, OR-2103): a journey reads as a player who asks them to go on, so
    // the rest of what they say follows their turn on its page, as the page tells it at each asking.
    const happened = [...lines.filter(l => l.kind !== 'opening').map(l => l.text), ...leaf.exchange?.owed?.turns ?? []];
    const place = [...(moved ? [...leaf.situation, ...leaf.presence] : []), ...leaf.changed];
    const page = [...(leaf.journey ?? []), ...opening,
      ...Narration.placeFirst(moved, lines) ? [...place, ...happened] : [...happened, ...place]].join(' ');
    const chapter = leaf.heading?.kind === 'chapter' ? leaf.heading.title : undefined;
    this.taken.push({ label, command, told, page, event, ...grave ? { grave } : {}, ...chapter ? { chapter } : {} });
    if (Config.current.journeyTrace) { console.log(`[${label}] ${page}`); }
    this.contests(event);
    return told;
  }
  // A journey whose pages no one reads (a fragment's: Tiny, unless its spec reads them) keeps what was told as its
  // page, as an hour untold does, and draws no narrator's leaf for it (OR-8706: a fourth of a fragment's step).
  unpaged = false;
  private told(event: CampaignEvent, { command, label, grave }: Omit<Offered, 'full'>): string {
    const told = JourneyChoices.told(event); this.contests(event);
    this.taken.push({ label, command, told, page: told.trim(), event, ...grave ? { grave } : {} }); return told;
  }
  // Each pair is warned of once in a run, however many of its journeys come to it (a file of Hessel's journeys came
  // to the Last Dance over the Morning After four times); each journey keeps every one it came to.
  private static readonly warned = new Set<string>();
  private contests(event: CampaignEvent) {
    for (const p of event.perceptions ?? []) {
      for (const held of p.rivals ?? []) {
        const said = EndingOrder.contest(this.campaign.module, p.id, held);
        this.contested.push(said);
        if (!Journey.warned.has(said)) { Journey.warned.add(said); console.warn(`journey: ${said}`); }
      }
    }
  }
  screen(): Screen {
    const world = this.campaign.world, log = this.campaign.history, b = this.built;
    if (b && b.world === world && b.length === log.length && b.last === log.at(-1)) { return b.screen; }
    // Charted (the map's journeys laid, Itineraries.charted): a journey is played as the page plays it, its map at
    // hand, where an ordinary turn's screen lays only the aim's journey (routes on demand, OR-633).
    const screen = Itineraries.charted(this.campaign, ScreenModel.build(this.campaign));
    this.built = { world, length: log.length, last: log.at(-1), screen };
    return screen;
  }
  // Every step's telling as the page gave it, one to a line, after its label.
  get page(): string { return this.taken.map(t => `[${t.label}] ${t.page}`).join('\n'); }
  // The same, of the steps of the last play only: a long wait keeps every hour's page, and a match on the whole found
  // text from days before (Quittance's friction, ll 11, QTC-A22).
  get latest(): string { return this.taken.slice(this.played).map(t => `[${t.label}] ${t.page}`).join('\n'); }
  private played = 0;
  watch(): number { return this.campaign.world.number(ModuleWriter.call('watch', 'clock')); }
  minutes(): number { return this.watch() * 10 + (this.campaign.readout.minutes ?? 0); }
  // A relation, query or measure by its name in the world, or in an installed module's (complete is
  // lowwater__complete), and nothing by a name nothing has: a misnamed one had been simply false (Quittance's 9).
  holds(name: string, ...args: string[]): boolean { return this.campaign.world.test(this.named(name, args)); }
  measure(name: string, ...args: string[]): number { return this.campaign.world.number(this.named(name, args)); }
  // Whether a condition holds, written as the module writes it and its names read as `=until` reads them: an
  // adventure's spec's claim (Expect not berthed(party): AdventureSpecs).
  check(condition: string): boolean { return this.campaign.world.test(this.condition(condition)); }
  private named(name: string, args: string[]) {
    const module = this.campaign.world.module, prefixes = ['region__', ...this.campaign.installed.map(id => `${id}__`)];
    const functions = new Set([...module.relations, ...module.measures, ...module.queries].map(f => f.name));
    const called = Journey.called(name, functions, prefixes), ids = new Set(module.entities.map(e => e.id));
    if (!called) { throw new Error(`Nothing in the world is called ${name}`); }
    return ModuleWriter.call(called, ...args.map(a => Journey.called(a, ids, prefixes) ?? a));
  }
  // For a test: a fact made so, someone put somewhere, a thing given to the company, without the steps that would
  // (Quittance's friction 8 and its A15: tests reached into the campaign's world, or spliced in a stand-in module).
  assert(name: string, ...args: string[]) {
    this.campaign.commitWorld(this.campaign.world.apply([{ kind: 'assert', call: this.named(name, args) }]));
  }
  put(who: string, place: string) {
    const world = this.campaign.world, at = this.named('at', [who, place]);
    this.campaign.commitWorld(world.apply([...world.related('at', at.args[0]!)
      .map(r => ({ kind: 'retract' as const, call: ModuleWriter.call('at', ...r.args) })), { kind: 'assert', call: at }]));
    this.campaign.refreshProjection();
  }
  give(item: string, to = this.campaign.playerActor ?? 'party') {
    this.assert('handed', item, to);
    Consequences.hand(this.campaign as unknown as TickHost, []);
  }
  // The company's coin made so, in its first member's purse: the measure is read from the purses, so setting it had
  // done nothing (the Book of Faces' BOF-38).
  coin(amount: number) {
    const { definition, creatures } = (this.campaign as unknown as TickHost).tickState;
    const lease = creatures.acquire(definition.actors.find(a => a.id === this.campaign.playerActor)?.members ?? []);
    try {
      lease.creatures.forEach((m, i) => { m.state.gold = i === 0 ? amount : 0; });
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    this.campaign.refreshProjection();
  }
  // Where someone is, named as holds and measure name things (the module's own id, or region__ or an installation's
  // prefix left off): only the full id had found anyone (register M19-185).
  at(who: string): string | undefined {
    return this.campaign.world.one('at', who) ?? this.campaign.world.one('at', this.named('at', [who, who]).args[0]!);
  }
  // What the company sees where it stands now: every Observe told of the place, the room's own words among them, which
  // a step's page tells only on arrival (authors had written their own seen(): register M19-187).
  seen(): string { return PlayerView.observe(this.campaign).observations.map(o => o.text).join(' '); }
  // For a test: every check from now on comes out so (a natural twenty, or a one), until roll() lets the die fall again
  // (Quittance's friction 7, QTC-07: a test of a failed check was a search over seeds, pinned to the steps before it).
  roll(outcome?: 'pass' | 'fail') { this.campaign.forced = outcome; }
  // A day and time of a module installed into the world as the company went, counted as it counts them: its day 1 is
  // the first morning after it was reached, a later day of the world's (the Grand Tour's friction 20, GTR-20). It is
  // named by its installation (psennet) or, a province, by its country (sennet).
  private moduleDay(name: string, [day, hours, minutes]: string[]): (string | undefined)[] {
    const m = this.campaign.installations.find(i => [name, RegionIds.install(name)].includes(i.id));
    if (!m) { throw new Error(`=${name} day ${day}: nothing installed is called ${name}`); }
    return [String(Number(day) + Math.ceil(m.installedAt / Journey.day)), hours, minutes];
  }
  private static readonly day = 144;
  // Waits on to a watch, or until the book closes (an ending reached on the way: waiting past it threw, Hessel friction
  // 15).
  // The watch a time on the clock comes at, counted from eight on the first morning: the next such time, or that day's.
  // Nine at night on Shrove Monday is 222, and an author wrote 216, which is eight o'clock (A Winter in Carth's 20).
  static watchAt(now: number, [day, hours, minutes]: (string | undefined)[]): number {
    const time = Number(hours) * 60 + Number(minutes);
    if (day) { return this.watchOf(Number(day), time); }
    const today = Math.floor((now * 10 + 8 * 60) / 1440) + 1;
    return this.watchOf(today, time) > now ? this.watchOf(today, time) : this.watchOf(today + 1, time);
  }
  private static watchOf(day: number, minutes: number): number { return ((day - 1) * 1440 + minutes - 8 * 60) / 10; }
  private async until(watch: number, long: boolean): Promise<string> {
    let told = '', hour: Offered | undefined; const untold = this.hoursUntold ?? Journey.untoldHours;
    while (this.campaign.running && this.watch() < watch) {
      const here = this.at(this.campaign.playerActor ?? 'party');
      const between = hour && untold && watch - this.watch() >= 12 ? await this.untold(hour) : undefined;
      if (between !== undefined) {
        told += between;
        if (this.at(this.campaign.playerActor ?? 'party') !== here) { hour = undefined; }
        continue;
      }
      const pick = long ? this.find('^Wait until dark') ?? this.find('^Wait until first light')
        : this.find(watch - this.watch() >= 6 ? '^Wait an hour' : '^Wait a while');
      // Engaged, the one wait is standing one's ground (the short wait, in Engaged's words), and the threat comes on
      // (OR-163).
      const c = pick ?? this.find('^Wait an hour') ?? this.choices().find(x => x.command === 'wait');
      if (!c) { throw Journey.unoffered(`Nothing to wait by at watch ${this.watch()}`); }
      hour = /^Wait an hour/.test(c.label) ? c : undefined;
      told += await this.offer({ command: c.command, label: c.label, act: c.act });
    }
    return told;
  }
  // A wait told only as it ends (==), or with every hour's page built (=!, for a spec that reads one from within it):
  // the flag held while it is waited. Every long wait's hours between are untold unless paged (untoldHours: a two
  // days' wait had built its page 55 times, three fifths of its time).
  static untoldHours = true; private hoursUntold: boolean | undefined;
  private async waitedAs(how: 'quiet' | 'paged', step: string): Promise<string> {
    this.hoursUntold = how === 'quiet'; try { return await this.step(step); } finally { this.hoursUntold = undefined; }
  }
  // An hour between, waited by the choice the page last offered for it while the company stands where it was: what it
  // told kept, its page not built. The rules still take or refuse the command (PlayerView.resolve); an hour that
  // moves the company, or a wait they refuse, has the next hour told and the page asked again. An hour in which
  // a chapter opens, or the book closes, is paged all the same: a chapter's title heads its page, its words first,
  // and an ending is told as the page tells it (a wait had lost the day's opening, and closed the Warmwall on the
  // hour's raw words). What the company perceived before each hour is kept for it (an observe, a fifth of a page's
  // cost).
  private async untold(hour: Offered): Promise<string | undefined> {
    let event: CampaignEvent; const before = PlayerView.observe(this.campaign);
    try { event = await this.session.leg(hour.command); } catch (error) {
      if (error instanceof Error && error.message.startsWith('Unavailable command')) { return undefined; }
      throw error;
    }
    const paged = !this.campaign.running || Chapters.opened(this.campaign.module, event.perceptions);
    if (paged) { return this.paged(before, event, hour); }
    const told = ' ' + [...(event.perceptions ?? []).map(p => p.text), event.response ?? ''].join(' ');
    this.taken.push({ label: hour.label, command: hour.command, told, page: told.trim(), event, untold: true });
    this.contests(event);
    return told;
  }
  // Waits a while at a time until a condition holds, or the book closes.
  private async untilHolds(condition: string): Promise<string> {
    const holds = this.condition(condition);
    let told = '';
    for (let waits = 0; this.campaign.running && !this.campaign.world.test(holds); waits++) {
      if (waits >= Journey.week) { throw Journey.unoffered(`Not ${condition} by watch ${this.watch()}`); }
      told += await this.until(this.watch() + 1, false);
    }
    return told;
  }
  private static readonly week = 7 * 144;
  // A condition as the module writes it, its names as the world has them: the world's own (at, watch, party), or an
  // installed module's (complete(reckoner) is lowwater__complete(lowwater__reckoner)).
  private condition(text: string): Predicate {
    const module = this.campaign.world.module, prefixes = this.campaign.installed.map(id => `${id}__`);
    const functions = new Set([...module.relations, ...module.measures, ...module.queries].map(f => f.name));
    const ids = new Set(module.entities.map(e => e.id));
    // A relation or query of no arguments may be waited for by its bare name (=until fogged is fogged()): A Voice
    // for Hexworth's author wrote it so and was told only that it did not parse.
    const bare = /^\s*(\w+)\s*$/.exec(text)?.[1], written = bare && Journey.called(bare, functions, prefixes) ? `${bare}()` : text;
    return ModuleWriter.conditionCalls(ModuleParser.predicate(written), c => {
      const name = Journey.called(c.name, functions, prefixes);
      if (!name) { throw new Error(`=until ${text}: nothing is called ${c.name}`); }
      return { ...c, name, args: c.args.map(a => Journey.called(a, ids, prefixes) ?? a) };
    });
  }
  private static called(name: string, known: Set<string>, prefixes: string[]): string | undefined {
    return known.has(name) ? name : prefixes.map(p => p + name).find(q => known.has(q));
  }
  private async go(place: string): Promise<string> {
    // By its id, or its id in the region or in an installed module (>furnace_row: Quittance's A16).
    const world = this.campaign.world, prefixes = ['region__', ...this.campaign.installed.map(m => `${m}__`)];
    const id = Journey.called(place, new Set(world.module.entities.map(e => e.id)), prefixes) ?? `region__${place}`;
    // Someone, or something, is gone to where they are.
    const target = world.module.entities.find(e => e.id === id)?.type === 'place' ? id : world.one('at', id) ?? id;
    const company = this.campaign.playerActor ?? 'party';
    let told = '';
    for (const [passage, to] of Journey.way(world, this.at(company)!, target, company)) {
      const command = `go(${passage},${to})`;
      if (!this.choices().some(c => c.command === command)) {
        throw Journey.unoffered(`No way on by ${passage} to ${to} at watch ${this.watch()}`);
      }
      told += await this.perform(command, `>${to}`);
    }
    return told;
  }
  // The ways to take, passage by passage, from one place to another, by the fewest the company can take now: not one
  // it does not know of, nor one that needs what it has not, nor one barred, unopened or kept against it (Liberty of
  // the Ice's 18 and 27: the router each adventure copied walked a thief down a climb, and through a barred door).
  // A way that crosses nothing in spate first, where there is one: a ford in flood after rain had stopped a walk the
  // rules would not let through (the adventure branch's silent-lord-turns, its integration notes' AI-02).
  static way(world: World, start: string, target: string, company = 'party'): [string, string][] {
    try { return Journey.route(world, [start, target], company, true); } catch {
      return Journey.route(world, [start, target], company, false);
    }
  }
  private static route(world: World, [start, target]: [string, string], company: string,
    dry: boolean): [string, string][] {
    const links = world.related('connects'), came = new Map<string, [string, string]>([[start, ['', '']]]);
    for (const queue = [start]; queue.length && !came.has(target);) {
      const here = queue.shift()!;
      for (const l of links.filter(r => r.args[1] === here && !came.has(r.args[2]!)
        && Journey.usable(world, r.args[0]!, company, r.args[2]!) && !(dry && Journey.wet(world, r.args[0]!)))) {
        came.set(l.args[2]!, [here, l.args[0]!]); queue.push(l.args[2]!);
      }
    }
    if (!came.has(target)) { throw Journey.unoffered(`No way from ${start} to ${target}`); }
    const steps: [string, string][] = [];
    for (let at = target; at !== start; at = came.get(at)![0]) { steps.unshift([came.get(at)![1], at]); }
    return steps;
  }
  private static wet(world: World, way: string): boolean {
    return world.declares('hazardous') && world.test(ModuleWriter.call('hazardous', way));
  }
  private static usable(world: World, way: string, company: string, to: string): boolean {
    const call = ModuleWriter.call, into = !world.declares('equippedInto') || world.test(call('equippedInto', company, way, to));
    return into && world.test(call('equippedFor', company, way)) && world.test(call('visibleTo', way, company))
      && !world.test(call('barredFor', way, company)) && !world.test(call('unopened', way))
      && !world.test(call('watchedAgainst', way, company));
  }
  // A choice waited for until it is offered and comes off: a way until the company is through it, anything else
  // once it has been done (a purchase written with it was bought again and again: Hessel friction 16).
  // A journey set out on from the map (map:Seolforfyrd), to a place by its name, as its "Set out for …" does: only to a
  // place the company knows a way to (see Travel). Without it a driver could go no further than the first town except
  // by a place's id (the reference hour's defects past the town were reproduced only in the browser: Mission 20).
  private async setOut(name: string): Promise<string> {
    const pattern = new RegExp(`^${name}$`, 'i');
    const place = this.campaign.module.entities.find(e => e.type === 'place' && pattern.test(e.name)
      && !!Itineraries.plan(this.campaign, e.id)?.legs.length);
    if (!place) { throw Journey.unoffered(`No known way to /${name}/ at watch ${this.watch()}`); }
    return this.perform(`travel:${place.id}`, `Set out for ${place.name}`);
  }
  private async through(pattern: string): Promise<string> {
    for (let tries = 0; tries < 12 && this.campaign.running; tries++) {
      const here = this.at(this.campaign.playerActor ?? 'party'), c = this.offers(pattern) ? this.chosen(pattern) : undefined;
      if (c) {
        const told = await this.offer({ command: c.command, label: c.label, act: c.act });
        const way = /^(go|travel)\b/.test(c.command);
        if (!way || this.at(this.campaign.playerActor ?? 'party') !== here) { return told; }
      }
      await this.step('^Wait a while');
    }
    throw Journey.unoffered(`Never got through /${pattern}/`);
  }
}
