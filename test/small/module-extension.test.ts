import { describe, expect, it, spyOn } from 'bun:test';
import { CountryCache } from '../../src/campaign/country-cache';
import { Campaign } from '../../src/campaign/campaign';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Stories } from '../../src/presentation/stories';
import { Digest } from '../../src/session/digest';

// A module installed as a part of another (ModuleExtension, OR-4544): a country's company.kyr, written for whoever
// comes, installed after the country written for no one, under the country's namespace and random identity. Its ids
// and draws are the ones its lines had as one of the host's files: proved on a fragment, the host and its part
// installed one after the other against the same lines as one module. What the host names of its company it stands in
// for (party), and the part's declaration completes it; a line the part tells instead of the host's is lowered on the
// host's as it joins.
const host = `Module host "Host" {
  Place green "the green" is room at 0, 0 outdoors.
  Relation lit(entity). Measure coins(entity).
  Rule warmed when at(party, green) and not lit(green) says "The green is warm." { Assert lit(green). }
  Observe hatch at green when true "A hatch in the grass, shut.".
  Goal false.
}`;
const stand = 'Module host "Host" { Entity party: group "Your company". Goal false. }';
const part = `Module host "Host" {
  Place cellar "the cellar" is room within green at 0, 1 indoors.
  Passage stair "the cellar stair" is stair between green and cellar taking 1 minute.
  Initially Assert lit(cellar). Initially Set coins(cellar) to (3d6).
  Observe hatch_open at green instead of hatch when been(party, cellar) "The hatch stands open on the cellar stair.".
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 4.
  Goal false.
}`;
const shed = `Module host "Host" {
  Place shed "the shed" is room within green at 1, 0 indoors.
  Passage shed_door "the shed door" is door between green and shed.
  Initially Set coins(shed) to 2.
  Rule shed_found when at(party, shed) and lit(cellar) says "Dust and old sacks." { Assert lit(shed). }
  Goal false.
}`;
const manifest = (source: string[]) => JSON.stringify({ version: 1, source, rules: ['world'], globals: ['party'],
  exports: { party: 'party' } });
