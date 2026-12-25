import { describe, expect, it } from 'bun:test';
import { DeepCountries } from '../../src/world/deep/deep-country';
import { DeepGates } from '../../src/world/deep/deep-gates';
import { DeepGuarded } from '../../src/world/deep/deep-guarded';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';

// Each of the first dungeon's two levels of serious resistance with a boss and a treasure cache (AGENTS.md's starting
// world; OR-8900: the hundred starts' census found 17 of 100 first levels holding less than a cache). On each of a
// deep's first two levels whose rolled stones come to less than a cache, the strongest band drawn there keeps the
// stones that make it one at a dealer's and not much over, each Orsino's gemstone rolled on Deem's template
// (DeepGuarded): a place within the level, and the stones there, carried by the band, which the shared rule sets down
// where it falls or gives way (inhabitants.kyr, sheds). A level that holds a cache already is as it was. Never placed:
// drawn by keys of its own, the same for the same key. Proved on the deep's plans and the lines they write, every deep
// of the repertoire, in the woods and under a fen; no world written.
const keys = Array.from({ length: 12 }, (_, n) => `guarded:${n}`);
describe('the first dungeon\'s bosses and their caches', () => {
  it('gives the leader who holds the gate of a first or second level short of a cache the stones that make one', () => {
    let written = 0;
    for (const art of DeepPurposes.order) {
      for (const purpose of [DeepPurposes.of(art)!, DeepCountries.dress(DeepPurposes.of(art)!, 'marsh')]) {
        for (const key of keys) {
          const layout = DeepLayouts.make(purpose, 'ud', key), plan = DeepPacing.plan(purpose, layout, key);
          // Each line as Kyr, a line of the IR by the Kyr it carries.
          const lines = DeepGuarded.lines(layout, plan, { purpose, key }).map(l => /^[\0\s]*kyr-ir /.test(l)
            ? (JSON.parse(l.replace(/^[\0\s]*kyr-ir /, '')) as { kyr: string }).kyr : l).join('\n');
          const again = DeepGuarded.lines(layout, plan, { purpose, key });
          expect(again).toEqual(DeepGuarded.lines(layout, plan, { purpose, key }));
          for (const level of layout.levels.slice(0, 2)) {
            const boss = DeepGuarded.boss(plan, level.index), held = plan.filter(c => c.room.level === level.index
              && c.dwellers);
            if (!boss) { expect([art, key, level.index, held.length]).toEqual([art, key, level.index, 0]); continue; }
            // The leader who holds the level's gate (OR-11176).
            expect([boss.room.id, !!boss.dwellers!.holds]).toEqual([DeepGates.gate(layout, level)!, true]);
            const id = boss.dwellers!.id, hoard = `${id}_hoard`, own = DeepGuarded.worth(plan, level.index, purpose);
            if (own >= DeepGuarded.cache) { expect(lines).not.toContain(`within ${level.id}.`); continue; }
            expect(lines).toContain(`Place ${hoard} "under the cache" is room within ${level.id}.`);
            written++;
            expect(lines).toContain(`Observe ${id}_hoard_seen at ${boss.room.id} when able(${id})`);
            // Stones that bring the level to a cache, under it while it stands; set down where it falls.
            const kinds = [...lines.matchAll(new RegExp(`Item ${id}_stone\\d+ "[^"]*" is (\\w+) at ${hoard}\\.`, 'g'))]
              .map(m => m[1]!);
            const each = kinds.map(k => Number(new RegExp(`Kind ${k} "[^"]*" like \\w+ worth (\\d+)`).exec(lines)?.[1]
              ?? 0)), worth = each.reduce((t, w) => t + DeepGuarded.pays(w), own);
            expect([art, key, level.index, worth >= DeepGuarded.cache, worth <= DeepGuarded.cache + DeepGuarded.over])
              .toEqual([art, key, level.index, true, true]);
            expect(kinds.every((_, n) => lines.includes(`Assert deepCarried(${id}, ${id}_stone${n}).`))).toBe(true);
            expect(lines).toContain(`Assert deepSaid(${id}, ${id}_left).`);
          }
          // Below the first two levels, none: their wardens lie on hoards of their own (DeepBelow).
          for (const level of layout.levels.slice(2)) { expect(lines).not.toContain(`within ${level.id}.`); }
        }
      }
    }
    expect(written).toBeGreaterThan(0);
  });
});
