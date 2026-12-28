import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { Runner } from '../../src/cli/runner';
import { Itineraries } from '../../src/presentation/itinerary';
import { KyrTemplates } from '../../src/world/kyr-template';
import { ModuleSource } from '../../src/world/kyr-values';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionExplore } from '../../src/world/region-explore';
import { RegionKey } from '../../src/world/region-key';
import { RegionMeetings } from '../../src/world/region-meetings';
import { RegionRovers } from '../../src/world/region-rovers';
import { RegionWoods } from '../../src/world/region-woods';
import type { Settlement } from '../../src/world/region-writer';
import { WorldAssembler } from '../../src/world/world-assembler';

// Explore (OR-8560, DR-381; data/rules/exploring.kyr): an hour off the tracks from the open, and something come of it
// each time, a place not yet known or someone who goes about there, in the turns the country was written with; then no
// Explore, and never a blank. And a place come on is walked back to in one act, and back from it.
const country = `
  Place vale "the vale" is settlement.
  Place green "the green" is room within vale outdoors.
  Place wood "the wood" is site within vale.
  Place eaves "the edge of the wood" is room within wood outdoors.
  Place glade "the glade" is room within wood outdoors.
  Place hollow "the hollow" is room within wood outdoors.
  Place elsewhere "elsewhere" is room.
  Passage up "the path up" is path between green and eaves taking 15 minutes.
  Passage gladeway "the way you found" is path between eaves and glade taking 10 minutes hidden until gladefact.
  Passage hollowway "the way you found" is path between eaves and hollow taking 20 minutes hidden until hollowfact.
  Entity gladefact: fact "The glade is off the edge of the wood.". Entity hollowfact: fact "The hollow is off the edge of the wood.".
  Initially Assert leadsVia(gladefact, up). Initially Assert leadsVia(hollowfact, up).
  Rule glade_come when comesTo(party, gladefact) says "You come to {glade}." teaches gladefact { Retract exploring(party, wood). Assert at(party, glade). }
  Rule hollow_come when comesTo(party, hollowfact) says "You come to {hollow}." teaches hollowfact { Retract exploring(party, wood). Assert at(party, hollow). }
  Person pedlar "a pedlar" at elsewhere { Role "with a pack". Peaceable. }
  Topic pedlar_news with pedlar "Ask what is on the road" when true { Says "'Mud,' says the pedlar.". On discuss { Assert knows(actor, mud). } }
  Entity mud: fact "The road is mud.".
  Entity pedlar_comes: fact "A pedlar comes by.". Initially Assert comesAs(pedlar, pedlar_comes).
  Person wolves "two wolves" at elsewhere { Role "lean and grey". Species wolf. Numbers 2. Temperament territorial. Lair elsewhere. }
  Entity wolves_come: fact "Two wolves stop on the rise.". Initially Assert comesAs(wolves, wolves_come).
  Initially Assert exploredFrom(green, eaves, wood). Initially Assert exploredFrom(eaves, eaves, wood).
  Initially Assert exploredFrom(glade, glade, wood). Initially Assert exploredFrom(hollow, hollow, wood).
  Initially Assert offTrack(wood, gladefact). Initially Assert offTrack(wood, hollowfact).
  Initially Assert goesAbout(wood, pedlar). Initially Assert goesAbout(wood, wolves). Initially Assert perilous(wolves).
  Initially Set exploreTurn(gladefact) to 1. Initially Set exploreTurn(wolves) to 2.
  Initially Set exploreTurn(pedlar) to 3. Initially Set exploreTurn(hollowfact) to 4.
  Company party "You" of 1 at green.
  Goal false.`;
const explore = 'Explore the wood, off its tracks';
const start = (level = 1) => Tiny.start(country, { horizon: ['exploring', 'inhabitants'],
  party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level } as never] });

