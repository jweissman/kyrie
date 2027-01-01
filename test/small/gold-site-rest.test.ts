import { describe, expect, it } from 'bun:test';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import type { Candidate, Situation } from '../../src/presentation/promotion';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { GoldBreach } from '../support/gold-breach';
import { Tiny } from '../support/tiny';

// Gold on through a site's rooms been to, toward the rest of it (OR-7363). With the first deep varied by seed, lives
// played on into its second levels, and there the gold went quiet. From the barrow's robbers' camp, a dead end, back
// in the forecourt every way on had been along, and the lead read the aim as here ("Nothing here bears on your aim
// now") while the long passage led on to the cross-chamber not yet been in: twelve acts with nothing gold. In the dead
// end itself the way back out was never gold, being the way the company came. Now, every way from here been along,
// the rest of the site (SiteRest) is the lead's, its first step gold; and out of a dead end, the one way there
// is (no round: nothing beyond it to go back for). The snare's safe handling: test/features/world/gold-to-help, its
// snare.
// A hold off its door: its hall, a dead-end crack, a passage on to a store, and the aim's jar in a deep under it not
// yet found (as the jar of day lies in the halls below the barrow).
const hold = () => `
  Place moor "the moor" is room outdoors.
  Place hold "the hold" is site.
  Place door "the door of the hold" is room within hold outdoors.
  Place hall "the hall" is room within hold indoors.
  Place crack "a spy-crack" is room within hold indoors.
  Place passage "the passage" is room within hold indoors.
  Place store "the store" is room within hold indoors.
  Passage track "the moor track" is path between moor and door.
  Passage way_in "the way in" is door between door and hall.
  Passage cleft "a cleft in the wall" is path between hall and crack.
  Passage arch "an arch" is path between hall and passage.
  Passage low "a low way" is path between passage and store.
  Place deep "the deep under the hold" is site.
  Place vault "the vault" is room within deep indoors.
  Passage stair "a stair down" is path between store and vault.
  Company party "You" of 1 at door.
  Thing jar "the jar of day" at vault { State kept "A jar stands sealed.". }
  Relation brought(entity).
  Objective jar when not brought(jar) toward jar "Find the jar of day, down under {hold}.".
  Goal false.`;
const golden = (t: Tiny) => t.gold.map(a => a.label);

