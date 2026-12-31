import { PlayTool } from '../../src/cli/play-tool';
import { PlayCensus } from '../../src/presentation/play-census';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import { CommandRefused } from '../../src/campaign/command-refused';
import type { Journey } from '../../src/session/journey';
import type { PlaySession } from '../../src/session/play-session';
import { EngagedRows } from './engaged-rows';
import { Glanced } from './glanced';
import { Played } from './played';

// The hard scan: no reachable act throws (the owner, 30 November: "a hard CI scan, in some phase, that no world
// contains an action that would throw";
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)). In a kept world installed
// whole, the company is stood in every place, holding one of every thing the world's acts need (`needing a or b`: needs
// and needsInto) and a warrior's own means (brawn); at each place the acts on offer are presented as the page presents
// them (the rows, the screen); each distinct act (by its schema) is then performed once, from the first place it is
// offered, and undone, and the screen after it presented too. Found: any collision (two offers of one public id,
// ActionPresentation.apart), any offer pruned (PlayCensus.row), any throw in presenting or performing. What it cannot
// make (another calling's means, a story advanced, a sequence of acts) is the RCA's. And an act that engages the
// company in an occasion (a hand of cards, a riddle put: OR-6160) is read as the question stands after it: a row that
// does nothing when taken, or a move of the occasion not among the four, is idle.
export interface ScanFound { kind: 'collided' | 'pruned' | 'thrown' | 'idle'; at: string; act?: string; said: string }
// gone: the kinds of act never performed, whose every offer was gone once the company had stood everywhere (outlived),
// before the wait that settles the world as after it.
export interface Scanned { found: ScanFound[]; places: number; offered: number; performed: number; means: string[];
  gone: string[];
  // Every kind of act offered (its schema), and how many of them were passed by as performed elsewhere already.
  kinds: string[]; passed: number;
  // The slowest acts performed, for the scan's own time (not a finding).
  slowest: { at: string; act: string; ms: number }[] }
