import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { ModuleSource } from '../../src/world/kyr-values';
import { ScenarioWord } from '../../src/world/scenario-word';
import { Tiny } from '../support/tiny';

// Come back to a place, a company is not told again what it knows well (the first hours' census, 25 December): a trap
// it made safe itself, which had been said to be so at each end of its way and in every room beside it, eight times in
// four first hours; nor a creature's looks where it has met it before ("Each is a decaying body with vacant eyes and
// stiff movements.", seven times).
const world = `
  Place yard "the yard" is room outdoors.
  Place shed "the shed" is room indoors.
  Passage gate "the gate" is path between yard and shed taking 2 minutes.
  Company party "You" of 1 at yard.
  Hazard gate_trap "the tripwire" means "Deal (1d4) piercing damage to ally unless dexterity save against (12).".
  Thing gate_snare "the tripwire" on gate {
    State primed dangerous "A wire is strung across the gateway.".
    State sprung "The tripwire has gone off, and is spent.".
    State made_safe "The tripwire is made safe.".
    Change cut "Cut the wire where it is tied off" from primed to made_safe.
    Hurts with gate_trap when primed then sprung.
  }
  Observe yard_scene at yard when true "A muddy yard, and a gate in the hedge.".
  Observe shed_scene at shed when true "A shed of tarred planks.".
  Person pack "the wolves" at shed { Role "a pair of wolves". Species wolf. Numbers 2. Level 1. Temperament territorial. Lair shed. }
  Person still_one "the still one" at shed { Role "a dead man". Species zombie. Level 1. Temperament territorial. Lair shed. }
  Goal false.`;
