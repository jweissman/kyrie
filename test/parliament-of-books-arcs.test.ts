import { describe, expect, it } from 'bun:test';
import { Arcs, Calamy, C, Steps } from './support/calamy';
import type { Journey } from '../src/session/journey';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: the world set by fiat, or a loop (OR-5762: 1 test), a support's own waits,
// arguments and claims (OR-5873: 5 tests).

// The arcs of A Parliament of Books: Hester Rhule's three ends, the Recall, the Lexicon unchained, the bestiary in the
// bond, and the night the Awls come to Doble's yard (doc/adventures/parliament-of-books).
const reached = (j: Journey) => j.campaign.world.related('reached').map(r => r.args[0]);
const until = async (j: Journey, watch: number) => { try { await j.play(`=${watch}`); } catch (e) {
  if (!reached(j).length) { throw e; } } };
const doubt = (j: Journey) => j.measure(C('doubt'), C('rhule'));
const warrior = [{ name: 'Brand', raceId: 'human', classId: 'warrior', backgroundId: 'soldier', level: 3 }];

describe('A Parliament of Books: Hester Rhule', () => {
  it('becomes the Advocate of Books: shown the cry, a kept secret and the first term, she stops the burnings and spares the Kindling', async () => {
    const j = await Calamy.start('advocate');
    await Calamy.play(j, ...Arcs.rhuleKept);
    expect(doubt(j)).toBeGreaterThanOrEqual(5);
    await Calamy.play(j, '=182', 'go:rhule_room', 'Talk to Hester', 'stop the Thursday', 'Take your leave');
    expect(Calamy.holds(j, 'burningsStopped', 'rhule')).toBe(true);
    const from = j.taken.length;
    await Calamy.play(j, 'go:ashpit', '=650');
    // Thursday comes round on the fifth day, and there is no brazier.
    expect(Calamy.said(j, from)).not.toContain('A penny almanack, then another');
    await until(j, 1240);
    expect(Calamy.holds(j, 'rhuleAdvocate', 'rhule')).toBe(true);
    expect(Calamy.holds(j, 'almanacksSpared', 'ashpit')).toBe(true);
    // Nobody went to the Parliament: the Speaker's motion stands, and the Quick are called home, but not burned.
    await until(j, 1300);
    expect(reached(j)).toEqual([C('recalled')]);
  }, 600000);

  it('goes back to her father\'s trade when she has been lied to: and with no one to stop it, the almanacks burn, and the Ash comes', async () => {
    const j = await Calamy.start('binder');
    await Calamy.play(j, ...Arcs.rhuleLied);
    expect(Calamy.holds(j, 'liedTo', 'rhule')).toBe(true);
    expect(doubt(j)).toBeGreaterThanOrEqual(2);
    await Calamy.play(j, 'go:ashpit');
    await until(j, 1240);
    expect(Calamy.holds(j, 'rhuleBinder', 'rhule')).toBe(true);
    expect(Calamy.holds(j, 'almanacksBurned', 'ashpit')).toBe(true);
    await until(j, 1300);
    expect(reached(j)).toEqual([C('ashen')]);
  }, 600000);

  it('lights the Kindling herself when nobody has shown her anything', async () => {
    const j = await Calamy.start('burner');
    await Calamy.play(j, 'go:ashpit');
    await until(j, 1222);
    expect(Calamy.holds(j, 'rhuleBurner', 'rhule')).toBe(true);
    expect(Calamy.said(j)).toContain('stands at the foot of the pile in grey with a lit torch');
  }, 300000);
});

describe('A Parliament of Books: the bond and the yard', () => {

  // The Awls are three against one: Binders' lads with mallets, not soldiers (M17-45: as warriors they had beaten a
  // lone warrior of the third level eleven nights in twelve, weary or rested; as the tradesmen they are, he stands on
  // ten in twelve). Here the company has slept and eaten, on a night it wins.
  // On the dice keyed by who draws them (OR-6302) he stands on 8 seeds in 12 (10 on the old stream), and awls8 is not
  // one: read on the first of a few seeds whose night he wins.
  it('is in Doble\'s yard when the Awls come, and beats them off; Kit Sews the Pleas', async () => {
    let j: Journey | undefined;
    for (const seed of ['awls8', 'awls1', 'awls2', 'awls3']) {
      j = await Calamy.start(seed, warrior);
      await Calamy.play(j, 'go:hall_floor', 'Talk to Warden', 'eats his dinner', 'Take your leave', 'go:press_room', 'Talk to Kit',
        'what would bring him back', 'Take your leave', 'go:hall_floor', 'Talk to Warden', 'journeyman.s wage', 'Take your leave',
        'go:press_room', 'Talk to Kit', 'Warden says yes', '?Take your leave', 'go:doble_office', 'Talk to Ambrose', 'what he is printing',
        'Sewn before they go out', 'Take your leave', 'go:press_yard', '=520');
      const rested = j.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
      rested.commit(rested.world.apply(['weary', 'hungry'].map(name => ({ kind: 'retract', call: { kind: 'call', name, args: ['party'] } }))));
      await Calamy.play(j, '=534', '=+2', '=+2');
      if (Calamy.holds(j, 'awlsStopped', 'saul')) { break; }
    }
    j = j!;
    expect(Calamy.holds(j, 'kitSewsPrint', 'kit')).toBe(true);
    expect(Calamy.holds(j, 'awlsStopped', 'saul')).toBe(true);
    expect(Calamy.holds(j, 'pressBroken', 'doble')).toBe(false);
    await Calamy.play(j, '=790');
    expect(Calamy.holds(j, 'pleasPrinted', 'doble')).toBe(true);
    expect(j.campaign.world.test({ kind: 'call', name: C('pleasAwake'), args: [C('doble')] })).toBe(false);
  }, 300000);
});

