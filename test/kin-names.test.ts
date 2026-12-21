import { describe, expect, it } from 'bun:test';
import { WorldDrawings } from '../src/world/world-drawings';
import { Communities } from '../src/world/community/community';
import { StoryPeople } from '../src/world/story-people';
import { ModuleBundle } from '../src/campaign/module-bundle';
import type { Region } from '../src/world/region-writer';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import type { CreatureStore } from '../src/creature-store';
import { GeneratedWorld } from './support/generated';
import { Played } from './support/played';

// The family come home to are not called by the protagonist's own name (the fresh playtest of 7 November): a dwarf
// warrior Harbek came home to kite's second town to a brother Harbek, and with two of the company called alike, the
// shops' "Buy … for Harbek" could not be told apart and nothing on their counters could be bought.
describe('the family come home to', () => {
  it('keep their names and the inn animals their looks when a settlement is renamed', async () => {
    const base = NodeBundleSource.shared, { region } = await WorldDrawings.of('kite', base);
    const renamed = { ...region, settlements: region.settlements.map(s => ({ ...s, name: `Renamed ${s.id}` })) };
    const animals = (r: Region) => r.settlements.flatMap(s => Communities.plan(r, s).animals.map(a => [a.id, a.seen]));
    expect(animals(region).length).toBeGreaterThan(0);
    expect(animals(renamed)).toEqual(animals(region));
    for (const story of ['drover', 'fever']) {
      const root = `data/goings-on/${story}/`, manifest = JSON.parse(await base.read(root + 'module.json'));
      const tables = await base.read(root + manifest.generation.tables);
      const templates = await base.read(root + manifest.generation.templates);
      const families = (r: Region) => r.settlements.map(s => {
        const context = StoryPeople.folk({ bindings: { town: s.id } }, r);
        const cast = ModuleBundle.generated(manifest, [tables, templates], 'kite', context).casting;
        return Object.values(cast ?? {}).map(person => person.name);
      });
      const before = families(region);
      expect(before.every(names => names.length === 2 && names.every(Boolean))).toBe(true);
      expect(families(renamed)).toEqual(before);
    }
  });
  it('are named apart from the one who comes home, and the shop sells to them', async () => {
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared,
      { origin: 'kin', party: [{ name: 'Harbek', raceId: 'dwarf', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'kite', w.source);
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const kin = ['drover__wife', 'drover__son'].flatMap(g => s.campaign.state.inhabitants[g] ?? [])
      .map(id => store.get(id).name);
    expect(kin.length).toBe(2);
    expect(kin).not.toContain('Harbek');
    GeneratedWorld.put(s, 's1_general');
    await Played.leg(s, 'wait');
    expect(PlayerView.choices(s.campaign).some(c => /^Buy a blanket for Harbek/.test(c.choice.name))).toBe(true);
  }, 120000);
});
