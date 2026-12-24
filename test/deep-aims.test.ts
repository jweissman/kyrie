import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Undertakings } from '../src/presentation/undertakings';
import { FirstHour } from './support/first-hour';
import { Played } from './support/played';

// Whoever stands on the stair of the first deep is after something there, by whatever road they came to it (OR-11099:
// the aim to go to the stones ended at the stair, and the reference country's life that came for work went down with
// none).
class Stair {
  static async aims(seed: string): Promise<Record<'above' | 'stair' | 'far', string[]>> {
    const { s } = await FirstHour.made('warrior', undefined, seed), c = s.campaign;
    const held = c as unknown as { world: { apply(x: unknown[]): unknown }; commit(x: unknown): void };
    const read = async (place?: string) => {
      if (place) {
        held.commit(held.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', 'party', c.world.one('at', 'party')!) },
          { kind: 'assert', call: ModuleWriter.call('at', 'party', place) },
          { kind: 'assert', call: ModuleWriter.call('been', 'party', place) }]));
      }
      await Played.leg(s, 'wait');
      return Undertakings.held(c).map(o => o.id);
    };
    const above = await read(), stair = await read('region__s1_ud');
    const far = String((c.module.objectives ?? []).find(o => o.id === 'region__s1_ud_down')!.toward);
    return { above, stair, far: await read(far) };
  }
}

describe('the stair of the first deep', () => {
  it('gives whoever stands there somewhere to go: the far side of its first level, then its bottom', async () => {
    // One country: the aims stand in the section every first deep is written with (read over three on 28 December).
    const { above, stair, far } = await Stair.aims('s0');
    expect(above).not.toContain('region__s1_ud_down');
    expect(stair).toContain('region__s1_ud_down');
    expect(far).toContain('region__s1_ud_bottom');
    expect(far).not.toContain('region__s1_ud_down');
  }, 60000);
});
