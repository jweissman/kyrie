#!/usr/bin/env bun
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Travel } from '../../src/session/travel';
import { KeptReading, WorldReads, type Kept, type Picks, type World } from 'kyr-lang';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';

// What of a still turn's presentation is worked out again though nothing it read of the world has changed (perf2, 29
// November): each part of the turn's presentation (the screen's every part, what the company perceives, the leaf's,
// the menu, the act's feedback) asked over the golden walk's turns that set out on no journey, each call within a
// reading of its own (WorldReads.of), and held at the next turn's same call to what it read then (KeptReading.holds)
// and to what it gave (its output, as JSON). Reads held: the share a part kept by its world reads alone would skip,
// were its other inputs (the clock, the log, the creatures, the frame's rows) part of its key; output the same: the
// most any cache at this grain could skip; both: what one keyed by its world reads would skip, its value unchanged.
// Only the outermost part asked is counted (a part within another is the other's). A profile, not a gate: the
// times are the wrapped parts' own, inflated by the readings, and the shares are what to read.
//   bun scripts/performance/stale-parts.ts      PARTS=<file>:<Class>:<static method>[,…] asks more
type Fn = (...a: unknown[]) => unknown;
interface Last { kept?: Kept<null>; out: string }
interface Tally { n: number; ms: number; held: number; same: number; both: number }
export class StaleParts {
  static readonly screen = ['party', 'target', 'scene', 'items', 'companions', 'marks', 'camp', 'when', 'passageOf',
    'along', 'formations', 'expedition', 'knowledge'].map(m => `../../src/ui/screen-model:ScreenModel:${m}`);
  static readonly parts = [...StaleParts.screen, '../../src/presentation/fight-help:FightHelp:reckoning',
    '../../src/presentation/fight-help:FightHelp:on', '../../src/presentation/character-sheet:CharacterSheets:recruit',
    '../../src/ui/portraits:Portraits:joined', '../../src/presentation/engaged:Engaged:screen',
    '../../src/presentation/engaged:Engaged:tabled', '../../src/presentation/headings:Headings:of',
    '../../src/presentation/undertakings:Undertakings:shown', '../../src/presentation/deeds:Deeds:seen',
    '../../src/presentation/trade-model:TradeModel:at', '../../src/presentation/services:Services:of', '../../src/presentation/stakes:Stakes:of',
    '../../src/narrative/owed:Owed:of', '../../src/narrative/owed:Owed:shown', '../../src/presentation/company-recall:CompanyRecall:of',
    '../../src/ui/screen-prices:ScreenPrices:items', '../../src/ui/screen-prices:ScreenPrices:fees',
    '../../src/presentation/quarters:Quarters:shown', '../../src/ui/exposure:Exposure:of', '../../src/presentation/carriers:Carriers:worn',
    '../../src/ui/withheld:Withheld:rows', '../../src/ui/choice-grouping:ChoiceGrouping:group',
    '../../src/presentation/chart-model:ChartModel:kept', '../../src/presentation/talk-weight:TalkWeight:shown',
    '../../src/ui/town-plan:TownPlan:of', '../../src/presentation/itinerary:Itineraries:shown', '../../packages/kyr-lang/src/earned:Earned:of',
    '../../src/presentation/patience:Patience:of', '../../packages/kyr-lang/src/observation-text:ObservationText:presented',
    '../../src/presentation/player-view:PlayerView:perceive', '../../src/presentation/player-view:PlayerView:chronicle',
    '../../src/presentation/glance:Glance:of', '../../src/presentation/compass:Compass:of',
    '../../src/presentation/likenesses:Likenesses:with', '../../src/presentation/succession:Succession:next',
    '../../src/presentation/grounds:Grounds:apply', '../../src/presentation/instruments:Instruments:of',
    '../../src/presentation/narrator:Narrator:came', '../../src/presentation/narrator:Narrator:exchange',
    '../../src/frame/menu-tree:MenuTree:framed', '../../src/presentation/action-feedback:ActionFeedbackView:read'];
  private readonly last = new Map<string, Last>();
  private readonly calls = new Map<string, number>();
  tally = new Map<string, Tally>();
  private depth = 0;
  private asking = false;
  private session?: { campaign: { world: World } };
  private legs = 0;
  async wrap(spec: string): Promise<void> {
    const [file, cls, name] = spec.split(':') as [string, string, string];
    const owner = (await import(file) as Record<string, Record<string, Fn>>)[cls]!, f = owner[name]!;
    // Each a static method, asked of its class.
    owner[name] = this.part.bind(this, `${cls}.${name}`, f, owner) as Fn;
  }
  private part(label: string, f: Fn, that: unknown, ...a: unknown[]): unknown {
    if (!this.asking || this.depth > 0 || !this.session) { return f.apply(that, a); }
    const k = this.calls.get(label) ?? 0, key = `${label}#${k}`, w = this.session.campaign.world;
    const was = this.last.get(key);
    this.calls.set(label, k + 1);
    const held = !!was?.kept && KeptReading.holds(w, was.kept), t = performance.now();
    this.depth++;
    let read: { value: unknown; reads?: string[]; picks?: Picks };
    try { read = WorldReads.of(() => f.apply(that, a)); } finally { this.depth--; }
    const ms = performance.now() - t, out = StaleParts.json(read.value), same = was?.out === out;
    this.last.set(key, { out, ...read.reads ? { kept: this.kept(w, read.reads, read.picks) } : {} });
    const c = this.tally.get(label) ?? { n: 0, ms: 0, held: 0, same: 0, both: 0 };
    c.n++; c.ms += ms; c.held += held ? ms : 0; c.same += same ? ms : 0; c.both += held && same ? ms : 0;
    this.tally.set(label, c);
    return read.value;
  }
  private kept(w: World, reads: string[], picks?: Picks): Kept<null> {
    const held = (KeptReading as unknown as { held(w: World, p: Picks): Kept<null>['was'] }).held.bind(KeptReading);
    return { value: null, reads, stamped: w.stamped(reads), ...picks ? { picks, was: held(w, picks) } : {} };
  }
  private static json(v: unknown): string {
    try { return JSON.stringify(v, StaleParts.plain); } catch { return `${Math.random()}`; }
  }
  private static plain(this: void, _k: string, x: unknown): unknown {
    return x instanceof Map || x instanceof Set ? [...x] : typeof x === 'function' ? 'fn' : x;
  }
  // The walk, its still turns told apart (a leg taken is a journey's, and what it asked is not counted).
  async walk(): Promise<number> {
    const t = Travel as unknown as Record<'step', Fn>, step = t.step;
    let still = 0;
    t.step = this.stepped.bind(this, step);
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    this.session = journey.session;
    const r = new Runner(journey.session);
    r.said();
    for (const line of GoldenWalk.lines()) {
      const before = new Map([...this.tally].map(([k, v]) => [k, { ...v }])), was = this.legs;
      this.calls.clear(); this.asking = true;
      await AsMeant.ask(r, line);
      this.asking = false;
      if (this.legs === was) { still++; } else { this.tally = before; }
    }
    t.step = step;
    return still;
  }
  private stepped(step: Fn, ...a: unknown[]): unknown { this.legs++; return step.apply(Travel, a); }
  private static total(rows: [string, Tally][], k: keyof Tally): number {
    return rows.reduce((s, [, t]) => s + t[k], 0);
  }
  private static pc(x: number, of: number): string { return `${(100 * x / Math.max(of, 1e-9)).toFixed(0)}%`.padStart(5); }
  said(still: number): string[] {
    const rows = [...this.tally].sort((a, b) => b[1].ms - a[1].ms), pc = StaleParts.pc.bind(StaleParts);
    const total = StaleParts.total.bind(StaleParts, rows), all = total('ms');
    return [`${still} still turns of the golden walk; parts asked outermost, ms a turn (wrapped)`,
      `${'part'.padEnd(34)} ${'ms'.padStart(7)} ${'asked'.padStart(5)}  held  same  both`,
      ...rows.map(([k, t]) => `${k.padEnd(34)} ${(t.ms / still).toFixed(2).padStart(7)} ${String(t.n).padStart(5)} `
        + `${pc(t.held, t.ms)} ${pc(t.same, t.ms)} ${pc(t.both, t.ms)}`),
      `all ${(all / still).toFixed(1)} ms a turn: reads held ${pc(total('held'), all).trim()}, output the same `
        + `${pc(total('same'), all).trim()}, both ${pc(total('both'), all).trim()}`];
  }
  static async main(): Promise<number> {
    const s = new StaleParts();
    for (const spec of [...StaleParts.parts, ...(process.env.PARTS ?? '').split(',').filter(Boolean)]) {
      await s.wrap(spec);
    }
    console.log(s.said(await s.walk()).join('\n'));
    return 0;
  }
}

if (import.meta.main) { process.exit(await StaleParts.main()); }
