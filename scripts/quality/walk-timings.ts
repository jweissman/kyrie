import { heapStats } from 'bun:jsc';
import { Costs } from '../../src/costs';
import { PlayTool } from '../../src/cli/play-tool';
import { EngineTakeUp } from '../../web/engine/engine-take-up';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { Runner } from '../../src/cli/runner';
import { Travel } from '../../src/session/travel';
import { AsMeant } from '../../test/support/as-meant';
import { Charted } from '../../test/support/charted';
import { GoldenWalk } from '../../test/support/golden-walk';
import { Heard } from '../../test/support/heard';
import { EngineHost } from '../../web/engine/engine-host';
import type { Frame, Message } from '../../src/creation/protocol';
import type { PlaySession, Spent, Timings } from '../../src/session/play-session';
import { RowDepths } from '../row-depths';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Earned } from 'kyr-lang';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import { StartSnapshots } from '../../src/session/start-snapshots';
import { StartSnapshotPlan } from '../start-snapshots';
import { CompiledCode } from './compiled-code';
import { type Asked, ReadingsAsked } from './readings-asked';
import { ReckonedBeside, type Steady } from './reckoned-beside';
import { ShippedParses } from './shipped-parses';
import { StartTogether } from './start-together';
import { Played } from '../../test/support/played';

export interface Reading { value: number | null; note: string }
// The heap as read at a point of the walk, and how many functions stood compiled in it.
interface Held { heap: number; functions: number }
export type Walked = 'start' | 'first' | 'ahead' | 'aheadFirst' | 'turn' | 'still' | 'still95' | 'decision' | 'decision95' | 'leg' | 'leg95'
  | 'page' | 'page95' | 'heap' | 'code' | 'wide' | 'begun' | 'plateau' | 'toFight' | 'compile' | 'bind' | 'country'
  | 'compose' | 'readings' | 'packless' | 'packlessFirst' | 'atOnce' | Steady;
// What one turn of the walk took: whole, its decision (the engine's act and the legal actions after it, Costs' act and
// legal), and the journey's legs within it (each Travel.step whole, as the page takes a leg).
type Stepped = Record<'step', (...a: unknown[]) => Promise<unknown>>;
// spent: the receipts of its commands (each leg's its own), read as the walk ends: where its time went, as each
// command's receipt says (PlaySession.receipts' timings), the frame after it and what is reckoned ahead included.
// fights: the turn's act began a fight (the runner's fight was not on before it and is after).
interface Turn { ms: number; act?: { n: number; ms: number }; legs: number[]; spent: Timings[]; legSpent: Timings[][];
  fights?: true; asked: Asked }

