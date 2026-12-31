#!/usr/bin/env bun
// The ways into the country beyond, by layer (OR-5060): kite's warrior set out from the green for the southern
// march-stone, as the page plays it (EngineHost: begun, earned, idle, what it prepares between frames awaited), the
// journey timed whole and by the layers it crosses: the country beyond drawn (WorldAssembler.beyond), each module
// installed (Campaign.install: its loading, its parse and compile, its binding, its joining, the creature facts
// projected and the world's rules settled), the road across, what is told. Then the gate of Calamy, a province of the
// first country, set out for from the green by a life of its own. Each crossing twice: unasked (the journey set out on
// with nothing prepared but the march-stones a step away), and asked (the map asked the way first, its preparing
// awaited, as a player reading the map gives it time to).
// --lives=N: each crossing made by N lives one after another in the process, the later ones finding what the first
// parsed and compiled kept. --one-by-one: a crossing's modules each projected and settled as it comes
// (Frontier.oneByOne), as before they were joined as one batch. Each crossing says the heap after it, collected, with
// its life still held (what a crossing keeps: no composed world cached, the 40 MB lesson of OR-5320).
//   bun scripts/performance/crossing-profile.ts [--asked|--unasked] [--gate|--beyond] [--lives=N] [--one-by-one]
import '../../src/boot/preload';
import { EngineHost } from '../../web/engine/engine-host';
import { Costs, type Stage } from '../../src/costs';
import { Campaign } from '../../src/campaign/campaign';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { Projection } from '../../src/campaign/projection';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { ModuleAssembly } from '../../src/campaign/module-assembly';
import { ModuleInstallations } from '../../src/campaign/module-installations';
import { ModuleSymbols } from '../../src/campaign/module-symbols';
import { ModuleNamespace } from '../../src/campaign/module-namespace';
import { EngineDeclarations } from '../../src/campaign/engine-declarations';
import { ClockShift } from '../../src/campaign/clock-shift';
import { RoleRequirements } from '../../src/campaign/role-requirements';
import { VenturingSurveys } from '../../src/campaign/venturing-surveys';
import { World, ModuleCompiler, Discovery } from 'kyr-lang';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { WorldAssembler } from '../../src/world/world-assembler';
import { Frontier } from '../../src/world/frontier';
import type { PlaySession } from '../../src/session/play-session';
import { heapStats } from 'bun:jsc';

type Fn = (...a: unknown[]) => unknown;
interface Layer { on: object; method: string; name: string }
export interface Crossing { name: string; ms: number; heap?: number; parts: Map<string, number>;
  counts: Map<string, number>;
  installs: [string, number][];
  stages: Partial<Record<Stage, { n: number; ms: number }>> }

