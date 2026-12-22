import { afterAll, describe, expect, it, spyOn } from 'bun:test';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import type { BundleSource } from '../../src/campaign/bundle-source';
import { Creation } from '../../web/engine/creation';

// What a drawn world's start waits for (OR-1138): the texts read while a life is made are the country's and what the
// world begins with, never those of a placement it holds back (PendingPlacements), whose texts are read as it is
// taken up. All of them read had been over half the wait for the texts.
describe('the texts read ahead of a start', () => {
  const read = spyOn(ModuleBundle, 'warm');
  afterAll(() => read.mockRestore());
  const warmed = async (campaign: object) => {
    const paths: string[] = [];
    read.mockImplementation((_, path) => { paths.push(path); return Promise.resolve(); });
    const source = { read: () => Promise.resolve(JSON.stringify(campaign)), resolve: (path: string) => path };
    await Creation.warm('campaign.json', source as unknown as BundleSource);
    return paths;
  };
  const modules = ['town/module.json', 'fair/module.json', 'country/region/module.json', 'circus/module.json']
    .map(bundle => ({ id: bundle.split('/')[0]!, bundle }));
  it('leave out what the world may hold back, by its scenarios or its kits, the country read first', async () => {
    expect(await warmed({ modules, lazy: [{ id: 'fair', modules: ['fair'] }],
      composition: { lazy: [{ id: 'circus', modules: ['circus'] }] } }))
      .toEqual(['country/region/module.json', 'town/module.json']);
  });
  it('are every one of a world that holds nothing back', async () => {
    expect(await warmed({ modules })).toHaveLength(modules.length);
  });
});
