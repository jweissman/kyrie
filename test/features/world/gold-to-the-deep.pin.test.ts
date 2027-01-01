import { describe, expect, it } from 'bun:test';
import { GoldFollower } from '../../support/gold-follower';
import { EngineHost } from '../../../web/engine/engine-host';
import { Walked } from '../../support/walked';
import type { Frame } from '../../../src/creation/protocol';
import type { Choice } from '../../../src/presentation/choice-list';
import { CoastLed } from '../../support/coast-led';
import { ZxHour } from '../../support/zx-hour';
import { ZxWalk } from '../../support/zx-walk';
import { HouseKit } from '../../support/house-kit';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold to the deep (the owner's play of 28
// November, afternoon, the third time that day: "I still feel like I'm wandering and can't find a dungeon"; OR-2036,
// OR-2130). Each life the creation page offers in the reference country, begun as the page begins it and played by
// the gold alone (the row drawn in the aim's gold; where none is, the aim taken up, the player's own choice; in a
// talk with nothing gold, leaving it: GoldFollower), and the one fight that holds its way taken, stands within a dozen
// acts in the founder's vault under the village's church, whose broken wall opens on the deep, or at the stair under
// the fallen stones (DR-510, 28 December; to the stair alone, by the woods, until then).
// Where the gold had stopped:
// - the brothers' letter given, the errand's next part was not followed on, and no way out of the shrine was gold
//   (the field path up from the town's heart was no part of the way the stones were told by);
// - the lost sister, on the road in, the same;
// - the debt, at the store: the house its aim sends the company to was known by name and not by its door;
// - come over the hills, at the woodwright's: his question (what brings the company up to the woods) was answered by
//   nothing gold, and the talk was left and taken up again until the walk gave up;
// - and on the old ride the gold went round by the burners' clearing, not up the slope to the stones.
describe('World › Gold to the deep', () => {
  it('leads every life creation offers on s0 into the vault under the church, or down to the stair, by gold within twelve acts', async () => {
    const offered = await GoldFollower.offered('s0');
    expect(offered.length).toBeGreaterThanOrEqual(5);
    const walked = [];
    // And at every frame of the way, no row opens the map before one is found (OR-7814: Unmapped).
    const breaches: string[] = [], keepers = new Set<string>();
    for (const origin of offered) {
      const each = (f: Frame) => {
        breaches.push(...Unmapped.at('s0', origin, f));
        const keeper = f.screen.people.find(p => p.id === 'region__s1_innkeeper');
        if (keeper) { keepers.add(keeper.name.split(', ')[0]!); }
      };
      walked.push(await GoldFollower.walk('s0', origin, GoldFollower.most, each));
    }
    expect(walked.filter(w => !w.reached || w.acts > 12).map(w => `${w.origin} ${w.acts}: ${w.stopped ?? ''}`))
      .toEqual([]);
    expect(breaches).toEqual([]);
    // A debt's aim says to ask the innkeeper at his house about the old woods, and he is asked before they are gone
    // into: it had been led off the green to their edge, and straight back to him (CompanyRecall.toward).
    const debt = walked.find(w => w.origin === 'debt')!.log, first = (words: RegExp) => debt.findIndex(l => words.test(l));
    const asked = new RegExp(`: Talk to ${[...keepers].join('|')}$`);
    expect(keepers.size).toBe(1);
    expect(first(asked), debt.join('\n')).toBeGreaterThan(0);
    expect(first(/: (Into the old woods|To the fallen stones)/)).toBeGreaterThan(first(asked));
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
    // What a talk is left by after them, a cross in the console line (ZxWalk.away).
    const rows = (f: Frame) => [...GoldFollower.rows(f).flatMap(x => {
      const command = x.row.command ?? x.row.children?.find(r => r.command)?.command;
      return command ? [{ text: x.row.label, gold: x.tone === 'gold', command }] : [];
    }), ...[GoldFollower.leave(f)].flatMap(l =>
      l?.command ? [{ text: l.label, gold: false, command: l.command }] : [])];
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

// The coast's first town (settlement archetypes, OR-7590), over coast seeds and never one world pinned: every life
// creation offers is led by the gold alone into the deep under the headland within a dozen acts, and a first expedition
// by the quantity gate's careful player goes down and comes home to the house, standing. Its texts' properties are
// test/fresh-seeds's. A coast's country is drawn one of two deeps, the sea-halls or the drowned cisterns, and one of
// three ways to it, by the gully, the strand or the cliff: coast12 is the halls by the strand, and coast18 the cisterns
// down the cliff, the two with nothing drawn alike (DR-510; six coasts were walked till 28 December, every life of each
// in the deep within the dozen). coast12 is each night's, and coast18 the week's (test/more-countries), whose deep
// test/first-deep-held reads each night.
describe('World › Gold to the deep, on the coast', () => {
  it('leads every life on coast12 by gold into the deep, and a first expedition home', () => CoastLed.down('coast12'),
    600_000);
});

// A first town's kit heard at its house (OR-8904; the lower rung, each kit on a fragment:
// test/features/world/the-house-hears-the-town.pin). Nine blind bots over three starts holding a kit (shapes2-1219):
// each gold-ignorer met its town's kit, none of the six who followed the gold took one up, and four never heard its
// sign, told only on the green among the town's other noises as a journey crossed it. On four census starts, one for
// each kit, a life come over the hills goes by the road to the country's town, where the kits are since a life begins
// in a village (DR-510, 28 December: its gold had led to the house until then); there the kit's sign is told at the
// board (the line's own id among what the frame says is seen) as it comes in, and the company knows it. Then the kit
// is begun from there by the player's own choice, never by gold: the house's keeper spoken with, her own question
// answered, the kit's question found among what can be asked of her and asked, and what the kit's first person would
// have told is known.
describe('World › Gold to the deep, past a first town\'s kit', () => {
  it('tells each kit at the town\'s house to whoever comes in, and begins it there on four starts', async () => {
    for (const start of HouseKit.starts) { await HouseKit.walk(start); }
  }, 120_000);
});
// No map before the fourth level (the owner, 24 December: "there's basically no way to access world map before level
// 4"; DR-409, OR-11254). At a frame no row the engine offers opens the map (view:map, a chart, a way across the hex)
// while the map is not among the surfaces earned, and in the reference country it is not earned on the way to the first
// deep. Held at every frame of every s0 life followed by its gold (test/features/world/gold-to-the-deep). That the map
// comes with that level alone, by nothing found or bought, is test/small/map-earned's, on a fragment.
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
  it('lights what it carries in the dark under the church, and goes on into the barrow, never back up', async () => {
    const host = new EngineHost(() => undefined), places: string[] = [];
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'tazegoze', origin: 'map', opening: 'none',
      party: [{ name: 'Randal', raceId: 'human', classId: 'warrior' }] }) as Frame;
    // Sixteen acts: by the green, where he is led to somebody who would go down with him, and the crypt (DR-510), where
    // the light is first and the dead cat on the founder's slab is fought.
    let lit: string | undefined;
    for (let i = 0; i < 16 && !/barrow_passage$/.test(f.screen.place.id); i++) {
      places.push(f.screen.place.id);
      const pick = GoldFollower.pick(f) ?? GoldFollower.fight(f);
      if (/^light_item/.test(pick?.command ?? '')) { lit ??= f.screen.place.id; }
      expect(pick?.command, `nothing led at ${f.screen.place.id}`).toBeDefined();
      f = await Walked.fought(host, pick!.command!);
    }
    expect(f.screen.place.id).toMatch(/barrow_passage$/);
    expect(lit).toBe('region__s1_crypt');
    const below = places.slice(places.findIndex(p => /_ud$/.test(p)));
    expect(below.some(p => /_(wood_stones|crypt\w*)$/.test(p)), places.join(' ')).toBe(false);
  }, 120000);
});
