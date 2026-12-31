import { expect, it, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Sitters } from '../../src/paintings/sitters';
import { Sittings } from '../../src/paintings/sittings';

// Who is painted in what is worked out no further than to whoever is met (OR-14053): a life's first frame had waited
// while everybody in the country was painted, 286 of them on kite, for the one person in sight. What anybody is given
// turns only on those painted before them, so whoever is met first, everyone hangs in the same painting.
const trades = ['a carter', 'a baker', 'a fisher', 'a weaver', 'an old soldier', 'a girl of eight', 'a mason'];
const folk = Array.from({ length: 28 }, (_, i) => `Person p${i} "N${i}" at yard { Role "${trades[i % trades.length]}". `
  + `Ancestry human. Peaceable. Pronouns ${i % 3 ? 'she' : 'he'}. }`);
const yard = `Place yard "the yard" is room outdoors. Company party "You" of 1 at yard. ${folk.join(' ')}`;
const ids = folk.map((_, i) => `t__p${i}`);
it('stops at the first of them met, and gives everyone the same whoever that is', async () => {
  const first = (await Tiny.start(yard, { horizon: ['inhabitants'] })).campaign, fits = spyOn(Sitters, 'of');
  // The same world as another module, whose painting is worked out afresh.
  const last = Object.create(first, { module: { value: { ...first.module } } }) as typeof first;
  try {
    Sittings.of(first, ids[0]!);
    const one = fits.mock.calls.length;
    Sittings.of(first, ids.at(-1)!);
    expect(fits.mock.calls.length).toBeGreaterThan(one + 10);
  } finally { fits.mockRestore(); }
  const back = new Map(ids.toReversed().map(id => [id, Sittings.of(last, id)])), all = ids.map(id => back.get(id));
  expect(all.filter(Boolean).length).toBeGreaterThan(14);
  expect(ids.map(id => Sittings.of(first, id))).toEqual(all);
});
