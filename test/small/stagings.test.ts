import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';

// A situation of the library staged from Kyr (OR-2152): `Stage … of <situation> at <place> { role bound to name. }`
// installs the situation as a scenario's module is installed, its roles bound to the module's own, its tables drawn
// by the staging's identity (never the order of anything), and a staging the situation's manifest refuses is an error
// at the staging's line. Proved on the kernel, with a situation of two roles laid over the library.
describe('a situation staged from Kyr', () => {
  const bell = `Module hush "A silent bell" {
  Entity party: group "You".
  Place belfry "the belfry" is room.
  Entity keeper: group "the keeper".
  Entity bell: fact "the bell".
  Relation rung(group).
  Topic ask_bell with keeper "Ask {keeper} why {bell} is silent" when not rung(actor) {
    Says "'{bell} has not rung since the flood,' says {keeper}.".
    On discuss { Assert rung(actor). }
  }
  Goal rung(party).
}`;
  const manifest = { version: 1, source: 'situation.kyr', rules: ['core'], globals: ['party'],
    imports: ['party', 'belfry', 'keeper'], at: 'belfry',
    roles: { party: { type: 'group' }, belfry: { type: 'place' }, keeper: { type: 'group' } },
    generation: { type: 'hush', context: { terrain: 'marsh' }, tables: 'tables.json', templates: 'templates.json' } };
  const tables = { hushBell: { discriminator: 'terrain', groups: {
    marsh: ['the Grandam', 'the Eel Bell', 'the Tide Bell', 'Old Sorrow', 'the Silver Bell', 'Long Tom'],
    moor: ['Long Margery', 'the Peat Bell', 'the Fog Bell', 'Great Hob', 'the Cutters\' Bell', 'Old Dusk'] } } };
  const templates = { hush: { __no_id: true, name: 'A silent bell', creatures: [], actors: { order: [] }, initial: [],
    outcomes: [], labels: '=gen(hush_labels)' }, hush_labels: { __no_id: true, bell: '=lookup(hushBell, #terrain)' } };
  const base = new OverlayBundleSource(NodeBundleSource.shared, {
    'data/situations/hush/module.json': JSON.stringify(manifest), 'data/situations/hush/situation.kyr': bell,
    'data/situations/hush/tables.json': JSON.stringify(tables),
    'data/situations/hush/templates.json': JSON.stringify(templates) });
  const town = (stagings: string) => `Module t "Quillet" {
  Place green "the green" is room at 0, 0 outdoors.
  Company party "You" of 1 at green.
  Person sount "Perpetua Sount" at green { Role "a bell-founder". }
  Person dyce "Ansgar Dyce" at green { Role "the last Warden". }
${stagings}
}`;
  const night = `  Stage night "the night the bell must ring" of hush at green {
    keeper bound to sount.
  }`;
  const moor = `  Stage fog "the fog the bell must call through" of hush at green {
    keeper bound to dyce.
    Given terrain "moor".
  }`;
  const start = (stagings: string, seed = 'tiny') => Tiny.start(town(stagings), { horizon: ['conflict'], base, seed });
  const label = (t: Tiny, id: string) => t.campaign.module.entities.find(e => e.id === id)?.name;

  it('installs the situation after the module, its roles bound to the module\'s own', async () => {
    const t = await start(night);
    expect(t.campaign.installations.map(i => i.id)).toEqual(['t', 'tnight']);
    expect(t.journey.matches('Ask Perpetua Sount why').length).toBe(1);
    await t.play('Ask Perpetua Sount why');
    expect(t.journey.holds('tnight__rung', 'party')).toBe(true);
    // Its record keeps who plays which part.
    expect(t.campaign.module.semantic?.find(r => r.id.endsWith('night'))?.participants)
      .toEqual([{ role: 'at', id: 't__green' }, { role: 'keeper', id: 't__sount' }]);
  }, 10000);

  it('draws its tables by the staging\'s identity, given what is given, whatever else is staged beside it', async () => {
    const alone = await start(night), both = await start(`${moor}\n${night}`), again = await start(`${night}\n${moor}`);
    expect(label(both, 'tnight__bell')).toBe(label(alone, 'tnight__bell')!);
    expect(label(again, 'tnight__bell')).toBe(label(alone, 'tnight__bell')!);
    expect(label(again, 'tfog__bell')).toBe(label(both, 'tfog__bell')!);
    expect(tables.hushBell.groups.marsh).toContain(label(alone, 'tnight__bell')!);
    expect(tables.hushBell.groups.moor).toContain(label(both, 'tfog__bell')!);
    const seeds = await Promise.all(['a', 'b', 'c', 'd', 'e', 'f'].map(s => start(night, s)));
    expect(new Set(seeds.map(t => label(t, 'tnight__bell'))).size).toBeGreaterThan(1);
  }, 10000);

  it('refuses at the staging\'s line a role unbound, unknown or ill-typed, a value its tables do not draw', async () => {
    const refused = async (stage: string) => (await start(stage).then(() => 'loaded', (e: Error) => e.message));
    expect(await refused('  Stage night "a night" of hush at green {\n  }'))
      .toMatch(/site\.kyr:6: Stage night leaves hush's role keeper unbound/);
    expect(await refused('  Stage night "a night" of hush at green {\n    keeper bound to sount.\n    ringer bound to dyce.\n  }'))
      .toMatch(/:6: Stage night binds ringer, which hush has no role for/);
    expect(await refused('  Stage night "a night" of hush at green {\n    keeper bound to nobody.\n  }'))
      .toMatch(/:6: Stage night binds keeper to nobody, which this module does not declare/);
    expect(await refused('  Stage night "a night" of hush at green {\n    keeper bound to green.\n  }'))
      .toMatch(/:6: Stage night binds keeper to green, a place, where keeper is a group/);
    expect(await refused('  Stage night "a night" of hush at green {\n    keeper bound to sount.\n    Given weather "fog".\n  }'))
      .toMatch(/:6: Stage night gives weather, which hush's tables do not draw \(terrain\)/);
    expect(await refused('  Stage night "a night" of nothing-such at green {\n  }'))
      .toMatch(/:6: Stage night stages nothing-such, which is no situation of the library/);
  }, 10000);
});