describe('gold on through a site\'s rooms been to', () => {
  it('leads from a room whose every way has been along on toward a room not yet been to', async () => {
    const t = await Tiny.start(hold(), { horizon: ['probing'] });
    await t.follow('jar').play('To the hall', 'To the passage', 'To the hall', 'To a spy-crack', 'To the hall');
    expect(t.glance.continuance?.kind).toBe('gilded');
    expect(golden(t)).toEqual([expect.stringMatching(/passage/)]);
  });
  // In one walk, through the hall it has been in to the room with a way on not yet taken (OR-11318).
  it('leads out of a dead end by the one way there is, as far as the rest of the site begins', async () => {
    const t = await Tiny.start(hold(), { horizon: ['probing'] });
    await t.follow('jar').play('To the hall', 'To the passage', 'To the hall', 'To a spy-crack');
    expect(golden(t)).toEqual(['To the passage']);
  });
  // A mage of four hit points and her friend had been led on down to the bone hounds with two rooms of the barrow over
  // them unseen, and s4's warrior down the ore pass feet first to his death, the shaft beside it not yet looked at
  // (OR-11102, two led lives).
  it('leads on to the rest of the site before a way in among what could end the company', async () => {
    const bears = 'Person bears "the bears" at pit { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair pit. }';
    const at = async (chute: string, more: string) => {
      const t = await Tiny.start(hold().replace('  Company party', `
  Place pit "the pit" is room within hold underground.
  Passage chute "the chute" is shaft between crack and pit${chute}.
  ${more}
  Company party`), { horizon: ['probing', 'inhabitants'] });
      return t.follow('jar').play('To the hall', 'To a spy-crack');
    };
    // Nor first down a drop there is no coming back by, quiet though it is (OR-11778).
    for (const [chute, quiet] of [['', /pit/], [' one way', /hall/]] as const) {
      const t = await at(chute, bears);
      expect(golden(t)).toEqual([expect.stringMatching(/hall/)]);
      // And says why it goes back (the impatient presser of 26 December, P40: "the smooth passage is open to you now",
      // and the gold back up a level with no word: OR-11883).
      expect(t.glance.need).toContain('In the pit is a fight you could fall in. Not yet seen: the passage.');
      expect(golden(await at(chute, ''))).toEqual([expect.stringMatching(quiet)]);
    }
  });
  // To come to a room further in that no way it knows of goes to (OR-11621): five rooms of the barrow unseen behind the
  // black pool, s0's warrior was led by nothing there, the pit of bones the first of her rows, and fell in it.
  it('leads back to the rest of the site from before what is beyond the company, to a room further in than any it knows', async () => {
    const t = await Tiny.start(hold().replace('  Company party', `
  Place pit "the pit" is room within hold underground. Place den "the den" is room within hold underground.
  Passage chute "the chute" is shaft between crack and pit. Passage gap "the gap" is path between pit and den.
  Person bears "the bears" at pit { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair pit. }
  Company party`).replace('when not brought(jar) toward jar', 'when not been(party, den) toward hold'),
    { horizon: ['probing', 'inhabitants'] });
    await t.follow('jar').play('To the hall', 'To a spy-crack');
    expect(golden(t)).toEqual([expect.stringMatching(/hall/)]);
  });
  // The last of it past a band that holds the way down (DeepGates: nobody goes by while they stand). With every other
  // room of the barrow seen, nothing was gold, and from the town the gold led back in to nothing, though the burned men
  // on the stair were no match for the three of them (OR-11622, s0's warrior; the repetition census).
  it('leads, the rest seen, to a band that holds the way on and that the company should beat, and to no other', async () => {
    const at = async (who: string) => {
      const t = await Tiny.start(hold().replace('of 1 at door', 'of 2 at door').replace('  Company party', `
  Person wardens "the wardens" at hall { Role "a band". Species ${who}. Temperament territorial. Lair hall. Guards arch.
    State wardens_holding blocking "The wardens stand across the way.". Warns "They watch you.". Comes "They come at you.". }
  Initially Assert barsFrom(wardens, hall).
  Company party`), { horizon: ['probing', 'inhabitants'], party: [{ name: 'Sib', raceId: 'human', classId: 'warrior' },
        { name: 'Car', raceId: 'human', classId: 'warrior' }] });
      return t.follow('jar').play('To the hall', 'To a spy-crack');
    };
    expect(golden(await at('rat. Numbers 1'))).toEqual([expect.stringMatching(/hall/)]);
    expect(golden(await at('bear. Numbers 3'))).toEqual([]);
  });
  // Nor is a room past them out of reach where the company has gone round (OR-11785): the cage of a mine's shaft held,
  // the haulage under it been in by the ore pass, and from the level over it the page said that the aim was here.
  it('leads round a band that holds the nearer way, by a way that is open', async () => {
    const t = await Tiny.start(hold().replace('  Company party', `
  Passage drift "a drift" is path between crack and passage.
  Person wardens "the wardens" at hall { Role "a band". Species bear. Numbers 3. Temperament territorial. Lair hall.
    Guards arch.
    State wardens_holding blocking "The wardens stand across the way.". Warns "They watch you.". Comes "They come at you.". }
  Initially Assert barsFrom(wardens, hall).
  Company party`), { horizon: ['probing', 'inhabitants'] });
    await t.follow('jar').play('To the hall', 'To a spy-crack', 'To the passage', 'To a spy-crack', 'To the hall');
    expect(golden(t)).toEqual([expect.stringMatching(/crack|passage/)]);
  });
  // The stop at the door is asked of the world again from the moor (WaysOfAim.stopped), every way on from the door
  // been along by then: let go, the gold had gone back in to the bears where the pages between were not looked at
  // (OR-11714).
  it('leads back in to none of it past what could end the company, the pages on the way looked at or not', async () => {
    const out = async (looked: boolean) => {
      const t = (await Tiny.start(hold().replace('  Company party', `
  Person bears "the bears" at hall { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair hall. }
  Company party`), { horizon: ['probing', 'inhabitants'] })).follow('jar');
      const steps = ['To the hall', 'To the door of the hold', 'Out to the moor'];
      if (!looked) { return golden(await t.play(...steps)); }
      for (const step of steps) { await t.play(step); }
      return golden(t);
    };
    expect(await out(false)).toEqual([]);
    expect(await out(true)).toEqual([]);
  });
  // A map's cross at the fallen stones, searched and nothing there: the rest of the woods had led out to their edge,
  // and the edge back to the stones, the place the aim names, seven times over (OR-11102, tazegoze's cleric).
  it('leads out of the room the aim names toward the rest of the site once, not back to it and out again', async () => {
    const t = await Tiny.start(hold().replace('  Goal false.', `  Relation found(entity).
  Objective cross when not found(jar) toward hall "The map marks the hall. Search there.".
  Goal false.`).replace('toward jar', 'toward hall'), { horizon: ['probing'] });
    await t.follow('cross').play('To the hall', 'To the passage', 'To the hall');
    const ways: string[] = [];
    for (let n = 0, to = t.gold[0]?.command; n < 6 && to; n++, to = t.gold[0]?.command) {
      ways.push(to);
      await t.perform(to);
    }
    expect(ways).toEqual([...new Set(ways)]);
    expect(t.glance.continuance?.kind).toBe('frontier');
  });
  // So out of a dead end the aim names, the one way there is: a heifer in a pinfold, nothing to be done for her by day,
  // and the gold out to the wood's edge and straight back in, three times over (gold-rounds, life 0, 24 December).
  it('leads out of a dead end the aim names, and back into it, no second time', async () => {
    const t = await Tiny.start(hold().replace('  Goal false.', `  Relation freed(entity).
  Objective penned when not freed(jar) toward crack "The heifer in the crack is held for a fine.".
  Goal false.`), { horizon: ['probing'] });
    await t.follow('penned').play('To the hall', 'To a spy-crack');
    const ways: string[] = [];
    for (let n = 0, to = t.gold[0]?.command; n < 6 && to; n++, to = t.gold[0]?.command) {
      ways.push(to);
      await t.perform(to);
    }
    expect(ways).toEqual([...new Set(ways)]);
    expect(t.where()).toBe('t__crack');
    expect(t.glance.continuance?.kind).toBe('frontier');
  });
  // The barrow's forecourt had led on by the long passage toward the cross-chamber, beyond the company, and the passage
  // back for the robbers' camp, a fight either of two could fall in, round (OR-11102, s7's commoner).
  // Nor for one whose fight its own row would ask of again (the last two presses of the walk): s4's warrior went from
  // the haulage way, beside the shaft bottom, to the winze's foot for the ore bin, and back for the shaft bottom.
  // Nor for one past a room beyond the company that it has been in (beyond): from an adit's crossing, one room of
  // it left, a warrior was led off by the old stope toward stores past a hall of goblins, and straight back.
  const risky = async (pit: string, beyond = false) => {
    const band = (id: string, at: string, by: string, of: string) => `
  Person ${id} "the ${id}" at ${at} { Role "a band". Species ${of}. Temperament territorial. Lair ${at}. }
  Initially Assert drawable(${id}).
  ${DeepSounds.beside({ id, room: at, temperament: 'territorial' }, [by]).join('\n')}`;
    const t = await Tiny.start(hold().replace('of 1 at door', 'of 2 at door').replace('  Company party', `
  Place pit "the pit" is room within hold underground.
  Passage chute "the chute" is shaft between crack and pit.
  Place den "the den" is room within hold underground.
  Passage gap "the gap" is path between hall and den.
  ${beyond ? 'Place bins "the bins" is room within hold underground. Passage sill "a sill" is path between pit and bins.' : ''}
  ${band('others', 'pit', 'crack', pit)}
  ${band('goblins', 'den', 'hall', 'goblin. Numbers 2. Level 1')}
  Company party`), { horizon: ['probing', 'inhabitants'], party: [{ name: 'Sib', raceId: 'human', classId: 'mage' },
      { name: 'Car', raceId: 'human', classId: 'warrior' }] });
    await t.follow('jar').play('To the hall', 'To the passage', 'To the store', 'To the passage', 'To the hall', 'To a spy-crack', 'To the hall');
    const round = beyond ? ['cleft,t__crack', 'chute,t__pit', 'chute,t__crack', 'cleft,t__hall'] : [];
    for (const to of [...round, 'way_in,t__door', 'way_in,t__hall']) { await t.perform(`go(t__${to})`); }
    expect(t.where()).toBe('t__hall');
    expect(golden(t)).toEqual([]);
    expect(t.glance.continuance?.said).toBe('Your aim\'s way on is down to the den, at a risk.');
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    return t;
  };
  it('leads on toward no room beyond the company where the one other way on is at a risk, and says so', async () => {
    await risky('bear. Numbers 3');
  });
  // Fowigono's warrior, turned back by the gate-fishers, was told "Down to the pipe gallery by the great pipe: your
  // aim's way, at a risk" in the gate-hall for three pages, and the rows were two finds and a notebook (OR-12370). So
  // with that way among those the page may lead with, and none of the four.
  it('leads on toward no room at a risk where the one other way on is at a risk too, and draws its row', async () => {
    const t = await risky('goblin. Numbers 2. Level 1'), den = t.glance.acts.find(a => a.label === 'Down to the den')!;
    const cand: Candidate = { ...den, kind: 'way', whys: [], order: 0, marks: den.marks };
    const s: Situation = { threat: false, warned: false, dark: false, settled: true, open: false, aimed: true };
    const four = AimContinuity.of(t.campaign, t.screen, { acts: [], cands: [cand], s });
    expect([four.continuance?.said, four.acts.map(a => a.label)])
      .toEqual(['Your aim\'s way on is down to the den, at a risk.', ['Down to the den']]);
  });
  it('leads on toward no room past one beyond the company where the one other way on is at a risk', async () => {
    await risky('bear. Numbers 3', true);
  });
  // A mage had been led to the head of a cage's shaft, out of it and straight back, its wheel on no row led: the only
  // other way on went in among what could end her (OR-11102, s4's). What else is done in the wheel's room is no step:
  // she had put beads in a casket there and taken them out again, seven times over, in gold.
  it('leads to what bars the way to the rest of the site, and to nothing else in its room', async () => {
    const low = '  Passage low "a low way" is path between passage and store';
    const at = (turn: string) => Tiny.start(hold()
      .replace(low, `${low} opening when state(wheel, free) "The grating is down."`)
      .replace('  Company party', `
  Place pit "the pit" is room within hold underground.
  Passage chute "the chute" is shaft between passage and pit.
  Person bears "the bears" at pit { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair pit. }
  Thing casket "a casket" at passage { State open_c "A casket stands open.". Holds. }
  Thing wheel "the wheel" at passage { State stuck "A wheel holds the grating down.". State free "The grating is up.". ${turn} }
  Company party`), { horizon: ['probing', 'inhabitants', 'belongings'] })
      .then(t => t.follow('jar').play('To the hall', 'To a spy-crack', 'To the hall', 'To the passage'));
    expect(golden(await at('Change turn "Turn the wheel" from stuck to free.'))).toEqual([expect.stringMatching(/wheel/i)]);
    const fast = await at('');
    expect(golden(fast)).toEqual([]);
    expect(fast.glance.continuance).toMatchObject({ kind: 'frontier', said: expect.stringMatching(/wheel bars the way/) });
  });
});

