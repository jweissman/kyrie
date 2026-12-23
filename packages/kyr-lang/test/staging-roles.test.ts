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
  static wrong(bindings: string, when = ''): string | undefined {
    const module = this.module(bindings, when);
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

// A role left to be found as the story comes in (OR-10640; played in test/small/found-roles).
describe('a staging\'s role bound to a variable of its condition', () => {
  const there = ' when at(?who, hall)', found = 'guest bound to ?who.';
  it('is kept as what is to be found, and binds no name', () => {
    const module = House.module(found, there);
    new ModuleCompiler().validate(module);
    expect(module.stagings![0]).toMatchObject({ found: { guest: '?who' }, bindings: {} });
    expect(module.queries.at(-1)).toMatchObject({ name: 'call_begins', parameters: [{ name: 'found_guest' }],
      body: { name: 'at', args: ['found_guest', 'hall'] } });
    expect(module.semantic![0]!.participants).toEqual([{ role: 'at', id: 'hall' }]);
    expect(House.wrong(found, there)).toBeUndefined();
  });
  it('is refused where nothing could fill it', () => {
    expect(House.wrong(found)).toContain('binds guest to ?who, and does not say when');
    expect(House.wrong('guest bound to ?other.', there)).toContain('?other, which its condition does not find');
    expect(House.wrong(found, ' when at(?who, hall) or late()')).toContain('which its condition does not find');
    expect(House.wrong(found, ' when at(hobb, ?who)')).toContain('?who, a place, where guest is a group');
    expect(House.wrong('guest bound to hobb. due bound to ?who.', there)).toContain('due is a query, which no condition finds');
    expect(House.wrong(`${found} due bound to ?who.`, there)).toContain('and due too, and no one takes two parts');
    expect(() => House.module('guest bound to hobb. guest bound to ?who.', there)).toThrow('says guest twice');
  });
});
