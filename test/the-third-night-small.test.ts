import { describe, expect, it } from 'bun:test';
import { AimAdvances } from '../src/presentation/aim-advances';
import { CoinReading } from '../src/presentation/coin-reading';
import { PlayerFrame } from '../src/presentation/player-frame';
import { Pursuit } from '../src/session/pursuit';
import { Glanced } from './support/glanced';
import { Wrayford, build, home, w } from './support/wrayford';

// The Third Night's small adventures, each played by the labels a player sees from the steps in test/fixtures/wrayford,
// and each checked for what it changed in the city and what it leads to later.

describe('The Third Night: the Liberty', () => {
  it('the hide, judged by its brand, and the bear-ward\'s boy sent home by a drover\'s whistle: the Abbess obliged, the knife given', async () => {
    const g = await Wrayford.start();
    await g.fixture('liberty', 'tull', 'court');
    expect(g.knows('hide_brand')).toBe(true);
    expect(g.holds('hideFor', 'ham')).toBe(true);
    expect(g.holds('hamGrateful', 'party')).toBe(true);
    expect(g.measure('abbessRegard', 'abbess')).toBe(1);
    await g.fixture('liberty', 'bears');
    expect(g.holds('robinHome', 'robin')).toBe(true);
    expect(g.at('robin')).toBe(w('tull_shop'));
    expect(g.page).toMatch(/You take the Tull knife/);
    // A drover who owes you speaks for the city when the captain comes.
    await g.until(360);
    expect(g.holds('hamSpoke', 'ham')).toBe(true);
    expect(g.measure('captainView', 'sefton')).toBe(1);
  }, 240000);
});

// The four acts at his press ask for coin by the Query printReady, and nothing had been said of a purse short of it
// (OR-11556).
describe('The Third Night: the printer', () => {
  it('says what a sheet costs to a company short of it, its acts asking their price by a name', async () => {
    const { j } = await Wrayford.start(home);
    j.put('party', 'quoin_shop'); j.put('quoin', 'quoin_shop');
    j.assert('knows', 'party', 'quoin_prints'); j.assert('knows', 'party', 'jennet_hates');
    const elegy = () => CoinReading.read(j.campaign).filter(s => /elegy/.test(s.choice.name))
      .map(s => CoinReading.why(s));
    j.coin(2);
    expect(elegy()).toEqual(['It costs 3 coin, and you have 2.']);
    j.coin(3);
    expect(elegy()).toEqual([]);
  });
});

describe('The Third Night: kindnesses', () => {
  it('a proud widow\'s husband\'s tools brought home, and a dead boy\'s ring on the girl who was to marry him', async () => {
    const g = await Wrayford.start();
    await g.fixture('kindness', 'win');
    expect(g.holds('toolsHome', 'win')).toBe(true);
    expect(g.holds('winClaimTold', 'win')).toBe(true);
    // Helping her, you hear about a shirt that stank of lamp-oil: a thread of the mystery.
    expect(g.knows('pinch_shirt')).toBe(true);
    await g.fixture('kindness', 'ring');
    // A herdsman cannot argue a pawnbroker out of her ledger; eight coin can.
    expect(g.holds('triedPratt', 'party')).toBe(true);
    expect(g.holds('annisRing', 'annis')).toBe(true);
    expect(g.measure('temper', 'wray')).toBe(2);
  }, 240000);
});

describe('The Third Night: the offal cart', () => {
  it('for a monk: up the pier face, down on Pell\'s rope, into the Shambles before dawn, over the bridge by the Liberty\'s privilege', async () => {
    const g = await Wrayford.start(build('monk'));
    await g.fixture('cart', 'day1', 'night1');
    expect(g.holds('kempAgrees', 'party')).toBe(true);
    expect(g.at('wat_dead')).toBe(w('shambles'));
    await g.fixture('cart', 'dawn');
    expect(g.at('joss_dead')).toBe(w('tanyards'));
    expect(g.holds('cartFound', 'wray')).toBe(false);
    expect(g.holds('seenAtRail', 'party')).toBe(false);
    await g.fixture('cart', 'over');
    expect(g.holds('buriedByNight', 'wray')).toBe(true);
    await g.until(440);
    expect(g.ending()).toEqual([w('earth')]);
  }, 240000);
});