// What is left of a site, all of it past more than the company can take, is said to be so, and other work led to.
describe('the rest of a site held beyond the company', () => {
  // Not to gear that stands where the company has not been (OR-11790): a mine's winding wheel over its shaft, and from
  // the shaft's foot, a crowbar in the pack, the gold had gone to and fro for it, the last room but that held by bears.
  it('leads to no way worked from its other side alone, and says what holds what is left', async () => {
    const at = (stands: string) => Tiny.start(hold().replace('toward jar', 'toward hold')
      .replace('  Company party', `
  Place head "the shaft head" is room within hold indoors.
  Passage shaft "the shaft" is shaft between crack and head opening when state(wheel, free) "The cage is down.".
  Person bears "the bears" at store { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair store. }
  Thing wheel "the wheel" at ${stands} { State stuck "A wheel stands seized.". State free "The wheel turns.".
    Change turn "Work the wheel free" from stuck to free. }
  Company party`), { horizon: ['probing', 'inhabitants', 'belongings'] })
      .then(t => t.follow('jar').play('To the hall', 'To the passage', 'To the hall'));
    expect(golden(await at('crack'))).toEqual([expect.stringMatching(/crack/)]);
    const over = await at('head');
    await over.play('To a spy-crack', 'To the hall');
    expect(golden(over)).toEqual([]);
    expect(over.glance.continuance?.said).toBe('What is left of the hold lies past more than you can take as you stand: '
      + 'more hands, or more seasoning, first.');
  });
  // Nor is a room told of, further into the site than any way known, only said to have no known way to it (OR-11791):
  // the barrow's robbers beyond her, s7's mage, sent to its embalmers' room, was told that and led nowhere.
  it('says what holds what is left where the room the aim names is past it', async () => {
    const t = await Tiny.start(hold().replace('toward jar', 'toward den').replace('  Company party', `
  Place den "the den" is room within hold indoors. Passage gap "the gap" is path between store and den.
  Person bears "the bears" at store { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair store. }
  Company party`), { horizon: ['probing', 'inhabitants'] });
    await t.follow('jar').play('To the hall', 'To a spy-crack', 'To the hall', 'To the passage', 'To the hall');
    expect(golden(t)).toEqual([]);
    expect(t.glance.continuance?.said).toBe('What is left of the hold lies past more than you can take as you stand: '
      + 'more hands, or more seasoning, first.');
  });
  // Nor held by the band that stands before the way on: from the robbers' camp, the burned men before the barrow's
  // stair and all else of it seen, a life was told that the aim was here and nothing could be done for it.
  it('says so where a band that could end the company stands before the way to what is left', async () => {
    const at = async (who: string) => {
      const t = await Tiny.start(hold().replace('toward jar', 'toward hold').replace('of 1 at door', 'of 2 at door')
        .replace('  Company party', `
  Person wardens "the wardens" at hall { Role "a band". Species ${who}. Temperament territorial. Lair hall. Guards arch.
    State wardens_holding blocking "The wardens stand across the way.". Warns "They watch you.". Comes "They come at you.". }
  Initially Assert barsFrom(wardens, hall).
  Company party`), { horizon: ['probing', 'inhabitants'], party: [{ name: 'Sib', raceId: 'human', classId: 'warrior' },
        { name: 'Car', raceId: 'human', classId: 'warrior' }] });
      return t.follow('jar').play('To the hall', 'To a spy-crack');
    };
    expect((await at('bear. Numbers 3')).glance.continuance?.said).toBe('What is left of the hold lies past more than the '
      + 'company can take as it stands: more hands, or more seasoning, first.');
    expect(golden(await at('rat. Numbers 1'))).toEqual([expect.stringMatching(/hall/)]);
  });
});
// Nor is a room beside this one, not yet seen, passed over for being next to it (OR-12558): in the barrow's
// cross-chamber, bone hounds at the back-stone past it and the north recess unseen, s0's cleric had nothing gold. And
// from a room off, the gold went toward the dreaded one and back, round and round.
describe('gold where the way to the room the aim waits on goes in among what could end the company', () => {
  const at = async (from: string, ...way: string[]) => {
    const t = await Tiny.start(hold().replace('  Company party', `
  Place pit "the pit" is room within hold underground.
  Passage chute "the chute" is shaft between ${from} and pit.
  Person bears "the bears" at pit { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair pit. }
  Company party`).replace('when not brought(jar) toward jar', 'when not been(party, pit) toward hold'),
    { horizon: ['probing', 'inhabitants'] });
    await t.follow('jar').play('To the hall', ...way);
    return [t.glance.lead?.source, golden(t)];
  };
  it('leads to an unseen room beside this one, the dreaded one next to it', async () => {
    expect(await at('hall', 'To a spy-crack', 'To the hall')).toEqual(['deeper', ['To the passage']]);
  });
  it('leads to an unseen room beside this one, the dreaded one a room off', async () => {
    expect(await at('crack', 'To a spy-crack', 'To the hall')).toEqual(['deeper', ['To the passage']]);
  });
});

