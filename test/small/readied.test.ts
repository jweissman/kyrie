import { describe, expect, it } from 'bun:test';
import { Readied } from '../../src/presentation/readied';
import type { Mark, Promoted, Why } from '../../src/presentation/glance-types';

// What comes before a hard fight ahead (OR-11151, DR-397): of rows as the page leads them, by their own marks.
const row = (label: string, why: Why, o: Partial<Promoted> = {}): Promoted =>
  ({ choice: label, label, why, facets: [], tier: 1, aspects: [], marks: [], ...o });
const fight = (danger: 'slight' | 'fair' | 'hard'): Mark[] =>
  [{ kind: 'fight', said: danger, danger, ...danger === 'hard' ? { ask: true as const } : {} } as Mark];
const led = (...acts: Promoted[]) => Readied.led(acts).map(a => a.label);
describe('a hard fight ahead', () => {
  const stair = row('Down to the foot of the stair', 'opened', { exit: 'stair', marks: fight('hard') });
  const beetles = row('Attack the beetles', 'danger', { marks: fight('slight') });
  const dagger = row('Look at a broken dagger', 'spoils'), hall = row('To the mourners\' hall', 'deeper', { exit: 'hall' });
  it('is led to after a fight here that should be won, or else another way on with none', () => {
    expect(led(stair, dagger, hall, beetles)).toEqual([beetles, stair, dagger, hall].map(a => a.label));
    expect(led(stair, dagger, hall)).toEqual([hall, stair, dagger].map(a => a.label));
  });
  it('is led to as it was where nothing here makes ready for it', () => {
    const captain = row('Attack the captain', 'danger', { marks: fight('hard') });
    const back = row('Back to the forecourt', 'out', { exit: 'out' });
    expect(led(stair, dagger, captain, back)).toEqual([stair, dagger, captain, back].map(a => a.label));
  });
  it('moves nothing where the first row is the aim\'s gold, no way, or no such fight', () => {
    const gold = { ...stair, continues: true as const }, fair = { ...stair, marks: fight('fair') };
    for (const first of [gold, fair, dagger]) { expect(led(first, hall, beetles)[0]).toBe(first.label); }
  });
});
