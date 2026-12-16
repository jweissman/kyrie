import { describe, expect, it } from 'bun:test';
import { GoldFollower } from '../../support/gold-follower';
import { EngineHost } from '../../../web/engine/engine-host';
import { Walked } from '../../support/walked';
import type { Frame } from '../../../src/creation/protocol';
import { QuantityExpeditions } from '../../../scripts/quantity/expeditions';
import type { Choice } from '../../../src/presentation/choice-list';
import { ZxHour } from '../../support/zx-hour';
import { ZxWalk } from '../../support/zx-walk';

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
      const each = (f: Frame) => { breaches.push(...Unmapped.at('s0', origin, f)); };
      walked.push(await GoldFollower.walk('s0', origin, GoldFollower.most, each));
    }
    expect(walked.filter(w => !w.reached || w.acts > 12).map(w => `${w.origin} ${w.acts}: ${w.stopped ?? ''}`))
      .toEqual([]);
    expect(breaches).toEqual([]);
  }, 300000);
  // The Spectrum's walk to the stair and down to the first fight (ZxWalk.pick, ZxWalk.below), taken headless over the
  // engine's own rows in the life the first hour walks the town in (ZxHour.life): the lower rung of
  // test/spectrum-hour-browser's census and test/spectrum-browser's stair (OR-8748). The hour had walked a life come
  // for kin, set down on the road into Riverkeep, a hex from the deep its gold never leads to, and wandered the town's
  // ways for its 32 steps without meeting a fight; led by the page's gold, the reference life comes to the stair under
  // the fallen stones and fights below it.
  it('leads the Spectrum\'s walk to the stair under the fallen stones, and to a fight below it', async () => {
    const host = new EngineHost(() => undefined);
    let f = await host.handle({ kind: 'begin', ...ZxHour.life } as never) as Frame;
    const c = () => host.played!.campaign, tried = new Set<string>(), walked: string[] = [];
    // The rows as the Spectrum draws them from the engine's: each with its words, its gold and the command it takes.
    const rows = (f: Frame) => GoldFollower.rows(f).flatMap(x => {
      const command = x.row.command ?? x.row.children?.find(r => r.command)?.command;
      return command ? [{ text: x.row.label, gold: x.tone === 'gold', command }] : [];
    });
    let stair: number | undefined;
    for (let i = 0; i < 32 && stair === undefined; i++) {
      if (ZxWalk.stair(f.screen.place.name)) { stair = i; break; }
      const pick = ZxWalk.pick(rows(f), f.screen.place.name, f.question?.talk ? 'talk' : 'scene', tried);
      walked.push(`${f.screen.place.name}: ${pick.text}`);
      f = await Walked.fought(host, pick.command);
    }
    expect({ stair: stair !== undefined, walked: stair === undefined ? walked : [] })
      .toEqual({ stair: true, walked: [] });
    let fought = false;
    for (let i = 0; i < 20 && !fought && c().running; i++) {
      const from = c().history.length;
      f = await Walked.fought(host, ZxWalk.below(rows(f), false).command);
      fought = c().history.slice(from).some(e => e.combat.some(x => x.type === 'initiative'));
    }
    expect(fought).toBe(true);
    expect(c().running).toBe(true);
  }, 60000);
});

// The coast's first town (settlement archetypes, OR-7590), walked over a pool of coast seeds, never one world pinned:
// every life creation offers is led by the gold alone into the deep under the headland within a dozen acts, never led
// round nor left with nothing to follow (no softlock); and a first expedition by the quantity gate's careful player
// goes down and comes home to the house, standing. Its texts' properties are test/fresh-seeds's.
const coasts = ['coast2', 'coast6', 'coast9', 'coast12', 'coast18', 'coast21'];
describe('World › Gold to the deep, on the coast', () => {
  it.each(coasts.map(s => [s]))('leads every life on %s by gold into the deep, and a first expedition home', async seed => {
    const offered = await GoldFollower.offered(seed);
    expect(offered.length).toBeGreaterThanOrEqual(4);
    const walked = [];
    for (const origin of offered) { walked.push(await GoldFollower.walk(seed, origin)); }
    // In the deep within a dozen acts: on its stair, or inside it by its second door (the lost sister's way in). How
    // far the gold leads on inside is not this count's: since a snare's way is crossed at a risk (OR-8712, the lead's
    // ruling of 19 December), coast21's lost sister, in by act 6, is led past the stair's foot to the great wheel.
    const inside = (w: Awaited<ReturnType<typeof GoldFollower.walk>>) => w.reached ? w.acts <= 12
      : w.log.slice(0, 12).some(l => /^\d+\. .*: (Into|Down to) /.test(l));
    expect(walked.filter(w => !inside(w)).map(w => `${w.origin} ${w.acts}: ${w.stopped ?? ''}`)).toEqual([]);
    const [trip] = await QuantityExpeditions.run(1, { grammar: true }, seed);
    const s = QuantityExpeditions.session!;
    expect([trip!.fell, trip!.rooms > 0, s.campaign.world.related('at').find(r => r.args[0] === 'party')?.args[1]])
      .toEqual([false, true, 'region__s1_taproom']);
  }, 600_000);
});