describe('gold back from what is beyond the company', () => {
  // The walking dust before her at the foot of a stair, a hasty warrior was told only of "a fight you could fall in" in
  // the room beyond, and that more hands were wanted some eighteen presses on (impatient-presser-v3-10, P37; OR-13094).
  it('says who here is beyond the company, and what is wanted first, where it leads back from them', async () => {
    const bears = (who: string, at: string) => `Person ${who} "the ${who}" at ${at} { Role "bears". Species bear. Numbers 3.
      Temperament territorial. Lair ${at}. Warns "They watch you.". Comes "They come at you.". }`;
    const t = await Tiny.start(hold().replace('  Company party', `
  Place pit "the pit" is room within hold underground.
  Passage chute "the chute" is shaft between crack and pit.
  ${bears('sows', 'crack')} ${bears('bears', 'pit')}
  Company party`), { horizon: ['probing', 'inhabitants'] });
    await t.follow('jar').play('To the hall', 'To a spy-crack');
    expect(golden(t)).toEqual([expect.stringMatching(/hall|passage/)]);
    expect(t.glance.need).toContain('The sows here are beyond you as you are; more hands, or more seasoning, first.'
      + ' Not yet seen: the passage.');
    await t.play('To the hall');
    expect(t.glance.need?.join(' ') ?? '').not.toContain('fight you could fall in');
  });
  // From before a room with a bear in it, one alone was told to ask for a hand, and from beside the bear was led on
  // past it (OR-13287: a thief of s4, hurt, on into the room of what had broken her rest).
  it('leads one alone past nobody beyond them, where a hand is to be had, from beside them as from the door', async () => {
    let peace = '';
    const at = async (who: string, ...ways: string[]) => (await Tiny.start(hold().replace('of 1 at door', 'of 1 at moor')
      .replace('  Company party', `
  Person bears "the bears" at hall { Role "bears". Species ${who}. Temperament wary. Lair hall. }
  Person hob "Hob" at moor { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Initially Assert willing(hob, party). Initially Set hire(hob) to 0. ${peace}
  Company party`), { horizon: ['probing', 'inhabitants', 'services'] })).follow('jar')
      .play('Into the hold', ...ways);
    const asked = 'Your aim\'s fight is beyond you alone: ask Hob, at the moor, to go with you.';
    for (const ways of [[], ['To the hall']]) {
      const t = await at('bear. Numbers 3', ...ways);
      expect([golden(t), t.glance.continuance]).toEqual([['Out to the moor'], expect.objectContaining({ said: asked })]);
    }
    expect(golden(await at('rat', 'To the hall'))).toEqual([expect.stringMatching(/crack|passage/)]);
    // Those who let the company be bar nothing, as hobs parleyed with at their hold's mouth.
    peace = 'Initially Assert tolerates(bears, party).';
    expect(golden(await at('bear. Numbers 3', 'To the hall'))).toEqual([expect.stringMatching(/crack|passage/)]);
  });
});

