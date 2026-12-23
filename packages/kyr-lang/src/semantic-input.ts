import type { Module } from './module';
import type { SemanticRecord } from './semantic-record';
import { Routes, type RouteSpec } from './routes';
import { Occasions, type OccasionSpec } from './occasions';
import { Promises, type PromiseSpec } from './promises';
import { Stagings, type StagingSpec } from './stagings';
import { Situations, type SituationSpec } from './situations';
import { Riddles, type RiddleSpec } from './riddles';
import { Inferences, type InferenceSpec } from './inferences';
import { MacroUses, type ExpansionSource } from './macro-uses';
import { ModuleGrammar } from './module-grammar';

// The declaration before lowering, in the author's vocabulary. The saved world may travel without
// its files. Read these inputs through the same lowering on return, without installing any of its
// generated rules, facts or actions a second time.
export type SemanticInput = { kind: 'route'; spec: RouteSpec } | { kind: 'occasion'; spec: OccasionSpec }
  | { kind: 'promise'; spec: PromiseSpec } | { kind: 'staging'; spec: StagingSpec }
  | { kind: 'situation'; spec: SituationSpec } | { kind: 'riddle'; spec: Omit<RiddleSpec, 'transitions'> }
  | { kind: 'inference'; spec: InferenceSpec } | { kind: 'expansion'; spec: ExpansionSource };

export class SemanticInputs {
  static read(input: SemanticInput, module = 'source'): SemanticRecord {
    const m: Module = { id: 'source', name: '', description: '', kinds: [], entities: [], relations: [],
      measures: [], queries: [], initial: [], actions: [], goal: { kind: 'boolean', value: false },
      budget: { kind: 'number', value: 0 } };
    switch (input.kind) {
      case 'route': Routes.lower(m, input.spec); break;
      case 'occasion': Occasions.lower(m, input.spec); break;
      case 'promise': Promises.lower(m, input.spec); break;
      case 'staging': Stagings.lower(m, input.spec); break;
      case 'situation': Situations.lower(m, input.spec); break;
      case 'expansion': MacroUses.record(m, input.spec); break;
      case 'inference': Inferences.record(m, input.spec); break;
      case 'riddle': {
        const transitions = Riddles.acts(input.spec, module, ModuleGrammar).map(a => a.transition);
        Riddles.record(m, { ...input.spec, transitions });
        break;
      }
      default: throw new Error('Unknown declaration in the saved module');
    }
    return m.semantic![0]!;
  }
}
