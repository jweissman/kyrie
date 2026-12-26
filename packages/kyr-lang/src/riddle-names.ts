import type { Module } from './module';

// The riddles of a module, by the name their answers know them by (Operator.answers): each has the state of having
// been put (<id>_put), said first of what serves it (Riddles.record).
export class RiddleNames {
  static of(module: Pick<Module, 'semantic'>): ReadonlySet<string> {
    return new Set((module.semantic ?? []).flatMap(r => r.kind === 'riddle' ? r.serves?.slice(0, 1) ?? [] : [])
      .map(c => c.name.replace(/_put$/, '')));
  }
}
