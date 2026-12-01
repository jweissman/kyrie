import { describe, expect, it } from 'bun:test';
import { ModuleWriter, type Module } from 'kyr-lang';
import { ItemTraits } from '../../src/campaign/item-traits';
import { FieldUse } from '../../src/campaign/field-use';
import { ItemCatalog } from '../../src/item-catalog';
import { Content } from '../../src/content';

// What composing a module looks up, looked up once (OR-5320): the kinds' traits said once each, and what was said
// already not said again; which abilities are safe to use afield found once for the setting, as each one reads.
const call = ModuleWriter.call.bind(ModuleWriter);
function module(...kinds: string[]): Module {
  return { id: 'm', name: 'm', description: '', kinds: [], entities: [],
    relations: ['wearable', 'consumable', 'lightsUp', 'fuel', 'burns', 'itemKind'].map(name => ({ name,
      types: name === 'burns' || name === 'itemKind' ? ['entity', 'entity'] : ['entity'], exclusive: false })),
    measures: [], queries: [], actions: [], goal: { kind: 'boolean', value: false }, budget: ModuleWriter.number(0),
    initial: [...kinds.map((k, i) => ({ kind: 'assert' as const, call: call('itemKind', `thing${i}`, k) })),
      { kind: 'assert', call: call('fuel', 'lamp_oil') }] };
}
const said = (m: Module) => m.initial.filter(c => c.call.name !== 'itemKind')
  .map(c => `${c.call.name}(${c.call.args.join(', ')})`).sort();
describe('what composing a module looks up, looked up once', () => {
  it('says each kind\'s traits once, and nothing said already', () => {
    const catalog = ItemCatalog.among(undefined), m = module('lamp', 'lantern', 'lamp_oil', 'lamp');
    ItemTraits.assert(m, catalog);
    expect(said(m)).toEqual(['burns(lamp, lamp_oil)', 'burns(lantern, lamp_oil)', 'fuel(lamp_oil)']
      .concat(said(m).filter(s => !/^(burns|fuel)/.test(s))).sort());
    expect(said(m).filter(s => s === 'fuel(lamp_oil)')).toHaveLength(1);
    const once = said(m);
    ItemTraits.assert(m, catalog);
    expect(said(m)).toEqual(once);
  });
  it('finds the abilities safe afield as each reads, the first of its id', () => {
    const first = new Map<string, (typeof Content.abilities)[number]>();
    for (const a of Content.abilities) { if (!first.has(a.id)) { first.set(a.id, a); } }
    const safe = [...first.keys()].filter(id => FieldUse.safe(id));
    expect(safe.length).toBeGreaterThan(0);
    expect(safe).toContain('raise_dead');
    expect(FieldUse.safe('fireball')).toBe(false);
    expect(FieldUse.safe('no_such_ability')).toBe(false);
  });
});
