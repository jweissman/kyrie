#!/usr/bin/env bun
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { KeptGroundings } from '../../src/campaign/kept-groundings';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { KeptReading, WorldReads, type World } from 'kyr-lang';

// Why a schema's grounding was worked out again on the golden walk (KeptGroundings' take, not held), OR-8596's count
// before building reads finer than their picks: by the names written since its latest kept grounding, read whole or
// picked, the places of the picks touched ([0] its first argument, [1] its second, [2] the fact's key), whether the
// company had moved since (the binding of where it is changed), and whether it gave the same operators again (the
// ceiling of what any finer invalidation could have held). With the milliseconds each regrounding took, as the
// instrument's overhead leaves them (read them as shares, not as a still turn's).
//   [TOP=n] [SHOW=<prefix of a why>] [VERBOSE=1] bun scripts/performance/grounding-wakes.ts
type Any = Record<string, any>;
type Fn = (...a: unknown[]) => unknown;
interface Taken { value: unknown[]; kept?: object }
interface Tally { n: number; ms: number }
class GroundingWakes {
  private readonly by = new Map<string, Tally>();
  private readonly schemas = new Map<string, Tally>();
  private readonly wasAt = new WeakMap<object, unknown>();
  private readonly seen = new Set<string>();
  private readonly n = { asks: 0, held: 0, cold: 0, again: 0, same: 0, returned: 0, returnedSame: 0, offered: 0 };
  private readonly ms = { held: 0, cold: 0, again: 0, same: 0, returned: 0, offered: 0 };
  // One take, told: held (a grounding kept before it was asked), the first for its schema, or grounded again.
  took(world: World, schema: Any, { slots, out, t }: { slots: Any[]; out: Taken; t: number }): void {
    this.n.asks++;
    const place = WorldReads.apart(() => world.one('at', 'party')).value, key = `${schema.id as string}@${place}`;
    const visited = this.seen.has(key), was = slots[0];
    this.seen.add(key);
    if (out.kept && slots.includes(out.kept)) { this.n.held++; this.ms.held += t; return; }
    if (out.kept) { this.wasAt.set(out.kept, place); }
    if (!was || was.module !== world.module) { this.n.cold++; this.ms.cold += t; return; }
    this.n.again++; this.ms.again += t;
    const same = GroundingWakes.same(was.value, out.value);
    const moved = this.wasAt.has(was) && place !== this.wasAt.get(was);
    if (same) { this.n.same++; this.ms.same += t; }
    if (moved && visited) { this.n.returned++; this.ms.returned += t; if (same) { this.n.returnedSame++; } }
    const why = GroundingWakes.why(world, was).join(' | ') || '(none found)';
    const said = `${moved ? 'MOVED ' : ''}${same ? 'same' : 'diff'} ${why}`;
    if (process.env.SHOW && said.startsWith(process.env.SHOW)) {
      console.log(schema.id, said.replaceAll('\u0000', ':').slice(0, 300));
    }
    GroundingWakes.add(this.by, said, t); GroundingWakes.add(this.schemas, schema.id as string, t);
  }
  private static same(a: unknown[], b: unknown[]): boolean {
    return a.length === b.length && a.every((o, i) => o === b[i] || JSON.stringify(o) === JSON.stringify(b[i]));
  }
  // The names written since a kept grounding, and of those it picked, the places of the picks touched.
  private static why(world: World, was: Any): string[] {
    if (!world.agrees([], was.stamped)) { return ['line']; }
    const K = KeptReading as unknown as Any, out: string[] = [];
    (was.reads as string[]).forEach((name, i) => {
      if (world.stamp(name) === was.stamped[i + 1]) { return; }
      const picks = was.picks?.get(name) as Set<string> | undefined;
      if (!picks) { out.push(`whole ${name}`); return; }
      const touched = (K.changed(was.was.get(name), world, name) as string[]).filter(p => picks.has(p));
      if (!touched.length) { return; }
      const at = [...new Set(touched.map(p => p[0]))].sort().join('');
      out.push(`picked ${name}[${at}]${process.env.VERBOSE ? ` ${touched.slice(0, 2).join(' ')}` : ''}`);
    });
    return out;
  }
  private static add(m: Map<string, Tally>, k: string, t: number): void {
    const a = m.get(k) ?? { n: 0, ms: 0 }; a.n++; a.ms += t; m.set(k, a);
  }
  offered(t: number): void { this.n.offered++; this.ms.offered += t; }
  said(): void {
    const { n, ms } = this, f = GroundingWakes.f;
    console.log(`legal actions asked ${n.offered} (${f(ms.offered)} ms); groundings taken ${n.asks}: held ${n.held}`
      + ` (${f(ms.held)} ms), first ${n.cold} (${f(ms.cold)} ms), grounded again ${n.again} (${f(ms.again)} ms)`);
    console.log(`  of those grounded again, the same operators: ${n.same} (${f(ms.same)} ms); the company moved back`
      + ` to a place the schema was grounded at before: ${n.returned} (${f(ms.returned)} ms, ${n.returnedSame} the same)`);
    console.log('by why:'); GroundingWakes.top(this.by, Number(process.env.TOP ?? 40));
    console.log('by schema:'); GroundingWakes.top(this.schemas, 20);
  }
  private static f(x: number): string { return x.toFixed(0); }
  private static top(m: Map<string, Tally>, k: number): void {
    for (const [w, v] of [...m].sort((a, b) => b[1].ms - a[1].ms).slice(0, k)) {
      console.log(`  ${v.n}\t${v.ms.toFixed(1)} ms\t${w.slice(0, 160)}`);
    }
  }
  // Each take and each ask of the legal actions (outermost) told, over one golden walk: as the methods themselves,
  // called on whatever they are called on.
  private depth = 0;
  private wrap(C: Any): void {
    const P = KeptGroundings.prototype as unknown as Any;
    P.take = new Proxy(P.take as Fn, { apply: this.taking.bind(this) });
    C.offered = new Proxy(C.offered as Fn, { apply: this.offering.bind(this) });
  }
  private taking(take: Fn, that: Any, a: unknown[]): unknown {
    const [world, schema, actor] = a as [World, Any, string | undefined];
    const slots = [...(that.actor(actor ?? '').kept.get(schema.id) as Any[] | undefined ?? [])];
    const t0 = performance.now(), out = take.apply(that, a) as Taken;
    this.took(world, schema, { slots, out, t: performance.now() - t0 });
    return out;
  }
  private offering(offered: Fn, that: unknown, a: unknown[]): unknown {
    if (this.depth) { return offered.apply(that, a); }
    this.depth++; const t0 = performance.now();
    try { return offered.apply(that, a); } finally { this.offered(performance.now() - t0); this.depth--; }
  }
  static async main(): Promise<number> {
    const w = new GroundingWakes();
    w.wrap((await import('../../src/campaign/campaign')).Campaign.prototype as unknown as Any);
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session);
    r.said();
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); r.idle(); }
    w.said();
    return 0;
  }
}

if (import.meta.main) { process.exit(await GroundingWakes.main()); }
