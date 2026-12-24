import { describe, expect, it } from 'bun:test';
import { AimBesides } from '../../src/presentation/aim-besides';
import type { Promoted } from '../../src/presentation/glance-types';

// While the aim followed waits (for its day, for strength, for light) nothing of its own leads; but the way back from
// danger is the danger's, though the aim goes by it too. At the Rim Gauge, warned off by three bailiffs with the aim
// seven days from its day, the way back had been taken off with the aim's ways, and the one row left leading was the
// act that brought them on (test/gold-rounds, owner10).
const act = (choice: string, why: Promoted['why'], more: Partial<Promoted> = {}): Promoted =>
  ({ choice, label: choice, why, aspects: [], order: 0, tier: 2, ...more }) as Promoted;
const besides = (...acts: Promoted[]) => AimBesides.of(acts).map(a => [a.choice, a.why, !!a.continues, a.aspects]);

describe('besides the aim followed', () => {
  it('the way back from danger is kept, in no gold, though the aim goes by it too', () => {
    const back = act('stair', 'retreat', { continues: true, aspects: ['undertaking', 'way'] });
    expect(besides(back, act('mill', 'named', { continues: true }), act('gate', 'toward')))
      .toEqual([['stair', 'retreat', false, ['way']]]);
  });
  it('and what the place has of its own is as it was', () => {
    const bench = act('bench', 'unlooked');
    expect(AimBesides.of([bench])).toEqual([bench]);
  });
});