type Tally = Pick<Scanned, 'found' | 'slowest'>;
type Kinds = Map<string, { at: string; act: string }[]>;
interface Undoable { closeCommand(): void; undo(): void; begun?: unknown }
export class ActScan {
  // A warrior alone on a kept seed, the world installed whole (every placement, not held back until neared).
  static async life(seed: string): Promise<Journey> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna',
      '--opening', 'none', '--whole']));
    return journey;
  }
  // The things the world's acts need, by kind (an item kind's id): every means of every `needing` the world holds that
  // is a thing to carry, not a capability.
  static means(j: Journey): string[] {
    const world = j.campaign.world, kinds = new Set(world.module.entities.filter(e => e.type === 'itemkind')
      .map(e => e.id));
    const named = ['needs', 'needsInto'].filter(n => world.module.relations.some(r => r.name === n))
      .flatMap(n => world.related(n).map(r => r.args[1]!));
    return [...new Set(named)].filter(k => kinds.has(k)).sort();
  }
  // A light lit and carried, as the owner carried one down the barrow: in the dark nothing is offered that wants sight
  // (benighted), and the scan would not see what a lit company is offered there.
  static async lit(j: Journey, found: ScanFound[] = []) {
    const light = PlayerView.choices(j.campaign).find(r => r.choice.id.startsWith('light_item('));
    try { if (light) { await Played.perform(j.session, light.choice.id); } } catch (error) {
      found.push({ kind: 'thrown', at: j.at('party') ?? '', act: light!.choice.id, said: `performing: ${
        PlayCensus.said(error)}` });
    }
  }
  // The stories that wait for the company to have been somewhere (AwaitedStagings), due once it has stood everywhere:
  // brought in by a wait that is kept, as in play, not with each act after it and undone with it (three stories an act,
  // most of the scan's time). What takes the wait back is given, for the offers it ended (again).
  private static async settled(j: Journey, at: string, found: ScanFound[]): Promise<() => void> {
    j.put('party', at);
    const s = j.session, c = s.campaign as unknown as Undoable, held = this.held(c);
    const steps = (s as unknown as { steps: unknown[] }).steps, kept = steps.length;
    try { await Played.perform(s, 'wait'); } catch (error) {
      found.push({ kind: 'thrown', at, act: 'wait', said: `performing: ${PlayCensus.said(error)}` });
    }
    const begun = held();
    return () => { if (begun) { c.begun = begun; c.undo(); } steps.length = kept; };
  }
  // What a command would undo to, kept as the session closes it (Campaign's begun, the rollback a thrown command
  // takes): read, and the session's own closing given back, by the function returned.
  private static held(c: Undoable): () => unknown {
    const close = c.closeCommand.bind(c);
    let begun: unknown;
    c.closeCommand = () => { begun = c.begun; close(); };
    return () => { delete (c as Partial<Undoable>).closeCommand; return begun; };
  }
  static places(j: Journey): string[] {
    return j.campaign.world.module.entities.filter(e => e.type === 'place').map(e => e.id);
  }
  // The scan of these places (all, by default): presented at each, then each distinct act performed once, but those of
  // a kind done already on another world (done).
  static async scan(j: Journey, places = this.places(j), perform = true, done: ReadonlySet<string> = new Set()):
    Promise<Scanned> {
    PlayCensus.strict = false;
    const found: ScanFound[] = [], kinds: Kinds = new Map(), means = this.means(j);
    for (const kind of means) { j.give(kind); }
    await this.lit(j, found);
    let offered = 0;
    try {
      for (const at of places) {
        j.put('party', at);
        const rows = this.present(j, at, found);
        offered += rows.length;
        for (const row of rows) {
          const key = row.action.schema ?? row.action.id;
          if (this.performable(row.choice.id)) {
            kinds.set(key, [...kinds.get(key) ?? [], { at, act: row.choice.id }]);
          }
        }
      }
      const slowest: Scanned['slowest'] = [], all = [...kinds.keys()];
      const passed = all.filter(k => done.has(k));
      passed.forEach(k => kinds.delete(k));
      const gone = perform ? await this.performed(j, places[0]!, kinds, { found, slowest }) : [];
      slowest.sort((a, b) => b.ms - a.ms).splice(8);
      return { found, places: places.length, offered, performed: perform ? kinds.size - gone.length : 0, means, gone,
        kinds: all, passed: passed.length, slowest };
    } finally { PlayCensus.strict = undefined; }
  }
  // Each kind performed, the world settled; and one the settling itself ended (the master-at-arms asked for a lesson
  // not yet earned, which standing everywhere has earned: DR-510) performed as it was offered, the wait taken back.
  private static async performed(j: Journey, first: string, kinds: Kinds, tally: Tally): Promise<string[]> {
    const unsettle = await this.settled(j, first, tally.found), ended = await this.ended(j, kinds, tally);
    if (!ended.length) { return []; }
    unsettle();
    return this.ended(j, new Map(ended.map(k => [k, kinds.get(k)!])), tally);
  }
  // Each kind performed at the first place it is still offered; those with none are given.
  private static async ended(j: Journey, kinds: Kinds, { found, slowest }: Tally): Promise<string[]> {
    const gone: string[] = [];
    for (const [kind, offers] of kinds) {
      let done = false;
      for (const { at, act } of offers) {
        j.put('party', at);
        const began = performance.now();
        done = await this.tried(j, at, act, found);
        slowest.push({ at, act, ms: Math.round(performance.now() - began) });
        if (done) { break; }
      }
      if (!done) { gone.push(kind); }
    }
    return gone;
  }
  // What the page would present here: the rows and the screen built of them; the census's counts read around it.
  static present(j: Journey, at: string, found: ScanFound[], act?: string): ReturnType<typeof PlayerView.choices> {
    const before = PlayCensus.counts, last = PlayCensus.last.length;
    let rows: ReturnType<typeof PlayerView.choices> = [];
    try {
      rows = PlayerView.choices(j.campaign);
      if (this.screens || act) { ScreenModel.build(j.campaign); }
    } catch (error) {
      found.push({ kind: 'thrown', at, ...act ? { act } : {}, said: `presenting: ${PlayCensus.said(error)}` });
    }
    const now = PlayCensus.counts;
    if (now.collided > before.collided) {
      const ids = rows.map(r => r.choice.id).filter(id => /#\d+$|\(.*\)$/.test(id));
      found.push({ kind: 'collided', at, ...act ? { act } : {}, said: `${now.collided - before.collided} offers met `
        + `another's id: ${ids.slice(0, 6).join(' ')}` });
    }
    if (now.twinned > before.twinned) {
      found.push({ kind: 'collided', at, ...act ? { act } : {}, said: `${now.twinned - before.twinned} offers the same `
        + 'act grounded twice' });
    }
    if (now.pruned > before.pruned) {
      found.push({ kind: 'pruned', at, ...act ? { act } : {}, said: PlayCensus.last.slice(last)
        .map(c => `${c.command ?? ''}: ${c.error}`).join('; ') });
    }
    return rows;
  }
  // Whether the screen is built at every place as well as the rows (else after each act alone).
  static screens = true;
  // A journey, an aim followed or a turn of the talk is no act of the world's to perform here.
  static performable(id: string): boolean { return !/^(travel:|follow:|focus:|view:|map:)/.test(id); }
  // The act performed and undone: what the command would undo to is kept as the session closes it (Campaign's
  // begun, the rollback a thrown command takes), and taken back after the screen it leaves is presented. Whether it was
  // performed, or threw: false where its offer had been outlived, and another of its kind is tried in its place.
  static async tried(j: Journey, at: string, act: string, found: ScanFound[]): Promise<boolean> {
    const s = j.session, c = s.campaign as unknown as Undoable, held = this.held(c);
    const steps = (s as unknown as { steps: unknown[] }).steps, kept = steps.length;
    try {
      await Played.perform(s, act, undefined);
      held();
      this.present(j, at, found, act);
      this.engaged(j, at, act, found);
      return true;
    } catch (error) {
      if (this.outlived(j, act, error, found)) { return false; }
      found.push({ kind: 'thrown', at, act, said: `performing: ${PlayCensus.said(error)}` });
      return true;
    } finally {
      const begun = held();
      if (begun) { c.begun = begun; c.undo(); }
      steps.length = kept;
    }
  }
  // An act refused that is no longer on offer where it was read: the scan reads every offer before it lets the world
  // settle with the company having stood everywhere, and an offer may honestly end by then (news of an adventure, not
  // asked after once the company has been to it: OR-10720). One still offered and refused is a throw like any other.
  private static outlived(j: Journey, act: string, error: unknown, found: ScanFound[]): boolean {
    return error instanceof CommandRefused
      && !this.present(j, j.at('party') ?? '', found).some(r => r.choice.id === act);
  }
  // The question as it stands once an act has engaged the company in an occasion, not a threat (EngagedRows).
  static engaged(j: Journey, at: string, act: string, found: ScanFound[]) {
    const screen = ScreenModel.build(j.campaign);
    if (!screen.engaged || screen.warned) { return; }
    for (const said of EngagedRows.idle(Glanced.of(j.session).frame())) { found.push({ kind: 'idle', at, act, said }); }
  }
  // Each found once, by kind, act and what was said (the same throw at many places is one, its first place kept).
  static distinct(found: readonly ScanFound[]): ScanFound[] {
    const seen = new Set<string>();
    return found.filter(f => { const k = `${f.kind}|${f.act ?? ''}|${f.said}`; return !seen.has(k) && !!seen.add(k); });
  }
  static said(found: readonly ScanFound[]): string[] {
    return this.distinct(found).map(f => `${f.kind} at ${f.at}${f.act ? ` (${f.act})` : ''}: ${f.said}`);
  }
  static session(j: Journey): PlaySession { return j.session; }
}
