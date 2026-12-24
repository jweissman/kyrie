import type { Module, Predicate } from './module';
import { BoundVariables } from './bound-variables';
import { Stagings, type StagingSpec } from './stagings';

// What a situation of the library asks of a staging, the horizon it is checked within (OR-407, OR-2164): the roles it
// imports, each one's type, the role its place binds, the roles that may be left to the situation's own declaration of
// them, and the values its tables draw. Its host reads it from the situation's manifest; the check is the language's.
export interface SituationRoles {
  imports: readonly string[]; types: Readonly<Record<string, string | undefined>>; at?: string;
  optional?: readonly string[]; drawn: readonly string[];
}
// A staging's roles checked against its situation's (Stagings): every role bound, to one of the module's own of the
// role's type, or left to the situation's default where it has one; no role the situation has not; and every value
// given one its tables draw.
// A role that is a query is bound to a condition: one written in place, or a Query's name. The situation asks it as its
// own Query (due()), whose condition is its default.
export class StagingRoles {
  // What a staging binds: the company, where the situation imports it; its place; and its own bindings.
  static bindings(spec: StagingSpec, roles: SituationRoles): Record<string, string> {
    return { ...roles.imports.includes('party') ? { party: 'party' } : {},
      ...roles.at && !spec.at.startsWith('?') ? { [roles.at]: spec.at } : {}, ...spec.bindings };
  }
  // What it leaves to be found as it comes in, each a variable of its `when`: its place first, where that is one.
  static found(spec: StagingSpec, roles: SituationRoles): Record<string, string> {
    return { ...roles.at ? Stagings.placed(spec, roles.at) : {}, ...spec.found };
  }
  // A staging that asks for any that fits, given the one it is to be (of, its roles): its roles bound to what it binds
  // or, where it does not say, to the module's own of that name and type, and what that one has no role for let go; or
  // the role nothing fills.
  static named(module: Module, spec: StagingSpec, of: string, roles: SituationRoles): StagingSpec | string {
    const named = { ...spec }, sought = spec.found ?? {};
    const bindings: Record<string, string> = {}, found: Record<string, string> = {};
    delete named.any; delete named.found;
    for (const role of roles.imports.filter(r => r !== 'party' && r !== roles.at)) {
      const own = module.entities.find(e => e.id === role)?.type ?? this.word(role, module);
      if (spec.bindings[role]) { bindings[role] = spec.bindings[role]; }
      else if (sought[role]) { found[role] = sought[role]; }
      else if (own && own === roles.types[role]) { bindings[role] = role; }
      else if (!roles.optional?.includes(role)) { return role; }
    }
    return { ...named, of, bindings, ...Object.keys(found).length ? { found } : {} };
  }
  // The first thing wrong with a staging, as Kyr says it, or nothing.
  static wrong(module: Module, spec: StagingSpec, roles: SituationRoles): string | undefined {
    const bound = this.bindings(spec, roles), sought = this.found(spec, roles);
    const extra = [...Object.keys(bound), ...Object.keys(sought)].find(role => !roles.imports.includes(role));
    if (extra) { return `Stage ${spec.id} binds ${extra}, which ${spec.of} has no role for`; }
    for (const role of roles.imports) {
      const to = bound[role], type = roles.types[role], variable = sought[role];
      if (variable) {
        const lost = this.lost(module, { ...spec, found: sought }, { role, variable, type });
        if (lost) { return `Stage ${spec.id} binds ${role} to ${variable}, ${lost}`; }
        continue;
      }
      if (!to && roles.optional?.includes(role)) { continue; }
      if (!to) { return `Stage ${spec.id} leaves ${spec.of}'s role ${role} unbound: say ${role} bound to …`; }
      const found = module.entities.find(e => e.id === to)?.type ?? this.word(to, module);
      if (!found) { return `Stage ${spec.id} binds ${role} to ${to}, which this module does not declare`; }
      if (type && found !== type) {
        return `Stage ${spec.id} binds ${role} to ${spec.conditions?.[role] ? 'a condition' : `${to}, a ${found}`}, `
          + `where ${role} is a ${type}`;
      }
      const asked = found === 'query' && module.queries.find(q => q.name === to)!.parameters.map(p => p.name).join(', ');
      if (asked) {
        return `Stage ${spec.id} binds ${role} to ${to}, which is asked of ${asked}: say of whom, `
          + `${role} bound to ${to}(…)`;
      }
    }
    const given = Object.keys(spec.given).find(key => !roles.drawn.includes(key));
    return given ? `Stage ${spec.id} gives ${given}, which ${spec.of}'s tables do not draw (${roles.drawn.join(', ')
      || 'none'})` : undefined;
  }
  // Why a variable a role is bound to could never fill it: nothing finds it, or what does is of another type.
  private static lost(module: Module, spec: StagingSpec, at: { role: string; variable: string; type?: string }):
    string | undefined {
    const both = Object.entries(spec.found!).find(([role, v]) => role !== at.role && v === at.variable);
    if (both) { return `and ${both[0]} too, and no one takes two parts`; }
    if (!spec.when) { return 'and does not say when: at … when … says who that is'; }
    if (!BoundVariables.binds(spec.when).has(at.variable)) { return 'which its condition does not find'; }
    if (at.type && this.words.includes(at.type)) { return `and ${at.role} is a ${at.type}, which no condition finds`; }
    const other = this.askedOf(module, spec.when, at.variable).find(t => at.type && t !== 'entity' && t !== at.type);
    return other && `a ${other}, where ${at.role} is a ${at.type}`;
  }
  // The type of each parameter a condition asks a variable as.
  private static askedOf(module: Module, p: Predicate, variable: string): string[] {
    if (p.kind === 'and' || p.kind === 'or') {
      return [...this.askedOf(module, p.left, variable), ...this.askedOf(module, p.right, variable)];
    }
    if (p.kind !== 'call') { return []; }
    const types = module.relations.find(r => r.name === p.name)?.types
      ?? module.queries.find(q => q.name === p.name)?.parameters.map(q => q.type) ?? [];
    return p.args.flatMap((a, i) => a === variable && types[i] ? [types[i]] : []);
  }
  // The first of a situation's own roles it declares wrongly, and why: found as the situation is read, so that it is
  // said where the role is declared and not of a host that binds it. A relation, measure or query named as one of the
  // shared rules' would be bound in the shared rules too; and a role that is a query is a Query asked of nothing.
  static misdeclared(situation: Module, roles: SituationRoles, rules: Module):
    { role: string; wrong: string } | undefined {
    for (const role of roles.imports) {
      const type = roles.types[role], shared = this.word(role, rules);
      if (shared && (type ? this.words.includes(type) : !situation.entities.some(e => e.id === role))) {
        return { role, wrong: `The role ${role} is named as the shared rules' own ${shared}: a role needs a name of its own` };
      }
      if (type === 'query' && situation.queries.find(q => q.name === role)?.parameters.length !== 0) {
        return { role, wrong: `The role ${role} is a query, a condition asked of nothing: declare it Query ${role}() means …` };
      }
    }
    return undefined;
  }
  private static readonly words: readonly string[] = ['relation', 'measure', 'query'];
  // A relation, a measure or a query of the module's own, bound as a role is (KX-03): the place's own way of saying it
  // has dealt with what the situation brings (dealt_with bound to sklDangerSettled), which its own acts assert too.
  private static word(name: string, module: Pick<Module, 'relations' | 'measures' | 'queries'>): string | undefined {
    return module.relations.some(r => r.name === name) ? 'relation'
      : module.measures.some(m => m.name === name) ? 'measure'
        : module.queries.some(q => q.name === name) ? 'query' : undefined;
  }
}
