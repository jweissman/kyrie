#!/usr/bin/env bun
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { LastReading } from '../last-reading';
import { Runner } from '../../src/cli/runner';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { KeptGroundings } from '../../src/campaign/kept-groundings';
import { RuleHolds } from '../../src/campaign/rule-holds';
import { RuleWakes } from '../../src/campaign/rule-wakes';
import { SchemaAsks } from '../../src/campaign/schema-asks';
import { KeyedReads, type Operator, type World, type WorldRule } from 'kyr-lang';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { Ratchets } from '../ratchet-ledger';
import { ReadsRatchets } from './reads-ratchets';

// The work the world's rules and the kept groundings do over the warrior's golden walk, counted (OR-1436, OR-1700):
// how many rules were solved (asked past their idle check: CampaignTick.found, or read for a part that keeps them from
// holding: RuleHolds.stays) and how many of those held, and how many were only asked again the part they were held on
// (RuleHolds.still); how many schema groundings were asked again, and how many of those gave nothing. And what woke
// each, by the keys (KeyedReads) written since it was filed (ReadDependents.why). Counts, not times: the work done is
// the evidence on a loaded machine, the times the experience gate's (scripts/quality/walk-timings.ts).
//   bun scripts/performance/reads-census.ts [--top=N]   (its counts kept in reads-census.last.json)
type Fn = (...a: unknown[]) => unknown;
interface Tally { asked: number; held: number; ms: number }
interface Asked { held: boolean; ms: number; woke: string[] }
export class ReadsCensus {
  static readonly rules = new Map<string, Tally>();
  static readonly schemas = new Map<string, Tally>();
  // What woke each rule solved, and each grounding asked again: the keys written since, by rule or schema.
  static readonly ruleWakes = new Map<string, Map<string, number>>();
  static readonly schemaWakes = new Map<string, Map<string, number>>();
  static retested = 0;
  // Of the groundings asked again, those a need settled unmet (SchemaAsks.met), never grounded: by schema.
  static readonly unmet = new Map<string, number>();
  private static solving = false;
  private static readonly was: Record<string, Fn> = {};
  static install(): void {
    const tick = CampaignTick as unknown as Record<string, Fn>, holds = RuleHolds as unknown as Record<string, Fn>;
    const kept = KeptGroundings.prototype as unknown as Record<string, Fn>, was = this.was;
    was.instances = tick.instances!.bind(CampaignTick); was.found = tick.found!.bind(CampaignTick);
    was.stays = holds.stays!.bind(RuleHolds); was.still = holds.still!.bind(RuleHolds); was.take = kept.take!;
    tick.found = this.solve.bind(this, 'found'); holds.stays = this.solve.bind(this, 'stays');
    holds.still = this.retest.bind(this); tick.instances = this.instances.bind(this) as unknown as Fn;
    kept.take = ReadsCensus.take as unknown as Fn;
    const asks = SchemaAsks as unknown as Record<string, Fn>;
    was.met = asks.met!.bind(SchemaAsks);
    asks.met = this.met.bind(this);
  }
  private static met(...a: unknown[]): unknown {
    const met = this.was.met!(...a), id = (a[1] as Operator).id;
    if (!met) { this.unmet.set(id, (this.unmet.get(id) ?? 0) + 1); }
    return met;
  }
  private static solve(which: string, ...a: unknown[]): unknown { this.solving = true; return this.was[which]!(...a); }
  private static retest(...a: unknown[]): unknown { this.retested++; return this.was.still!(...a); }
  private static instances(rule: WorldRule, world: World): unknown {
    const was = this.solving, t = performance.now(), woke = this.woke(rule, world);
    this.solving = false;
    const out = this.was.instances!(rule, world) as unknown[];
    if (this.solving) {
      this.tally(this.rules, this.ruleWakes, rule.id, { held: out.length > 0, ms: performance.now() - t, woke });
    }
    this.solving = was;
    return out;
  }
  // An actor's groundings taking a schema's (KeptGroundings.take), with what woke it and what grounding it cost.
  private static take(this: KeptGroundings, ...a: [World, Operator, string | undefined, () => Operator[]]): unknown {
    const [world, schema, actor, ground] = a;
    const why = this.why(world, actor, schema.id);
    const woke = !why ? ['(not filed)'] : !why.line ? ['(line)'] : why.woken.map(k => KeyedReads.said(k));
    const box: { asked?: Operator[]; ms: number } = { ms: 0 };
    const timed = ReadsCensus.timed.bind(ReadsCensus, ground, box);
    const took = ReadsCensus.was.take!.call(this, world, schema, actor, timed);
    if (box.asked) {
      ReadsCensus.tally(ReadsCensus.schemas, ReadsCensus.schemaWakes, schema.id,
        { held: box.asked.length > 0, ms: box.ms, woke });
    }
    return took;
  }
  private static timed(ground: () => Operator[], box: { asked?: Operator[]; ms: number }): Operator[] {
    const t = performance.now();
    try { box.asked = ground(); return box.asked; } finally { box.ms = performance.now() - t; }
  }
  // Why a rule is asked again (RuleWakes' why): the keys it was held on written since; or held in no line here (it
  // held when last asked, or was never asked, or was held in another module's or another line's world).
  private static woke(rule: WorldRule, world: World): string[] {
    const why = RuleWakes.of(world.module).why(rule, world);
    return !why ? ['(not held here)'] : !why.line ? ['(line)'] : why.woken.map(k => KeyedReads.said(k));
  }
  private static tally(map: Map<string, Tally>, wakes: Map<string, Map<string, number>>, id: string, a: Asked) {
    const t = map.get(id) ?? { asked: 0, held: 0, ms: 0 };
    t.asked++; t.ms += a.ms;
    if (a.held) { t.held++; }
    map.set(id, t);
    for (const k of a.woke.length ? a.woke : ['(none)']) {
      const by = wakes.get(k) ?? new Map<string, number>();
      wakes.set(k, by); by.set(id, (by.get(id) ?? 0) + 1);
    }
  }
  // Walked with the country whole (--whole), so that what is held is each turn's own work: walked as a life begins it,
  // lazily, the two placements it takes up are caught up and grounded again within the walk (29 November: rules
  // solved 5,575 -> 7,962, held 600 -> 601, groundings 3,417 -> 3,949, of which nothing 2,899 -> 3,417; OR-2403).
  // And after each turn, what a spec checks of it (test/proposals-equal-full).
  static async walk(after?: () => void): Promise<number> {
    const { journey } = await PlayTool.start(PlayTool.parse([...GoldenWalk.args(), '--whole']));
    const r = new Runner(journey.session);
    r.said();
    // The start's own asking (the prime) is not the walk's.
    this.retested = 0;
    for (const m of [this.rules, this.schemas, this.ruleWakes, this.schemaWakes, this.unmet]) { m.clear(); }
    let turns = 0;
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); turns++; after?.(); }
    return turns;
  }
  static sum(map: Map<string, Tally>, f: (t: Tally) => number): number {
    let n = 0;
    for (const t of map.values()) { n += f(t); }
    return n;
  }
  static counts(): Record<string, number> {
    const r = this.rules, s = this.schemas, unmet = [...this.unmet.values()].reduce((a, b) => a + b, 0);
    return { rules: this.sum(r, t => t.asked), held: this.sum(r, t => t.held), retested: this.retested,
      groundings: this.sum(s, t => t.asked), nothing: this.sum(s, t => t.asked - t.held),
      unmet, whole: this.sum(s, t => t.asked) - unmet, attackUnmet: this.unmet.get('attack') ?? 0 };
  }
  static report(turns: number, top: number): void {
    const c = this.counts();
    console.log(`Golden walk, ${turns} turns.`);
    console.log(`rules solved: ${c.rules}, held: ${c.held}, ${Math.round(this.sum(this.rules, t => t.ms))} ms `
      + `(wrapped); woken and asked again only the part held on: ${c.retested}`);
    console.log(`groundings asked again: ${c.groundings}, gave nothing: ${c.nothing}, `
      + `${Math.round(this.sum(this.schemas, t => t.ms))} ms (wrapped); settled unmet, never grounded: ${c.unmet} `
      + `(attack ${c.attackUnmet}), grounded whole: ${c.whole}`);
    this.table('Rule', this.rules, this.ruleWakes, top);
    this.table('Schema', this.schemas, this.schemaWakes, top);
    console.log(`READS-CENSUS ${JSON.stringify(c)}`);
  }
  // The counts kept beside the script (LastReading), for the stats page.
  static keep(turns: number): void {
    LastReading.keep(import.meta.path, 'The rules solved and groundings asked again over the golden walk, counted: '
      + 'bun scripts/performance/reads-census.ts', { turns, ...this.counts() });
  }
  private static total(by: Map<string, number>): number { return [...by.values()].reduce((a, b) => a + b, 0); }
  private static table(what: string, map: Map<string, Tally>, wakes: Map<string, Map<string, number>>, top: number) {
    console.log(`| ${what} | Asked | Gave some | ms |\n|---|---:|---:|---:|`);
    for (const [id, t] of [...map].sort((a, b) => b[1].ms - a[1].ms).slice(0, top)) {
      console.log(`| ${id} | ${t.asked} | ${t.held} | ${t.ms.toFixed(1)} |`);
    }
    console.log(`${what}s woken by:`);
    for (const [k, by] of [...wakes].sort((a, b) => this.total(b[1]) - this.total(a[1])).slice(0, top)) {
      const most = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, n]) => `${id} ${n}`).join(', ');
      console.log(`  ${k}: ${this.total(by)} (${most})`);
    }
  }
}

if (import.meta.main) {
  const top = Number(process.argv.find(a => a.startsWith('--top='))?.slice(6) ?? 15);
  ReadsCensus.install();
  const turns = await ReadsCensus.walk();
  ReadsCensus.report(turns, top);
  ReadsCensus.keep(turns);
  if (process.argv.includes('--update')) {
    Ratchets.update(ReadsRatchets.improvements(Ratchets.read('ratchets.json'), ReadsCensus.counts()));
  }
}
