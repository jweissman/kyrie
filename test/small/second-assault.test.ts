import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { PlayerView } from '../../src/presentation/player-view';
import { PlayTranscript } from '../../src/session/play-transcript';
import { CombatModel } from '../../src/ui/combat-model';
import type { CombatEvent } from '../../src/model';
import { Gauntlet } from '../support/gauntlet';

// A band that comes at the company while it fights another is met in the same command, as the first was, and told
// coming between the two fights (OR-8700): on the mage's first hour, as the corpse-lights' fight in the bone hall
// ended, "The swift banshees come at you without a sound." was told and nothing came of it, the banshees' assault left
// standing as the company walked on to the gallery. The barrow-king's chamber in miniature (test/small/onset-once),
// with his thane beside him: both warn as the company comes in; the king's time is up as a candle is lit, and the
// thane's runs out in the fight with the king. thane: the thane's level (a thane far above the company beats it).
const howe = (thane = 1) => `
  Place flutes "the fluted hall" is room at 0, 0 underground.
  Place throne "the high chamber" is room at 1, 0 underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Person thane "the barrow-thane" at throne {
    Role "the king's last thane". Species revenant. Level ${thane}. Temperament territorial. Lair throne.
    Warns "The thane by the seat turns his skull toward you.".
  }
  Goal false.`;
