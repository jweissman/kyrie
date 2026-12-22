import { describe, expect, it } from 'bun:test';
import { ModuleCompiler, ModuleParser, SemanticInputs, StagingRoles, type SituationRoles } from 'kyr-lang';

// What a staging binds a situation's roles to, in the language alone (OR-10450): a name, or a condition, which becomes
// a Query of the module's own; checked against what the situation asks of it. test/small/staged-roles installs them.
class House {
  static module(bindings: string, when = '') {
    return ModuleParser.parse(`Module house "A house" { Kind place. Kind group. Kind clock.
      Relation at(group, place). Measure hour(clock). Entity clock: clock "the clock".
      Entity hall: place "the hall". Entity hobb: group "Hobb". Query late() means hour(clock) >= 17.
      Stage call "a caller" of caller at hall${when} { ${bindings} }
      Goal false. }`);
  }
  static readonly roles: SituationRoles = { imports: ['door', 'guest', 'due'], optional: ['due'], at: 'door', drawn: [],
    types: { door: 'place', guest: 'group', due: 'query' } };
  static wrong(bindings: string): string | undefined {
    const module = this.module(bindings);
    return StagingRoles.wrong(module, module.stagings![0]!, this.roles);
  }
}

// What brings one into the world where it is not there at first (OR-10481; played in test/small/awaited-stagings).
describe('a staging that says when', () => {
  it('keeps its condition as a Query of the module\'s own, and in its record what it reads', () => {
    const module = House.module('guest bound to hobb.', ' when at(hobb, hall) and late()');
    new ModuleCompiler().validate(module);
    expect(module.stagings![0]).toMatchObject({ at: 'hall', when: { kind: 'and' } });
    expect(module.queries.at(-1)).toMatchObject({ name: 'call_begins', parameters: [], body: { kind: 'and' } });
    expect(module.semantic![0]!.reads).toEqual(['at', 'late']);
    expect(House.module('guest bound to hobb.').queries.map(q => q.name)).toEqual(['late']);
  });
});

describe('a staging\'s role', () => {
  it('bound to a condition is bound to a Query of the module\'s own, compiled as any is', () => {
    const module = House.module('guest bound to hobb. due bound to late() and at(hobb, hall).');
    new ModuleCompiler().validate(module);
    expect(module.stagings![0]!.bindings).toEqual({ guest: 'hobb', due: 'call_due' });
    expect(module.queries.at(-1)).toMatchObject({ name: 'call_due', parameters: [], body: { kind: 'and' } });
    const record = module.semantic![0]!;
    expect(record.reads).toEqual(['at', 'late']);
    expect(SemanticInputs.read(record.input).reads).toEqual(record.reads);
    expect(House.wrong('guest bound to hobb. due bound to hour(clock) >= 17.')).toBeUndefined();
    expect(House.wrong('guest bound to hobb. due bound to late.')).toBeUndefined();
  });
  it('is left to its default only where the situation has one', () => {
    expect(House.wrong('guest bound to hobb.')).toBeUndefined();
    expect(House.wrong('due bound to late.')).toContain('leaves caller\'s role guest unbound');
  });
  it('is bound once, by a name or by a condition', () => {
    expect(() => House.module('due bound to late. due bound to at(hobb, hall).')).toThrow('says due twice');
  });
});
