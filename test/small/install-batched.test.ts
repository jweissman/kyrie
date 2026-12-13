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
const fixture = 'test/fixtures/fells/campaign.json';
async function joined(batched: boolean) {
  const fells = await PlaySession.start(fixture, 'install-batched', NodeBundleSource.shared);
  const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', NodeBundleSource.shared,
    Content.vocabulary(), 'install-batched');
  const c = fells.campaign, projected = spyOn(CreatureFacts, 'project'), settled = spyOn(CampaignTick, 'settle');
  try {
    const ids = ['fellHold', 'fellFolk'];
    for (const [i, id] of ids.entries()) {
      await c.install(outlaws.modules.find(m => m.id === id)!, NodeBundleSource.shared, false,
        !batched || i === ids.length - 1);
    }
    return { c, projections: projected.mock.calls.length, settles: settled.mock.calls.length };
  } finally { projected.mockRestore(); settled.mockRestore(); }
}
describe('modules joined as one batch', () => {
  it('populates only an installed instance', () => {
    expectTypeOf<Parameters<typeof ModuleInstallations.populate>[0]>().toEqualTypeOf<InstalledInstance>();
    expectTypeOf<CampaignInstance>().not.toMatchTypeOf<InstalledInstance>();
  });
  it('project and settle once, coming to the world installed one by one comes to', async () => {
    const one = await joined(false), batch = await joined(true);
    expect(one.projections).toBe(2);
    expect(one.settles).toBe(2);
    expect(batch.projections).toBe(1);
    expect(batch.settles).toBe(1);
    expect(batch.c.installed).toEqual(one.c.installed);
    expect(batch.c.world.describe()).toEqual(one.c.world.describe());
    expect(Digest.of(batch.c)).toBe(Digest.of(one.c));
  }, 20000);
});
