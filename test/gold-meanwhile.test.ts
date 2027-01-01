import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { DeepRooms } from '../src/world/deep/deep-rooms';
import { AimAside } from '../src/presentation/aim-aside';
import { AimGrown } from '../src/presentation/aim-grown';

// Told that what the aim goes to is beyond the company as it stands, "more hands, or more seasoning, first", the page
// leads to the one or the other (OR-11106): s4's mage, the goblins in the adit beyond her, had gone forty moves about
// the woods with nothing led toward her aim, the empty carts at Myriil's house held all the while.
const country = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place smithy "the smithy" is room within town indoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place hall "the hall of bones" is room within barrow indoors.
  Passage smithy_door "the smithy door" is door between yard and smithy.
  Passage track "the track to the barrow" is path between yard and mouth.
  Passage stair "the stair" is path between mouth and hall.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
  Person smith "Osric" at smithy { Peaceable. }
  Person dead "the restless dead" at hall { Role "bones, and awake". Species wolf. Numbers 4. Level 4. Lair hall. }
  Relation delved(group). Relation heard(group).
  Objective delve when not delved(party) toward hall "Go down into the barrow.".
  Goal false.`;
const at = async (more = '', of = country) => {
  const t = (await Tiny.start(of.replace('Goal false.', `${more} Goal false.`), { party: [{ name: 'Tam',
    raceId: 'human', classId: 'warrior' }], horizon: ['services', 'needs', 'inhabitants', 'bonds', .../looking|Hazard/.test(more) ? ['probing'] : []] })).follow('delve');
  await t.play('To the barrow\'s mouth');
  return t;
};
// Someone at the inn looking for work, never met, and the telling of it.
const told = `Place inn "the inn" is room within town indoors.
  Passage inn_door "the inn door" is door between yard and inn.
  Person nell "Nell" at inn { Role "a soldier". Ancestry human. Calling warrior. Peaceable. }
  Initially Assert willing(nell, party). Initially Set hire(nell) to 4.
  Entity work: fact "At the inn, Nell, a soldier, is looking for work.".
  Initially Assert established(work). Initially Assert knows(party, work). Initially Assert tellsWhere(work, nell, inn).`;
const ask = 'Objective ask when not heard(party) toward smithy "Ask at {smithy}.".';
const gold = (t: Tiny) => t.gold.map(a => a.label);
// Its own site first (OR-11621): in three led lives of twenty, its hands hired and still too few, an undertaking had
// been set aside for work elsewhere with rooms of its site known of, open and never seen.
const side = `Place robing "the robing-room" is room within barrow indoors.
  Place nook "the bone-nook" is room within barrow indoors.
  Passage arch "the low arch" is door between mouth and robing. Passage slot "the slot" is door between mouth and nook.`;
// The dead met in their hall and left there: the aim waits.
const met = async (more: string) => {
  const t = await at(more);
  await t.play('To the hall of bones');
  await t.play('To the barrow\'s mouth');
  return t;
};
describe('an aim beyond the company as it stands', () => {
  it('leads home to the town, where hands and work are to be looked for, and nowhere from the town', async () => {
    const t = await at();
    expect(gold(t)).toEqual(['Enter Holm']);
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} Look for either at Holm.`);
    await t.play('To the yard');
    expect(gold(t)).toEqual([]);
    // Nor does the page mark the way back to it for the aim's: s0's cleric, told so, had gone in and out nine times
    // by it (OR-12503).
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier', need: true });
    expect([t.glance.following ?? [], t.glance.grounds?.['exit:t__mouth'] ?? []].flat()).toEqual([]);
  }, 30000);
  it('leads to each room of its site known of and not yet seen, before other work, and to none again', async () => {
    const t = await met(`${side} ${ask}`), led: string[] = [];
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} There is more of the barrow to be seen first.`);
    for (let i = 0; i < 3; i++) { led.push(...gold(t)); await t.play(led.at(-1)!); }
    expect(led.toSorted()).toEqual(['To the barrow\'s mouth', 'To the bone-nook', 'To the robing-room']);
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
    await t.play('To the barrow\'s mouth');
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
  }, 30000);
  // Talirawe's mage and thief, home with their finds, were led from the shop and the church straight back under the
  // beeches for a room unseen, till their hundred moves were done: they saw the village, its deep and nothing else.
  it('leads to other work before the rooms unseen once the company is home, and to those where there is none', async () => {
    const home = async (more: string) => (await met(more)).play('To the yard');
    const t = await home(`${side} ${ask}`);
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} There is other work in hand meanwhile.`);
    const none = await home(side);
    expect(none.glance.continuance?.said).toEndWith('There is more of the barrow to be seen first.');
  }, 30000);
  // Where the nearest way there goes past what is beyond it and another does not, that is all that is said: "Nothing
  // more of the barrow is open" had stood before it, each the other's denial (OR-11785, at the workings' spring).
  it('says of a room come to round what is beyond the company only that it is to be seen', async () => {
    const t = await met(`Place robing "the robing-room" is room within barrow indoors.
      Place crypt "the crypt" is room within barrow indoors.
      Passage arch "the low arch" is door between mouth and robing. Passage steps "the steps" is stair between hall and crypt.
      Passage drift "a drift" is path between robing and crypt taking 30 minutes. Relation emptied(group).
      Objective empty when not emptied(party) toward barrow "Go through the barrow.".`);
    await t.follow('empty').play('To the robing-room', 'To the barrow\'s mouth');
    expect(gold(t)).toEqual(['To the robing-room']);
    expect(t.glance.continuance?.said).toBe('There is more of the barrow to be seen first.');
  }, 30000);
  it('leads to no room past what is beyond the company, and to whoever would come before any', async () => {
    const past = `Place crypt "the crypt" is room within barrow indoors. Passage steps "the steps" is stair between hall and crypt.`;
    expect(gold(await met(`${past} ${ask}`))).toEqual(['Resolve to ask at the smithy']);
    expect(gold(await met(`${side} ${told}`))).toEqual(['Enter Holm']);
  }, 30000);
  // OR-11676: s4's monk had sat down with the goblins under the air shaft, and nothing past them was led to: he was
  // sent over the fields, and to another country.
  it('leads on past a band that lets the company be, and not past the same band where it does not', async () => {
    const band = (word: string) => `Place robing "the robing-room" is room within barrow indoors.
      Place nook "the bone-nook" is room within barrow indoors.
      Passage arch "the low arch" is door between mouth and robing.
      Passage slot "the slot" is door between robing and nook.
      Person gobs "the goblins" at robing { Role "squatters". Species wolf. Numbers 4. Level 4. Lair robing. }
      ${word} ${ask}`;
    const past = async (word: string) => {
      const t = await met(band(word));
      for (const to of ['robing', 'mouth']) { await t.perform(`go(t__arch,t__${to})`); }
      return gold(t);
    };
    expect(await past('Initially Assert tolerates(gobs, party).')).toEqual(['To the robing-room']);
    expect(await past('')).toEqual(['Resolve to ask at the smithy']);
  }, 30000);
  // OR-11676: come in by the workings' other way, s4's thief and two hired were turned back at a tripwire, a pole in
  // the pack, to another aim across the fields.
  it('leads to what is safely done at a snare on the way to such a room, and then into it', async () => {
    const t = await met(`Place nook "the bone-nook" is room within barrow indoors.
      Passage slot "the slot" is door between mouth and nook. ${ask}
      Hazard blade "A scything blade" means "Deal (3d6) physical damage to ally unless dexterity save against (12).".
      Thing switch "the hidden switch" on slot is scenery {
        State set dangerous "A boss is set in the wall where a hand would find it.".
        State sprung "The switch has gone off, on nothing.".
        Hurts with blade when set then sprung.
        Change push "Push the switch in with the pole's end, standing clear" from set to sprung.
      }
      Initially Assert state(switch, set).`);
    expect(gold(t)).toEqual([expect.stringMatching(/^Push the switch in/)]);
    expect(t.glance.continuance?.said).toEndWith('There is more of the barrow to be seen first.');
    await t.play(gold(t)[0]!);
    expect(gold(t)).toEqual(['To the bone-nook']);
  }, 30000);
  it('leads to another aim held that has a step to take now, first of the four, and says so', async () => {
    const t = await at(ask);
    expect(t.glance.acts[0]?.label).toBe('Resolve to ask at the smithy');
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} There is other work in hand meanwhile.`);
    t.follow('ask');
    expect(gold(t)).toEqual(['Enter Holm']);
  }, 30000);
  // The nearest to it first, wherever the company stands and whichever was held first (OR-11676): with its other way in
  // a step from where s4's thief had met the goblins, he had been sent across the fields about a heifer.
  it('leads to the other work that lies nearest the aim that waits, before any further off', async () => {
    const lea = country.replace('Passage track "the track to the barrow" is path between yard and mouth.', `
      Place lea "the lea" is room outdoors. Place cairn "the cairn" is room outdoors.
      Passage lane "the lane" is path between yard and lea. Passage track "the track" is path between lea and mouth.
      Passage spur "the spur" is path between lea and cairn.`);
    const cairn = 'Objective look when not been(party, cairn) toward cairn "Look at {cairn}.".';
    for (const work of [`${ask} ${cairn}`, `${cairn} ${ask}`]) {
      const t = (await Tiny.start(lea.replace('Goal false.', `${work} Goal false.`), { party: [{ name: 'Tam', raceId: 'human',
        classId: 'warrior' }], horizon: ['services', 'needs', 'inhabitants', 'bonds'] })).follow('delve');
      await t.play('To the lea', 'Into the barrow');
      expect(gold(t)).toEqual(['Resolve to look at the cairn']);
      await t.play('Out to the lea', 'To the yard');
      expect(gold(t)).toEqual(['Resolve to look at the cairn']);
    }
  }, 30000);
  // In the gallery of a barrow's halls the gold had led a life out to ask a question in the town, past a burst coffer
  // at its feet, and in again by the same rooms.
  it('leads to it only once what lies here to be had is had', async () => {
    const t = await at(['Objective ask when not heard(party) toward smithy "Ask at {smithy}.".',
      ...DeepRooms.coins('mouth', 9)].join('\n'));
    expect(gold(t)).toEqual([]);
    expect(t.glance.acts.filter(a => a.aspects.includes('payoff')).map(a => a.subject)).toEqual(['t__mouth_coins']);
    await t.perform('change_thing(t__mouth_coins_gather)');
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
  }, 30000);
  // Over a pot of coins at the head of an ore pass, s4's mage had been led down it feet first, to what lay in wait.
  it('has what lies here had before a way that asks a risk, and says where to look for hands over it', async () => {
    const t = await at(['Place pit "the pit" is room within barrow indoors.',
      'Passage pass "the ore pass" is path between mouth and pit one way.', ...DeepRooms.coins('mouth', 9)].join('\n'));
    await t.play('To the hall of bones');
    await t.play('To the barrow\'s mouth');
    const { acts, continuance } = t.glance;
    expect(acts[0]?.subject).toBe('t__mouth_coins');
    expect(acts.slice(0, -1).some(a => a.marks.some(m => !!m.ask))).toBe(false);
    expect(continuance?.said).toEndWith(`${AimGrown.more} Look for either at Holm.`);
  }, 30000);
  // Other work near before far (OR-11544): told at the barrow that it wants more hands, a company had been sent first
  // of all to ask after the Lull. The yard and all about it are in one hex here, a mill in the next, the map had.
  it('leads to work in this country before work that leads out of it, whichever was held first', async () => {
    const lands = country.replace('Place town "Holm" is settlement.', `Place region "the Fells" is region.
      Place t0 "the fell" is wilderness within region. Place t1 "the far fell" is wilderness within region.
      Place town "Holm" is settlement within region.
      Place farm "Farmill" is settlement within region. Place mill "the mill" is room within farm outdoors.
      Passage out "the town's end" is path between yard and t0. Passage over "the fell road" is path between t0 and t1.
      Passage up "the mill lane" is path between t1 and mill.`)
      .replace('is site', 'is site within region');
    const far = 'Objective mill when not heard(party) toward mill "Ask at {mill}.".';
    const start = (kyr: string) => Tiny.start(kyr, { party: [{ name: 'Tam', raceId: 'human',
      classId: 'warrior' }], horizon: ['services', 'needs', 'inhabitants', 'bonds'], earned: true,
      chart: { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {}, places: { t0: 0, t1: 1, town: 0, barrow: 0, farm: 1 } } });
    const led = async (more: string) => {
      const t = await start(lands.replace('Goal false.', `${more} Goal false.`));
      return gold(await t.follow('delve').play('To the barrow\'s mouth').then(() => t));
    };
    expect(await led(`${far} ${ask}`)).toEqual(['Resolve to ask at the smithy']);
    expect(await led(far)).toEqual(['Resolve to ask at the mill']);
    // So too with none followed: which of them is offered to be taken up (OR-11676).
    const none = await start(lands.replace(/Objective delve [^\n]*\n/, '').replace('Goal false.', `${far} ${ask} Goal false.`));
    expect(none.glance.acts.filter(a => a.why === 'held').map(a => a.label)).toEqual(['Set out to ask at the smithy']);
  }, 30000);
  // Told from the first who is looking for work and where (tellsWhere), the company is led to them before any other
  // work (OR-11544): fourteen led lives of twenty had set the undertaking they had chosen aside instead.
  it('leads to someone it was only told would come, before other work, and says who and where', async () => {
    const t = await at(`${told} ${ask}`);
    expect(gold(t)).toEqual(['Enter Holm']);
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} Nell, at the inn, is looking for work.`);
    await t.play('To the yard');
    expect(gold(t)).toEqual(['To the inn']);
    await t.play('To the inn');
    expect(gold(t)).toEqual(['Talk to Nell']);
    expect(t.campaign.following).toEqual({ id: 't__delve', chosen: true });
  }, 30000);
  it('knows nowhere to look for them once what it was told is so no longer', async () => {
    const t = await at(`${told} Initially Assert stale(work). ${ask}`);
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
  }, 30000);
  // An aim followed as far as this country goes: the dragon's, come to the march-stone. A warrior at a country fair had
  // no lead for twenty pages, the vault she set aside for it still wanting a fourth (OR-12237).
  it('takes up again what was set aside, though it wants more hands, where nothing known bears on the aim', async () => {
    const t = await at('Entity slain: fact "The dragon is slain.". Objective dragon when true until knows(party, slain) "Slay it, beyond the march.".');
    await t.follow('dragon').play('To the yard');
    expect(t.glance.continuance?.said).toBe(`${AimAside.unfound} There is other work in hand meanwhile.`);
    expect(gold(t)).toEqual(['Resolve to go down into the barrow']);
    // Which is followed then, and says what it wants; never the dragon's again, that leads nowhere still.
    await t.follow('delve').play('To the smithy');
    expect(t.glance.continuance?.said).toContain(AimGrown.more);
    expect(gold(t)).toEqual([]);
  }, 30000);
});
describe('an aim that waits on hands', () => {
  // Down a drop, no way back known, nobody was named where a way not yet taken led: kite's mage in the undercroft was
  // told who was looking for work in every room about it, and not there (OR-14037).
  it('says who and where though no way to them is known from here', async () => {
    const t = await at(`${told} Place pit "the bone-pit" is room within barrow indoors.
      Place nook "the bone-nook" is room within barrow indoors. Passage slot "the slot" is door between pit and nook.
      Passage hatch "the hatch" is door between pit and hall. Passage pipe "the pipe" is path between mouth and pit one way. Passage crawl "the crawl" is path between nook and mouth.`,
    country.replace('  Passage stair "the stair" is path between mouth and hall.\n', ''));
    for (const s of ['pipe,t__pit', 'hatch,t__hall', 'hatch,t__pit']) { await t.perform(`go(t__${s})`); }
    expect(gold(t)).toEqual(['To the bone-nook']);
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} Nell, at the inn, is looking for work.`);
  }, 30000);
});
describe('an aim beyond the company in another country', () => {
  // From a kitchen with a supper still to be made in it, fowigono's warrior had been turned back to a dragon beyond
  // him, five hours off, and stood in the kitchen with nothing led (OR-12375).
  it('is not taken up in place of one with nothing to do here, while the page leads on to somewhere new', async () => {
    const kyr = country.replace('Place town "Holm" is settlement.', `Place region "the Fells" is region.
      Place t0 "the fell" is wilderness within region. Place t1 "the far fell" is wilderness within region.
      Place town "Holm" is settlement within region.
      Passage out "the town's end" is path between yard and t0.
      Passage over "the fell road" is path between t0 and t1.
      Entity slain: fact "The dragon is slain.".
      Objective dragon when true until knows(party, slain) "Slay it, beyond the march.".`)
      .replace('is site', 'is site within region').replace('between yard and mouth', 'between t1 and mouth');
    const t = (await Tiny.start(kyr, { party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }], earned: true,
      horizon: ['services', 'needs', 'inhabitants', 'bonds'],
      chart: { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {}, places: { t0: 0, t1: 1, town: 0, barrow: 1 } } }))
      .follow('dragon');
    expect(t.glance.acts.map(a => a.label)).toEqual(['To the smithy']);
    expect(t.glance.continuance?.said).toBe(AimAside.unfound);
  }, 30000);
});
// OR-14228: "Whoever you heard, at the stair under the fallen stones, is looking for work", and no page had said that
// anybody was heard: what was told of coming to the stair had taken the page's sentences.
const unlit = country.replace('path between yard and mouth.', `path between yard and step. Initially Assert unlit(step).
  Place step "the step under the stones" is room within barrow underground 1 down.
  Place landing "the long landing" is room within barrow underground 1 down.
  Passage foot "the foot of the step" is path between step and landing.
  Passage last "the last of the steps" is path between landing and mouth.
  Person nell "Nell" at step { Role "a soldier". Ancestry human. Calling warrior. Peaceable. }
  Initially Assert willing(nell, party). Initially Set hire(nell) to 4.
  Relation down(group). Rule under when at(party, step) and not down(party)
    says "You let go of the last root. The two stones close overhead. The day is gone." { Assert down(party). }
  Observe step_sound at step as sound when benighted(party) "Your boot stops at the lip of a ledge.".`);
const going = async (...names: string[]) => (await Tiny.start(unlit.replace('of 1', `of ${names.length}`), {
  party: names.map(name => ({ name, raceId: 'human', classId: 'warrior' })),
  horizon: ['services', 'needs', 'inhabitants', 'bonds'] })).follow('delve');
describe('somebody only heard who might go along', () => {
  it('says of somebody in the dark that they were heard, and leads back to them as no more than that', async () => {
    const t = await going('Tam');
    await t.play('To the step under the stones');
    expect(t.leaf.glanced!.presence).toEqual(['In the dark you can hear someone breathing close by.']);
    await t.play('To the long landing');
    expect(t.glance.continuance?.said).toEndWith(': ask whoever you heard, at the step under the stones, to go with you.');
  }, 30000);
  it('might come along where they were heard, and looks for work once they were seen', async () => {
    const said = async (...first: string[]) => {
      const t = await going('Tam', 'Wat');
      // Nobody is named before the company has been where they are.
      expect(JSON.stringify(t.glance)).not.toMatch(/Nell|you heard|come along|for work/);
      await t.play('To the step under the stones', ...first, 'To the long landing', 'To the barrow\'s mouth',
        'To the hall of bones', 'To the barrow\'s mouth');
      return t.glance.continuance?.said?.slice(t.glance.continuance.said.indexOf(AimGrown.more) + AimGrown.more.length);
    };
    expect(await said()).toBe(' Whoever you heard, at the step under the stones, might come along.');
    expect(await said('Light a torch')).toBe(' Nell, at the step under the stones, is looking for work.');
  }, 30000);
});
