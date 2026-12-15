import { afterEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { KeptParts } from '../../src/presentation/kept-parts';
import { PerceivedParts } from '../../src/presentation/perceived-parts';
import { PlayerView } from '../../src/presentation/player-view';

// What the company perceives assembled part by part (OR-8596): what is sensed kept by where the company stands, what
// it carries and its members by their records, each by what it read of the world (KeptParts), the snapshot assembled
// fresh each revision; held by the oracle, every perception worked out whole beside its parts' assembly.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Observe well at yard when true "A well stands in the middle of the yard.".
  Goal false.`;
afterEach(() => { PerceivedParts.oracle = false; KeptParts.told = undefined; });

describe('the perception in parts', () => {
  it('is the perception worked out whole, by the oracle, across acts', async () => {
    PerceivedParts.oracle = true;
    const t = await Tiny.start(yard, { horizon: [] }), c = t.campaign, was = PerceivedParts.compared.perceptions;
    PlayerView.observe(c);
    await t.perform('wait');
    await t.perform('wait');
    PlayerView.observe(c);
    expect(PerceivedParts.compared.perceptions).toBeGreaterThan(was);
    expect(PerceivedParts.compared.differed).toEqual([]);
  });
  it('keeps the members and what they carry while their records stand, and reads the clock apart', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), c = t.campaign, worked: string[] = [];
    const first = PlayerView.observe(c);
    expect(first.observations.map(o => o.text)).toContain('A well stands in the middle of the yard.');
    KeptParts.told = key => { worked.push(key.split('\u0000')[0]!); };
    await t.perform('wait');
    const again = PlayerView.observe(c);
    expect(again.elapsed).toBeGreaterThan(first.elapsed);
    expect(worked).not.toContain('members');
    expect(worked).not.toContain('sensed');
    expect([again.party, again.observations]).toEqual([first.party, first.observations]);
    expect(again.party).toBe(first.party);
    expect(again.observations).toBe(first.observations);
  });
});