export class CrossingProfile {
  static readonly layers: Layer[] = [
    { on: WorldAssembler, method: 'beyond', name: 'the country beyond drawn' },
    { on: Campaign.prototype, method: 'install', name: 'the modules installed' },
    { on: ModuleBundle, method: 'load', name: '  loaded (read, parsed, compiled, bound)' },
    { on: ModuleAssembly, method: 'compose', name: '    composed (instantiated)' },
    { on: ModuleNamespace.prototype, method: 'draft', name: '    named into its namespace' },
    { on: ModuleSymbols, method: 'prepare', name: '    its symbols' },
    { on: EngineDeclarations, method: 'declare', name: '  the engine\'s declarations' },
    { on: ModuleInstallations, method: 'prepare', name: '  joined to the world' },
    { on: ClockShift, method: 'apply', name: '    its clock shifted' },
    { on: ModuleInstallations, method: 'admit', name: '    admitted' },
    { on: ModuleInstallations, method: 'joined', name: '    joined (the unions)' },
    { on: World.prototype, method: 'withModule', name: '    the world given the module' },
    { on: RoleRequirements, method: 'validate', name: '    its roles' },
    { on: World.prototype, method: 'apply', name: '    a world applied' },
    { on: VenturingSurveys, method: 'add', name: '    its surveys' },
    { on: ModuleInstallations, method: 'check', name: '    the joined whole checked' },
    { on: ModuleCompiler.prototype, method: 'validate', name: '      a module validated' },
    { on: ModuleCompiler.prototype, method: 'instantiate', name: '      a module instantiated' },
    { on: Discovery, method: 'validate', name: '      its discoveries validated' },
    { on: ModuleInstallations, method: 'populate', name: '  its people put in' },
    { on: Projection.prototype, method: 'refresh', name: '  the creature facts projected' },
    { on: CreatureFacts, method: 'project', name: '    CreatureFacts.project' },
    { on: CampaignTick, method: 'settle', name: '  the world\'s rules settled' },
    { on: PendingPlacements, method: 'before', name: 'what the world held back taken up' },
    { on: ModuleBundle, method: 'drawApart', name: 'its stories drawn apart' }];
  static readonly stages: Stage[] = ['expand', 'install', 'parse', 'parse kept', 'compiled kept', 'region', 'kits',
    'tell', 'act'];
  private current?: Crossing;
  private static readonly install = Campaign.prototype.install;
  private readonly depth = new Map<string, number>();
  constructor() { for (const layer of CrossingProfile.layers) { this.wrap(layer); } }
  private wrap(layer: Layer): void {
    const on = layer.on as Record<string, Fn>;
    on[layer.method] = new Proxy(on[layer.method]!, { apply: this.applied.bind(this, layer.name) });
  }
  private applied(name: string, f: Fn, self: unknown, a: unknown[]): unknown {
    const c = this.current, inside = this.depth.get(name) ?? 0;
    if (!c || inside) { return Reflect.apply(f, self, a); }
    this.depth.set(name, 1);
    c.counts.set(name, (c.counts.get(name) ?? 0) + 1);
    const t = performance.now(), done = this.done.bind(this, { name, c, t, f, a });
    try {
      const out = Reflect.apply(f, self, a);
      if (out instanceof Promise) { return out.finally(done); }
      done(); return out;
    } catch (e) { done(); throw e; }
  }
  private done(at: { name: string; c: Crossing; t: number; f: Fn; a: unknown[] }): void {
    const { name, c, t, f, a } = at, ms = performance.now() - t;
    this.depth.set(name, 0); c.parts.set(name, (c.parts.get(name) ?? 0) + ms);
    if (f === CrossingProfile.install) { c.installs.push([(a[0] as { id: string }).id, ms]); }
  }
  // A spin of a known length by a function of its own name, which a CPU profile's crossings are found between (under
  // `bun --cpu-prof`: one before each crossing and one after).
  static crossingMarker(ms: number): number {
    const t = performance.now(); let n = 0;
    while (performance.now() - t < ms) { n++; }
    return n;
  }
  // A life begun on kite as the page begins it, the march-stones a step away prepared.
  static async begun(): Promise<EngineHost> {
    const h = new EngineHost(() => undefined);
    await h.handle({ kind: 'begin', campaign: 'world', seed: 'kite', origin: 'wanderer',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    await h.handle({ kind: 'earn' }); await h.handle({ kind: 'idle' }); await this.prepared(h);
    return h;
  }
  static prepared(h: EngineHost): Promise<void> | undefined {
    return (h as unknown as { up: { preparing?: Promise<void> } }).up.preparing;
  }
  static session(h: EngineHost): PlaySession { return (h as unknown as { session: PlaySession }).session; }
  // One journey to a destination, timed by layer; asked: the map asked the way first, its preparing awaited.
  async cross(name: string, to: string, asked: boolean): Promise<Crossing> {
    const h = await CrossingProfile.begun();
    if (asked) { await h.handle({ kind: 'plan', destination: to }); await CrossingProfile.prepared(h); }
    CrossingProfile.crossingMarker(20);
    const mark = Costs.mark(), began = performance.now();
    const c: Crossing = { name, ms: 0, parts: new Map(), counts: new Map(), installs: [], stages: {} };
    this.current = c;
    try {
      const went = await h.handle({ kind: 'travel', destination: to }) as { travel?: { arrived?: boolean } };
      if (!went.travel?.arrived) { throw new Error(`${name}: the journey to ${to} did not arrive`); }
    } finally { this.current = undefined; }
    c.ms = performance.now() - began;
    CrossingProfile.crossingMarker(20);
    Bun.gc(true); c.heap = heapStats().heapSize;
    const since = Costs.since(mark);
    for (const s of CrossingProfile.stages) { if (since[s]) { c.stages[s] = { n: since[s].n, ms: since[s].ms }; } }
    return c;
  }
  static report(c: Crossing): string[] {
    return [`${c.name}: ${c.ms.toFixed(0)} ms${c.heap ? `, the heap after ${(c.heap / 1048576).toFixed(1)} MB` : ''}`,
      ...this.layers.map(l => [l.name, c.parts.get(l.name), c.counts.get(l.name)] as const)
        .filter(([, ms]) => ms !== undefined)
        .map(([n, ms, k]) => `  ${n.padEnd(46)} ${ms!.toFixed(0).padStart(6)} ms  ×${k}`),
      `  each installed: ${c.installs.map(([id, ms]) => `${id} ${ms.toFixed(0)}`).join(', ')}`,
      `  stages: ${Object.entries(c.stages).map(([s, x]) => `${s} ${x.n} (${Math.round(x.ms)} ms)`).join(' · ')}`];
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2), p = new CrossingProfile();
  const modes = args.includes('--asked') ? [true] : args.includes('--unasked') ? [false] : [false, true];
  const all: [string, string][] = [['the country beyond (kite, the southern march-stone)', 'region__edge_south'],
    ['the gate of Calamy (kite)', 'region__gate_calamy']];
  const ways = all.filter(([n]) => !args.includes('--gate') || n.includes('Calamy'))
    .filter(([n]) => !args.includes('--beyond') || n.includes('beyond'));
  Frontier.oneByOne = args.includes('--one-by-one');
  const lives = Number(args.find(a => a.startsWith('--lives='))?.slice(8) ?? 1);
  for (const [name, to] of ways) {
    for (const asked of modes) {
      for (let life = 1; life <= lives; life++) {
        const said = `${name}, ${asked ? 'asked' : 'unasked'}${lives > 1 ? `, life ${life}` : ''}`;
        console.log(CrossingProfile.report(await p.cross(said, to, asked)).join('\n'));
      }
    }
  }
}
