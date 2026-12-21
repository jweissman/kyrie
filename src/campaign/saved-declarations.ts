import { RecordBinding } from './record-binding';
import { SemanticInputs, SemanticRecords, type Module,
  type SemanticInput, type SemanticRecord, type Span, type RecordNames } from 'kyr-lang';

// Only the author's input, where it was read, and the linker symbols travel with a player save.
// An incident's action links come from SituationOrder.serve, which runs across a file's declarations.
// Its conditions, the current phase and the generated transitions are never saved here.
interface Declaration {
  input: SemanticInput; span?: Span; names?: RecordNames; links?: [string, string[]][];
}
export type SavedModule = Module & { declarations?: Declaration[] };

export class SavedDeclarations {
  // A live checkpoint must hand back the same parts on the next turn (KeptGame.still).
  private last?: { records: SemanticRecord[]; declarations: Declaration[] };
  of(module: Module): SavedModule {
    const saved: SavedModule = SemanticRecords.unwritten(module), records = module.semantic;
    if (!records?.length) { return saved; }
    let declarations = this.last?.records === records ? this.last.declarations : undefined;
    if (!declarations) {
      declarations = records.map(r => {
        const links = r.phases.flatMap(p => p.serves ? [[p.id, p.serves] as [string, string[]]] : []);
        return { input: r.input, ...r.span ? { span: r.span } : {}, ...r.names ? { names: r.names } : {},
          ...links.length ? { links } : {} };
      });
      this.last = { records, declarations };
    }
    saved.declarations = declarations;
    return saved;
  }
  static read(saved: SavedModule): Module {
    if (!saved.declarations) { return SemanticRecords.unwritten(saved); }
    const { declarations, ...module } = saved;
    module.semantic = declarations.map(({ input, span, names, links }) => {
      const record = SemanticInputs.read(input, names?.module ?? module.id);
      if (span) { record.span = span; }
      for (const [id, serves] of links ?? []) {
        const phase = record.phases.find(p => p.id === id);
        if (!phase) { throw new Error(`Unknown incident ${id} in ${record.id}`); }
        phase.serves = serves;
      }
      return names ? RecordBinding.bind(record, names) : record;
    });
    return module;
  }
}
