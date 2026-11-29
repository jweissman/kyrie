import type { Module } from './module';
import type { StagingSpec } from './stagings';

// What a situation of the library asks of a staging, the horizon it is checked within (OR-407, OR-2164): the roles it
// imports, each one's type, the role its place binds, and the values its tables draw. Its host reads it from the
// situation's manifest; the check is the language's.
export interface SituationRoles {
  imports: readonly string[]; types: Readonly<Record<string, string | undefined>>; at?: string;
  drawn: readonly string[];
}
// A staging's roles checked against its situation's (Stagings): every role bound, to one of the module's own of the
// role's type, no role the situation has not, and every value given one its tables draw.
export class StagingRoles {
  // What a staging binds: the company, where the situation imports it; its place; and its own bindings.
  static bindings(spec: StagingSpec, roles: SituationRoles): Record<string, string> {
    return { ...roles.imports.includes('party') ? { party: 'party' } : {},
      ...roles.at ? { [roles.at]: spec.at } : {}, ...spec.bindings };
  }
  // The first thing wrong with a staging, as Kyr says it, or nothing.
  static wrong(module: Module, spec: StagingSpec, roles: SituationRoles): string | undefined {
    const bound = this.bindings(spec, roles);
    const extra = Object.keys(bound).find(role => !roles.imports.includes(role));
    if (extra) { return `Stage ${spec.id} binds ${extra}, which ${spec.of} has no role for`; }
    for (const role of roles.imports) {
      const to = bound[role], type = roles.types[role];
      if (!to) { return `Stage ${spec.id} leaves ${spec.of}'s role ${role} unbound: say ${role} bound to …`; }
      const found = module.entities.find(e => e.id === to)?.type ?? this.word(to, module);
      if (!found) { return `Stage ${spec.id} binds ${role} to ${to}, which this module does not declare`; }
      if (type && found !== type) {
        return `Stage ${spec.id} binds ${role} to ${to}, a ${found}, where ${role} is a ${type}`;
      }
    }
    const given = Object.keys(spec.given).find(key => !roles.drawn.includes(key));
    return given ? `Stage ${spec.id} gives ${given}, which ${spec.of}'s tables do not draw (${roles.drawn.join(', ')
      || 'none'})` : undefined;
  }
  // A relation or a measure of the module's own, bound as a role is (KX-03): the place's own way of saying it has dealt
  // with what the situation brings (settled bound to sklDangerSettled), which its own acts assert too.
  private static word(name: string, module: Pick<Module, 'relations' | 'measures'>): string | undefined {
    return module.relations.some(r => r.name === name) ? 'relation'
      : module.measures.some(m => m.name === name) ? 'measure' : undefined;
  }
}
