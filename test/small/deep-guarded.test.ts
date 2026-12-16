import { describe, expect, it } from 'bun:test';
import { DeepCountries } from '../../src/world/deep/deep-country';
import { DeepGuarded } from '../../src/world/deep/deep-guarded';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';

// Each of the first dungeon's two levels of serious resistance with a boss and a treasure cache (AGENTS.md's starting
// world; OR-8900: the hundred starts' census found 17 of 100 first levels holding less than a cache). The strongest
// band drawn on each of a deep's first two levels keeps a cache rolled on Deem's `carried` template, its first tier,
// and a stone besides (DeepGuarded): a place within the level, what lies there, and the rule that sets it down where
// the band falls. Never placed: drawn by keys of its own, the same for the same key. Proved on the deep's plans and
// the lines they write, every deep of the repertoire, in the woods and under a fen; no world written.
const keys = Array.from({ length: 12 }, (_, n) => `guarded:${n}`);
describe('the first dungeon\'s bosses and their caches', () => {
  it('gives the strongest band of each of the first two levels a cache of its own, set down where it falls', () => {
    for (const art of DeepPurposes.order) {
      for (const purpose of [DeepPurposes.of(art)!, DeepCountries.dress(DeepPurposes.of(art)!, 'marsh')]) {
        for (const key of keys) {
          const layout = DeepLayouts.make(purpose, 'ud', key), plan = DeepPacing.plan(purpose, layout, key);
          const lines = DeepGuarded.lines(layout, plan, { purpose, key }).join('\n');
          expect(DeepGuarded.lines(layout, plan, { purpose, key }).join('\n')).toBe(lines);
          for (const level of layout.levels.slice(0, 2)) {
            const boss = DeepGuarded.boss(plan, level.index), held = plan.filter(c => c.room.level === level.index
              && c.dwellers);
            if (!boss) { expect([art, key, level.index, held.length]).toEqual([art, key, level.index, 0]); continue; }
            // The strongest of the level: none drawn there at a higher level.
            expect(held.every(c => c.dwellers!.level <= Math.max(boss.dwellers!.level, boss.dwellers!.beside?.level
              ?? 0))).toBe(true);
            const id = boss.dwellers!.id, hoard = `${id}_hoard`;
            expect(lines).toContain(`Place ${hoard} "under the cache" is room within ${level.id}.`);
            expect(lines).toContain(`Observe ${id}_hoard_seen at ${boss.room.id} when able(${id})`);
            // A stone at the least, and coin, under the cache while it stands; set down where it falls.
            expect(lines).toMatch(new RegExp(`Item ${id}_stone0 [^\\n]* at ${hoard}\\b`));
            expect(lines).toContain(`Rule ${id}_drops heard near ${id} when dead(${id})`);
          }
          // Below the first two levels, none: their wardens lie on hoards of their own (DeepBelow).
          for (const level of layout.levels.slice(2)) { expect(lines).not.toContain(`within ${level.id}.`); }
        }
      }
    }
  });
});
