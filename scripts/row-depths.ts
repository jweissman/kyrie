#!/usr/bin/env bun
// The census of the four's intents (OR-2223: a row's three depths;
// doc/design/direction-2026-11-28-spectrum.md (archived: docs-prune-2026-12-28)): over
// the warrior's golden walk, every row each turn's question asks (the place's page, the four in the engine's words for
// them, and a talk's rows), each distinct title once, with the intent the engine gives it (RowDepth.intent). An intent
// wider than one of the four holds on a line on a phone (RowDepth.width) is counted, and that count may only fall: the
// experience gate reads it nightly from its one replay of the walk (scripts/quality: wide), against its baseline.
// Today's is kept in doc/architecture/mission-22/beta/row-depths.json, with the titles a row's own words left as wide.
//   bun scripts/row-depths.ts [--write] [--all]
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import type { Question } from '../src/frame/talk-question';
import { RowDepth, type Depth } from '../src/frame/row-depth';

export interface DepthCensus { width: number; rows: number; titles: number; intents: number; wide: string[];
  pronounEnds: string[] }
export class RowDepths {
  static readonly file = 'doc/architecture/mission-22/beta/row-depths.json';
  private readonly seen = new Map<string, Depth>();
  // Each row of a question once, by its title.
  take(question: Question | undefined): void {
    for (const d of Object.values({ ...question?.place?.depths ?? {}, ...question?.talk?.depths ?? {} })) {
      if (!this.seen.has(d.title)) { this.seen.set(d.title, d); }
    }
  }
  read(): DepthCensus {
    const all = [...this.seen.values()], wide = all.filter(d => RowDepth.wide(d.intent));
    return { width: RowDepth.width, rows: all.length, titles: all.filter(d => RowDepth.wide(d.title)).length,
      intents: wide.length, wide: wide.map(d => d.intent).sort(),
      pronounEnds: all.map(d => d.intent)
        .filter(intent => /\b(?:me|you|him|her|it|us|them)[.!?…]*$/i.test(intent)).sort() };
  }
  // The census over one replay of the golden walk through the runner.
  static async walked(): Promise<{ census: DepthCensus; depths: Depth[] }> {
    const { PlayTool } = await import('../src/cli/play-tool');
    const { Runner } = await import('../src/cli/runner');
    const { GoldenWalk } = await import('../test/support/golden-walk');
    const { AsMeant } = await import('../test/support/as-meant');
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const runner = new Runner(journey.session), census = new RowDepths();
    runner.said();
    census.take(journey.session.told?.question);
    for (const line of GoldenWalk.lines()) {
      await AsMeant.ask(runner, line);
      census.take(journey.session.told?.question);
    }
    return { census: census.read(), depths: [...census.seen.values()] };
  }
  static async main(args: string[]): Promise<number> {
    const { census, depths } = await this.walked();
    if (args.includes('--all')) {
      for (const d of depths) { console.log(`${String(d.title.length).padStart(3)} ${d.title}\n    → ${d.intent}`); }
    }
    for (const w of census.wide) { console.log(`wide  ${w}`); }
    for (const p of census.pronounEnds) { console.log(`pronoun  ${p}`); }
    console.log(`${census.rows} rows; wider than ${census.width}: ${census.titles} titles, ${census.intents} intents`);
    console.log(`${census.pronounEnds.length} intents end on an object pronoun`);
    if (args.includes('--write')) {
      writeFileSync(this.file, `${JSON.stringify({ about: 'The four\'s intents wider than a line of one of them on a '
        + 'phone, over the golden walk (scripts/row-depths.ts); intents may only fall (scripts/quality: wide).',
      ...census }, null, 1)}\n`);
      console.log(`written: ${this.file}`);
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(await RowDepths.main(process.argv.slice(2))); }
