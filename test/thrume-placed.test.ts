import { describe, expect, it } from 'bun:test';
import { ProvincePlay } from './support/province-play';

// The Thrume Ring in a generated world, a province of its first country (Gate B: one country, every adventure in it):
// an ordinary wanderer hears of the salt town from whoever keeps travellers in a town of the country, and walks the
// salt road into it (moved from adventure-library, OR-8414, whose own question is what the world holds).
describe('The Thrume Ring in the world', () => {
  it('is heard of in the country, and gone into by its salt road', async () => {
    const { c: into, told } = await ProvincePlay.enter('kite', 'thrume',
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    expect(told).toContain('salt town');
    expect(into.installations.find(m => m.id === 'pthrume')?.chapter).toBe(true);
    expect(into.world.one('at', 'party')).toBe('pthrume__salt_road');
  }, 300000);
});