const warned = async (thane?: number) => {
  const t = await Tiny.start(howe(thane), { horizon: ['inhabitants', 'belongings'],
    party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
  await t.perform('light_item(t__party_1__torch)');
  await t.perform('go(t__high,t__throne)');
  expect(t.world.related('warned').map(r => r.args[0])).toEqual(['t__king', 't__thane']);
  // The time he gave is up; the thane's is not.
  t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('patience', 't__king'),
    value: ModuleWriter.number(0) }]));
  return t;
};
describe('a band that comes at the company as it fights another', () => {
  it('is fought in the same command, its coming told between the fights', async () => {
    const t = await warned();
    await t.perform('light_item(t__party_1__candle)');
    // Neither assault is left standing, and both bands were fought.
    expect(t.world.related('assails')).toEqual([]);
    const event = t.campaign.history.at(-1)!;
    expect(event.combat.filter(e => e.type === 'end')).toHaveLength(2);
    expect(event.prelude?.onsets).toEqual([{ fought: expect.any(Number), told: ['The barrow-thane comes at you.'] }]);
    const said = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(said[0]).toBe('Ama lights a candle. The barrow-king comes at you.');
    const king = said.indexOf('The fight is won: the barrow-king has fallen.'), thane = said.indexOf('The barrow-thane comes at you.');
    expect(king).toBeGreaterThan(0);
    expect(thane).toBeGreaterThan(king);
    expect(said.indexOf('The fight is won: the barrow-thane has fallen.')).toBeGreaterThan(thane);
    expect(said.filter(l => l.includes('comes at you'))).toHaveLength(2);
  });
  // The campaign's own command, outside any session, meets both too.
  it('in the campaign\'s command itself', async () => {
    const t = await warned();
    t.campaign.execute(t.campaign.offered().find(o => o.id.startsWith('light_item(party,t__party_1__candle'))!.id);
    expect(t.world.related('assails')).toEqual([]);
    expect(t.campaign.history.at(-1)!.combat.filter(e => e.type === 'end')).toHaveLength(2);
  });
});
// Each fight's end told once, in its place, and the act's outcome the last fight's (OR-8701): the act had been told by
// its first fight's end, so that a command whose first fight was won and whose next was lost said won; and the second
// fight's "The fight is won." was dropped as said already, by its words, so that its lines ended on its last blow.
// Each end is known by its own event (Typed: bout), never by its words.
describe('a command of several fights', () => {
  const lit = async (thane?: number) => {
    const t = await warned(thane), before = PlayerView.observe(t.campaign);
    await t.perform('light_item(t__party_1__candle)');
    const said = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    const ended = (t.leaf.exchange?.lines ?? []).flatMap(l => l.concluded ? [l.text] : []);
    const event = t.campaign.history.at(-1)!;
    return { said, ended, event, feedback: ActionFeedbackView.read(t.campaign, event, before) };
  };
  it('tells a fight won and the next lost each in its place, and is lost', async () => {
    const { said, ended, feedback } = await lit(12);
    expect(ended).toEqual(['The fight is won: the barrow-king has fallen.', 'The fight is lost.']);
    const won = said.indexOf('The fight is won: the barrow-king has fallen.'), thane = said.indexOf('The barrow-thane comes at you.');
    expect(won).toBeGreaterThan(0);
    expect(thane).toBeGreaterThan(won);
    expect(said.indexOf('The fight is lost.')).toBeGreaterThan(said.indexOf('Ama falls.'));
    expect(said.indexOf('Ama falls.')).toBeGreaterThan(thane);
    expect(feedback.ended).toBe(true);
    expect(feedback.result).toStartWith('The fight is lost.');
  });
  it('tells two fights won each with its own end', async () => {
    const { said, ended, event, feedback } = await lit();
    // Each in its own words, over whom it was won (FightEnd); never "without a wound", Ama cut by each and mended in it
    // (OR-10181: the fight's record has the wound).
    expect(ended).toEqual(['The fight is won: the barrow-king has fallen.', 'The fight is won: the barrow-thane has fallen.']);
    const thane = said.indexOf('The barrow-thane comes at you.'), last = said.indexOf('The fight is won: the barrow-thane has fallen.');
    expect(said.indexOf('The fight is won: the barrow-king has fallen.')).toBeLessThan(thane);
    expect(last).toBeGreaterThan(thane);
    expect(feedback.result).toBe('The fight is won over the barrow-thane.');
    // And what each gave, though it gave the same (OR-10309), in the story's entry as on the page. What a thing gives
    // is by its measured challenge, and a revenant is a lone warrior's match since her body is the SRD's (OR-1396).
    expect(said.filter(l => l === 'Ama gains 330 experience.')).toHaveLength(2);
    const story = PlayTranscript.entry(event, feedback, { id: 1, said: 'Light', move: false, moved: false, place: 't__throne',
      placeName: 'the high chamber', elapsed: 0 });
    expect(story.lines.filter(l => l === 'Ama gains 330 experience.')).toHaveLength(2);
  });
  // Who came at the company as it lit a candle is the act's last words and the world's own event too: the story's entry
  // told it twice, once in each (OR-10531).
  it('tells in the story who came at the company once', async () => {
    const { event, feedback } = await lit();
    const story = PlayTranscript.entry(event, feedback, { id: 1, said: 'Light', move: false, moved: false, place: 't__throne',
      placeName: 'the high chamber', elapsed: 0 });
    expect(story.lines.join(' ').match(/The barrow-king comes at you\./g)).toHaveLength(1);
    expect(story.lines.join(' ').match(/The barrow-thane comes at you\./g)).toHaveLength(1);
  });
  // On the fight's own page, both fights' ends, each with its own gain (OR-10309: "The fight is won over the slump" and
  // "Tam, Wenna Hale, Tam and Wenna Hale each gain 165 experience", the blasting charge's end told nowhere).
  it('ends each on the last fight\'s page, a company\'s gain in each said once', () => {
    const battle = Gauntlet.encounter({ calling: 'warrior', mates: ['warrior'], foe: 'goblin', count: 1 }, 'ends');
    const fight = [{ type: 'initiative', turn: 1, detail: '' }, { type: 'end', turn: 2, outcome: 'fighters', reason: 'elimination' },
      ...['pc0', 'pc1'].map(target => ({ type: 'gain', turn: 2, actor: target, target, amount: 165, detail: 'experience' }))];
    const after = CombatModel.ended(battle, [...fight, ...fight] as unknown as CombatEvent[]).after!;
    expect(after).toHaveLength(4);
    expect(after.slice(2)).toEqual(after.slice(0, 2));
    expect(after[1]).toMatch(/^\S[^,]* and [^,]* each gain 165 experience\.$/);
  });
  // One fight's paid in two parts, for the fallen and for those who yielded, is told as the one sum its page says
  // (impatient-presser-v3-4, P15-P17: "22", "165", then "+187 experience each"; OR-10883).
  it('tells the experience of one fight once, though it is paid in two parts', () => {
    const battle = Gauntlet.encounter({ calling: 'warrior', mates: ['warrior'], foe: 'goblin', count: 1 }, 'parts');
    const paid = (amount: number) => ['pc0', 'pc1'].map(target => ({ type: 'gain', turn: 2, actor: target, target,
      amount, detail: 'experience' }));
    const after = CombatModel.ended(battle, [{ type: 'end', turn: 2, outcome: 'fighters', reason: 'yielded' },
      ...paid(22), ...paid(165)] as unknown as CombatEvent[]).after!;
    expect(after.filter(l => l.includes('experience'))).toEqual([expect.stringMatching(/ each gain 187 experience\.$/)]);
  });
});
