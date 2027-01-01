import { ModuleLine } from 'kyr-lang';
import { describe, expect, it, spyOn } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { PlaySession } from '../../src/session/play-session';
import { Content } from '../../src/content';
import { CreatureDeclared } from '../../src/campaign/creature-declared';
import { Tempers } from '../../src/campaign/tempers';
import { DeclaredJoined } from '../../src/campaign/declared-joined';
import { Redeclared } from '../../src/campaign/redeclared';

// What a creature's projection reads of a module joined from one already read is that one's with what the join added
// (OR-127): the same as read whole, entry for entry and in the same order, and not read whole again. The fells with
// the outlaws' hold and folk joined (install-batched's fragment): each join's module is the last's, extended.
const fixture = 'test/fixtures/fells/campaign.json';
async function joined(begun: () => void) {
  const fells = await PlaySession.start(fixture, 'declared-joined', NodeBundleSource.shared);
  const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
    Content.vocabulary(), 'declared-joined');
  const c = fells.campaign, modules = [c.module];
  CreatureDeclared.of(c.module); Tempers.words(c.module); begun();
  for (const id of ['fellHold', 'fellFolk']) {
    await c.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared, false, true);
    modules.push(c.module);
  }
  return { modules, catalog: c.catalog };
}
describe('what a projection reads of a module joined', () => {
  it('is what the module it was joined from declared with what the join added, as read whole', async () => {
    const made = spyOn(DeclaredJoined, 'made');
    try {
      const { modules, catalog } = await joined(() => made.mockClear()), last = modules.at(-1)!;
      expect(ModuleLine.descends(last, ModuleLine.mark(modules[0]!))).toBe(true);
      // Each join's carried, none read whole.
      expect(made.mock.calls.length).toBe(0);
      made.mockClear();
      for (const m of modules) {
        const carried = CreatureDeclared.of(m), whole = DeclaredJoined.made(m.entities, m.relations, m.measures);
        expect(carried).toEqual(whole);
        expect([...carried.references]).toEqual([...whole.references]);
        expect([...carried.callings]).toEqual([...whole.callings]);
        expect(carried.items.map(e => e.id)).toEqual(whole.items.map(e => e.id));
      }
      // Each carried, none read whole but the oracle's own.
      expect(made.mock.calls.length).toBe(modules.length);
      CreatureDeclared.afresh = true;
      try {
        expect(Tempers.words(last, true)).toEqual(Tempers.words({ ...last }, true));
        expect(Redeclared.between(modules[0]!, last, catalog))
          .toEqual(Redeclared.between({ ...modules[0]! }, { ...last }, catalog));
      } finally { CreatureDeclared.afresh = false; }
    } finally { made.mockRestore(); }
  }, 20000);
});
