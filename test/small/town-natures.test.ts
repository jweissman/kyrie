import { describe, expect, it } from 'bun:test';
import { TownNatures } from '../../src/world/town-natures';
import { TownStanding } from '../../src/world/town-standing';
import { PersonWords } from '../../src/ports/person-words';
import { BondsShown } from '../../src/presentation/bonds-shown';
import { SpeechProse } from '../../src/presentation/speech-prose';
import { SpeechTurns } from '../../src/presentation/speech-turns';
import { StandingTown as S, even } from '../support/standing-town';

// People with character (OR-2537's first proof, in OR-2520): the first town's three are each drawn a nature, one of its
// four roles and graded features by Deem (data/generation/scenes/natures.json), keyed by their own id and weighted by
// what they do, stable across replays; a person is said by one word, the feature farthest from its middle, their
// wealth read from their purse, so the word changes when the coin does; and the keeper speaks in a voice of their
// own, droll or grim, every line within the speech rules.
const draws = (occupation: string, n = 300) => Array.from({ length: n }, (_, i) =>
  TownNatures.of(`probe:${i}:${occupation}`, occupation));
const share = (xs: { nature: string }[], ...natures: string[]) =>
  xs.filter(x => natures.includes(x.nature)).length / xs.length;
describe('the natures of the first town\'s people', () => {
  it('are drawn by each person\'s own id, the same on every replay', () => {
    expect(TownNatures.of('s0:s1_priest:nature', 'priest')).toEqual(TownNatures.of('s0:s1_priest:nature', 'priest'));
    const many = new Set(draws('priest', 40).map(x => JSON.stringify(x)));
    expect(many.size).toBeGreaterThan(20);
  });
  it('lean by what a person does: a shrine-keeper idealist or guardian, a storekeeper guardian', () => {
    expect(share(draws('priest'), 'idealist', 'guardian')).toBeGreaterThan(0.7);
    expect(share(draws('merchant'), 'guardian')).toBeGreaterThan(share(draws('merchant'), 'idealist') + 0.2);
    // Each role one of its nature's four.
    const roles: Record<string, string[]> = { guardian: ['provider', 'protector', 'supervisor', 'inspector'],
      artisan: ['performer', 'composer', 'persuader', 'crafter'], rational: ['inventor', 'architect', 'fieldmarshal',
        'mastermind'], idealist: ['champion', 'healer', 'teacher', 'counselor'] };
    expect(draws('innkeeper').every(x => roles[x.nature]!.includes(x.role))).toBe(true);
  });
  it('say a person by one word, their wealth read from their purse, which changes when the coin does', async () => {
    expect([PersonWords.wealth(3), PersonWords.wealth(8), PersonWords.wealth(600)])
      .toEqual(['impoverished', 'comfortable', 'luxuriant']);
    const t = await S.start(S.nature('provider'));
    const word = () => BondsShown.word(t.campaign, 't__oak_priest');
    expect(word()).toBe('impoverished');
    await S.asked(t);
    await t.play('^Give Samwise 5 coin for the shrine');
    expect(word()).toBe('comfortable');
    expect(t.screen.bonds?.map(b => b.line)).toEqual(['Samwise, comfortable, a provider at heart: warm']);
    // Broken: the word read without the purse, it does not change.
    expect(PersonWords.said(even)).toBe(PersonWords.said(even));
    expect([PersonWords.said(even, 3), PersonWords.said(even, 8)]).toEqual(['impoverished', 'comfortable']);
    // A drawn feature farther from the middle is said before a poor purse: a zealous keeper is zealous.
    expect(PersonWords.said({ ...even, faith: 5 }, 3)).toBe('zealous');
  });
  // The grades are drawn apart from the manner: "Arannis, callous", of a kind herb-wife (OR-13184).
  it('are said by no word that their manner belies', () => {
    const said = (manner: string) => PersonWords.said({ ...even, empathy: 1, faith: 4 }, undefined, manner);
    expect([said('proud'), said('compassionate')]).toEqual(['callous', 'devout']);
    const merry = { ...even, demeanor: 5, wit: 2 };
    expect([PersonWords.said(merry, undefined, 'jovial'), PersonWords.said(merry, undefined, 'grim')])
      .toEqual(['sunny', 'earnest']);
  });
  it('speak in a voice of their own, droll or grim, each line within the speech rules', () => {
    const lines = (grades: Partial<typeof even>) => S.kyr(S.nature('provider', 'guardian', grades));
    const warm = (kyr: string) => /Rule oak_warm heard at oak_shrine .* says "([^"]*)"/.exec(kyr)?.[1];
    expect(warm(lines({ wit: 5 }))).toMatch(/You need not knock/);
    expect(warm(lines({ demeanor: 1 }))).toMatch(/I do not like strangers/);
    expect(warm(lines({ wit: 5 }))).not.toBe(warm(lines({ demeanor: 1 })));
    const all = Object.values(TownStanding.said.voices).flatMap(v => Object.values(v))
      .concat(Object.values(TownStanding.said.asks).flatMap(v => [v.ask!, v.heard!]), TownStanding.said.unheard,
        TownStanding.said.sold, Object.values(TownStanding.said.trader))
      .map(l => l.replace(/\{[PDM]\}/g, 'Samwise').replace(/\{(\w+)\}/g, 'the painted wall'));
    expect(all.flatMap(l => SpeechProse.faults(l).map(f => `${f.rule}: ${l}`))).toEqual([]);
    expect(all.filter(l => SpeechTurns.turns(l).some(x => SpeechTurns.over(x)))).toEqual([]);
  });
});
