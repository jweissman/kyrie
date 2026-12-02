import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { PlaySession } from '../../src/session/play-session';
import { Content } from '../../src/content';
import { SchemaFamilies } from '../../src/campaign/schema-families';

// Which schemas could have an act offered on a thing (SchemaFamilies), carried from the operators made before a
// module's (OR-4881): where the module was joined to more, or grew by a thing given, what the families found is kept,
// with the acts appended read alone, and each answer is what families made afresh over the module give. The fells,
// every entity asked of, then the outlaws' hold and folk joined.
describe('the schema families carried to a module joined', () => {
  it('answer for every thing what families made afresh over the joined module answer', async () => {
    const s = await PlaySession.start('test/fixtures/fells/campaign.json', 'families-carried', NodeBundleSource.shared);
    const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
      Content.vocabulary(), 'families-carried');
    const c = s.campaign, before = c.operators.families;
    for (const e of c.module.entities) { before.on(c, [e.id]); before.worded(new Set(), [e.id]); }
    expect(before.searching.size).toBeGreaterThanOrEqual(0);
    for (const id of ['fellHold', 'fellFolk']) {
      await c.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared, false, true);
    }
    const carried = c.operators.families, whole = new SchemaFamilies(c.module);
    expect(carried).not.toBe(before);
    // Carried: what was named and typed before is there before anything is asked of the joined module.
    const found = carried as unknown as { naming: Map<string, unknown>; typing?: Map<string, unknown> };
    expect(found.naming.size).toBeGreaterThan(0);
    expect(found.typing?.size ?? 0).toBeGreaterThan(0);
    for (const e of c.module.entities) {
      expect([e.id, [...carried.on(c, [e.id])]]).toEqual([e.id, [...whole.on(c, [e.id])]]);
      expect([e.id, [...carried.worded(new Set(), [e.id])]]).toEqual([e.id, [...whole.worded(new Set(), [e.id])]]);
    }
    expect([...carried.searching]).toEqual([...whole.searching]);
  }, 20000);
});
