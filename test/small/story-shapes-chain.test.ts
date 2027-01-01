import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { AssemblyChain, type Element } from '../support/assembly-chain';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ScreenViews } from '../../src/presentation/screen-views';
import { WhyProcess } from '../../src/cli/why-process';

// A prototype of the owner's moves (c) and (d) together (28 December; doc/architecture/mission-22/beta/
// story-shapes-findings.md): a lake that may grow a fishing hut, which may grow a fisherman with a history of his own,
// declared in a Kyr template of element kinds (test/fixtures/story-shapes/chain.kyrt); and a table of picayunes keyed
// by element kind (picayunes.kyrt), whose row is a staging of a library situation, the lamp lent and lost, lifted from
// the Grand Tour's Remainder with its people and places made roles (keeper, home, water) bound to this fisherman, at
// this hut, on this lake. Every draw is keyed by the element's own id, so nothing added elsewhere moves it. Rolled,
// found and played to its end in a Tiny world; installed in no real world.
const seeds = Array.from({ length: 40 }, (_, i) => `w${i}`);
const chain = AssemblyChain.read();
// (The lamp is in the library now: data/situations/lent-lamp, OR-10375.)
const base = NodeBundleSource.shared;
const kinds = (grown: Element[]) => grown.map(e => `${e.id}:${e.option}`);
const story = (c: AssemblyChain, seed: string) =>
  c.grow(seed, 'lake').filter(e => e.kind === 'fisherman').map(e => `${e.id}:${c.row(seed, e)?.option}`);
const lamped = (seed: string) => story(chain, seed).some(s => s.endsWith(':lamp'));

describe('a generative chain with picayunes attached by element kind', () => {
  it('grows each element by its own odds, so worlds differ in what a lake has', () => {
    const grown = seeds.map(s => chain.grow(s, 'lake'));
    const has = (kind: string) => grown.filter(g => g.some(e => e.kind === kind)).length;
    // Some lakes have no hut; some huts no fisherman; some fishermen no story; every kind is somewhere.
    expect(has('hut')).toBeGreaterThan(0);
    expect(has('hut')).toBeLessThan(seeds.length);
    expect(has('fisherman')).toBeLessThan(has('hut'));
    expect(seeds.filter(lamped).length).toBeGreaterThan(0);
    expect(seeds.filter(s => story(chain, s).some(x => x.endsWith(':none'))).length).toBeGreaterThan(0);
    // A fisherman stands in the hut he grew from, and his picayune is bound to him, his hut and its lake.
    const seed = seeds.find(lamped)!;
    const kyr = chain.kyr(seed, chain.grow(seed, 'lake'));
    expect(kyr).toContain('at lake_hut { Role "a fisherman');
    expect(kyr).toMatch(new RegExp('Stage lake_hut_fisherman_lamp "[^"]+" of lent-lamp at lake_hut \\{\\s+'
      + 'keeper bound to lake_hut_fisherman\\.\\s+water bound to lake\\.'));
  });

  it('draws by identity: a kind, a spawn or another kind\'s row added moves nothing else', () => {
    const text = AssemblyChain.text('chain.kyrt'), rows = AssemblyChain.text('picayunes.kyrt');
    // A jetty the lake may grow, written before the hut; a row of picayunes for the reeds.
    const more = AssemblyChain.read(text.replace('>> spawns hut 70', '>> spawns jetty 60\n>> spawns hut 70')
      .replace('--- hut', '--- jetty\n  Observe {e} at {lake} as feature when true "A jetty runs out into the water.".\n--- hut'),
    `${rows}\n--- reeds heron 1\n  // A row for the reeds.\n`);
    let jetties = 0;
    for (const s of seeds) {
      const grown = more.grow(s, 'lake');
      jetties += grown.filter(e => e.kind === 'jetty').length;
      expect(kinds(grown.filter(e => e.kind !== 'jetty'))).toEqual(kinds(chain.grow(s, 'lake')));
      expect(story(more, s)).toEqual(story(chain, s));
    }
    expect(jetties).toBeGreaterThan(0);
    // A row added to the fisherman's own group may change his draw, and nothing but his.
    const own = AssemblyChain.read(text, `${rows}\n--- fisherman eels 4\n  // A row of his own kind.\n`);
    for (const s of seeds) { expect(kinds(own.grow(s, 'lake'))).toEqual(kinds(chain.grow(s, 'lake'))); }
    expect(seeds.some(s => story(own, s).join() !== story(chain, s).join())).toBe(true);
  });

  it('is found and played to its end, bound to this fisherman at this lake, its lineage his history', async () => {
    const seed = seeds.find(lamped)!, grown = chain.grow(seed, 'lake');
    const lake = grown[0]!.values.name!, man = grown.find(e => e.kind === 'fisherman')!.values.name!;
    const t = await Tiny.start(chain.kyr(seed, grown), { horizon: [], base, seed, unread: true });
    // Found: the hut is a way from the lake, and the ring is seen there. The two stand beside each other on the map,
    // though neither says where it is (OR-9202).
    await t.play(`To the fishing hut on ${lake}`);
    const { places, edges } = ScreenViews.drawn(t.campaign, t.screen).chart!, a = places[0]!, b = places[1]!;
    expect([places.length, edges.length, Math.abs(a.x - b.x) + Math.abs(a.y - b.y)]).toEqual([2, 1, 1]);
    expect(t.journey.seen()).toContain('an iron ring as wide as a dinner plate');
    await t.play(`Talk to ${man}`, `Ask ${man} about the empty ring`);
    expect(t.journey.latest).toContain(`The lamp from ${man}'s ring was lost off ${lake}`);
    // His history is his own option's, beside the picayune.
    expect(t.journey.matches(`Ask ${man} (how long|whose boat)`).length).toBe(1);
    const record = t.campaign.module.semantic!.find(r => r.kind === 'situation' && r.name.endsWith('lent'))!;
    const phase = () => WhyProcess.phase(t.journey, record)?.id;
    expect(phase()).toBe('lamp');
    expect(t.journey.offers('Hang the lamp')).toBe(false);
    await t.play(`To ${lake}`, 'Dive for the lamp off the stones');
    expect(phase()).toBe('turned');
    await t.play(`To the fishing hut on ${lake}`, 'Hang the lamp in the ring over the door');
    expect(phase()).toBe('done');
    expect(t.journey.latest).toContain(`${man} lights it, stands under it`);
    expect(t.journey.holds('tlakehutfishermanlamp__lampHung', 't__lake_hut_fisherman')).toBe(true);
    // What happened to him is read back from the commands' lineage: each act that moved a record he takes part in.
    const his = t.campaign.history.flatMap(e => e.lineage?.advanced ?? [])
      .filter(a => t.campaign.module.semantic!.find(r => r.id === a.record)?.participants
        .some(p => p.id === 't__lake_hut_fisherman'));
    expect(his.map(a => a.to)).toEqual(['lamp', 'turned', 'done']);
  }, 10000);
});