describe('The Third Night: the night of the rising', () => {
  it('for a thief: the flask in the ash, Pinch cornered, his day-book stolen, and the captain told at supper; she spares Maudie', async () => {
    const g = await Wrayford.start(build('thief'));
    await g.fixture('mystery', 'ash', 'pinch');
    expect(g.holds('pinchCowed', 'pinch')).toBe(true);
    expect(g.holds('ruling', 'ruled_tithe')).toBe(true);
    expect(g.knows('daybook_read')).toBe(true);
    expect(g.knows('fire_pinch')).toBe(true);
    expect(g.holds('inchboldNoted', 'party')).toBe(true);
    await g.fixture('mystery', 'captain');
    expect(g.holds('captainPinch', 'party')).toBe(true);
    expect(g.measure('captainView', 'sefton')).toBeGreaterThanOrEqual(2);
    // She asks the one person at the table she has not been told what to think of; a rebel's child who came to supper.
    await g.fixture('mystery', 'supper');
    expect(g.holds('captainAnswered', 'party')).toBe(true);
    expect(g.measure('captainView', 'sefton')).toBeGreaterThanOrEqual(3);
    await g.until(440);
    expect(g.holds('maudieTaken', 'maudie')).toBe(true);
    expect(g.holds('maudieHanged', 'maudie')).toBe(false);
    expect(g.holds('pinchGone', 'pinch')).toBe(true);
  }, 240000);
});

describe('The Third Night: what a build brings', () => {
  it('a cleric says the office under the rail at the curfew, and the Abbess\'s regard carries the Liberty\'s charity, with no check', async () => {
    const g = await Wrayford.start(build('cleric'));
    await g.fixture('office', 'day1');
    expect(g.holds('ritesOffered', 'party')).toBe(true);
    expect(g.holds('spread', 'rites_fact')).toBe(true);
    await g.fixture('office', 'court');
    expect(g.measure('abbessRegard', 'abbess')).toBe(2);
    expect(g.holds('abbessClaims', 'abbess')).toBe(true);
    expect(g.holds('sanctuary', 'party')).toBe(true);
    await g.fixture('office', 'chain', 'bench');
    await g.until(440);
    expect(g.holds('tokenGiven', 'party')).toBe(true);
    expect(g.ending()).toEqual([w('charity')]);
  }, 240000);

  it('a scholar digs the graves by day, learns the ford from Ham\'s herd, and gets two of the three over before the river rises', async () => {
    const g = await Wrayford.start(build('scholar'));
    await g.fixture('scholar', 'day1');
    expect(g.holds('dugOwn', 'party')).toBe(true);
    expect(g.holds('state', 'graves', 'dug')).toBe(true);
    await g.fixture('scholar', 'night2');
    expect(g.knows('ford_way')).toBe(true);
    expect(g.at('joss_dead')).toBe(w('under_arches'));
    await g.until(440);
    expect(g.holds('buried', 'wat_dead')).toBe(true);
    expect(g.holds('buried', 'dunstan_dead')).toBe(true);
    expect(g.holds('buried', 'joss_dead')).toBe(false);
    expect(g.page).toMatch(/the reeve.s men have found the dead where they were left/);
    expect(g.ending()).toEqual([w('third_man')]);
  }, 240000);
});

describe('The Third Night: the satire', () => {
  it('the portrait painted true, wept over by its sitter, carries the motion to release the dead without his wife\'s word', async () => {
    const g = await Wrayford.start(build('warrior'));
    await g.fixture('portrait', 'day1');
    expect(g.holds('state', 'portrait', 'true_likeness')).toBe(true);
    await g.fixture('portrait', 'bench');
    expect(g.holds('portraitHung', 'wray')).toBe(true);
    expect(g.holds('honoriaLobbies', 'honoria')).toBe(false);
    expect(g.holds('clauseRelease', 'wray')).toBe(true);
    // A clause that gives the reeve cover is not the clause that keeps the dead up as the Company's surety.
    expect(g.holds('clauseWorse', 'wray')).toBe(false);
  }, 240000);

  it('the dead ruled goods of a felon: the crowd angrier, the collector bound by his ruling, the pawnbroker armed with it', async () => {
    const g = await Wrayford.start();
    await g.play('To Northgate', 'To the Market Cross', 'Bridge End', 'Read the Company\'s new toll-board', 'Talk to Amos', 'goods of a felon');
    expect(g.holds('ruling', 'ruled_felon')).toBe(true);
    expect(g.measure('temper', 'wray')).toBe(1);
    expect(g.j.offers('a dead man is a carcass')).toBe(false);
    await g.play('Take your leave', 'Ask the pie-seller about the youngest', 'To the Market Cross', 'Cutler\'s Lane', 'Into the pawnshop',
      'about Joss Wilder\'s betrothal ring');
    expect(g.j.offers('the ring was pawned before Joss was any felon')).toBe(false);
    expect(g.j.offers('eight coin for Joss Wilder\'s ring')).toBe(true);
  }, 240000);
});

