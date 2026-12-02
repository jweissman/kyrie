import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { PlaySession } from '../../src/session/play-session';
import { Content } from '../../src/content';
import { OperatorTables } from '../../src/campaign/operator-tables';
import type { Operators } from '../../src/campaign/operators';

// What the operators look up by id (labels, schemas, each entity's type and order), carried from the operators made
// before to a module joined from theirs (OR-6681): the fells, then the outlaws' hold and folk joined one by one. Each
// carried table is, entry for entry (in order, but the labels, which are only looked up), what tables made whole over
// the module hold.
const tables = (o: Operators) => (o as unknown as { tables: OperatorTables }).tables;
// The labels are only looked up (get, has: ActionSchemas), so held as a set of entries; the rest in their order too
// (the schemas are walked in it).
const same = (a: OperatorTables, b: OperatorTables) => {
  const sorted = (m: Map<string, string>) => [...m.entries()].sort(([x], [y]) => x < y ? -1 : x > y ? 1 : 0);
  expect(sorted(a.labels)).toEqual(sorted(b.labels));
  for (const k of ['schemas', 'types', 'order'] as const) {
    expect([k, [...a[k].entries()]]).toEqual([k, [...b[k].entries()]]);
  }
};
describe('the operators\' tables carried to a module joined', () => {
  it('hold what tables made whole over the joined module hold', async () => {
    const s = await PlaySession.start('test/fixtures/fells/campaign.json', 'operator-tables', NodeBundleSource.shared);
    const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
      Content.vocabulary(), 'operator-tables');
    const c = s.campaign;
    expect(tables(c.operators).carried).toBe(false);
    for (const id of ['fellHold', 'fellFolk']) {
      await c.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared, false, true);
      const carried = tables(c.operators);
      expect(carried.carried).toBe(true);
      OperatorTables.carrying = false;
      try { same(carried, OperatorTables.of(c.module, carried)); } finally { OperatorTables.carrying = true; }
    }
  }, 20000);
  it('are made whole where a label read before names what a join could add', () => {
    const m = { entities: [{ id: 'a', type: 'thing', name: '{b}\'s cup' }], initial: [], actions: [] };
    const before = OperatorTables.of(m as never);
    const joined = { ...m, entities: [...m.entities, { id: 'b', type: 'person', name: 'Wenna' }] };
    const after = OperatorTables.of(joined as never, before);
    expect(after.carried).toBe(false);
    expect(after.labels.get('a')).toBe('Wenna\'s cup');
  });
  it('carry a join\'s appended alone, a pronoun and a {ref} to what was there resolved', () => {
    const m = { entities: [{ id: 'a', type: 'person', name: 'Wenna' }], initial: [], actions: [] };
    const before = OperatorTables.of(m as never);
    const joined = { ...m, entities: [...m.entities, { id: 'c', type: 'thing', name: '{a}\'s cup' }],
      initial: [{ kind: 'assert', call: { name: 'pronouns', args: ['a', 'she'] } }] };
    const after = OperatorTables.of(joined as never, before);
    expect(after.carried).toBe(true);
    OperatorTables.carrying = false;
    try { same(after, OperatorTables.of(joined as never)); } finally { OperatorTables.carrying = true; }
    expect(after.labels.get('c')).toBe('Wenna\'s cup');
    expect(after.order.get('c')).toBe(1);
  });
});
