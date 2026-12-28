import { describe, expect, it } from 'bun:test';
import { EndsTold } from '../../scripts/census/ends-told';

// An aim says what it is for, so that a deed done is said to be done (OR-13180): its `until`, or the one thing its
// condition denies (AimsConcluded). With neither, it ends as "Your aim is over: …", whatever the company did. Of the
// sixteen led lives' eighty moves, nineteen aims of eighty-eight had ended so (scripts/census/ends.ts).
describe('an aim', () => {
  // Every aim a town, a situation, an origin or a career gives, but these:
  const kept = [
    // A debt's: it goes on in the next of its aims, and is met as the debt is paid.
    'debt/chain.kyrt owing_work', 'debt/origin.kyr owing', 'origins/reference.kyrt owing_work',
    // Met only where it leads: asked at the inn, and not heard of on the lane (OR-11508).
    'origins/reference.kyrt work',
    // Of letters that nothing in the castle puts an end to; and of a tally carried into another story, which ends it.
    'silent-lord/feast.kyr keep_leaguer', 'iscoed-gate/situation.kyr north_aim'];
  it('of the world\'s own names its end, or denies one thing', () => {
    const roots = ['career', 'generation', 'goings-on', 'kits', 'origins', 'rules', 'situations', 'standing'];
    const untold = EndsTold.under(...roots.map(r => `data/${r}`));
    expect(untold.map(({ file, id }) => `${file.split('/').slice(-2).join('/')} ${id}`).sort()).toEqual(kept.sort());
  });
  // Only ever lowered: an adventure's new aim names its end.
  it('of an adventure does so, but for those counted', () => {
    expect(EndsTold.under('data/adventures').length).toBeLessThanOrEqual(115);
  });
});