describe('what a company knows, come back to', () => {
  it('is not said again: a trap it made safe, nor how a creature it has met looks', async () => {
    const t = await Tiny.start(world, { horizon: ['probing', 'inhabitants'], party: [{ name: 'Tam', raceId: 'human', classId: 'thief' }], unread: true });
    await t.perform('change_thing(t__gate_snare_cut)');
    expect((t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toContain('The tripwire is made safe.');
    await t.perform('go(t__gate,t__shed)');
    // Nor told with the first room beyond, as if it had been done in there (OR-12989).
    expect([...t.leaf.situation, ...t.leaf.presence].join(' ')).not.toContain('tripwire');
    expect(t.glance.life?.text).toMatch(/^The wolves are here, each .*The still one is here: a zombie\.$/);
    await t.perform('go(t__gate,t__yard)');
    expect(t.glance.changed).toEqual([]);
    await t.perform('go(t__gate,t__shed)');
    expect(t.glance.sight?.text).toBe('A shed of tarred planks.');
    // Known, they are only said to be there, by the warning they give (Introduced.warned), told once on the page.
    expect(t.glance.life).toMatchObject({ danger: true });
    expect(t.glance.life!.text).toBe('The wolves would still have you gone.');
    expect(t.leaf.glanced?.unsaid).toContain(t.glance.life!.text);
    expect(t.leaf.exchange!.lines.at(-1)!.text)
      .toMatch(/^The still one [^,]*\. Stay, and in .* they will be on you\.$/);
    // Come back to again that day, each sentence of it recalled already, the place is told by what is there (OR-11250).
    await t.perform('go(t__gate,t__yard)'); await t.perform('go(t__gate,t__shed)');
    expect(t.glance.sight).toBeUndefined();
    expect(t.leaf.situation).toEqual([]);
    const { situation, presence, changed } = t.look().leaf;
    expect([...situation, ...presence, ...changed].join(' ')).toContain('The tripwire is made safe.');
  });
  // Till 30 December only for that day: a third expedition read the second's rooms over, word for word (OR-13698).
  it('is known well from then on, another day as on that one', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Place barn "the barn" is room indoors.
      Passage gate "the gate" is path between yard and barn.
      Observe yard_scene at yard when true "A muddy yard.".
      Observe barn_scene at barn when true "A barn with half a roof. Swallows go in and out by the gable.".
      Company party "You" of 1 at yard.
      Goal false.`, { horizon: ['needs', 'inhabitants'], party: [{ name: 'Tam', raceId: 'human', classId: 'thief' }] });
    const told = async () => {
      await t.perform('go(t__gate,t__barn)');
      const said = t.leaf.situation.join(' ');
      await t.perform('go(t__gate,t__yard)');
      return said;
    };
    const first = await told(), again = [await told(), await told()];
    await t.play('Wait until dark', 'Wait until first light');
    expect([first, ...again, await told()]).toEqual(['A barn with half a roof. Swallows go in and out by the gable.',
      'A barn with half a roof.', 'Swallows go in and out by the gable.', '']);
  });
  // One band moving at the stair foot had been told anew in each of the three rooms beside it (OR-11250).
  it('is not told a sound again that day in the next place it is heard from', async () => {
    const sound = 'Something is moving in the barn. It stops when you stop.';
    const t = await Tiny.start(`
      Place lane "the lane" is room outdoors.
      Place yard "the yard" is room outdoors.
      Passage gate "the gate" is path between lane and yard.
      Place loft "the loft" is room outdoors.
      Passage steps "the steps" is path between lane and loft.
      Company party "You" of 1 at lane.
      Entity stir: fact "something is moving".
      Observe lane_scene at lane when true "A lane between hedges.".
      Observe yard_scene at yard when true "A muddy yard.".
      Observe lane_stir at lane as sound when established(stir) "${sound}".
      Observe yard_stir at yard as sound when established(stir) "${sound}".
      Observe loft_stir at loft as sound when established(stir) "${sound}".
      Goal false.`, { horizon: ['inhabitants'], party: [{ name: 'Tam', raceId: 'human', classId: 'thief' }], unread: true });
    await t.perform('go(t__gate,t__yard)'); await t.perform('go(t__gate,t__lane)');
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('established', 't__stir') }]));
    const told = async (to: string, by = 'gate') => {
      await t.perform(`go(t__${by},t__${to})`);
      return [t.glance.life?.text, ...t.glance.changed].filter(x => x === sound).length;
    };
    expect([await told('yard'), await told('lane'), await told('yard')]).toEqual([1, 0, 0]);
    // Nor in one never come to before (OR-13669).
    await told('lane');
    expect(await told('loft', 'steps')).toBe(0);
  });
  // The keeper's news, his word of who is not up from below and the card on the ladder had been nineteen clauses on one
  // return to Finnan's house: the card can wait, the news not.
  it('leaves a further word of the place itself for a look, where its news has had the three sentences', async () => {
    const t = await Tiny.start(`
      Place lane "the lane" is room outdoors.
      Place inn "the inn" is room indoors.
      Passage door "the inn door" is path between lane and inn.
      Company party "You" of 1 at lane.
      Entity later: fact "it is later". Entity mirror: fact "a mirror is going over the pass".
      Person keeper "Finnan" at inn { Role "innkeeper". Ancestry human. Peaceable. }
      Observe inn_scene at inn when true "A fire in the middle of the floor.".
      Observe news near keeper as hearsay when established(later) and not knows(party, mirror) "Finnan has news for you: 'A mirror is going over the pass. That is north of here.'" teaches mirror.
      Observe card at inn when established(later) "A card on the ladder says the loft is to let.".
      Goal false.`, { horizon: ['inhabitants'], party: [{ name: 'Tam', raceId: 'human', classId: 'thief' }], unread: true });
    await t.perform('go(t__door,t__inn)');
    await t.perform('go(t__door,t__lane)');
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('established', 't__later') }]));
    await t.perform('go(t__door,t__inn)');
    expect(t.leaf.gone).toEqual(['Finnan has news for you: ‘A mirror is going over the pass. That is north of here.’']);
    expect(t.glance.changed).toEqual([]);
    expect(t.look().leaf.situation.join(' ')).toContain('A card on the ladder says the loft is to let.');
  });
  // Three days below, and Finnan had two days' word of the country round to tell: "Finnan has news for you: ‘…’" twice
  // over, nineteen clauses on the page he was come home to. As the town's three tell it (AdventureHearsay).
  it('is told one thing by whoever has two, and the other on a later visit', async () => {
    const mirror = { fact: 'mirror', topic: 'mirror_word', carrier: 'keeper', after: '', said: '"{keeper} has news: \'A mirror.\'"' };
    const house = { fact: 'house', topic: 'house_word', carrier: 'keeper', before: 'mirror', after: ' and inTurn(house)',
      said: '"{keeper} has news: \'A house.\'"' };
    const told = ModuleSource.text([...ScenarioWord.word('turns', {}), ...ScenarioWord.word('volunteered', mirror),
      ...ScenarioWord.word('in_turn', house), ...ScenarioWord.word('volunteered', house)]).join('\n');
    const t = await Tiny.start(`
      Place lane "the lane" is room outdoors.
      Place inn "the inn" is room indoors.
      Passage door "the inn door" is path between lane and inn.
      Company party "You" of 1 at lane.
      Person keeper "Finnan" at inn { Role "innkeeper". Ancestry human. Peaceable. }
      ${['mirror', 'house'].map(x => `Entity ${x}: fact "a ${x}". Entity ${x}_word: source "a ${x}".
      Initially Assert established(${x}). Initially Assert reveals(${x}_word, ${x}). Initially Assert at(${x}_word, inn).
      Initially Assert noticeable(${x}_word).`).join('\n')}
      Initially Assert acquainted(keeper, party).
      ${told}
      Goal false.`, { horizon: ['people', 'inhabitants', 'discovery'] });
    const news = async () => {
      await t.perform('go(t__door,t__inn)');
      const lines = [...t.leaf.gone ?? [], ...t.leaf.situation, ...t.leaf.presence, ...t.leaf.changed].join(' ');
      await t.perform('go(t__door,t__lane)');
      return ['mirror', 'house'].filter(x => lines.includes(`‘A ${x}.’`));
    };
    expect([await news(), await news(), await news()]).toEqual([['mirror'], ['house'], []]);
  });
});
