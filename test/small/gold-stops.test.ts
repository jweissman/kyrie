import { describe, expect, it, spyOn } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { LedAgain } from '../../src/presentation/led-again';
import { LedPages } from '../../src/presentation/led-pages';
import { AimStops } from '../../src/presentation/aim-stops';
import { AimLeading } from '../../src/presentation/aim-lead';
import { WaysOfAim } from '../../src/presentation/ways-of-aim';
import type { Screen } from '../../src/presentation/screen-types';

// Where the aim followed came to a stop, its gold leads back from nowhere until something that bears on it has
// happened (AimStops, LedAgain.stopped, LeadBears; OR-11102): the levy's clerk wanted a torc nobody had, and from every
// shop of the town the gold went back to his market-place, where the page said each time that nothing bore on the aim.
const town = `
  Place town "Glenwatch" is settlement.
  Place green "the market-place" is room within town outdoors.
  Place forge "the forge" is room within town indoors.
  Place store "the store" is room within town indoors.
  Place loft "the loft" is room within town indoors.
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
// The same, the smith with a word of the clerk's own about each of these.
const told = (...words: string[]) => town.replace('  Company party', `${words.map(w => `  Relation ${w}_told(group, group).
  Topic ${w} with smith "Ask {smith} about ${w}" when true once { Says "'The clerk has it all,' says {smith}.".
    On discuss { Assert ${w}_told(actor, clerk). } }
`).join('')}  Company party`);
const start = async () => (await Tiny.start(town, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
// The clerk out on a bridge past the town, the aim's place the gatehouse on it, which no way the company knows goes up
// to: at Wrayford every new street had led back to the bridge's end, eleven times in a cleric's last thirty moves.
const bridge = town.replace('  Passage forgedoor', `  Place bridge "Glenwatch Bridge" is settlement.
  Place end "the bridge end" is room within bridge outdoors.
  Passage causeway "the causeway" is road between green and end taking 10 minutes.
  Passage forgedoor`).replace('Person clerk "the clerk" at green', 'Person clerk "the clerk" at end').replace('toward clerk', 'toward house')
  .replace('  Passage causeway', `  Place house "the gatehouse" is building within bridge.
  Place leads "the gatehouse leads" is room within house outdoors.
  Passage causeway`);
// The aim's place the strongroom off the store, its door to be got open with a crowbar alone, one lying in the loft.
const strong = town.replace('  Passage forgedoor', `  Place strong "the strongroom" is room within town indoors.
  Passage strongdoor "the strongroom door" is doorway between store and strong.
  Thing lock "the strongroom's padlock" on strongdoor is scenery {
    State locked blocking "A padlock as big as a fist hangs on the strongroom door.".
    State torn "The hasp hangs torn from the wood.".
    Change wrench "Wrench the hasp out of the door" from locked to torn needing crowbar.
  }
  Item bar "a crowbar" is crowbar at loft.
  Passage forgedoor`).replace('Objective levy when not paid(party) toward clerk',
  'Objective levy when not been(party, strong) toward strong').replace('of 1 at green', 'of 1 at store');
// The deep the aim names, gone into by the forge: past it a winding-house, and down from there only the cage.
const shaft = `
  Place deep "Tallow Deep" is site.
  Place forge "the forge" is room within deep indoors.
  Place winding "the winding-house" is room within deep indoors.
  Place sump "the sump" is room within deep underground.
  Passage drift "the drift" is passage between forge and winding.
  Passage down "the cage" is shaft between winding and sump.
  Hazard drop "The cage's chain" means "Deal (4d6) physical damage to ally unless dexterity save against (13).".
  Thing chain "the cage's chain" on down is scenery {
    State worn dangerous "A plank cage hangs over the shaft by a chain worn thin.".
    State gone "The chain hangs empty.".
    Hurts with drop when worn then gone.
  }
  Initially Assert state(chain, worn).
  Person smith "the smith" at forge { Role "the smith". Peaceable. }
  Relation asked(group). Relation told(group).
  Topic iron with smith "Ask {smith} about iron" when true once { Says "'None,' says {smith}.".
    On discuss { Assert asked(actor). } }
  Topic tin with smith "Ask {smith} about tin" when true once { Says "'None,' says {smith}.".
    On discuss { Assert told(actor). } }
  Objective levy when not been(party, sump) toward deep "Find what is at the bottom of the deep.".
  Company party "You" of 1 at forge.
  Goal false.`;
// A door there locked by its keeper, with no act of the company's to open it: said from the next place on as it was at
// the door, and never that nothing there bears on the aim (OR-12845).
describe('an aim stopped by a door', () => {
  it('is said to be shut there, and by what, where a door is what stops it', async () => {
    const kept = bridge.replace('  Passage causeway', `  Relation let_up(group).
  Passage stair "the gate-ward's stair" is stair between end and leads opening when let_up(party)
    "The gate-ward's door is shut and locked.".
  Passage causeway`);
    const t = (await Tiny.start(kept, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    const said = 'The way toward the gatehouse leads is shut now. The gate-ward\'s door is shut and locked.';
    await t.perform('go(t__causeway,t__end)');
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[], said]);
    await t.perform('go(t__causeway,t__green)');
    expect([t.gold.map(a => a.label), t.glance.need]).toEqual([[], [said]]);
  });
  // Its keeper asked once, who let the company up and sent it down again: asked of the bridge from the town, that was
  // still to be done, and after each thing heard about the gatehouse the gold went back to a page with none (Wrayford's
  // sergeant, OR-13191).
  it('is not led back to for what was done there and is led to there no more', async () => {
    const heard = (word: string) => `  Topic ${word} with smith "Ask {smith} about ${word}" when true once {
    Says "'Shut,' says {smith}.". On discuss { Assert ${word}_told(actor, house). } }\n`;
    const kept = bridge.replace('  Passage causeway', `  Relation let_up(group). Relation coal_told(group, place).
  Relation tin_told(group, place).
  Passage stair "the gate-ward's stair" is stair between end and leads opening when let_up(party)
    "The gate-ward's door is shut and locked.".
  Action ask_up "Ask the clerk to let you up on the leads" at end { Requires not let_up(actor).
    On success { Assert let_up(actor). Assert at(actor, leads). } }
  Action sent_down "Go down, as you are told" at leads { Requires let_up(actor).
    On success { Retract let_up(actor). Assert at(actor, end). } }
