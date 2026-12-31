import { describe, expect, it } from 'bun:test';
import type { Structure } from 'kyr-cartographer';
import record from '../packages/kyr-cartographer/test/structures/abbey.json';
import { GreatStood } from './support/great-stood';

// An abbey as a place is drawn from its patterns (OR-13990), stood up as the building it is (OR-13991): every room and
// every way of it there, by two hundred keys, on the ground and under it, and none laid out by a passage that goes far.
describe('an abbey stood up from its rooms and what joins them', () => {
  it('has every room and every way, by two hundred keys, and no passage that goes far', () => {
    const { stood, wrong } = GreatStood.all({ kind: 'abbey', land: 'forest', principle: 'walks about a garth', theme: 'temple' });
    expect(wrong).toEqual([]);
    expect(stood.length).toBe(GreatStood.keys);
  }, 90_000);
  it('is kept as a record that is as true as those that are drawn', () => {
    expect(GreatStood.wrong(record as unknown as Structure)).toEqual([]);
  });
});
