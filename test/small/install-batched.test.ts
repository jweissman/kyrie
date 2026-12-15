import { describe, expect, expectTypeOf, it, spyOn } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { PlaySession } from '../../src/session/play-session';
import { Digest } from '../../src/session/digest';
import { Content } from '../../src/content';
import type { CampaignInstance } from '../../src/campaign/definition';
import type { InstalledInstance } from '../../src/campaign/installed-instance';
import type { ModuleInstallations } from '../../src/campaign/module-installations';

// Modules joined to the world as one batch (OR-5060: a crossing into the country beyond installs its modules so, the
// road in last): those before the last neither project nor settle as they come, and the last projects once, over the
// actors the batch touched, and settles the world's rules once. The world after it is the world after the same modules
// installed one by one, each projected and settled as it came: fact for fact, in the same order, the same digest.
// The fells with the outlaws' hold and folk joined (the fragment of kite's two crossings, whose whole-world spec
// was retired on 16 December for this one).
// Each count is the campaign's own (a projection of its world's module, a settling of it): a spec run before in the
// same process leaves work behind it, a start made ready or a placement taken up a moment after its last frame
// (EngineStarts.readying, EngineTakeUp.at), which, under load, came as these were installing and was counted with
// them (twice on 18 December, 4 for 2 and 3 for 1). Another life's install is kept under way beside them, for that.
const fixture = 'test/fixtures/fells/campaign.json', outlawed = 'test/fixtures/fells/outlaws.campaign.json';
async function joined(batched: boolean) {
  const fells = await PlaySession.start(fixture, 'install-batched', NodeBundleSource.shared);
  const outlaws = await ModuleBundle.campaign(outlawed, NodeBundleSource.shared, Content.vocabulary(), 'install-batched');
  const c = fells.campaign, mine = { projections: 0, settles: 0 };
  const project = CreatureFacts.project.bind(CreatureFacts), settle = CampaignTick.settle.bind(CampaignTick);
  const projected = spyOn(CreatureFacts, 'project').mockImplementation((world, ...rest) => {
    if (world.module === c.module) { mine.projections++; }
    return project(world, ...rest);
  });
  const settled = spyOn(CampaignTick, 'settle').mockImplementation(host => {
    if (host === c) { mine.settles++; }
    settle(host);
  });
  try {
    const ids = ['fellHold', 'fellFolk'];
    for (const [i, id] of ids.entries()) {
      await c.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared, false,
        !batched || i === ids.length - 1);
    }
    return { c, ...mine };
  } finally { projected.mockRestore(); settled.mockRestore(); }
}
// Another life joining the outlaws' hold meanwhile, as a spec before had left a start under way.
async function beside() {
  const other = await PlaySession.start(fixture, 'install-batched-beside', NodeBundleSource.shared);
  const outlaws = await ModuleBundle.campaign(outlawed, NodeBundleSource.shared, Content.vocabulary(),
    'install-batched-beside');
  await other.campaign.install(outlaws.modules.find(m => m.id === 'fellHold')!, NodeBundleSource.shared);
}
describe('modules joined as one batch', () => {
  it('populates only an installed instance', () => {
    expectTypeOf<Parameters<typeof ModuleInstallations.populate>[0]>().toEqualTypeOf<InstalledInstance>();
    expectTypeOf<CampaignInstance>().not.toMatchTypeOf<InstalledInstance>();
  });
  it('project and settle once, coming to the world installed one by one comes to', async () => {
    const meanwhile = beside(), one = await joined(false), batch = await joined(true);
    await meanwhile;
    expect(one.projections).toBe(2);
    expect(one.settles).toBe(2);
    expect(batch.projections).toBe(1);
    expect(batch.settles).toBe(1);
    expect(batch.c.installed).toEqual(one.c.installed);
    expect(batch.c.world.describe()).toEqual(one.c.world.describe());
    expect(Digest.of(batch.c)).toBe(Digest.of(one.c));
  }, 20000);
});