const campaign = (modules: object[]) => JSON.stringify({ version: 1, name: 'Parts', canon: false, modules,
  party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
const files: Record<string, string> = {
  'parts/host.kyr': host, 'parts/stand.kyr': stand, 'parts/part.kyr': part, 'parts/shed.kyr': shed,
  'parts/whole.json': manifest(['host.kyr', 'part.kyr']),
  'parts/host.json': manifest(['host.kyr', 'stand.kyr']),
  'parts/part.json': manifest(['part.kyr']), 'parts/shed.json': manifest(['shed.kyr']),
  'parts/dice.kyr': 'Module host "Host" { Initially Set coins(green) to (1d6). Goal false. }',
  'parts/dice.json': manifest(['dice.kyr']),
  'parts/all.json': manifest(['host.kyr', 'part.kyr', 'shed.kyr']),
  'parts/whole.campaign.json': campaign([{ id: 'host', bundle: 'whole.json' }]),
  'parts/all.campaign.json': campaign([{ id: 'host', bundle: 'all.json' }]),
  'parts/split.campaign.json': campaign([{ id: 'host', bundle: 'host.json' },
    { id: 'host-part', bundle: 'part.json', under: 'host' }]),
  // A country made once for every life after it (its `country`: what its files are, as its assembler wrote them).
  'parts/ahead.campaign.json': JSON.stringify({ ...JSON.parse(campaign([{ id: 'host', bundle: 'host.json' },
    { id: 'host-part', bundle: 'part.json', under: 'host' }])), country: 'parts' }) };
const source = new OverlayBundleSource(NodeBundleSource.shared, files);
const load = (name: string) => Campaign.load(source.resolve(`parts/${name}.campaign.json`), 'parts', source);
// What a game is, all of it a player or a replay could tell apart: its facts and measures, each creature's state
// (Digest), its people and creatures in their order (the company first), every declaration it has, and what each id
// was drawn by. (The part's entities come after what the host's compiling made of its own, where as one module's
// they had come before it: the golden walk tells no difference, every turn's words, marks and digest the same.)
const read = (c: Campaign) => ({ digest: Digest.of(c), actors: c.actors.map(a => a.id),
  creatures: c.readout.creatures.map(x => `${x.id} ${x.state.hp} ${x.base.level}`),
  entities: c.module.entities.map(e => e.id).sort(), actions: c.module.actions.map(a => a.id).sort(),
  rules: (c.module.rules ?? []).map(r => r.id), told: (c.module.observations ?? []).map(o => JSON.stringify(o)),
  installed: c.installed, seeds: c.installations.map(m => m.seed),
  coins: ['host__cellar', 'host__shed'].map(id => c.world.number({ kind: 'call', name: 'host__coins', args: [id] })) });

describe('a module installed as a part of another', () => {
  it('is what its lines were as one of the host\'s files: its ids, its draws, its company', async () => {
    const whole = read(await load('whole')), split = read(await load('split'));
    expect(split).toEqual(whole);
    expect(split.entities).toContain('host__cellar');
    expect(split.coins[0]).toBeGreaterThan(0);
  });
  it('shares rule declarations across books while their own lands and facts stay local', async () => {
    const c = await load('whole');
    const book = new OverlayBundleSource(source, {
      'parts/shore.json': JSON.stringify({ version: 1, source: ['shore.kyr'], rules: ['world'] }),
      'parts/shore.kyr': `Module shore "Shore" {
        Entity skerry: landkind "the reef". Entity reef_news: fact "The reef is awash.".
        Place sands "the sands" is room at 0, 0 outdoors.
        Goal false.
      }` });
    const shared = () => c.module.entities.filter(e => ['landkind', 'perk', 'tradeclass', 'degree'].includes(e.type)
      || e.id.includes('temper_words_')).map(e => e.id).sort();
    const before = shared();
    for (const id of ['east', 'west']) {
      await c.install({ id, bundle: book.resolve('parts/shore.json'), chapter: true }, book);
      expect(c.module.entities.some(e => e.id === `${id}__reef_news`)).toBe(true);
    }
    expect(shared()).toEqual([...before, 'east__skerry', 'west__skerry'].sort());
    expect(before).toContain('land_river');
    expect(before).toContain('trade_arms');
    expect(before).toContain('by_one');
    expect(before.some(id => id.startsWith('temper_words_'))).toBe(true);
    expect(c.module.entities.some(e => e.type === 'perk')).toBe(true);
  });
  it('keeps a reserved chapter out of the journey until its own goal joins', async () => {
    const start = await load('whole');
    const own = (text: string, chart?: object) => JSON.stringify({ version: 1, source: [text], rules: ['world'], chart });
    const book = new OverlayBundleSource(source, {
      'parts/map.json': own('map.kyr'), 'parts/book.json': own('book.kyr', {
        width: 1, height: 1, cover: 'g', rivers: [], roads: {}, parts: {}, places: { bay: 0 } }),
      'parts/map.kyr': 'Module isle "Isle" { Place bay "the bay" is room at 0, 0 outdoors. '
        + 'Objective aim when true "Find the bay.". Goal false. }',
      'parts/book.kyr': 'Module isle "Isle" { Place bay "the bay" is room at 0, 0 outdoors. '
        + 'Objective aim when true "Find the bay.". Goal true. }' });
    await start.install({ id: 'isle', bundle: book.resolve('parts/map.json'), chapter: true, head: true }, book);
    const c = Campaign.restore(JSON.parse(JSON.stringify(start.save())));
    expect(c.installations.find(i => i.id === 'isle')?.head).toBe(true);
    expect(c.installed).not.toContain('isle');
    expect(Stories.of(c, 'isle__aim')).toBeUndefined();
    expect(c.state.modules?.some(m => m.id === 'isle')).toBe(false);
    expect(() => c.plan('isle')).toThrow('Unknown module');
    await c.install({ id: 'islewhole', under: 'isle', bundle: book.resolve('parts/book.json'),
      chapter: true, whole: true }, book);
    expect(c.installed.filter(id => id === 'isle')).toEqual(['isle']);
    expect(c.module.charts?.isle__region?.places).toEqual({ isle__bay: 0 });
    expect(Stories.of(c, 'isle__aim')?.id).toBe('isle');
    expect(c.state.modules?.find(m => m.id === 'isle')?.outcome).toBe('success');
  });
  it('joins a running campaign as one more of its host\'s files', async () => {
    const c = await load('split');
    await c.install({ id: 'host-shed', bundle: source.resolve('parts/shed.json'), under: 'host' }, source);
    const all = read(await load('all')), joined = read(c);
    expect(joined).toEqual(all);
    expect(c.installations.find(m => m.id === 'host')?.exports).toEqual({ party: 'party' });
  });
  it('comes into a country made ahead for another life as into one made whole for it', async () => {
    // Each life from a source of its own: a campaign loaded again from the same is a copy of the first (LoadCache).
    // Kept by the starts given the same keeping (CountryCache), never by the process: a start given none, or another
    // keeping, makes the country again.
    const installs = spyOn(ModuleBundle, 'load'), life = (name: string, countries?: CountryCache) => {
      const own = new OverlayBundleSource(NodeBundleSource.shared, files);
      return Campaign.loaded(own.resolve('parts/ahead.campaign.json'), 'parts', own,
        { party: [{ name, raceId: 'human', classId: 'warrior' }], ...countries ? { countries } : {} });
    };
    try {
      const whole = read(await life('Bea')), made = installs.mock.calls.length;
      const countries = new CountryCache();
      await life('Ama', countries); installs.mockClear();
      const ahead = read(await life('Bea', countries)), taken = installs.mock.calls.length;
      expect(ahead).toEqual(whole);
      installs.mockClear(); await life('Bea', new CountryCache()); const other = installs.mock.calls.length;
      installs.mockClear(); await life('Bea'); const none = installs.mock.calls.length;
      expect([made, taken, other, none]).toEqual([2, 1, 2, 2]);
    } finally { installs.mockRestore(); }
  });
  it('is refused where it would settle dice after its host has', async () => {
    const c = await load('split');
    await expect(c.install({ id: 'host-dice', bundle: source.resolve('parts/dice.json'), under: 'host' }, source))
      .rejects.toThrow('settles dice after host has');
  });
  it('is refused without its host installed before it', async () => {
    await expect(ModuleBundle.load({ id: 'host-part', bundle: source.resolve('parts/part.json'), under: 'host' },
      { seed: 'parts', vocabulary: CanonVocabulary.context() }, source)).rejects.toThrow('a part of host');
  });
});
