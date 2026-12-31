import { describe, expect, it } from 'bun:test';
import { join } from 'node:path';
import { HeldAnswers } from '../scripts/held-answers';
import { HeldLibrary, type Waits } from '../scripts/held-answers/held-library';

// What a placement held back would have said by itself, against every question of none, of how many and of a number
// that the library, the shared rules and a country ask (OR-13906; scripts/held-answers.ts): a placement whose coming
// would change an answer somebody else already gives does not wait. Its manifest has it taken up at once (`lazy`
// 'frame'), or says beforehand what is asked after (`settles`). Every module of data/ is read, and a country made: the
// night's, not the push lane's.
class Planted {
  // A manifest as it is but for these words of it, and what of it would then change an answer.
  static async of(path: string, over: Partial<Waits>): Promise<string[]> {
    const placement = await HeldLibrary.waiting(join(HeldLibrary.root, path), over);
    const [changed] = [...(await HeldAnswers.of([placement])).values()];
    return [...new Set(changed!.map(c => c.write.name))].sort();
  }
}
describe('what may wait', () => {
  it('changes no answer by its coming, whichever scenario or kit it is of', async () => {
    const all = await HeldAnswers.all();
    expect(all.size).toBeGreaterThan(20);
    expect([...all].filter(([, changed]) => changed.length).map(([p, changed]) => [p, HeldAnswers.lines(changed, 3)]))
      .toEqual([]);
  }, 180000);

  it('is refused where its manifest does not say beforehand what others ask after', async () => {
    expect(await Planted.of('data/kits/raider-hold/kit.json', { settles: ['tolls($folk.band, ?road)'] })).toEqual(['wants']);
    expect(await Planted.of('data/kits/toll-road/kit.json', { settles: [] })).toContain('tolls');
    expect(await Planted.of('data/scenarios/drover.scenario.json', { settles: [] })).toEqual(['staged']);
  }, 180000);

  it('is refused where it would be neared too late for what is asked of a whole town or country', async () => {
    expect(await Planted.of('data/scenarios/walking.scenario.json', { lazy: true })).toContain('quantity');
    expect(await Planted.of('data/kits/toll-road/kit.json', { lazy: true, due: 'neared' })).toContain('losses');
  }, 180000);
});
