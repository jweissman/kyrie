import { describe, expect, it } from 'bun:test';
import { AimSaid } from '../../src/presentation/aim-said';

// An aim as a row's words is cut where a clause joins, never mid-word by the row (OR-45: "Follow: Your father went out
// by the road between Mistshaw and …"); an aim short enough is said whole, to its first pause.
describe('an aim as a row says it', () => {
  it('cuts at a joint, within the room', () => {
    const long = 'Your father went out by the road between Mistshaw and Millholm with the cart, and did not come home.';
    expect(AimSaid.short(long)).toBe('Your father went out by the road');
    expect(AimSaid.short(long).length).toBeLessThanOrEqual(AimSaid.room);
    expect(AimSaid.short('Clear the rats out of the corn-store cellar, under the old corn-store.'))
      .toBe('Clear the rats out of the corn-store cellar');
  });
  // OR-72: what to do and for whom, the way between left to the aim itself; never cut where it reads as another act.
  it('says an aim by its verb and what it is for', () => {
    expect(AimSaid.short('Look along the road between Mistshaw and Millholm for your father, who went out by it.'))
      .toBe('Look for your father');
    expect(AimSaid.short('Ask at the customs-house how many head of Bran\'s drove crossed'))
      .toBe('Ask at the customs-house');
  });
  // An aim that says how things stand is never said by "its verb": "The for a toll he says he paid" (AT-01's census).
  it('cuts an aim that says how things stand at a joint, not at its first word', () => {
    expect(AimSaid.short('The toll-boy is in the lockup for a toll he says he paid.')).toBe('The toll-boy is in the lockup');
  });
  // The careful reader's P33 and P80 (OR-12953): "Follow your aim to keep 9", of 9,000 coin, and "Follow your aim:
  // The old stones lie".
  it('cuts no number in two, and leaves how things stand with what it says of them', () => {
    expect(AimSaid.short('Keep 9,000 coin together, by the fifth day.')).toBe('Keep 9,000 coin together');
    expect(AimSaid.short('The old stones lie under the beeches by the charcoal-burners\' clearing, up the deer-path.'))
      .toBe('The old stones lie under the beeches');
    expect(AimSaid.short('The old stones lie under the tall white-barked beeches.'))
      .toBe('The old stones lie under the tall white-barked beeches');
  });
  // The owner's Tethys (15 December): "Resolve to find out why the survey outpost", a question left open by the cut.
  it('never cuts inside a question it has begun', () => {
    expect(AimSaid.short('Find out why the survey outpost on Tethys IV went silent.'))
      .toBe('Find out why the survey outpost on Tethys IV went silent');
  });
});

// The aim followed, kept in view on the resting scene (OR-8140): its title, and its parts counted where it has more
// than one; none where nothing is followed.
describe('the aim followed, at rest', () => {
  const screen = (aims: unknown) => ({ aims }) as unknown as Parameters<typeof AimSaid.resting>[0];
  it('is said by its title, with its parts done counted', () => {
    expect(AimSaid.resting(screen([{ id: 'a', text: 'Free the miller from Morrow, before noon.', followed: true,
      parts: [{ text: 'the grate', done: true }, { text: 'the cellar', done: false },
        { text: 'the yard', done: false }] }])))
      .toBe('Free the miller from Morrow · 1 of 3 done');
    expect(AimSaid.resting(screen([{ id: 'a', text: 'Earn your living.', followed: true }]))).toBe('Earn your living');
  });
  it('is said with what it counts toward the number it ends at', () => {
    const aim = { id: 'a', text: 'Earn your living.', followed: true, tally: { done: 5, of: 20 } };
    expect(AimSaid.resting(screen([aim]))).toBe('Earn your living · 5 of 20');
    expect(AimSaid.roomy(screen([aim]))).toEqual({ text: 'Earn your living.', parts: '5 of 20' });
  });
  it('is nothing where no aim is followed', () => {
    expect(AimSaid.resting(screen([{ id: 'a', text: 'Earn your living.' }]))).toBeUndefined();
    expect(AimSaid.resting(screen(undefined))).toBeUndefined();
  });
});