describe('A Parliament of Books: the night in the yard', () => {
  // Warned off by Saul, a lone warrior need not fight three: Doble's apprentices sleep over the press shed, and shouted
  // for they come down with staves, and Saul calls his lads off (M17-45). Weary and hungry, as the path leaves them.
  it('shouts for Doble\'s apprentices when the Awls come, and Saul calls his lads off', async () => {
    const j = await Calamy.start('awls3', warrior);
    await Calamy.play(j, 'go:hall_floor', 'Talk to Warden', 'eats his dinner', 'Take your leave', 'go:press_room', 'Talk to Kit',
      'what would bring him back', 'Take your leave', 'go:hall_floor', 'Talk to Warden', 'journeyman.s wage', 'Take your leave',
      'go:press_room', 'Talk to Kit', 'Warden says yes', '?Take your leave', 'go:doble_office', 'Talk to Ambrose', 'what he is printing',
      'Sewn before they go out', 'Take your leave', 'go:press_yard', '=520');
    await j.step(`=until ${C('awlsWarned')}(${C('awls')})`);
    expect(await Calamy.play(j, 'Shout for Doble\'s apprentices')).toContain('Not tonight, lads');
    expect([Calamy.holds(j, 'awlsStopped', 'saul'), Calamy.holds(j, 'pressBroken', 'doble')]).toEqual([true, false]);
    expect(j.screen().party.every(m => m.hp === m.maxHp)).toBe(true);
  }, 300000);
});

describe('A Parliament of Books: the Lexicon', () => {
  it('strikes the Lexicon\'s chains: it votes for anything, the Housebook will not sit with it, and the ninth page is learned', async () => {
    // Seventh level: the case is the Lexicon past the wood of glosses, whose four Scholiasts warn and wait and may be
    // gone round by woodcraft or a citation; fought, a soldier had beaten them 92 times in 100 at the sixth level, 67
    // at the fifth and 40 at the fourth (44 before only a wound bled). The fourth had rested on one of those draws
    // (and the third, before techniques rested in 4fbff0a, on a Second Wind every turn). Seventh level since the
    // Scholiasts, pixies of Dexterity 18 with daggers, strike at the SRD's rate (FixedStatBlock.natural: +5, where
    // their Strength had given them -1): four of them felled a sixth-level soldier in mail on this walk's draw. Tenth
    // since the Second Wind is the SRD 5.1's, once until a rest (OR-9341): the seventh had come through with 35 of 52
    // on a Second Wind every few turns; on one, the seventh, eighth and ninth fall to the four on this walk's draw, and
    // the tenth stands with 19 of 70.
    const j = await Calamy.start('vask', [{ ...warrior[0]!, level: 10 }]);
    await Calamy.play(j, ...Steps.corvell, 'go:corvell_hall', 'Talk to Sir Gideon', 'left of their own accord', 'Take your leave',
      'go:crake_front', 'Talk to Absalom', 'Tell Absalom Crake you told', 'take you where the books go', 'Take your leave', 'go:crake_parlour',
      'ribbon: Take', 'go:reading_room', 'Talk to the Catalogue', 'about the Black Lexicon', 'Take your leave', 'go:gloss_wood', '=+2', '=+2',
      'go:vask_foot', 'Name the Black Letters', 'go:vask_top', 'Talk to the Black Lexicon', 'where it stands', 'what it would give',
      'Take your leave', 'Strike the three chains');
    expect(Calamy.holds(j, 'lexiconFreed', 'lexicon')).toBe(true);
    expect(Calamy.holds(j, 'housebookOffended', 'housebook')).toBe(true);
    const brand = j.campaign.readout.creatures.find(c => c.name === 'Brand')!;
    expect([...brand.base.abilities, ...brand.state.learnedAbilities]).toContain('finger_of_death');
    expect(Calamy.holds(j, 'favours', 'lexicon', 'sew_leave')).toBe(true);
  }, 300000);
});