describe('The Third Night: a stranger at the captain\'s supper', () => {
  it('a traveller with nobody on the rail is believed for having no reason to lie, and the captain goes to the yards', async () => {
    const g = await Wrayford.start(build('traveller'));
    await g.play('To Northgate', 'To the Market Cross', '=356', 'Into the Guildhall', 'Talk to Captain');
    expect(g.j.offers('my father is on that rail')).toBe(false);
    await g.play('I am a stranger here', 'Take your leave');
    expect(g.measure('captainView', 'sefton')).toBe(1);
    expect(g.j.offers('ask the carters, not the Bench')).toBe(false);
  }, 240000);
});

// What is done at the rail, and what answers for it, is in the adventure's own specs (data/adventures/wrayford/specs).
describe('The Third Night: Kit Pardoe, held for the three the company cut down', () => {
  it('is an undertaking from the morning he is taken until somebody answers for it', async () => {
    const g = await Wrayford.start(), aimed = () => (g.j.screen().aims ?? []).some(a => a.id === w('free_kit'));
    await g.play('To Northgate', 'To the Market Cross', 'To the Bridge End', 'Ask Sergeant Gault to let you up',
      'Put ten coin in Gault\'s glove', 'Cut the three down from the rail');
    expect([g.holds('kitTaken', 'kit'), aimed()]).toEqual([false, false]);
    await g.play('Out to the Bridge End', 'Wait until dark', 'Make camp', '=142');
    expect([g.holds('kitTaken', 'kit'), aimed()]).toEqual([true, true]);
    // To hand oneself in is offered before the reeve, with what it costs, and is never the page's gold: what an act
    // costs for good is the player's to choose (OR-11596).
    await g.play('To the Market Cross', 'To Mercer Hill', 'Into the reeve\'s house');
    Pursuit.follow(g.j.campaign, w('free_kit'));
    const own = PlayerFrame.of(g.j.campaign).rows.find(r => r.choice.name.startsWith('Tell the reeve it was you'))!;
    const gold = Glanced.of(g.j.session).glance.acts.filter(a => a.continues).map(a => a.command);
    expect([!!own.action.grave, gold.includes(own.choice.id)]).toEqual([true, false]);
    await g.play('Out to Mercer Hill', 'To the Market Cross', 'To the Bridge End', 'Into the gatehouse', 'Ask Gault to tell the reeve that the ropes rotted');
    expect([g.holds('kitTaken', 'kit'), aimed()]).toEqual([false, false]);
  }, 240000);
});

describe('The Third Night: the three in the ground, and nobody held for them', () => {
  it('leaves the captain to come, whose supper is in the Guildhall and not up the locked stair, and the graves filled', async () => {
    const g = await Wrayford.start();
    g.j.assert('knows', 'party', w('decree_known'));
    for (const who of ['wat_dead', 'dunstan_dead', 'joss_dead']) { g.j.assert(w('buried'), w(who)); }
    await g.play('To Northgate', 'To the Market Cross');
    expect(g.holds('state', 'graves', 'filled')).toBe(true);
    const led = () => {
      const [aim] = (g.j.screen().aims ?? []).map(a => a.id);
      Pursuit.follow(g.j.campaign, aim!);
      const { rows } = PlayerFrame.of(g.j.campaign), toward = AimAdvances.of(g.j.campaign, rows);
      return [aim, ...rows.filter(r => toward.has(r.choice.id)).map(r => r.choice.name)];
    };
    const hall = expect.stringMatching(/to the Guildhall's long hall$/) as string;
    // Nothing leads to the hall till she is come to it, on the third day (OR-11705): led there on the second, a life
    // had been told in it that nothing could be done, and led in again from every room beside it.
    expect(led()).toEqual([w('before_the_captain')]);
    g.j.assert(w('captainHere'), w('wray'));
    await g.play('Wait a while');
    expect(led()).toEqual([w('meet_the_captain'), hall]);
    // Once she has said on the road what she comes to ask, her question is the aim, and is asked in the same place.
    g.j.assert('knows', 'party', w('captain_question'));
    await g.play('Wait a while');
    expect(led()).toEqual([w('answer_the_captain'), hall]);
  }, 240000);
});