// The experience gate's times, read from one replay of the warrior's golden walk through the runner (scripts/quality):
// the world started and its first frame told, then every turn timed whole and by its parts. One walk serves them all,
// so that the gate's times cost one start (on a runner, about seven seconds of the job's minutes).
//   start:      a new life begun as the page begins one (what is near held through the first frame: PlayTool's
//               --frame; the parses the page ships asked after what the process keeps, ShippedParses) and its first
//               frame told (PlayTool.start, then the runner's first account of it)
//   packless:   the same start with no pack and nothing parsed kept, in a process of its own, and packlessFirst its
//               first act: reported beside the start, never a gate (ShippedParses says why; QualityBands.reported)
//   first:      the start, and the first act answered (what the world held through the first frame taken up between,
//               as the page's host takes it up while the player reads: PendingPlacements.soon)
//   atOnce:     the start and its first act measured together, the act pressed at once (OR-9361; the owner's review of
//               21 December, item 5.7: "a faster frame followed by a slower first act is not a gain"): the first
//               frame, what the world held through it taken up (EngineTakeUp.soon), and the first act answered, as
//               a press waits for it that goes where what was held stands; one that stays on the road in goes before
//               it (PendingPlacements.first, OR-9363) and is answered sooner than this says. `first` leaves the
//               take-up to the reading between, as a player who reads first meets it; atOnce is the first act of one
//               who does not
//   ahead:      the same start taken up from its world made ahead (StartSnapshots, OR-2710: kept as the walk began,
//               then taken up in a new process, as a player's is) and its first frame told; aheadFirst, its first act
//   turn:       the median turn, every turn of the walk
//   still:      a turn that sets out on no journey (no leg taken in it), median and p95: the owner's budget is 30 ms
//   decision:   the engine's act and what the company may do after it, on a turn of one act, median and p95: 15 ms
//   leg:        one leg of a journey, whole (Travel.step: the frame read, the way taken, whether to stop), median and
//               p95: 5 ms (BRIEF.md §4); what was within reach before it set out taken up between frames, and what
//               the next frame reads of it worked out, as the page's host does (between, EngineTakeUp.read)
//   and each of those seven over the fixed reckoning, read between the turns and set beside each (ReckonedBeside,
//               OR-12855): what the gate holds, the milliseconds and their budgets said beside them
//   page:       one leg of a journey as the page's host takes it (EngineHost.leg: the way taken, told by its receipt
//               where it can be, else its frame built), median and p95, over the first journeys of a warrior on kite
//               told of every town (as test/journey-receipt sets out): the runner's leg above is not the page's
//               (OR-1361, whose double observe the runner never paid; OR-1435)
//   heap:       what a turn keeps, in KB (the heap after the last turn less the heap after the first, each collected,
//               and less the code the walk compiled on the way: CompiledCode)
//   code:       that code, in MB: the program's reach, not a turn's keeping; reported, never a gate
//   wide:       a count, not a time: the rows the walk's questions ask whose intent is wider than one of the four on a
//               phone (scripts/row-depths.ts, OR-2223), each title once, read after each turn is timed
//   begun:      the heap after the start and its first act, collected, in MB: what a world holds (OR-2287)
//   plateau:    the heap after the walk's last turn, collected, in MB: one life's plateau, which later lives hold
//               within a few MB of
// (doc/architecture/mission-22/beta/retention-2026-11-28.md (archived: docs-prune-2026-12-28); OR-2287)
//   toFight:    the act that begins the walk's first fight (the badger in the adit), to the fight's first turn offered:
//               the owner's play, 4 December, "it took a perceptually long time for a fight to start" (OR-7460)
//   compile:    within the start, the modules installed (Costs' install: each loaded and compiled, parses kept), the
//               language track's compile budget (its gate 0, 5 December)
//   bind:       within the start, the installations' symbols bound (Costs' bind, ModuleSymbols.bind): binding's budget
//   country:    within the start, the country drawn (Costs' world); compose, the campaign composed around it (Costs'
//               campaign, its installs within it): the start's stages, beside its headline (OR-7711)
//   readings:   a count, not a time: the kept readings a still turn asks of the world, held or worked out, on the mean
//               (scripts/quality/readings-asked.ts; the owner, 14 December: "can we please do less than 600 things a
//               turn", OR-8587), counted within the turn alone, not between turns
// Those that wait for a snapshot of the heap, and are read last (CompiledCode, sized).
type Sized = 'heap' | 'code';
type Timed = Exclude<Walked, Sized>;
export class WalkTimings {
  private static legs: number[] = [];
  private static ended?: { held: Held[]; turns: number };
  static async played(): Promise<Record<Timed, Reading>> {
    // The start with no pack read first, in a process of its own; then the pack the page ships, made as its build
    // makes it (a process a seed, and kept by the tree's content), given to this process's start, as the page's is,
    // its making not counted.
    const packless = ShippedParses.spawned(), restore = ShippedParses.given(ShippedParses.built());
    try { return await this.walked(packless); } finally { restore(); }
  }
  private static async walked(packless: { start: number; first: number }): Promise<Record<Timed, Reading>> {
    const t0 = performance.now(), o = PlayTool.parse(GoldenWalk.args());
    // Its world made ahead as it began, before --earned (which is done after a start), the keeping not counted.
    const mark = Costs.mark(), { journey } = await PlayTool.start({ ...o, earned: false, frame: true });
    const costs = Costs.since(mark);
    const ahead = await this.madeAhead(o, journey.session);
    Earned.grant(journey.session.campaign);
    const r = new Runner(journey.session);
    this.session = journey.session;
    r.said(); this.reading = 0;
    const begun = performance.now() - t0 - ahead.ms, turns: Turn[] = [], held: Held[] = [], depths = new RowDepths();
    // What the world held only through the first frame, taken up between frames as the page's host takes it up while
    // the player reads (EngineTakeUp, PlaySession.soon; OR-7850), counted with the reading, not with a turn.
    const between = performance.now();
    await journey.session.soon();
    EngineTakeUp.read(journey.session);
    // As far as a press at once waits; what is not yet due is taken up after, for the heap's sake, and is no wait.
    const taken = performance.now() - between;
    await this.past(journey.session);
    EngineTakeUp.read(journey.session);
    this.reading += performance.now() - between;
    const step = this.stepping();
    depths.take(journey.session.told?.question);
    this.asked = new ReadingsAsked().begin();
    const beside = ReckonedBeside.begin();
    try {
      for (const line of GoldenWalk.lines()) {
        turns.push(await this.turn(r, line));
        this.idle(r);
        beside.take();
        await this.between(r);
        depths.take(journey.session.told?.question);
        if (turns.length === 1) { held.push(this.heldNow()); }
      }
    } finally { step.restore(); this.asked.end(); }
    held.push(this.heldNow());
    this.ended = { held, turns: turns.length };
    const wide = depths.read();
    return { ...this.started(begun, turns, costs, taken), ...this.takenAhead(ahead.dir), ...this.turned(turns),
      ...this.decided(turns), ...this.legged(turns), ...beside.read(turns), ...this.toFight(turns),
      ...this.compiled(costs), ...this.read(turns), ...this.held(held),
      ...await this.hosted(),
      packless: { value: packless.start,
        note: 'no pack and nothing parsed kept, a process of its own: reported, never a gate' },
      packlessFirst: { value: packless.first, note: `the start ${packless.start} ms, then its first line` },
      wide: { value: wide.intents, note: `of ${wide.rows} rows, ${wide.titles} titles wider than ${wide.width}` } };
  }
  // Between turns, as the page's host between frames while the player reads (DangerAhead): the fights an act here
  // could lead to reckoned ahead (Runner.idle, OR-4540), untimed but counted, so that a turn is the act and its frame.
  static reading = 0;
  private static idle(r: Runner): void {
    const t = performance.now();
    r.idle();
    this.reading += performance.now() - t;
  }
  // What the world holds back within reach taken up between frames, as the page's host takes it up while the player
  // reads (EngineTakeUp, PlaySession.takeUp), counted with the reading: a journey's leg pays only for what it comes
  // near that was not within reach before it set out (OR-7850: the walk had paid every take-up within its legs, the
  // three slowest of them, 175 to 487 ms each on CI, on main as on the branch).
  private static async between(r: Runner): Promise<void> {
    const t = performance.now();
    if (await r.session.takeUp()) { EngineTakeUp.read(r.session); }
    this.reading += performance.now() - t;
  }
  // And what it holds past the first act (PendingPlacement.due: the howe and the arcology to their day, the price on
  // the raiders until it is come to), taken up with it by the session's own step, so that the heap a turn keeps is
  // what a turn keeps: held, one taken up on the way had moved its install from the start's heap to the turns'
  // (OR-9513: 150 KB a turn more, the start 8 MB lower, the walk's last heap the same). The page takes them later;
  // the world is the same either way (test/lazy-placements-s0), and no turn ever paid for their taking up. Taken up
  // late they keep what they keep at the start (OR-9569: the 19.7 MB once read at turn 13 was the world before the
  // take-up, held a turn by what had read it; test/taken-up-lets-go).
  private static async past(session: PlaySession): Promise<void> {
    const due = PendingPlacements.held(session.campaign).filter(p => p.due !== undefined).map(p => p.id);
    if (due.length) { await Played.leg(session, `take-up:${due.join(',')}`); }
  }
  private static session?: PlaySession;
  private static asked = new ReadingsAsked();
  private static legSpent: Timings[][] = [];
  private static async turn(r: Runner, line: string): Promise<Turn> {
    const t = performance.now(), mark = Costs.mark(), from = this.legs.length, receipts = r.session.receipts.length;
    const fighting = this.fighting(r), asking = this.asked.mark();
    await AsMeant.ask(r, line);
    const ms = performance.now() - t, { act, legal } = Costs.since(mark), asked = this.asked.since(asking);
    return { ms, asked, legs: this.legs.slice(from), spent: r.session.receipts.slice(receipts).map(x => x.timings),
      legSpent: this.legSpent.slice(from), ...act ? { act: { n: act.n, ms: act.ms + (legal?.ms ?? 0) } } : {},
      ...!fighting && this.fighting(r) ? { fights: true as const } : {} };
  }
  private static fighting(r: Runner): boolean {
    return (r as unknown as { fight: { fighting: boolean } }).fight.fighting;
  }
  // What the start spent installing and binding the reference world's modules (gate 0, 5 December).
  private static compiled(c: ReturnType<typeof Costs.since>)
    : Pick<Record<Walked, Reading>, 'compile' | 'bind' | 'country' | 'compose'> {
    return { country: { value: Math.round(c.world?.ms ?? 0), note: `the country drawn ${this.over(c.world)}` },
      compose: { value: Math.round(c.campaign?.ms ?? 0), note: `the campaign composed ${this.over(c.campaign)}` },
      compile: { value: Math.round(c.install?.ms ?? 0), note: `installs ${this.over(c.install)}` },
      bind: { value: Number((c.bind?.ms ?? 0).toFixed(1)), note: `bindings ${this.over(c.bind)}` } };
  }
  private static over(c?: { n: number; ms: number }): string {
    return `${c?.n ?? 0} over the start, ${this.tenth(c?.ms ?? 0)} ms`;
  }
  // The turn that began the walk's first fight, whole, and where its time went (its act, by its receipts).
  private static toFight(turns: Turn[]): Pick<Record<Walked, Reading>, 'toFight'> {
    const at = turns.findIndex(t => t.fights), turn = turns[at];
    return { toFight: turn ? { value: Math.round(turn.ms), note: `the walk's turn ${at + 1}; its act ${Math.round(
      turn.act?.ms ?? 0)} ms; by its receipts: ${this.where([turn.spent])}` } : { value: null, note: 'no fight met' } };
  }
  // Where the time of some commands went, part by part, as their receipts say: the mean a turn (or a leg), the
  // largest first ("execute 21.4 · project 9.0 · narrate 3.2"), parts under a tenth of a millisecond left out.
  static where(spent: Timings[][]): string {
    const parts = new Map<Spent, number>();
    for (const t of spent.flat()) {
      for (const [p, ms] of Object.entries(t) as [Spent, number][]) { parts.set(p, (parts.get(p) ?? 0) + ms); }
    }
    const n = Math.max(1, spent.length);
    return [...parts].map(([p, ms]) => [p, ms / n] as const).filter(([, ms]) => ms >= 0.1).sort((a, b) => b[1] - a[1])
      .map(([p, ms]) => `${p} ${this.tenth(ms)}`).join(' · ') || 'nothing';
  }
  // The start's stages beside it (OR-7711): Costs' tally within PlayTool.start, the largest first, each including what
  // is within it (the campaign its installs, an install its binding); scripts/performance/start-stages.ts repeats it.
  static readonly stages = ['world', 'campaign', 'install', 'kits', 'bind', 'screen'] as const;
  private static started(begun: number, turns: Turn[], c: ReturnType<typeof Costs.since>, held: number)
    : Pick<Record<Walked, Reading>, 'start' | 'first' | 'atOnce'> {
    const by = this.stages.filter(s => c[s]).map(s => `${s} ${Math.round(c[s]!.ms)}`).join(' · ');
    const { start, first, atOnce } = StartTogether.read(begun, held, turns[0]!.ms);
    return { start: { value: start, note: `PlayTool.start and the runner's first frame told; by its `
      + `stages: ${by || 'none noted'}` },
      first: { value: first, note: `the start ${start} ms, the first line ${Math.round(turns[0]!.ms)}` },
      atOnce: { value: atOnce, note: `the start ${start} ms, what it held through the first frame taken up `
        + `${Math.round(held)}, the first line ${Math.round(turns[0]!.ms)}` } };
  }
  // The walk's world kept as it began, in a directory of its own, and how long the keeping took.
  private static async madeAhead(o: ReturnType<typeof PlayTool.parse>, session: PlaySession)
    : Promise<{ dir: string; ms: number }> {
    const t = performance.now(), dir = mkdtempSync(join(tmpdir(), 'kyrie-ahead-'));
    await StartSnapshots.keep(PlayTool.ask(o), session, StartSnapshotFiles.open(process.cwd(), dir));
    return { dir, ms: performance.now() - t };
  }
  // The walk's start taken up from its world made ahead, in a new process; the directory let go after.
  private static takenAhead(dir: string): Pick<Record<Walked, Reading>, 'ahead' | 'aheadFirst'> {
    try {
      const t = StartSnapshotPlan.spawned('golden', ['--dir', dir, '--first']), at = t.take + t.frame;
      return { ahead: { value: at, note: `taken up ${t.take} ms, the first frame ${t.frame}` },
        aheadFirst: { value: at + t.first!, note: `the start ${at} ms, the first line ${t.first} (taken up between `
          + `frames before it ${t.between ?? 0})` } };
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  private static turned(turns: Turn[]): Pick<Record<Walked, Reading>, 'turn' | 'still' | 'still95'> {
    const all = this.sorted(turns.map(t => t.ms));
    const still = this.sorted(turns.filter(t => !t.legs.length).map(t => t.ms));
    return { turn: { value: Math.round(this.at(all, 0.5)),
      note: `p90 ${Math.round(this.at(all, 0.9))} ms over ${all.length} turns; a turn's mean by its receipts: `
        + this.where(turns.map(t => t.spent)) },
      still: { value: Math.round(this.at(still, 0.5)), note: `over ${still.length} turns setting out on no journey; `
        + `by its receipts: ${this.where(turns.filter(t => !t.legs.length).map(t => t.spent))}` },
      still95: { value: Math.round(this.at(still, 0.95)), note: `the slowest ${Math.round(still.at(-1)!)} ms; ${Math.round(this.reading)} ms reckoned ahead between turns` } };
  }
  // The kept readings a still turn asks, on the mean: held, and worked out afresh (a check missed, or none kept).
  private static read(turns: Turn[]): Pick<Record<Walked, Reading>, 'readings'> {
    const still = turns.filter(t => !t.legs.length), n = Math.max(1, still.length);
    const held = this.summed(still, 'held'), worked = this.summed(still, 'workedOut');
    const missed = this.summed(still, 'missed');
    return { readings: { value: Math.round((held + worked) / n), note: `over ${still.length} still turns, ${held + worked}`
      + ` asked: ${held} held, ${worked} worked out (${missed} checks missed); a still turn's most `
      + `${Math.max(0, ...still.map(t => ReadingsAsked.asked(t.asked)))}` } };
  }
  private static summed(turns: Turn[], k: keyof Asked): number { return turns.reduce((a, t) => a + t.asked[k], 0); }
  private static decided(turns: Turn[]): Pick<Record<Walked, Reading>, 'decision' | 'decision95'> {
    const acts = this.sorted(turns.filter(t => t.act?.n === 1 && !t.legs.length).map(t => t.act!.ms));
    const spent = turns.filter(t => t.act?.n === 1 && !t.legs.length).map(t => t.spent);
    return { decision: { value: Math.round(this.at(acts, 0.5)), note: `over ${acts.length} acts; `
      + `by its receipts (the act its execute): ${this.where(spent)}` },
      decision95: { value: Math.round(this.at(acts, 0.95)), note: `p90 ${Math.round(this.at(acts, 0.9))} ms` } };
  }
  private static legged(turns: Turn[]): Pick<Record<Walked, Reading>, 'leg' | 'leg95'> {
    const journeys = turns.filter(t => t.legs.length), legs = this.sorted(journeys.flatMap(t => t.legs));
    const spent = journeys.flatMap(t => t.legSpent);
    return { leg: { value: this.tenth(this.at(legs, 0.5)), note: `over ${legs.length} legs of ${journeys.length} `
      + `journeys; a leg's mean by its receipts: ${this.where(spent)}` },
      leg95: { value: this.tenth(this.at(legs, 0.95)), note: `the slowest ${this.tenth(legs.at(-1) ?? 0)} ms; the four `
        + `slowest, each with what its expansion took: ${this.slowest(journeys)}` } };
  }
  // The slowest legs, each with its receipts' expansion (what is taken up as the company nears it is a leg's own).
  private static slowest(journeys: Turn[]): string {
    const each = journeys.flatMap(t => t.legs.map((ms, i) => ({ ms,
      expand: (t.legSpent[i] ?? []).reduce((a, x) => a + (x.expand ?? 0), 0) })));
    return each.sort((a, b) => b.ms - a.ms).slice(0, 4)
      .map(l => `${this.tenth(l.ms)} (${this.tenth(l.expand)})`).join(', ');
  }
  // The page's legs: a new life on kite told of every town, set out on its first journeys from where the map offers,
  // each EngineHost leg timed whole (a fight on the way pressed through by the company's tactics, as the page can). On
  // the earned stage, where the frame has a map to set out by, and to the country's own places by id, as
  // test/journey-receipt sets out: without it the walk had set out for nothing and read 0 over 0 legs, and passed
  // (OR-8108). No leg walked is no reading.
  static readonly journeys = 6;
  private static async hosted(): Promise<Pick<Record<Walked, Reading>, 'page' | 'page95'>> {
    const legs: number[] = [], host = new EngineHost(this.pressing.bind(this));
    this.host = host;
    await host.handle({ kind: 'begin', campaign: 'world', seed: 'kite', origin: 'wanderer',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    let frame = await host.handle({ kind: 'earn' }) as Frame;
    Heard.towns((host as unknown as { session: PlaySession }).session.campaign);
    const h = host as unknown as Record<'leg', (...a: unknown[]) => Promise<unknown>>, leg = h.leg.bind(host);
    h.leg = this.into.bind(this, legs, leg);
    for (let n = 0; n < this.journeys && frame.screen.running; n++) {
      const offered = this.sortedPlaces(await Charted.frame(host, frame));
      const to = frame.bound?.id ?? offered[(n * 11) % Math.max(1, offered.length)]?.id;
      if (!to) { break; }
      frame = await host.handle({ kind: 'travel', destination: to }) as Frame;
    }
    const sorted = this.sorted(legs);
    if (!legs.length) { return { page: { value: null, note: 'no leg walked' }, page95: { value: null, note: 'no leg walked' } }; }
    return { page: { value: this.tenth(this.at(sorted, 0.5)), note: `over ${legs.length} of the page's legs` },
      page95: { value: this.tenth(this.at(sorted, 0.95)), note: `the slowest ${this.tenth(sorted.at(-1) ?? 0)} ms` } };
  }
  private static sortedPlaces(frame: Frame): { id: string }[] {
    const { roads = [], destinations = [], mapped = [] } = frame.screen;
    return [...roads, ...destinations, ...mapped].filter(p => !p.id.startsWith('region__gate_')).sort((x, y) => x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
  }
  private static host?: EngineHost;
  private static pressing(m: Message): void {
    if (m.kind === 'frame' && m.frame.combat) { setTimeout(this.through.bind(this), 0); }
  }
  private static through(): void { void this.host?.handle({ kind: 'fight', through: true }); }
  // What a turn of the walk last played keeps of the world: the heap's growth less the code compiled on the way. Asked
  // once nothing is left to time (CompiledCode).
  static sized(): Record<Sized, Reading> {
    const { held: [from, to], turns } = this.ended!;
    const compiled = (to!.functions - from!.functions) * CompiledCode.mean(), over = Math.max(1, turns - 1);
    return { heap: { value: Math.round((to!.heap - from!.heap - compiled) / 1024 / over),
      note: `${Math.round(from!.heap / 1048576)} → ${Math.round(to!.heap / 1048576)} MB over ${turns - 1} turns, `
        + `${this.mb(compiled)} of it code, rss ${Math.round(process.memoryUsage().rss / 1048576)} MB` },
    code: { value: this.mb(compiled), note: `${to!.functions - from!.functions} functions compiled as first reached` } };
  }
  private static held([from, to]: Held[]): Pick<Record<Walked, Reading>, 'begun' | 'plateau'> {
    return { begun: { value: this.mb(from!.heap), note: 'the heap after the start and its first act, collected' },
      plateau: { value: this.mb(to!.heap),
        note: 'the heap after the walk\'s last turn, collected: one life\'s plateau' } };
  }
  private static heldNow(): Held { const heap = this.heap(); return { heap, functions: CompiledCode.count() }; }
  private static mb(bytes: number): number { return Math.round(bytes / 104857.6) / 10; }
  // The heap after a full collection, in bytes.
  static heap(): number { Bun.gc(true); return heapStats().heapSize; }
  // Each leg of a journey timed whole, for the walk alone: Travel's own step, put back after it.
  private static stepping(): { restore: () => void } {
    const t = Travel as unknown as Stepped, step = t.step;
    this.legs = []; this.legSpent = [];
    t.step = this.step.bind(this, step.bind(Travel));
    return { restore: this.restore.bind(this, t, step) };
  }
  private static restore(t: Stepped, step: Stepped['step']): void { t.step = step; }
  private static async step(step: (...a: unknown[]) => Promise<unknown>, ...a: unknown[]): Promise<unknown> {
    const receipts = this.session?.receipts ?? [], from = receipts.length;
    try { return await this.into(this.legs, step, ...a); } finally {
      this.legSpent.push(receipts.slice(from).map(x => x.timings));
    }
  }
  private static async into(legs: number[], step: (...a: unknown[]) => Promise<unknown>, ...a: unknown[]):
    Promise<unknown> {
    const t = performance.now();
    try { return await step(...a); } finally { legs.push(performance.now() - t); }
  }
  static sorted(xs: number[]): number[] { return [...xs].sort((a, b) => a - b); }
  // A quantile of sorted readings (the nearest below it); none read is none.
  static at(sorted: number[], q: number): number {
    return sorted.length ? sorted[Math.floor(q * (sorted.length - 1))]! : 0;
  }
  private static tenth(ms: number): number { return Math.round(ms * 10) / 10; }
}
