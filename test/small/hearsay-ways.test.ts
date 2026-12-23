import { expect, test } from 'bun:test';
import { LedUnchosen } from '../../src/presentation/led-unchosen';
import type { CampaignView } from '../../src/campaign-view';
import type { Candidate } from '../../src/presentation/promotion';
import type { Screen } from '../../src/presentation/screen-types';

// A way on to an adventure the company has only heard of stands after the place's own ways not yet taken, neither led
// with nor filling the four; the place's own taken, or the way found, it leads as any other does (OR-10726).
const heard = 'region__way_pitchpass';
const campaign = (...known: string[]) => ({ playerActor: 'wenna', world: {
  test: (c: { args: string[] }) => known.includes(c.args[1]!) } }) as unknown as CampaignView;
const to = (id: string, crosses = false) => ({ id: `exit:${id}`, destination: { id }, ...crosses ? { crosses } : {} });
const screen = (...exits: unknown[]) => ({ exits }) as unknown as Pick<Screen, 'exits'>;
const way = (id: string, visited = false) =>
  ({ choice: `exit:${id}`, exit: `exit:${id}`, kind: 'way', whys: [], marks: [], order: 0, visited }) as unknown as Candidate;
const led = (c: CampaignView, at: Pick<Screen, 'exits'>, cands: Candidate[]) =>
  LedUnchosen.leadable(c, at, cands).map(x => x.exit);

test('a way only heard of gives way to one of the place\'s own not yet taken', () => {
  const at = screen(to(heard), to('mound'));
  expect(led(campaign(), at, [way(heard), way('mound')])).toEqual(['exit:mound']);
  // The place's own taken, there is nothing it stands before.
  expect(led(campaign(), at, [way(heard), way('mound', true)])).toEqual([`exit:${heard}`, 'exit:mound']);
  // Found, or led to by the town, it is known, and stands as any way does.
  expect(led(campaign(`${heard}_known`), at, [way(heard), way('mound')])).toEqual([`exit:${heard}`, 'exit:mound']);
});
test('a way out of the hex is the map\'s, and no way of the place\'s own', () => {
  expect(led(campaign(), screen(to(heard), to('far', true)), [way(heard), way('far')]))
    .toEqual([`exit:${heard}`, 'exit:far']);
});