describe('exploring', () => {
  it('comes on something each time, in the country\'s own turns, and then is not offered', async () => {
    const t = await start();
    // An hour, said on its row among the first four of the page.
    expect(new Runner(t.session).said().offer.primary.find(o => o.label === explore)?.note).toContain('1h');
    await t.play(explore);
    expect(t.where()).toBe('t__glade');
    // What goes about there and is a danger is not come on by one alone at a first level.
    await t.perform(t.journey.choices().find(c => c.label === explore)!.command);
    expect([t.where('t__pedlar'), t.where('t__wolves')]).toEqual(['t__glade', 't__elsewhere']);
    // Whoever is come on leads the page, before the ways on.
    expect(t.glance.offer!.primary[0]?.label).toBe('Talk to a pedlar');
    await t.play(explore);
    expect(t.where()).toBe('t__hollow');
    expect(t.journey.offers(explore)).toBe(false);
  });
  it('comes on a danger too, once the company is fit to meet one', async () => {
    const t = await start(2);
    await t.play(explore, explore);
    expect(t.where('t__wolves')).toBe('t__glade');
  });
  it('leaves a place come on to be walked to in one act, and back from', async () => {
    const t = await start();
    await t.play(explore);
    for (const to of ['t__green', 't__glade', 't__green']) {
      expect(Itineraries.around(t.campaign).map(w => w.id)).toContain(to);
      await Played.leg(t.session, `travel:${to}`);
      expect(t.where()).toBe(to);
    }
  });
});

// The wild beside a first town as its country writes it, in a fragment: the green, the woods (RegionWoods) and what
// there is in them to be come on (RegionExplore), and nowhere else. No world is assembled.
const wild = (seed: string) => {
  const region = WorldAssembler.region(seed, [0, 0]), s = ReferenceSettlement.of(region)!, t = s.id;
  const alone = { ...s, traveller: undefined } as unknown as Settlement;
  const archetype = ReferenceSettlement.archetype(region), far = RegionMeetings.lead(region, s.cell!)?.site.id;
  const shared = [RegionMeetings, RegionRovers].flatMap(r => r.template.sections.filter(x => x.group === 'country')
    .flatMap(x => KyrTemplates.declared(x.lines, {}, 'country')));
  const written = ModuleSource.text([...shared, ...RegionExplore.lines(region, s),
    ...RegionWoods.lines(alone, { w: `${t}_ud`, site: 'the deep', old: 'the makers', archetype })]).join('\n');
  const person = (id: string) => `Person ${t}_${id} "Ida" at ${t}_green { Role "${id}". Ancestry human. Peaceable. }`;
  const facts = far ? [`Place ${far} "a far place" is site.`,
    ...['named', 'found'].map(f => `Entity ${far}_${f}: fact "It is told of.".`)] : [];
  return { archetype: archetype.id, text: [`Place ${t} "Newmeet" is settlement.`,
    `Place ${t}_green "the green" is room within ${t} outdoors.`, `Place ${t}_ud_site "the deep" is site within ${t}.`,
    'Place elsewhere "elsewhere" is room.', person('innkeeper'), person('priest'), ...facts, written,
    `Company party "You" of 1 at ${t}_green.`, 'Goal false.'].join('\n') };
};
const seeds = ['s0', 's2', 's5', 's9', 'talirawe'];

describe('the wild beside the first town', () => {
  it('has something come of the first three explorings in every kind of country', async () => {
    const kinds = new Set<string>();
    for (const seed of seeds) {
      const { archetype, text } = wild(seed);
      kinds.add(archetype);
      const t = await Tiny.start(text, { horizon: ['exploring', 'inhabitants', 'belongings', 'probing', 'conflict', 'growing'] });
      const come = () => t.world.related('roved').length
        + t.world.related('offTrack').filter(r => t.world.test({ kind: 'call', name: 'knows', args: ['party', r.args[1]!] })).length;
      // From the wood's edge: a village's own green has no row for it (DR-510).
      await t.play(`>${t.where()!.replace(/^t__/, '').replace(/_green$/, '_wood_edge')}`);
      for (let n = 1; n <= 3; n++) {
        await t.play('^Explore ');
        expect([seed, n, come()]).toEqual([seed, n, n]);
      }
    }
    expect(kinds.size).toBe(4);
  });
  // Another country in the same land is another deck: neither what is in it nor its order is known by rote.
  it('is not the same in two countries', () => {
    const decks = ['s0', 's1', 's4', 's7', 'pufopude', 'talirawe', 'nuvabefu', 'tazegoze'].map(seed => {
      const region = WorldAssembler.region(seed, [0, 0]), s = ReferenceSettlement.of(region)!;
      return RegionExplore.deck(region, `${RegionKey.of(region)}:${s.id}:explore`).map(f => f.id);
    });
    expect(new Set(decks.map(d => d.join())).size).toBe(decks.length);
    // At least three of each are for anyone, so that a lone first-level's first three are never a blank.
    for (const d of decks) { expect(d.filter(id => !['rwolves', 'wolf'].includes(id)).length).toBeGreaterThanOrEqual(3); }
  });
});
