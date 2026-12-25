import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { LedAgain } from '../../src/presentation/led-again';
import { AimStops } from '../../src/presentation/aim-stops';
import type { Screen } from '../../src/presentation/screen-types';

// Where the aim followed came to a stop, its gold leads back from nowhere until something but walking has been done
// (AimStops, LedAgain.stopped; OR-11102): the levy's clerk wanted a torc nobody had, and from every shop of the town
// the gold went back to his market-place, where the page said each time that nothing bore on the aim.
const town = `
  Place town "Glenwatch" is settlement at 0, 0.
  Place green "the market-place" is room within town at 0, 0 outdoors.
  Place forge "the forge" is room within town at 1, 0 indoors.
  Place store "the store" is room within town at 0, 1 indoors.
  Place loft "the loft" is room within town at 0, 2 indoors.
  Passage forgedoor "the forge door" is doorway between green and forge.
  Passage storedoor "the store door" is doorway between green and store.
  Passage ladder "the ladder" is stair between store and loft.
  Person clerk "the clerk" at green { Role "the levy's clerk". Peaceable. }
  Person smith "the smith" at forge { Role "the smith". Peaceable. }
  Entity seal: thing "the clerk's seal". Initially Assert at(seal, loft).
  Relation paid(group). Relation asked(group).
  Topic iron with smith "Ask {smith} about iron" when true once { Says "'None to spare,' says {smith}.".
    On discuss { Assert asked(actor). } }
  Action pay(actor: group, site: place) "Pay the clerk" {
    Requires able(actor) and at(actor, site) and at(clerk, site) and at(seal, site). On success { Assert paid(actor). } }
  Objective levy when not paid(party) toward clerk "The clerk will take his seal for the levy.".
  Company party "You" of 1 at green.
  Goal paid(party).`;
