import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Campaign } from '../../src/campaign/campaign';
import { PlayTool } from '../../src/cli/play-tool';
import { Traces, type Came, type Kept } from '../../src/cli/traces';
import { KeptRecord } from '../../src/session/kept-record';
import { ComposedWorlds } from './composed-worlds';
import { LivedChecks, type Miss } from './lived-checks';
import { PlayedLife } from './played-life';
import { SeenPlay } from './seen-play';
import { StoryGraph } from './story-graph';

// A life lived again, where it was kept to come and where it came, and the graph of the world it was lived in.
export interface KeptLife { name: string; graph: StoryGraph; life: PlayedLife; kept: Came; came: Came }
// The traces the suite plays again (Traces), each played for what it came to, beside its world's graph: of the world
// begun again and not played, so that nothing the life brought about is in it.
export class KeptLives {
  // The graphs made, each by what its world was made for: two traces of one world are held to one.
  private static readonly graphs = new Map<string, StoryGraph>();
  static names(): string[] {
    return readdirSync(Traces.dir).filter(f => f.endsWith('.json') && !f.endsWith('.transcript.json'))
      .map(f => Traces.named(f)).sort();
  }
  static async of(name: string): Promise<KeptLife> {
    const { play, transcript, at, watch, told } = JSON.parse(readFileSync(join(Traces.dir, `${name}.json`), 'utf8')) as Kept;
    const record = play ? undefined : join(Traces.dir, transcript!), seen = new SeenPlay();
    const came = record ? await Traces.transcript(record, seen) : await PlayTool.again(play!, seen);
    const graph = record ? await this.recorded(record) : await this.asked(play!);
    return { name, graph, life: this.life(graph, seen.campaign!), kept: { at, watch, told }, came };
  }
  // What a life played missed of the graph of its world, begun again and not played.
  static missed(begun: Campaign, played: Campaign): Miss[] {
    const graph = this.graph(begun);
    return new LivedChecks(graph).misses(this.life(graph, played));
  }
  private static life(graph: StoryGraph, played: Campaign): PlayedLife {
    return new PlayedLife(played.history, graph.reaching.player, graph.start());
  }
  private static graph(begun: Campaign): StoryGraph {
    return new StoryGraph(ComposedWorlds.taken(begun.module.id, begun, performance.now()));
  }
  // The world of a play, by its arguments. A drawn one holds back what is far until it is neared; its graph is of all.
  private static asked(play: string[]): Promise<StoryGraph> {
    const asked = PlayTool.parse(play);
    return this.made([asked.campaign, PlayTool.ask(asked)], async () =>
      (await PlayTool.start(asked.world ? { ...asked, whole: true } : asked)).journey.campaign);
  }
  private static recorded(file: string): Promise<StoryGraph> {
    const record = KeptRecord.read(readFileSync(file, 'utf8'));
    return this.made([record.scenario, record.seed, record.drawn, record.party],
      async () => (await Traces.begun(record)).campaign);
  }
  private static async made(world: readonly unknown[], begun: () => Promise<Campaign>): Promise<StoryGraph> {
    const key = JSON.stringify(world), graph = this.graphs.get(key) ?? this.graph(await begun());
    this.graphs.set(key, graph);
    return graph;
  }
}
