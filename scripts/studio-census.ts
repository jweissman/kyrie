import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { StudioSources } from '../src/cli/studio/studio-sources';
import { Provenance, type FrameProvenance, type LineSource } from '../src/frame/provenance';
import { PlayerFrame } from '../src/presentation/player-frame';
import type { SourceIndex } from '../src/frame/source-index';
import type { Choice } from '../src/ui/choice-list';
import { AsMeant } from '../test/support/as-meant';
import { GoldenWalk } from '../test/support/golden-walk';

// Where a first hour's words were written (Studio, OR-3820): the warrior's golden walk replayed as the gate replays it
// (scripts/quality/walk-timings.ts), and every row and line of every frame it is told traced to its source
// (Provenance), each sentence once however often it is told: how many an author can open (a Kyr module, a Kyr
// template, a table) and how many a TypeScript writer wrote, which Studio shows read only and OR-2560 and the language
// lane are moving out; and the writers that wrote most of them.
//   bun scripts/studio-census.ts [--json]
export class StudioCensus {
  static async read(): Promise<{ frames: number; sentences: Record<string, LineSource>; writers: [string, number][] }> {
    const index = new StudioSources(process.cwd()).index;
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), frames: FrameProvenance[] = [];
    r.said(); frames.push(this.frame(index, r));
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); frames.push(this.frame(index, r)); }
    const sentences: Record<string, LineSource> = {};
    for (const s of frames.flatMap(f => [...f.rows, ...f.lines]).flatMap(x => x.sources)) { sentences[s.text] ??= s; }
    const writers = new Map<string, number>(), composed = '(composed: no writer holds it whole)';
    for (const s of Object.values(sentences).filter(x => x.origin === 'typescript')) {
      writers.set(s.file ?? composed, (writers.get(s.file ?? composed) ?? 0) + 1);
    }
    return { frames: frames.length, sentences, writers: [...writers].sort((a, b) => b[1] - a[1]) };
  }
  // The frame the runner last told, traced: its question, its leaf, and each row's act as the engine offers it.
  private static frame(index: SourceIndex, r: Runner): FrameProvenance {
    const rows = PlayerFrame.of(r.session.campaign);
    return Provenance.of(index, { question: r.session.told?.question, leaf: r.leaf,
      acts: this.act.bind(this, rows) });
  }
  private static act(rows: PlayerFrame, row: Choice): string | undefined {
    return rows.row(row.command ?? row.id)?.action.name;
  }
  static async main(args: string[]): Promise<number> {
    const c = await this.read(), all = Object.values(c.sentences);
    const by = Provenance.tally([{ rows: [], lines: [{ text: '', sources: all }] }]);
    if (args.includes('--json')) { console.log(JSON.stringify({ frames: c.frames, ...by, writers: c.writers })); return 0; }
    console.log(`${c.frames} frames, ${all.length} sentences told once each: ${by.authorable} an author can open `
      + `(${by.by.kyr} Kyr, ${by.by.template} template, ${by.by.table} table), ${by.typescript} a TypeScript writer's`);
    for (const [w, n] of c.writers.slice(0, 15)) { console.log(`  ${String(n).padStart(4)}  ${w}`); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await StudioCensus.main(process.argv.slice(2))); }