// A first town's kit heard on the gold's way (OR-8904; the lower rung, each kit on a fragment:
// test/features/world/the-house-hears-the-town.pin). Nine blind bots over three starts holding a kit (shapes2-1219):
// each gold-ignorer met its town's kit, none of the six who followed the gold took one up, and four never heard its
// sign, told only on the green among the town's other noises as a journey crossed it. On four census starts, one for
// each kit, a life come over the hills is followed by its gold alone (GoldFollower.pick) to the house its aim leads to;
// there the kit's sign is told at the board (the line's own id among what the frame says is seen), within four acts,
// and the company knows it. Then the kit is begun from there by the player's own choice, never by gold: the house's
// keeper spoken with, her own question answered, the kit's question found among what can be asked of her and asked, and
// what the kit's first person would have told is known.
const starts: [string, string, string, string, string, string][] = [
  // seed, the kit's installation, the house's line and the sign it teaches, its question, and what asking it teaches
  ['heduduha', 'toll', 'shouting_told', 'shouting', 'trader_chain', 'toll_known'],
  ['tafofuwe', 'trial', 'cry_told', 'cry', 'house_ask', 'charge_known'],
  ['susuvuze', 'debt', 'come_told', 'come_for', 'house_ask', 'terms_known'],
  ['getenujo', 'stranded', 'bellow_told', 'bellow', 'house_ask', 'fed_known']];
describe('World › Gold to the deep, past a first town\'s kit', () => {
  it.each(starts.map(s => [s[0], s[1], s] as const))('%s (%s): told at the house the gold leads to, and begun from there',
    async (seed, kit, [, , line, sign, ask, taught]) => {
    const host = new EngineHost(() => undefined), id = (local: string) => `regions1${kit}__${local}`;
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed, origin: 'wanderer', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const c = () => host.played!.campaign;
    const knows = (local: string) => c().world.test({ kind: 'call', name: 'knows', args: ['party', id(local)] } as never);
    expect(c().installations.some(m => m.id === `regions1${kit}`)).toBe(true);
    const told = (x: Frame) => (x.screen.observed ?? []).some(o => o.id.split('@')[0] === id(line));
    let met: number | undefined;
    for (let n = 0; n <= 4 && met === undefined; n++) {
      if (told(f)) { met = n; break; }
      f = await Walked.fought(host, GoldFollower.pick(f)!.command!);
    }
    expect({ seed, met: met !== undefined, at: f.screen.place.id }).toEqual({ seed, met: true, at: 'region__s1_taproom' });
    expect(knows(sign)).toBe(true);
    // Never led to: nothing gold names the kit.
    expect(GoldFollower.rows(f).filter(x => x.tone === 'gold' && (x.row.command ?? x.row.id).startsWith(`regions1${kit}`)))
      .toEqual([]);
    // Begun from there: the house's keeper spoken with, her own question answered, and the kit's asked.
    f = await Walked.fought(host, 'talk_to(region__s1_innkeeper)');
    const command = (x: { row: { command?: string; id: string } }) => x.row.command ?? x.row.id;
    const pages = new Set<string>();
    for (let n = 0; n < 8 && !knows(taught); n++) {
      const rows = GoldFollower.rows(f), question = rows.find(x => command(x) === id(ask));
      const page = rows.find(x => command(x).startsWith('focus:page:') && !pages.has(command(x)));
      const answer = rows.find(x => !/^(take_leave|focus:)/.test(command(x)));
      const next = question ?? page ?? answer;
      expect({ seed, rows: next ? 'some' : rows.map(x => x.row.label) }).toEqual({ seed, rows: 'some' });
      pages.add(command(next!));
      f = await Walked.fought(host, command(next!));
    }
    expect(knows(taught)).toBe(true);
  }, 60_000);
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
class Unmapped {
  static readonly reference = new Set(['s0', 's1']);
  static flat(cs: readonly Choice[]): Choice[] { return cs.flatMap(c => [c, ...Unmapped.flat(c.children ?? [])]); }
  static offered(f: Frame): Choice[] {
    const r = f.question?.resting;
    return Unmapped.flat([...r?.choices ?? [], ...r?.sections.flatMap(x => x.choices) ?? [],
      ...r?.scene.subjects.flatMap(x => x.choices) ?? [], ...GoldFollower.rows(f).map(x => x.row)]);
  }
  static opens(c: Choice): boolean { return /^view:map(:|$)/.test(c.command ?? '') || c.id === 'view:map'; }
  // What breaches it at one frame: the map earned in the reference country, a row that opens it before it is earned.
  static at(seed: string, origin: string, f: Frame): string[] {
    const earned = !!f.screen.surfaces?.includes('the_map');
    if (earned) { return Unmapped.reference.has(seed) ? [`${seed} ${origin}: the map earned`] : []; }
    return Unmapped.offered(f).filter(Unmapped.opens).map(c => `${seed} ${origin} at ${f.screen.place.name}: ${c.label}`);
  }
}

// Past the stair (OR-8551, the owner, 13 December: on tazegoze the gold led down the stair from the stones, nothing
// was gold at the stair in the dark, and the way back up and the gold down again went round three times): in the dark
// with a light carried, lighting it is the gold step (AimKindle), and the gold goes on into the barrow, never back up.
describe('World › Gold to the deep', () => {
  it('lights what it carries in the dark at the stair, and goes on into the barrow, never back to the stones', async () => {
    const host = new EngineHost(() => undefined), places: string[] = [];
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'tazegoze', origin: 'map', opening: 'none',
      party: [{ name: 'Randal', raceId: 'human', classId: 'warrior' }] }) as Frame;
    for (let i = 0; i < 12 && !/barrow_passage$/.test(f.screen.place.id); i++) {
      places.push(f.screen.place.id);
      const pick = GoldFollower.pick(f);
      expect(pick?.command, `nothing led at ${f.screen.place.id}`).toBeDefined();
      f = await Walked.fought(host, pick!.command!);
    }
    expect(f.screen.place.id).toMatch(/barrow_passage$/);
    const below = places.slice(places.findIndex(p => /_ud$/.test(p)));
    expect(below.some(p => /wood_stones$/.test(p)), places.join(' ')).toBe(false);
  }, 120000);
});
