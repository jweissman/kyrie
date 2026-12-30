import { SceneMap } from './scene-map';
import { ActionIdentities } from './action-identity';
import { WorldReceipts } from './world-receipts';
import type { Module } from './module';
import { CatalogParser } from './catalog-parser';
import { DeclaredValues } from './declared-values';
import { RecordPhases } from './record-phases';
import { SituationOrder } from './situation-order';
import { ModuleDeclarations } from './module-declarations';
import { Discovery, type DiscoveryDefinition } from './discovery';
import { Spatial } from './spatial';
import { Endings } from './endings';
import { Superseded } from './superseded';
import { Bringing } from './bringing';
import { Makings } from './makings';
import type { VocabularyContext } from './vocabulary';
import { DeclarationSites } from './declaration-sites';
import { SymbolReferences } from './symbol-references';
import type { Call } from './module';
import type { CallSpans } from './reference-spans';
import { ModulePhases, type ParsedUnit, type BoundUnit, type ConformedModule } from './module-phases';

// A module made of its header and its declarations' fields, as a whole parse makes it (ModuleGrammar.Module) and a
// text parsed a declaration at a time does (DeclarationParses): the one way either is made.
export type Field = {
  field: string; value: unknown; typeSpans?: { at: number; end: number }[]; callSpans?: CallSpans[];
};
export class ModuleMade {
  // A module's header and its declarations' fields, each where it begins (by the character) in the text it was read
  // in, made one module; an error in one said where it is (locate). Where each name came from is kept beside it
  // (DeclarationSites).
  static of(context: VocabularyContext, at: ParsedUnit,
    locate: <T>(i: number, run: () => T) => T): ConformedModule {
    return this.conform(context, this.bind(context, at, locate));
  }
  private static bind(context: VocabularyContext, at: ParsedUnit,
    locate: <T>(i: number, run: () => T) => T): BoundUnit {
    const { fields, starts } = at;
    const module: Module = { id: at.id, name: at.name, description: '', kinds: [],
      entities: [], relations: [], measures: [], queries: [], initial: [], actions: [],
      goal: { kind: 'boolean', value: false }, budget: { kind: 'number', value: 10 } };
    const information: DiscoveryDefinition[] = [], singleton = new Set<string>(), into = { information, singleton };
    const sites = new DeclarationSites(module);
    // A module's own kinds come first, wherever they are written, so that its items and people may be of them: the
    // text's and those a generator made as values (DeclaredValues.kinds), in the order their lines were.
    const own = ModuleMade.own(fields, starts);
    sites.together(own.spans, () => CatalogParser.declare(context, module, own.fields,
      (i, run) => own.text[i] === undefined ? run() : locate(own.text[i]!, run)));
    // And what a generator declared for it as values, each where its line was (DeclaredValues).
    DeclaredValues.interleave(starts, { context, module, into },
      i => sites.during({ field: fields[i]!.field, at: starts[i]! }, DeclarationSites.primary(fields[i]!),
        fields[i]!.typeSpans,
        () => locate(i, () => {
          const from = module.rules?.length ?? 0;
          ModuleDeclarations.declare(context, module, fields[i]!, into); Makings.onlyActs(module, from);
        })),
      // A scene's value stands where its script's line was (DeclaredLines, OR-8394): placed as a parsed line is, by
      // its line and column; a generator's, by its generator.
      (d, place) => sites.during({ field: d.kind, at: d.at, ...d.generator.startsWith('scene/') ? {}
        : { generator: d.generator }, ...d.authored ? { authored: d.authored } : {} }, d.name, undefined, place));
    return ModulePhases.bound({ parsed: at, module, information, sites });
  }
  private static conform(context: VocabularyContext, bound: BoundUnit): ConformedModule {
    const { parsed: at, module, information, sites } = bound, { fields, starts } = at;
    const expanded = Discovery.describe(information);
    module.entities.push(...expanded.entities); module.initial.push(...expanded.initial);
    if (expanded.observations.length) { (module.observations ??= []).push(...expanded.observations); }
    Spatial.addEscorts(module); Spatial.addSearches(module); Endings.rank(module, fields);
    Superseded.lower(module, false); Bringing.lower(module);
    // Resolve done(act) before matching incident reads to action writes. These calls
    // can live only in a semantic record, with no rule in the executable module, or in what ends an aim.
    WorldReceipts.settle(module, [...SymbolReferences.situations(module), ...SymbolReferences.ends(module)]);
    SituationOrder.serve(module); RecordPhases.lower(module);
    if (module.settles) { module.rules = module.rules?.map(r => ({ ...r, settles: true })); }
    const calls = new Map<Call, { field: string; start: number; spans: CallSpans }>();
    fields.forEach((f, i) => f.callSpans?.forEach(spans =>
      calls.set(spans.call, { field: f.field, start: starts[i]!, spans })));
    let occurrences = SymbolReferences.of(module);
    if (WorldReceipts.settle(module, occurrences)) { occurrences = SymbolReferences.of(module); }
    const references = occurrences.flatMap((ref, index) => {
      const found = ref.call && calls.get(ref.call);
      const span = found && (ref.argIndex === undefined ? found.spans.name : found.spans.args[ref.argIndex]);
      return found && span ? [{ index, span: { field: found.field, at: found.start + span.at,
        end: found.start + span.end } }] : [];
    });
    module.sites = sites.finish(at.text, references);
    SceneMap.made(at.text, module, context);
    // Its references to acts, each where it was written (a scene script's at the line its author wrote: SceneMap).
    const authored = ModuleMade.authored.bind(ModuleMade, at.text);
    const acts = ActionIdentities.references(module, occurrences, authored);
    // A module that never says what would end it goes on: Goal false is the default, and one file of a module in
    // several files says it for all of them.
    return ModulePhases.conformed(bound, acts);
  }
  // A parse kept by its Kyr, handed to a reader: its references to acts said written in that reader's file (OR-8409),
  // as CompiledModules.filed says a compiled module's records; one script lowers to the same Kyr whichever name it was
  // read by (relative, absolute), and the parse kept had kept its first reader's. Each is placed again as this reader
  // knows the lowering, its line too: its first reader may have known no script for it (OR-10972: the lint's, its map
  // let go among some hundreds of them), another's, or this one with other lines about it (OR-11010).
  static filed<M extends Module>(module: M, text: string): M {
    if (!SceneMap.of(text) || !module.bound?.acts.length) { return module; }
    return { ...module, bound: ActionIdentities.references(module, SymbolReferences.of(module),
      this.authored.bind(this, text)) };
  }
  // The line its author wrote of a line and column of a lowered script's Kyr (SceneMap), where the Kyr is one.
  private static authored(text: string, line: number, column: number, named?: string) {
    const place = SceneMap.at(text, line, column, named);
    return place && { file: place.file, line: place.line, column: place.column };
  }
  // The module's own kinds of thing and of creature, each where it is declared.
  private static kinds(fields: Field[], starts: number[]) {
    return fields.flatMap(({ field, value }, i) => CatalogParser.own(field)
      ? [{ name: (value as { id: string }).id, span: { field, at: starts[i]! } }] : []);
  }
  // The fields the catalog is declared from: the text's, with the kinds made as values among them where their lines
  // were (text: each one's index among the text's fields, none for a value's); and the kinds' sites.
  private static own(fields: Field[], starts: number[]) {
    const values = DeclaredValues.kinds(), able = DeclaredValues.capabilities() as Field[];
    if (!values.length && !able.length) {
      return { fields, text: fields.map((_f, i) => i), spans: ModuleMade.kinds(fields, starts) };
    }
    const all = [...fields.map((f, i) => ({ f, at: starts[i]!, i })),
      ...values.map(v => ({ f: v.field as Field, at: v.at, i: undefined }))].sort((a, b) => a.at - b.at);
    const spans = all.flatMap(({ f, at, i }) => CatalogParser.own(f.field)
      ? [{ name: (f.value as { id: string }).id, span: { field: f.field, at,
        ...i === undefined ? { generator: values.find(v => v.at === at && v.field === f)!.generator } : {} } }] : []);
    // (The capabilities its values name, read with them: CatalogParser.declare.)
    return { fields: [...all.map(x => x.f), ...able], text: [...all.map(x => x.i), ...able.map(() => undefined)],
      spans };
  }
}
