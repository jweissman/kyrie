// The content flow's negative space (the owner, 25 December: "let's try to bootstrap a content creation flow. But part
// of this has to be pipeline"; doc/dev/content-flow.md): the things, spells and kinds of creature of the catalog,
// each read through its pipeline without a world: each stage's count, and the first kinds stuck before it with the
// reason.
// The queue a content builder picks a slice from.
//   bun scripts/census/content-flow.ts [things] [spells] [creatures] [--tables] [--limit=10]
//   scripts/support content …
import '../../src/boot/preload';
import { ItemPipeline } from './item-pipeline';
import { SpellPipeline } from './spell-pipeline';
import { CreaturePipeline } from './creature-pipeline';
import { Pipeline, type Flow, type Staged } from './pipeline';

export type ContentKind = 'things' | 'spells' | 'creatures';
interface Read { flow: Flow<string>; readings: Staged<string>[]; table: string; each: string }
export class ContentFlow {
  static readonly kinds: ContentKind[] = ['things', 'spells', 'creatures'];
  static read(kinds: readonly ContentKind[] = this.kinds): Partial<Record<ContentKind, Read>> {
    const things = ItemPipeline.read(), out: Partial<Record<ContentKind, Read>> = {};
    if (kinds.includes('things')) {
      out.things = { flow: ItemPipeline.flow, readings: things, table: ItemPipeline.table(things),
        each: 'bun scripts/census/item-pipeline.ts --items' };
    }
    if (kinds.includes('spells')) {
      const spells = SpellPipeline.read(things);
      out.spells = { flow: SpellPipeline.flow, readings: spells, table: SpellPipeline.table(spells),
        each: 'bun scripts/census/spell-pipeline.ts --spells' };
    }
    if (kinds.includes('creatures')) {
      const creatures = CreaturePipeline.read();
      out.creatures = { flow: CreaturePipeline.flow, readings: creatures, table: CreaturePipeline.table(creatures),
        each: 'bun scripts/census/creature-pipeline.ts --kinds' };
    }
    return out;
  }
  // One kind of content: its counts by stage, then the kinds stuck before each stage.
  static said(kind: ContentKind, read: Read, options: { tables: boolean; limit: number }): string {
    const counts = Pipeline.counts(read.flow.stages, read.readings);
    const line = read.flow.stages.map(s => `${counts[s]} ${s}`).join(', ');
    return [`${kind[0]!.toUpperCase()}${kind.slice(1)}: ${line}   (each: ${read.each})`,
      ...options.tables ? [read.table] : [], Pipeline.queue(read.flow, read.readings, options.limit)].join('\n');
  }
  static main(args: string[]): void {
    const asked = this.kinds.filter(k => args.includes(k)), kinds = asked.length ? asked : this.kinds;
    const limit = Number(args.find(a => a.startsWith('--limit='))?.slice(8) ?? 10), read = this.read(kinds);
    console.log(kinds.map(k => this.said(k, read[k]!, { tables: args.includes('--tables'), limit })).join('\n\n'));
  }
}

if (import.meta.main) { ContentFlow.main(process.argv.slice(2)); }
