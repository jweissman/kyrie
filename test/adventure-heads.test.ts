import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Countries } from '../src/world/countries';
import { Provinces } from '../src/world/provinces';
import { AdventureHeads } from '../src/world/adventure-heads';
import type { Campaign } from '../src/campaign/campaign';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';

// An adventure's head (OR-9541): its places, the ways between them and its key face, installed as its province's
// installation; its whole joined later (BundleRequest.whole) leaves the world the whole alone leaves, as sets: every
// entity as declared, every fact, every actor, and as many rules, acts and lines. On an s0 world drawn without heads:
// the Long Man (a purse its head's steward is given by an Initially only the whole holds), Wet Drusilla (a situation
// its whole stages, bound to its exports) and Haywad (a head fitted: data/adventures/heads.json).
const base = NodeBundleSource.shared;
const begun = (async () => {
  AdventureHeads.fitting = true;
  try { return (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']))).journey; }
  finally { AdventureHeads.fitting = false; }
})();
const read = (c: Campaign) => ({
  entities: new Set(c.module.entities.map(e => JSON.stringify(e))),
  facts: new Set([...c.world.view.relations, ...c.world.view.measures].map(f => JSON.stringify(f))),
  actors: new Set(c.actors.map(a => JSON.stringify(a))),
  lists: [c.module.rules?.length, c.module.actions.length, c.module.observations?.length, c.module.queries.length,
    c.module.objectives?.length, c.actors.flatMap(a => a.members).length] });
describe('an adventure installed by its head, then its whole', () => {
  for (const id of ['longman', 'wetdrusilla', 'haywad']) {
    it(`leaves ${id}'s world as its whole alone`, async () => {
      const journey = await begun, install = Provinces.install(id);
      const country = Countries.provinces.find(c => c.id === id)!;
      const request = { id: install, bundle: base.resolve(`data/adventures/${country.bundle}`),
        imports: { party: 'region.party' }, chapter: true as const, within: 'region__region' };
      const whole = journey.session.campaign.copy(), headed = journey.session.campaign.copy();
      await whole.install(request, base, false, false);
      const head = await AdventureHeads.files(base, country);
      const headSource = new OverlayBundleSource(base, head.files);
      await headed.install(AdventureHeads.request(country, head.bundle), headSource, false, false);
      expect(AdventureHeads.headOnly(headed.installations, install)).toBe(true);
      expect(headed.module.entities.some(e => e.id === `${install}__${country.marker}`)).toBe(true);
      await headed.install(AdventureHeads.whole(request), base, false, false);
      expect(AdventureHeads.headOnly(headed.installations, install)).toBe(false);
      whole.refreshProjection(); headed.refreshProjection();
      const a = read(whole), b = read(headed);
      for (const k of ['entities', 'facts', 'actors'] as const) {
        expect([...b[k]].filter(x => !a[k].has(x))).toEqual([]);
        expect([...a[k]].filter(x => !b[k].has(x))).toEqual([]);
      }
      expect(b.lists).toEqual(a.lists);
    }, 30000);
  }
});
