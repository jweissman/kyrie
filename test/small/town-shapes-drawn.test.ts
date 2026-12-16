import { describe, expect, it } from 'bun:test';
import { QuantityStarts } from '../../scripts/quantity/starts';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import type { Region } from '../../src/world/region-writer';

// The story-shapes a first town may hold (data/generation/town/uneasy.kyrt's shape group): kits decomposed from the
// authored adventures (a beast in the race, from The Calf in the Tail-Race; a debt come due, from The Borrowed Bell),
// one or none drawn for a town by its world's seed under a salt of its own. Most towns draw none, the sparse first
// town; the worlds the gates and the specs walk draw none, so that what they prove of their first towns holds; among
// the census's hundred starts each kit is drawn somewhere, in more than one terrain. Each kit is played to every end on
// a fragment (test/features/world/a-beast-in-the-race.pin, a-debt-come-due.pin); staged here only by its draw.
const drawn = (world: string) => ReferenceSettlement.shapes({ world } as Region).map(s => s.option);
// The worlds the salt keeps quiet: the gates' reference lives, the specs' most walked first towns, and the census
// seeds the specs begin lives on by name.
const walked = ['s0', 's4', 's7', 'g1', 'bakelo', 'journey', 's', 'a', 'b', 'g', 'h', 'k', 'n', 'p', 'r', 's1', 'd0',
  'k0', 'r0', 'w0', 'o1', 'q1', 'p4', 'kp4', 'f5', 'ms', 'hetujedo', 'nuvabefu', 'pufopude', 'subotegi', 'sutukeba',
  'talirawe', 'tapagado', 'tazegoze', 'wacikuri', 'tiny', 'ashby'];
describe('a first town\'s story-shapes, drawn', () => {
  it('draws one option for a town, quiet in most and in every walked world', () => {
    for (const w of walked) { expect([w, drawn(w)]).toEqual([w, ['quiet']]); }
  });
  it('draws each kit somewhere among the census\'s hundred, in more than one terrain, and most towns none', () => {
    const hundred = QuantityStarts.seeds(100).map(s => ({ ...QuantityStarts.drawn(s), shape: drawn(s)[0]! }));
    const by = (o: string) => hundred.filter(h => h.shape === o);
    expect(by('quiet').length).toBeGreaterThan(50);
    for (const kit of ['stranded', 'debt']) {
      expect(by(kit).length).toBeGreaterThanOrEqual(10);
      expect(new Set(by(kit).map(h => h.terrain)).size).toBeGreaterThan(1);
    }
  });
});
