import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { campaign } from './support/long-road';

describe('gnolls in the Ferryman\'s generated cell', () => {
  for (const [seed, kind, calling] of [
    ['cell-gnoll-0', 'lc_cult', 'thief'],
    ['cell-gnoll-1', 'lc_marauders', 'warrior'],
    ['cell-gnoll-13', 'lc_musicians', 'thief'],
  ] as const) {
    it(`casts ${kind} with the compatible ${calling} calling`, async () => {
      const j = await Journey.start(campaign, seed, { pages: 'read' });
      expect(j.holds('lc_cell_kind', kind)).toBe(true);
      const ids = j.campaign.actors.find(a => a.id === 'tallow__lc_cell')!.members;
      const people = j.campaign.state.creatures.filter(c => ids.includes(c.id));
      expect(people.length).toBe(kind === 'lc_marauders' ? 3 : 2);
      expect(people.every(c => c.raceId === 'gnoll' && c.classId === calling)).toBe(true);
      expect(people.every(c => c.traits?.includes('resilient'))).toBe(true);
    }, 10000);
  }
});

describe('the Ferryman\'s generated supply cell', () => {
  it('waits with its food for a late guard and hands it over at the portal', async () => {
    const j = await Journey.start(campaign, 'long-road', { pages: 'read' });
    // Keep the guard offstage until after the independently ordered cell arrives.
    j.assert('lcRoadTold', 'party');
    j.assert('lcVanguardArrived', 'party');
    await j.play('==+12');
    expect(j.at('lc_cell')).toBe('tallow__calx_portal');
    expect(j.holds('lcCellDelivered', 'party')).toBe(false);
    const food = j.measure('quantity', 'lc_cell', 'rations');
    expect(food).toBeGreaterThan(0);
    j.put('lc_vanguard', 'tallow__calx_portal');
    await j.play('Wait a while');
    expect(j.measure('quantity', 'lc_vanguard', 'rations')).toBe(food);
    expect(j.measure('quantity', 'lc_cell', 'rations')).toBe(0);
    expect(j.holds('lcCellDelivered', 'party')).toBe(true);
    expect(j.holds('lcCellLeft', 'party')).toBe(true);
  }, 10000);
});
