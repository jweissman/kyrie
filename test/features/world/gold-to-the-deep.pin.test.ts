import { describe, expect, it } from 'bun:test';
import { GoldFollower } from '../../support/gold-follower';
import type { Frame } from '../../../src/creation/protocol';
import { QuantityExpeditions } from '../../../scripts/quantity/expeditions';
import type { Choice } from '../../../src/presentation/choice-list';
import type { EngineHost } from '../../../web/engine/engine-host';
import { HexBoundary } from '../../../src/hex-boundary';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold to the deep (the owner's play of 28
// November, afternoon, the third time that day: "I still feel like I'm wandering and can't find a dungeon"; OR-2036,
// OR-2130). Each life the creation page offers in the reference country, begun as the page begins it and played by
// the gold alone (the row drawn in the aim's gold; where none is, the aim taken up, the player's own choice; in a
// talk with nothing gold, leaving it: GoldFollower), stands at the stair under the fallen stones within a dozen acts.
// Where the gold had stopped:
// - the brothers' letter given, the errand's next part was not followed on, and no way out of the shrine was gold
//   (the field path up from the town's heart was no part of the way the stones were told by);
// - the lost sister, on the road in, the same;
// - the debt, at the store: the house its aim sends the company to was known by name and not by its door;
// - come over the hills, at the woodwright's: his question (what brings the company up to the woods) was answered by
//   nothing gold, and the talk was left and taken up again until the walk gave up;
// - and on the old ride the gold went round by the burners' clearing, not up the slope to the stones.
describe('World › Gold to the deep', () => {
  it('leads every life creation offers on s0 to the stair under the stones by gold within twelve acts', async () => {
    const offered = await GoldFollower.offered('s0');
    expect(offered.length).toBeGreaterThanOrEqual(5);
    const walked = [];
    // And at every frame of the way, no row opens the map before one is found (OR-7814: Unmapped).
    const breaches: string[] = [];
    for (const origin of offered) {
      const each = (f: Frame, host: EngineHost) => { breaches.push(...Unmapped.at('s0', origin, f, host)); };
      walked.push(await GoldFollower.walk('s0', origin, GoldFollower.most, each));
    }
    expect(walked.filter(w => !w.reached || w.acts > 12).map(w => `${w.origin} ${w.acts}: ${w.stopped ?? ''}`))
      .toEqual([]);
    expect(breaches).toEqual([]);
  }, 300000);
});

// The coast's first town (settlement archetypes, OR-7590), walked over a pool of coast seeds, never one world pinned:
// every life creation offers is led by the gold alone into the deep under the headland within a dozen acts, never led
// round nor left with nothing to follow (no softlock); and a first expedition by the quantity gate's careful player
// goes down and comes home to the house, standing. Its texts' properties are test/small/fresh-seeds's.
const coasts = ['coast2', 'coast6', 'coast9', 'coast12', 'coast18', 'coast21'];
describe('World › Gold to the deep, on the coast', () => {
  it.each(coasts.map(s => [s]))('leads every life on %s by gold into the deep, and a first expedition home', async seed => {
    const offered = await GoldFollower.offered(seed);
    expect(offered.length).toBeGreaterThanOrEqual(4);
    const walked = [];
    const breaches: string[] = [];
    for (const origin of offered) {
      walked.push(await GoldFollower.walk(seed, origin, GoldFollower.most,
        (f, host) => { breaches.push(...Unmapped.at(seed, origin, f, host)); }));
    }
    expect(breaches).toEqual([]);
    // In the deep: on its stair, or inside it by its second door (the lost sister's way in).
    const inside = (w: Awaited<ReturnType<typeof GoldFollower.walk>>) => w.reached
      || (w.acts <= 12 && /^\d+\. .*: (Into|Down to) /m.test(w.log.join('\n')));
    expect(walked.filter(w => !inside(w) || w.acts > 12).map(w => `${w.origin} ${w.acts}: ${w.stopped ?? ''}`)).toEqual([]);
    const [trip] = await QuantityExpeditions.run(1, { grammar: true }, seed);
    const s = QuantityExpeditions.session!;
    expect([trip!.fell, trip!.rooms > 0, s.campaign.world.related('at').find(r => r.args[0] === 'party')?.args[1]])
      .toEqual([false, true, 'region__s1_taproom']);
  }, 600_000);
});

// No map before one is found (the owner, 5 December: "I also thought we weren't doing maps due to compactification,
// just the compass, since all POIs should be accessible within the current hex"; OR-7814). At a frame no row the
// engine offers opens the map (view:map, a chart, a way across the hex) while the map is not among the surfaces
// earned, and in the reference country it is never earned on the way. Held at every frame of every s0 life followed
// by its gold (test/features/world/gold-to-the-deep), and before any world, by test/small/map-earned's census: no
// origin, calling or background begins a life with a map of the land. (The openings of every life on s1 and s2, a
// world each, three minutes on CI, are retired for that census: what had earned the map at an opening was the gear
// a life began with.) That a dead man's map marks a door in the woods, not the land, and that no level draws the
// map, are test/small/map-earned's and surfaces-earned's, on a fragment.
// And the world map off (the owner's play of 6 December, R1: "the world map layer should be considered disabled until
// everything is in a single hex"; OR-7895, OR-7896): it is earned nowhere, on any seed of the pool; no distant work's
// aim from rumour is held out of the hex the life began in, nor does any row drawn in gold lead out of it (a wanderer
// had been led ten legs off to the Cloudtower, a tower whose door he could not reach).
class Unmapped {
  private static readonly homes = new WeakMap<EngineHost, string | undefined>();
  static flat(cs: readonly Choice[]): Choice[] { return cs.flatMap(c => [c, ...Unmapped.flat(c.children ?? [])]); }
  static offered(f: Frame): Choice[] {
    const r = f.question?.resting;
    return Unmapped.flat([...r?.choices ?? [], ...r?.sections.flatMap(x => x.choices) ?? [],
      ...r?.scene.subjects.flatMap(x => x.choices) ?? [], ...GoldFollower.rows(f).map(x => x.row)]);
  }
  static opens(c: Choice): boolean { return /^view:map(:|$)/.test(c.command ?? '') || c.id === 'view:map'; }
  // What breaches it at one frame: the map earned, a row that opens it, a way or an aim out of the first hex.
  static at(seed: string, origin: string, f: Frame, host: EngineHost): string[] {
    const earned = f.screen.surfaces?.includes('the_map') ? [`${seed} ${origin}: the map earned`] : [];
    const opens = Unmapped.offered(f).filter(Unmapped.opens)
      .map(c => `${seed} ${origin} at ${f.screen.place.name}: ${c.label}`);
    return [...earned, ...opens, ...Unmapped.out(seed, origin, f, host)];
  }
  // What leads out of the life's first hex: an aim held whose places all lie in another, a gold row going to one.
  private static out(seed: string, origin: string, f: Frame, host: EngineHost): string[] {
    const module = host.played?.campaign.module;
    if (!module) { return []; }
    const hex = (id: string) => { const h = HexBoundary.hex(module, id); return h?.includes(':road:') ? undefined : h; };
    if (!Unmapped.homes.has(host)) { Unmapped.homes.set(host, hex(f.screen.place.id)); }
    const home = Unmapped.homes.get(host);
    if (!home) { return []; }
    const away = (ids: string[]) => {
      const hs = ids.map(hex).filter(Boolean);
      return hs.length > 0 && !hs.includes(home);
    };
    // Narrowed 6 December (OR-7932): a distant work's aim from rumour or a fellow traveller (Undertakings.distant).
    const aims = (f.screen.aims ?? []).filter(a => /^region__w\d+_sought$/.test(a.id) && away(a.places ?? [])).map(a => `${seed} ${origin}: aim ${a.id}`);
    const to = (c?: string) => /^travel:(\w+)$/.exec(c ?? '')?.[1] ?? /^go\(\w+,(\w+)\)$/.exec(c ?? '')?.[1];
    const gold = GoldFollower.rows(f).filter(x => x.tone === 'gold' && !!to(x.row.command) && away([to(x.row.command)!]))
      .map(x => `${seed} ${origin} at ${f.screen.place.name}: gold ${x.row.label}`);
    return [...aims, ...gold];
  }
}
