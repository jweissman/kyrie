// The things of the catalog through their pipeline (the owner, 24 December: "a content pipeline … (a) defined, (b)
// usable, (c) aligned, (d) placed, (e) useful, (f) closely-integrated"; asks/2026-12-17-gear.md, OR-9860): each kind
// of thing in data/catalog/items read, without a world, for how far along it is.
//   defined    in the catalog;
//   usable     the rules can do something with it: a field they read (worn, a weapon, armour, used up, a light's fuel,
//              an aid to a check, a capability granted, a charm, what it carries), or a condition of the world's own
//              Kyr or scripts that asks for it by name;
//   aligned    usable, and what its description promises is what it does: a description that says what it is for
//              ("for starting fires", "to slow down pursuers") with no mechanic behind it is not;
//   placed     a life can come by it: named in a shop's stock, a kit, a table drawn from, or a story's own data;
//   useful     placed, and something asks for it: a condition names it, or a fight, a check or a body reads it;
//   integrated useful, and named by three or more stories, places or tables.
// Each count is held by a ratchet that only rises (ratchets.json's item-pipeline.<stage>; test/small/item-pipeline).
//   bun scripts/census/item-pipeline.ts [--items] [--file gear]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LootTables } from '../../src/canon/loot-tables';
import { Corpus } from './corpus';
import { Pipeline, type Flow, type Staged } from './pipeline';

export type Stage = 'defined' | 'usable' | 'aligned' | 'placed' | 'useful' | 'integrated';
export interface ItemReading extends Staged<Stage> { file: string; asked: string[]; named: string[];
  tiers: string[]; promise?: string }
export class ItemPipeline {
  static readonly root = Corpus.root;
  static readonly stages: Stage[] = ['defined', 'usable', 'aligned', 'placed', 'useful', 'integrated'];
  static readonly flow: Flow<Stage> = { stages: ItemPipeline.stages,
    after: { aligned: 'usable', useful: 'placed', integrated: 'useful' } };
  // The fields of a record the rules read (ItemTraits, the fight, the body, checks, perks).
  static readonly working = ['slot', 'weapon', 'armor', 'use', 'modifiers', 'charm', 'grants', 'hooks', 'tool', 'aids',
    'serves', 'fuel', 'carries', 'charges', 'food', 'charts'];
  // Of those, what a fight, a check or the body reads whatever the story: a worn thing that changes nothing is not.
  static readonly telling = ['weapon', 'armor', 'use', 'modifiers', 'charm', 'grants', 'aids', 'serves', 'tool', 'fuel',
    'carries', 'food', 'charts'];
  static readonly treasure = ['gems', 'valuables'];
  // The files that name a thing without a life coming by it: the catalog itself (beside those Corpus leaves apart).
  static readonly own = [/^catalog\/items\//];
  // A description that says what the thing is for.
  static readonly promises = new RegExp(String.raw`\b(?:for|to) ([a-z]+ing\b[^.,;]*|[a-z]+ (?:down|up|out|off)\b[^.,;]*)`
    + String.raw`|\bcan be ([a-z]+ed\b[^.,;]*)`);
  static records(): { id: string; file: string; record: Record<string, unknown> }[] {
    const dir = join(this.root, 'data', 'catalog', 'items');
    return readdirSync(dir).filter(f => f.endsWith('.json')).sort().flatMap(f => {
      const items = (JSON.parse(readFileSync(join(dir, f), 'utf8')) as { items: Record<string, Record<string, unknown>> }).items;
      return Object.entries(items).map(([id, record]) => ({ id, file: f.replace(/\.json$/, ''), record }));
    });
  }
  static read(): ItemReading[] {
    const { namedIn, askedIn } = Corpus.index(Corpus.texts(this.own));
    // A room can draw the same kind at several tiers. Its weight never adds another story to the count.
    const loot = new Map<string, Set<string>>();
    for (const [tier, ids] of Object.entries(LootTables.tiers)) {
      for (const id of ids) { if (!LootTables.unnamable.has(id)) { Corpus.note(loot, id, tier); } }
    }
    return this.records().map(({ id, file, record }) => {
      const named = [...namedIn.get(id) ?? []], asked = [...askedIn.get(id) ?? []];
      // A treasure's use is its price: a gem or a valuable is for selling.
      const sold = this.treasure.includes(file) && typeof record.value === 'number';
      const works = sold || this.working.some(f => record[f] !== undefined);
      // Battle runs the equipped item's starting effects before the first turn (Muster).
      const start = (record.hooks as { onCombatStart?: unknown[] } | undefined)?.onCombatStart;
      const tells = sold || (!!record.slot && !!start?.length) || this.telling.some(f => record[f] !== undefined);
      const m = this.promises.exec(String(record.description ?? '')), promise = m ? (m[1] ?? m[2])!.trim() : undefined;
      const usable = works || asked.length > 0;
      // A promise kept: a mechanic that tells, or the world asking for it by name; a thing that promises nothing and
      // works is aligned too (a sword is for nothing but its weapon).
      const aligned = usable && (!promise || tells || asked.length > 0);
      const tiers = [...loot.get(id) ?? []];
      const placed = named.length > 0 || tiers.length > 0, useful = placed && (tells || asked.length > 0);
      const stages: Stage[] = ['defined', ...usable ? ['usable' as const] : [], ...aligned ? ['aligned' as const] : [],
        ...placed ? ['placed' as const] : [], ...useful ? ['useful' as const] : [],
        ...useful && named.length >= 3 ? ['integrated' as const] : []];
      return { id, file, group: file, name: String(record.name ?? id), stages, asked, named, tiers,
        ...promise ? { promise } : {}, why: this.why(promise, named.length) };
    });
  }
  // The reason a thing lacks each stage.
  private static why(promise: string | undefined, named: number): ItemReading['why'] {
    return { usable: 'no field the rules read, and no condition asks for it',
      aligned: `promises "${promise}", and no mechanic or condition is behind it`,
      placed: 'named by no shop, kit, table or story',
      useful: 'no fight, check or body reads it, and no condition asks for it',
      integrated: `named in ${named} file${named === 1 ? '' : 's'} of stories, places or tables, not three` };
  }
  static counts(readings = this.read()): Record<Stage, number> { return Pipeline.counts(this.stages, readings); }
  // Each stage's count, as ratchets that only rise (ratchets.json's item-pipeline.<stage>).
  static rising(): Record<string, { direction: 'max'; value: number }> {
    return Pipeline.rising('item-pipeline', this.counts());
  }
  static table(readings: ItemReading[]): string {
    return Pipeline.table(readings, this.stages, ['loot', 'only loot'], (r, stage) =>
      stage === 'loot' ? !!r.tiers.length : stage === 'only loot' ? !!r.tiers.length && !r.named.length
        : r.stages.includes(stage as Stage));
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2), readings = ItemPipeline.read();
  console.log(ItemPipeline.table(readings));
  if (args.includes('--items')) {
    const only = args.includes('--file') ? args[args.indexOf('--file') + 1] : undefined;
    for (const r of readings.filter(r => !only || r.file === only)) {
      const last = r.stages.at(-1)!;
      console.log(`${r.file.padEnd(12)} ${r.id.padEnd(24)} ${last.padEnd(10)} named ${String(r.named.length).padStart(3)}`
        + ` asked ${String(r.asked.length).padStart(2)} loot ${r.tiers.join(',') || '-'}`
        + `${r.promise ? `  promises "${r.promise}"` : ''}`);
    }
  }
}