${heard('coal')}${heard('tin')}  Passage causeway`).replace('when not paid(party)', 'when not paid(party) until at(seal, end)');
    const t = (await Tiny.start(kept, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    await t.perform('go(t__causeway,t__end)');
    expect(t.gold.map(a => a.label)).toEqual(['Ask the clerk to let you up on the leads']);
    await t.play('Ask the clerk to let you up on the leads');
    await t.play('Go down, as you are told');
    expect(t.gold).toEqual([]);
    for (const go of ['causeway,t__green', 'forgedoor,t__forge']) { await t.perform(`go(t__${go})`); }
    for (const word of ['coal', 'tin']) {
      await t.play(`Ask the smith about ${word}`);
      expect([word, t.gold.map(a => a.exit)]).toEqual([word, []]);
    }
  });
});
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
  // Any new thing had led the gold back: a padlock wrenched off an ice-house, to a gate still shut (s4's mage).
  it('is led again once something of what it waits on has changed, and for nothing else done', async () => {
    const t = (await Tiny.start(told('coal'), { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    await t.perform('go(t__forgedoor,t__forge)');
    await t.play('Ask the smith about iron');
    expect(t.gold).toEqual([]);
    await t.play('Ask the smith about coal');
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__green']);
  });
  // A wheel nothing opened had been gone back to after each thing looked at in the next room, fourteen times in forty
  // moves (talirawe's mage).
  it('is led back to less soon each time it comes to the same stop there', async () => {
    const words = ['coal', 'tin', 'lead', 'brass'];
    const t = (await Tiny.start(told(...words), { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    const back: boolean[] = [];
    await t.perform('go(t__forgedoor,t__forge)');
    for (const word of words) {
      await t.play(`Ask the smith about ${word}`);
      back.push(t.gold.length > 0);
      if (t.gold.length) { for (const to of ['green', 'forge']) { await t.perform(`go(t__forgedoor,t__${to})`); } }
    }
    expect(back).toEqual([true, false, true, false]);
  });
  // Held by what is beyond the company, whatever else is done meanwhile, for as long as it is (OR-11691): the way back
  // was gold again after any one act, and a cleric went back to Goldford's strongroom seven times with nothing to open
  // it, once for a stone put on a heap on the way. What the world has now is asked, not how much has been done.
  it('is led back to where it was shut out only once the company has what opens it', async () => {
    const t = (await Tiny.start(strong, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    const said = 'The strongroom\'s padlock bars the way: it wants a crowbar, and the company has none.';
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[], said]);
    for (const go of ['storedoor,t__green', 'forgedoor,t__forge']) { await t.perform(`go(t__${go})`); }
    await t.play('Ask the smith about iron');
    expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[], said]);
    for (const go of ['forgedoor,t__green', 'storedoor,t__store', 'ladder,t__loft']) { await t.perform(`go(t__${go})`); }
    await t.perform('take_item(t__bar,t__member_party_1)');
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__store']);
  });
  // The place come to and shut there, an ear laid to what shuts it is taken from it as the company goes, which changes
  // nothing of it: s7's mage went out from the buried portal below Swallet, and was led straight back to it (OR-11691).
  it('is not led back to for an ear taken from what bars it', async () => {
    const t = (await Tiny.start(strong.replace('toward strong', 'toward store')
      .replace(/Place strong (.*) within town/, 'Place hold "the hold" is site within town. Place strong $1 within hold'),
      { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    expect([t.gold.map(a => a.label), t.glance.continuance?.kind]).toEqual([[], 'frontier']);
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('tried', 't__lock', 'listening') }]));
    await t.perform('go(t__storedoor,t__green)');
    expect([t.gold.map(a => a.label), t.glance.continuance?.said])
      .toEqual([[], 'The strongroom\'s padlock still bars the way: it wants a crowbar, and the company has none.']);
  });
  // The page of the aim taken up had stood for both: s7's commoner took up another at the barrow's mouth, went out by
  // it, and was led back in for the first, twice over.
  it('is not led back to after another aim was taken up there', async () => {
    const t = (await Tiny.start(town.replace('  Company party', `  Objective high when not been(party, loft) toward loft "See the loft.".
  Company party`), { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
    // Nothing bears on it, and the other is what is led there (OR-12237).
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', witness: 'follow:t__high' });
    expect(t.follow('high').gold.map(a => a.exit)).toEqual(['exit:t__store']);
    await t.perform('go(t__storedoor,t__store)');
    expect(t.follow('levy').gold.map(a => a.label)).toEqual([]);
  });
  // To and fro on a trail (OR-11690): the one way on from a winding-house was a cage on a chain worn thin, which could
  // kill whoever went down in it, so nothing led on there; and from the room before it the way there was led again, in
  // gold or as a way on toward what was not yet seen, after each thing looked at, five times over.
  it('is not led back to, by gold or by a plain way on, where the one way on from it could kill', async () => {
    const t = await Tiny.start(shaft, { horizon: ['inhabitants', 'probing', 'belongings', 'conflict'] });
    const led = () => t.glance.acts.filter(a => a.exit === 'exit:t__winding' && a.why !== 'way').map(a => a.why);
    expect(led()).toEqual(['held']);
    for (const [aim, word] of [[undefined, 'iron'], ['levy', 'tin']] as const) {
      t.follow(aim);
      for (const to of ['winding', 'forge']) { await t.perform(`go(t__drift,t__${to})`); }
      expect(led()).toEqual([]);
      await t.play(`Ask the smith about ${word}`);
      expect(led()).toEqual([]);
    }
    expect(t.glance.continuance?.said)
      .toMatch(/^What is left of Tallow Deep lies past more than you can take as you stand/);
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
    const ways = { from: () => ['gate', 'landing', 'lodge'], been: () => true, further: () => [], falls: () => false, name: (p: string) => p,
      over: () => [], called: () => undefined, wants: () => undefined, waits: () => undefined, ends: () => false,
      shut: () => undefined, within: (p: string, whole: string) => p === whole || (whole === 'house' && rooms.has(p)),
      stopped: (p: string) => p === 'landing' ? held : undefined };
    const screen = { place: { id: 'road' }, exits: [{ id: 'exit:gate', destination: { id: 'gate' } }],
      destinations: [{ id: 'house' }, { id: 'town' }] } as unknown as Screen, stops = new AimStops(screen, ways);
    const said = (choice: string, exit?: string) => stops.said({ choice, ...exit ? { exit } : {} });
    expect([said('travel:house'), said('exit:gate', 'exit:gate'), said('travel:town')])
      .toEqual([held.said, held.said, undefined]);
  });
  // Held there by a risk on the way on alone, which the company has run: from past it, that is no stop (OR-11778: at
  // the shaft head, past the wolf, "To the shaft head: your aim's way, at a risk", and nothing gold for four pages).
  it('is led back through where only a risk held it, from the place past the risk', () => {
    const stop = { said: 'By the gate, at a risk.', held: true, risks: 'gate' }, ways = { from: () => ['landing', 'lodge'],
      been: () => true, further: () => [], falls: () => false, name: (p: string) => p,
      over: () => [], called: () => undefined,
      wants: () => undefined, waits: () => undefined, shut: () => undefined, ends: () => true,
      within: (p: string, whole: string) => p === whole, stopped: (p: string) => p === 'landing' ? stop : undefined };
    const exits = [{ id: 'exit:landing', destination: { id: 'landing' } }], row = { choice: 'x', exit: 'exit:landing' };
    const said = (id: string) => new AimStops({ place: { id }, exits } as unknown as Screen, ways).said(row);
    expect([said('gate'), said('lodge')]).toEqual([undefined, stop.said]);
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
      LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [], [], { said: 'More hands first.', held: true, ...hands ? { hands } : {} }) });
      await t.perform('go(t__forgedoor,t__forge)');
      return Object.assign(t, { read: () => [t.gold.map(a => a.label), t.glance.continuance?.said] });
    };
    expect((await led()).read()).toEqual([[], 'More hands first.']);
    expect((await led('asked')).read()).toEqual([['To the store'], 'More hands first.']);
    const t = await led('more');
    expect(t.read()).toEqual([['To the store'], 'More hands first. Nell, at the store, might come along.']);
    // Beside her, what is gold in her talk is the asking (the thread census, s4: the talk gold, and no row in it).
    await t.perform('go(t__forgedoor,t__green)');
    LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [], [], { said: 'More hands first.', held: true, hands: 'more' }) });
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
        LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [], [], { said: 'More hands first.', held: true }) });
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
  // A hand of cards played in the room with whoever the aim is toward had left "Nothing at Aiden's house bears on your
  // aim now" to be said from the stair, of an aim that was to ask Aiden for work (the blind returner of 27 December,
  // P193 to P196; OR-12607).
});
describe('an aim at a table of cards', () => {
  it('is no stop that a hand of cards was played there, whose page has its own moves alone', async () => {
    const t = (await Tiny.start(town.replace('  Company party', `  Relation told(group). Entity hand: thing "the cards".
  Topic work with clerk "Ask {clerk} about work" when not told(party) once { Says "'None,' says {clerk}.".
    On discuss { Assert told(actor). } }
  Action sit "Sit down to a hand" at green { On success { Assert engaged_in(actor, hand). } }
  Action lay(actor: group, site: place) "Lay your cards down" {
    Requires at(actor, site) and engaged_in(actor, hand). On success { Retract engaged_in(actor, hand). } }
  Objective job when not told(party) toward clerk "Ask the clerk what work there is.".
  Company party`), { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('job');
    // A page at a time, as each is shown.
    for (const act of ['Sit down to a hand', 'Lay your cards down', 'To the store']) { await t.play(act); }
    expect([t.gold.map(a => a.label), t.glance.need]).toEqual([['To the market-place'], undefined]);
  });
});

// Each row that bears on the aim is asked where it stops on the way to the aim's step (OR-12623).
describe('the way to the aim\'s step', () => {
  it('is laid once from each place for all the rows of a glance, and again at the next', async () => {
    const t = await start(), c = t.campaign;
    await t.play('To the store', 'To the loft');
    const lead = AimLeading.at(c, { place: { id: 't__loft' } })!, laid = spyOn(AimLeading, 'along');
    try {
      const ways = WaysOfAim.of(c, 't__loft', lead), from = () => ['t__loft', 't__store', 't__loft'].map(ways.from);
      const on = [['t__store', 't__green'], ['t__green'], ['t__store', 't__green']];
      expect([from(), from()]).toEqual([on, on]);
      expect(laid.mock.calls.map(([, , place]) => place)).toEqual(['t__loft', 't__store']);
      WaysOfAim.of(c, 't__loft', lead).from('t__loft');
      expect(laid).toHaveBeenCalledTimes(3);
    } finally { laid.mockRestore(); }
  });
});

describe('a stop further on than the next room', () => {
  // Said of the whole way on and not of its first room alone, where no row goes there: two rooms off from the stair
  // whose foot was beyond the company, s0's cleric read that the barrow was still to be explored (OR-12842).
  it('is said from two rooms off, with no way back to it among the rows', () => {
    const stop = { said: 'More hands first.', held: true }, on = ['chamber', 'stair', 'foot'];
    const ways = { from: (at: string) => on.slice(on.indexOf(at) + 1),
      over: (at: string) => [at, on[on.indexOf(at) + 1]!], been: () => true, further: () => [], falls: () => false,
      name: (p: string) => p, called: () => undefined, wants: () => undefined, waits: () => undefined,
      ends: () => false, shut: () => undefined, within: (p: string, whole: string) => p === whole,
      stopped: (p: string) => p === 'stair' ? stop : undefined };
    const behind = (id: string) => new AimStops({ place: { id }, exits: [] } as unknown as Screen, ways).behind()?.said;
    expect(['passage', 'chamber', 'stair'].map(behind)).toEqual([stop.said, stop.said, undefined]);
  });
});
