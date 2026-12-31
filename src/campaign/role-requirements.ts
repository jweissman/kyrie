import { ModuleParser, ModuleCompiler, type Module, type Predicate, type Value, ModuleWriter,
  World } from 'kyr-lang';
import { ModuleExports } from './module-exports';

export interface RoleContract { type: string; conditions?: string[] }
export interface BoundRole { role: string; entity: string; type: string; conditions: Predicate[] }
export class RoleRequirements {
  // optional: the roles left unbound that keep the module's own declaration of them, and so are bound to nothing.
  static bind(roles: Record<string, RoleContract>, imports: Record<string, string>,
    optional: readonly string[] = []): BoundRole[] {
    return Object.entries(roles).filter(([role]) => imports[role] || !optional.includes(role)).map(([role, spec]) => {
      if (!imports[role] || typeof spec.type !== 'string') { throw new Error(`Unbound required role ${role}`); }
      return { role, entity: imports[role]!, type: spec.type,
        conditions: (spec.conditions ?? []).map(text => this.predicate(ModuleParser.predicate(text), imports)) };
    });
  }
  // Whether a world has every one of them so, of what each role is bound to.
  static met(world: World, conditions: readonly string[], imports: Record<string, string>): boolean {
    return conditions.every(text => world.test(this.predicate(ModuleParser.predicate(text), imports)));
  }
  // The same conditions as one thing asked, each role by what it is bound to, or as a variable.
  static asked(conditions: readonly string[], roles: Record<string, string>): Predicate | undefined {
    return conditions.map(text => this.predicate(ModuleParser.predicate(text), roles))
      .reduce<Predicate | undefined>((left, right) => left ? { kind: 'and', left, right } : right, undefined);
  }
  private static value(value: Value, imports: Record<string, string>): Value {
    return ModuleWriter.calls(value, c => ({ ...c, args: c.args.map(id => imports[id] ?? id) }));
  }
  private static predicate(p: Predicate, imports: Record<string, string>): Predicate {
    if (p.kind === 'call') { return { ...p, args: p.args.map(id => imports[id] ?? id) }; }
    if (p.kind === 'not') { return { ...p, value: this.predicate(p.value, imports) }; }
    if (p.kind === 'and' || p.kind === 'or') {
      return { ...p, left: this.predicate(p.left, imports), right: this.predicate(p.right, imports) };
    }
    if (p.kind === 'compare') { return { ...p, left: this.value(p.left, imports), right: this.value(p.right, imports) }; }
    return p;
  }
  // entity: the module's entity of an id (looked up by its index, not by going through the world's every entity).
  static validate(roles: BoundRole[], module: Module, world: World,
    entity: (id: string) => Module['entities'][number] | undefined) {
    for (const role of roles) {
      // A relation, a measure or a query bound as a role (a staging's settled: StagedSituations) is the module's
      // vocabulary.
      const word = ['relation', 'measure', 'query'].includes(role.type)
        && ModuleExports.word(role.entity, module) === role.type;
      if (!word && entity(role.entity)?.type !== role.type) {
        throw new Error(`Role ${role.role} requires ${role.type}: ${role.entity}`);
      }
      for (const condition of role.conditions) {
        new ModuleCompiler().validate({ ...module, actions: [], goal: condition });
        if (!world.test(condition)) { throw new Error(`Unsatisfied requirement for role ${role.role}: ${role.entity}`); }
      }
    }
  }
}
