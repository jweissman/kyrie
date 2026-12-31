// A world as one graph of its places, acts, facts, aims and wonders, read from what its module declares, and what the
// graph shows can never be (the owner's: "just do static analysis, no actual playthrough"). No session is begun and no
// turn is played. What it names unreachable no play reaches, but for what scripts/story-graph/reaching.ts leaves out;
// what it does not name is only not shown to be wrong.
//   bun scripts/story-graph.ts [--json] <world>…     s0 and the like are countries' seeds; tallow, an adventure's name
//   bun scripts/story-graph.ts --lived [<trace>…]   kept traces (test/fixtures/traces) held to their worlds' graphs
// What waits only on how a world was made, or on what a module not in it may bring, is counted, and named by --json.
import '../src/boot/preload';
import { ModuleWriter } from 'kyr-lang';
import type { Unasked } from '../src/campaign/composing';
import { ComposedWorlds, type ComposedWorld } from './story-graph/composed-worlds';
import { LivedReport } from './story-graph/lived-report';
import { SourceFinder } from './story-graph/source-finder';
import { StoryChecks } from './story-graph/story-checks';
import { StoryGraph } from './story-graph/story-graph';
import { StoryTally } from './story-graph/story-tally';

class StoryGraphReport {
  private readonly tally = new StoryTally();
  private readonly worlds: object[] = [];
  private readonly written: ComposedWorld['written'][] = [];
  static async main(args: readonly string[]): Promise<void> {
    const names = args.filter(a => !a.startsWith('--')), report = new this();
    if (args.includes('--lived')) { process.exitCode = await LivedReport.main(names); return; }
    if (!names.length) {
      console.error('Usage: bun scripts/story-graph.ts [--json] <world>… | --lived [<trace>…]');
      process.exitCode = 2; return;
    }
    for (const name of names) { report.read(await ComposedWorlds.of(name)); }
    if (args.includes('--json')) { report.json(); } else { await report.say(); }
  }
  private read(world: ComposedWorld): void {
    const began = performance.now(), graph = new StoryGraph(world), made = performance.now();
    const found = new StoryChecks(graph).all(), kinds: Record<string, { reached: number; not: number }> = {};
    for (const n of graph.nodes.values()) { (kinds[n.kind] ??= { reached: 0, not: 0 })[n.reached ? 'reached' : 'not']++; }
    this.tally.add(world.module, found); this.written.push(world.written);
    this.worlds.push({ world: world.name, nodes: graph.nodes.size, edges: graph.edges.length, kinds,
      // Searches left unfinished, past which something reached may have been missed: none, where a finding is to stand.
      cut: graph.reaching.solver.cut,
      // Not in it, or in it on a condition nobody has asked: only a game asks, as each comes in.
      awaited: world.awaited.length, unasked: world.unasked.map(StoryGraphReport.condition),
      composedMs: Math.round(world.ms), graphMs: Math.round(made - began),
      checksMs: Math.round(performance.now() - made) });
  }
  private static condition(this: void, { by, role, entity, asks }: Unasked): string {
    return `${by} comes in only where its ${role}, ${entity}, is found to be so as it does: ${ModuleWriter.predicate(asks)}`;
  }
  private json(): void { console.log(JSON.stringify({ worlds: this.worlds, findings: this.tally.all() }, null, 1)); }
  private async say(): Promise<void> {
    const all = this.tally.all(), told = this.tally.standing(), sources = new SourceFinder();
    for (const w of this.worlds) { console.log(JSON.stringify(w)); }
    for (const [check, means] of Object.entries(StoryChecks.kinds)) {
      const of = told.filter(f => f.check === check);
      console.log(`\n${check}: ${means}: ${of.length}`);
      for (const f of of) {
        console.log(`  ${f.id} (${f.so} of ${f.of}): ${f.why}\n    ${await sources.of(f, this.written)}`);
      }
    }
    console.log(`\n${all.length - told.length} more wait only on how these worlds were made, or on a module not in them (--json).`);
  }
}

if (import.meta.main) { await StoryGraphReport.main(process.argv.slice(2)); }
