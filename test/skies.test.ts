import { describe, expect, it } from 'bun:test';
import { Skies } from '../src/ui/skies';
import type { World } from 'kyr-lang';

// The running head's weather is the sky of the country the company is in: a placed country's own storm, not the first
// region's sunny morning (NAV-08); where a country has no sky of its own, the first region's.
class Fake {
  static world(at: string, changed = false): World {
    const states = [{ name: 'state', args: ['region__sky', 'region__weather_sunny'] },
      { name: 'state', args: ['gaunt__sky', 'gaunt__weather_freezing'] }];
    // The country's written last, once it has changed.
    if (changed) { states.reverse(); }
    const related = (name: string, of?: string) => name === 'state' ? states.filter(s => !of || s.args[0] === of) : [];
    const one = (name: string, of: string) => name === 'at' ? at : related(name, of)[0]?.args[1];
    return { related, one, module: { entities: [] } } as unknown as World;
  }
}

describe('the sky over the company', () => {
  it('is its own country\'s, else the first region\'s', () => {
    expect(Skies.over(Fake.world('gaunt__close_green'))).toBe('gaunt__weather_freezing');
    expect(Skies.over(Fake.world('region__s1_green'))).toBe('region__weather_sunny');
    expect(Skies.over(Fake.world('x0y1__road'))).toBe('region__weather_sunny');
    expect(Skies.over(Fake.world('x0y1__road', true))).toBe('region__weather_sunny');
  });
});
