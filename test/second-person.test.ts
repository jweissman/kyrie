import { describe, expect, it } from 'bun:test';
import { SecondPerson } from 'kyr-lang';
import { Scenery } from '../src/ui/scenery';
import type { Screen } from '../src/presentation/screen-types';

// The one who plays is "you" in every telling of them, alone or in company (Mission 17's fresh play heard "Ilse pays
// Dain, and takes a torch"; OR-10936: "Sibyl takes your sister's cloak pin"); and the country a chapter
// opens on is painted for the season it is.
const you = SecondPerson.mark;
describe('the one who plays, in a telling (SecondPerson)', () => {
  it('is "you" where they act, each verb joined to theirs said of them too, and nobody else\'s', () => {
    const said = (words: string) => SecondPerson.worded(words.replaceAll('*', you), true);
    expect(said('* takes {find}.')).toBe('You take {find}.');
    expect(said('{merchant} is paid, and * takes {find}.')).toBe('{merchant} is paid, and you take {find}.');
    expect(said('* fills {vessel} and tests its wick.')).toBe('You fill {vessel} and test its wick.');
    expect(said('* studies {gift} until {lesson} comes easily.')).toBe('You study {gift} until {lesson} comes easily.');
    expect(said('{carrier} hands {cargo} to *.')).toBe('{carrier} hands {cargo} to you.');
    expect(said('* uses {technique} on *.')).toBe('You use {technique} on yourself.');
    expect(said("* has carried {card} long enough. What it gave is *'s own now."))
      .toBe('You have carried {card} long enough. What it gave is your own now.');
  });
  it('reads no verb in a thing\'s name once a sentence is filled', () => {
    expect(SecondPerson.worded(`${you} takes a coil of rope and arrows.`)).toBe('You take a coil of rope and arrows.');
    expect(SecondPerson.worded(`${you} strikes at the rat and misses.`)).toBe('You strike at the rat and miss.');
    // Nor is a she-bear somebody who acts from there on (the second outings, 27 December, OR-12512).
    expect(SecondPerson.worded(`${you} shoots at the she-bear and misses.`)).toBe('You shoot at the she-bear and miss.');
    expect(SecondPerson.of('{?m} stands a moment, and then sits.', '{?m}', you)).toBe('You stand a moment, and then sit.');
  });
  it('says a condition of whoever it is on, their own pronouns with them', () => {
    const on = (words: string) => [SecondPerson.of(words, '{target}', you), SecondPerson.of(words, '{target}', 'Bran')];
    expect(on("{target}'s torch is put out.")).toEqual(['Your torch is put out.', "Bran's torch is put out."]);
    expect(on('The curse on {target} lifts.')).toEqual(['The curse on you lifts.', 'The curse on Bran lifts.']);
    expect(on('{target} grows to twice their size.')).toEqual(['You grow to twice your size.', 'Bran grows to twice their size.']);
  });
  it('leaves what is said in quotation marks', () => {
    const said = "‘Take it, Ilse,’ says the reeve, and Ilse's friend's dog barks.";
    expect([SecondPerson.spoken(said, 10), SecondPerson.spoken(said, 40)]).toEqual([true, false]);
  });
});
describe('the country a chapter opens on', () => {
  const screen = (long: string) => ({ path: [{ id: 's', name: 'A town', kind: 'settlement' }], place: { id: 'p', name: 'x',
    kind: 'room' }, region: { areas: [], terrain: 'frost', edges: [], within: {} }, dark: false,
    date: { short: '', long } }) as unknown as Screen;
  it('is painted in winter only in winter', () => {
    expect(Scenery.winter.has(Scenery.of(screen('the 23rd of Midsummer, in the 1st year of the Sun and Moon; summer'))!))
      .toBe(false);
    // A cold country's town in summer had been its own summer (two old masters); with the old masters kept for
    // portraits and the tarot (the owner, 25 November), no commissioned painting is of one: a town's commissioned view.
    const summer = Scenery.of(screen('the 30th of Haysel, in the 1st year of the Sun and Moon; summer'))!;
    expect([summer, Scenery.winter.has(summer)]).toEqual([expect.stringMatching(/^scene-/), false]);
    expect(Scenery.winter.has(Scenery.of(screen('the 3rd of Deepwinter, in the 1st year of the Sun and Moon; winter'))!))
      .toBe(true);
  });
});