const start = async () => (await Tiny.start(town, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
// The clerk out on a bridge past the town, the aim's place the gatehouse on it, which no way the company knows goes up
// to: at Wrayford every new street had led back to the bridge's end, eleven times in a cleric's last thirty moves.
const bridge = town.replace('  Passage forgedoor', `  Place bridge "Glenwatch Bridge" is settlement at 1, 0.
  Place end "the bridge end" is room within bridge at 0, 0 outdoors.
  Passage causeway "the causeway" is road between green and end taking 10 minutes.
  Passage forgedoor`).replace('Person clerk "the clerk" at green', 'Person clerk "the clerk" at end').replace('toward clerk', 'toward house')
  .replace('  Passage causeway', `  Place house "the gatehouse" is building within bridge.
  Place leads "the gatehouse leads" is room within house at 1, 0 outdoors.
  Passage causeway`);
describe('an aim that has come to a stop', () => {
  it('is not led back to where it stopped, and says so', async () => {
    const t = await start();
    expect(t.glance.continuance?.kind).toBe('frontier');
    await t.perform('go(t__forgedoor,t__forge)');
    expect(t.gold.map(a => a.label)).toEqual([]);
    expect(t.glance.need).toEqual(['Nothing at the market-place bears on your aim now: what it waits on is still to be found.']);
    // Nor by the way there from further off.
    await t.perform('go(t__forgedoor,t__green)');
    await t.perform('go(t__storedoor,t__store)');
    await t.perform('go(t__ladder,t__loft)');
    expect(t.gold.map(a => a.label)).toEqual([]);
  });
  it('is led again once something but walking has been done', async () => {
    const t = await start();
    await t.perform('go(t__forgedoor,t__forge)');
    await t.play('Ask the smith about iron');
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__green']);
  });
  // A wheel nothing opened had been gone back to after each thing looked at in the next room, fourteen times in forty
  // moves (talirawe's mage).
  it('is led back to less soon each time it comes to the same stop there', async () => {
    const words = ['tin', 'lead', 'brass'], heard = words.map(w => `  Relation ${w}_told(group).
  Topic ${w} with smith "Ask {smith} about ${w}" when true once { Says "'None,' says {smith}.".
    On discuss { Assert ${w}_told(actor). } }
`).join('');
    const t = (await Tiny.start(town.replace('  Company party', `${heard}  Company party`),
      { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    const back: boolean[] = [];
    await t.perform('go(t__forgedoor,t__forge)');
    for (const word of ['iron', ...words]) {
      await t.play(`Ask the smith about ${word}`);
      back.push(t.gold.length > 0);
      if (t.gold.length) { for (const to of ['green', 'forge']) { await t.perform(`go(t__forgedoor,t__${to})`); } }
    }
    expect(back).toEqual([true, false, true, false]);
  });
  // The page of the aim taken up had stood for both: s7's commoner took up another at the barrow's mouth, went out by
  // it, and was led back in for the first, twice over.
  it('is not led back to after another aim was taken up there', async () => {
    const t = (await Tiny.start(town.replace('  Company party', `  Objective high when not been(party, loft) toward loft "See the loft.".
  Company party`), { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    expect(t.glance.continuance?.kind).toBe('frontier');
    expect(t.follow('high').gold.map(a => a.exit)).toEqual(['exit:t__store']);
    await t.perform('go(t__storedoor,t__store)');
    expect(t.follow('levy').gold.map(a => a.label)).toEqual([]);
  });
  it('is not led back to for a place in it that no known way comes to, by a walk or a journey', async () => {
    const t = (await Tiny.start(bridge, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    for (const go of ['causeway,t__end', 'causeway,t__green', 'storedoor,t__store']) { await t.perform(`go(t__${go})`); }
    expect(t.screen.destinations?.map(d => [d.id, d.stops?.at(-1)])).toEqual([['t__bridge', 't__end']]);
    expect(t.gold.map(a => a.label)).toEqual([]);
  });
  // A House across the hex whose landing had said that its rest lies past more than the company can take: from the road
  // the journey to the House was gold again, and out of it, and in, until the walk was stopped (OR-417).
  it('is not led back to by a journey that goes through where it stopped, and is by one that does not', () => {
    const rooms = new Set(['landing', 'lodge']), held = { said: 'More hands first.', held: true };
    const ways = { from: () => ['gate', 'landing', 'lodge'], been: () => true, falls: () => false, byId: new Map(),
      over: () => [], called: () => undefined,
      within: (p: string, whole: string) => p === whole || (whole === 'house' && rooms.has(p)),
      stopped: (p: string) => p === 'landing' ? held : undefined };
    const screen = { place: { id: 'road' }, exits: [{ id: 'exit:gate', destination: { id: 'gate' } }],
      destinations: [{ id: 'house' }, { id: 'town' }] } as unknown as Screen, stops = new AimStops(screen, ways);
    const said = (choice: string, exit?: string) => stops.said({ choice, ...exit ? { exit } : {} });
    expect([said('travel:house'), said('exit:gate', 'exit:gate'), said('travel:town')])
      .toEqual([held.said, held.said, undefined]);
  });
  // Where what it wants there is hands, the way to the one the company knows of leads on from every room its way comes
  // back to the stop from, and not from the stop alone (OR-11544): in the barrow s0's wizard was led out of the
  // cross-chamber toward the inn as far as the long passage, and there by nothing, and went to and fro.
  it('leads on to the hands that would do there, from each room on the way', async () => {
    const nell = `  Person nell "Nell" at store { Role "a soldier". Ancestry human. Calling warrior. Peaceable. }
  Initially Set hire(nell) to 0.
  Topic along with nell "Ask {nell} whether she would come" when true once { Says "'I would,' says {nell}.".
    On discuss { Assert willing(nell, actor). } }
  Entity work: fact "At the store, Nell, a soldier, is looking for work.".
  Initially Assert established(work). Initially Assert knows(party, work). Initially Assert tellsWhere(work, nell, store).
  Company party`;
    const led = async (hands?: 'asked' | 'more') => {
      const t = (await Tiny.start(town.replace('  Company party', nell),
        { horizon: ['inhabitants', 'probing', 'belongings', 'bonds'] })).follow('levy');
      LedAgain.led(t.campaign, [], [], { said: 'More hands first.', held: true, ...hands ? { hands } : {} });
      await t.perform('go(t__forgedoor,t__forge)');
      return Object.assign(t, { read: () => [t.gold.map(a => a.label), t.glance.continuance?.said] });
    };
    expect((await led()).read()).toEqual([[], 'More hands first.']);
    expect((await led('asked')).read()).toEqual([['To the store'], 'More hands first.']);
    const t = await led('more');
    expect(t.read()).toEqual([['To the store'], 'More hands first. Nell, at the store, might come along.']);
    // Beside her, what is gold in her talk is the asking (the thread census, s4: the talk gold, and no row in it).
    await t.perform('go(t__forgedoor,t__green)');
    LedAgain.led(t.campaign, [], [], { said: 'More hands first.', held: true, hands: 'more' });
    await t.perform('go(t__storedoor,t__store)');
    expect(t.read()).toEqual([['Talk to Nell'], 'More hands first. Nell might come along.']);
    expect(t.gold[0]?.inside?.filter(x => x.aspects.includes('undertaking')).map(x => x.command)).toEqual(['t__along']);
  });
  // Held off by what is beyond the company, however often the page has said so there, it is reckoned again as soon as
  // someone comes along: s7's warrior came to a stop in the barrow alone, got the friend it asked for at the stair,
  // and was told there that nothing more of the barrow was open, and led up into the woods.
  it('is no longer held off there once someone has come along', async () => {
    const heard = `  Relation heard(group). Relation told(group).
  Topic tin with smith "Ask {smith} about tin" when true once { Says "'None,' says {smith}.".
    On discuss { Assert heard(actor). } }
  Topic lead with smith "Ask {smith} about lead" when true once { Says "'None,' says {smith}.".
    On discuss { Assert told(actor). } }
  Topic along with smith "Ask {smith} along" when true once { Says "'Gladly,' says {smith}.".
    On discuss { Assert travelsWith(smith, actor). } }
  Company party`;
    const after = async (word: string) => {
      const t = (await Tiny.start(town.replace('  Company party', heard),
        { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
      const go = async (to: string) => {
        LedAgain.led(t.campaign, [], [], { said: 'More hands first.', held: true });
        await t.perform(`go(t__forgedoor,t__${to})`);
      };
      await go('forge');
      await t.play('Ask the smith about tin');
      for (const to of ['green', 'forge']) { await go(to); }
      await t.play(word);
      return LedAgain.of(t.campaign).stopped('t__green')?.said;
    };
    expect(await after('Ask the smith about lead')).toBe('More hands first.');
    expect(await after('Ask the smith along')).toBeUndefined();
  });
});
