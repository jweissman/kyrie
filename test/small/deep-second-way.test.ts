import { describe, expect, it } from 'bun:test';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepLayouts, type DeepLayout, type DeepLevel } from '../../src/world/deep/deep-layout';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepKnown } from '../../src/world/deep/deep-known';

// No one band holds the second level of a deep site (OR-10610): every further room of it had lain behind the first past
// the stair, so a careful company that would not fight whoever was there had only the first level left (three wolves
// in the choir on s9, the dust there on s10). A longer way goes round that room on every one drawn: whichever room is
// shut to the company, half of the rest or more can be come to still. It costs twenty minutes, against a few
// through (half an hour until the world gate read it: a sixth of a delve of three hours, spent in one crawl); and it
// changes nothing else drawn. Generator functions only, over eighty countries a purpose; no world.
const keys = Array.from({ length: 80 }, (_, n) => `way${n}:w8:deep`);
const reached = (layout: DeepLayout, level: DeepLevel, shut: string) => {
  const entry = DeepKnown.entry(layout, level)!.id, seen = new Set([entry]);
  for (const queue = [entry]; queue.length;) {
    const here = queue.shift()!;
    for (const l of layout.links.filter(x => !x.between && [x.a, x.b].includes(here))) {
      const there = l.a === here ? l.b : l.a;
      if (there !== shut && !seen.has(there)) { seen.add(there); queue.push(there); }
    }
  }
  return seen.size - 1;
};
const purposes = Object.entries(DeepPurposes.all);
describe('the second level of a deep site', () => {
  it('leaves half of its rooms or more open, whichever one is shut', () => {
    const least = purposes.map(([art, purpose]) => [art, Math.min(...keys.map(key => {
      const layout = DeepLayouts.make(purpose, 'w8', key), level = layout.levels[1]!;
      const entry = DeepKnown.entry(layout, level)!.id, past = level.rooms.filter(r => r.id !== entry);
      return Math.min(...past.map(r => reached(layout, level, r.id) / (past.length - 1)));
    }))] as const);
    expect(least.length).toBe(4);
    expect(least.filter(([, part]) => part < 0.5)).toEqual([]);
  });
  it('is gone round at twenty minutes, by a way that is no part of its run nor of the way known through', () => {
    for (const [, purpose] of purposes) {
      const plain = { ...purpose, levels: purpose.levels.map(l => ({ ...l, round: undefined })) } as typeof purpose;
      for (const key of keys) {
        const layout = DeepLayouts.make(purpose, 'w8', key), round = layout.links.filter(l => l.round);
        const without = DeepLayouts.make(plain, 'w8', key), level = layout.levels[1]!;
        expect(round.map(l => l.minutes)).toEqual([20]);
        expect([layout.levels, layout.links.filter(l => !l.round)]).toEqual([without.levels, without.links]);
        expect(DeepPacing.plan(purpose, layout, key)).toEqual(DeepPacing.plan(plain, without, key));
        expect(DeepKnown.through(layout, level)?.ways.some(w => w.round) ?? false).toBe(false);
      }
    }
  });
});