// From the head of a mine's shaft the gold went to the top of an ore chute, for the foot of it lay on the aim's level,
// and from the top, a drop, back to the head, three times over, a spring beside them never seen (rehedavi's life, 31
// December; OR-14172). What is left at the foot is past a fight the company could fall in, and its rest leads here.
describe('gold between two levels joined by a shaft and by a drop', () => {
  const mine = `
  Place pit "the pit" is site. Place upper "the upper workings" is level within pit.
  Place lower "the deep" is level within pit.
  Place head "the shaft head" is room within upper indoors. Place lip "the chute's top" is room within upper indoors.
  Place stope "the stope" is room within upper indoors. Place spring "the spring" is room within upper indoors.
  Place foot "the chute's foot" is room within lower underground. Place sump "the sump" is room within lower underground.
  Place den "the den" is room within lower underground. Place vault "the vault" is room within lower underground.
  Passage shaft "the shaft" is shaft between head and sump taking 30 minutes.
  Passage drift "the drift" is path between head and lip taking 2 minutes. Passage cut "the cut" is path between head and stope.
  Passage low "the low way" is path between stope and spring.
  Passage chute "the chute" is shaft between lip and foot one way taking 2 minutes.
  Passage haul "the haulage" is path between foot and sump. Passage gap "the gap" is path between sump and den.
  Place crypt "the crypt" is room within lower underground.
  Passage crack "the crack" is path between den and crypt. Passage last "the last way" is path between crypt and vault.
  Person bears "the bears" at den { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair den. }
  Thing cup "the cup" at vault { State kept "A cup stands here.". }
  Relation brought(entity).
  Objective seek when not brought(cup) toward vault "Find {cup}, at the bottom of the pit.".
  Company party "You" of 1 at head.
  Goal false.`;
  it('leads from the head to what is left above, not to the drop and back', async () => {
    const t = await Tiny.start(mine, { horizon: ['probing', 'inhabitants'] });
    await t.follow('seek').play('To the stope', 'To the shaft head', 'To the chute\'s top', 'To the chute\'s foot',
      'To the sump', 'To the shaft head');
    expect([t.glance.lead?.source, golden(t)]).toEqual(['deeper', ['To the stope']]);
  });
});
