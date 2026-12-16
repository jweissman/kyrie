import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts, type DeepLayout, type DeepLink } from '../../src/world/deep/deep-layout';
import { DeepShortcuts } from '../../src/world/deep/deep-shortcuts';

// No way below ground joins places whose depths differ by more than one (OR-9201; the owner, 21 December: "we
// shouldn't be able to jump from level 1 to level 4 as I just saw in the game"; the direction, OR-9202: authors give
// topology and depth only, a floor changing only by a stair, a ladder or a shaft). Held where depth is given: every
// generated deep (DeepLayouts, a hundred keys of every purpose, under the woods with its floors below: DeepBelow), its
// shortcuts (DeepShortcuts) and its climbs back up, each way between levels whose indexes differ by one at most, and
// a way from outside only into its first level; and every authored passage whose two places say their depth
// ("underground N down", or none, above ground), by the place declared in its own file, else the one place of that id
// declared anywhere. Read without a world written. Before, the stair under the fallen stones was four down from the
// stones on the open hill, each deep's shortcuts went from its way in straight to the levels below the first, and its
// floors' camps climbed straight back to its second level.
const keys = Array.from({ length: 100 }, (_, n) => `start:${n}:deep`);
const jumps = (layout: DeepLayout, links: Pick<DeepLink, 'id' | 'a' | 'b'>[], purpose: string): string[] => {
  const level = new Map(layout.levels.flatMap(l => l.rooms.map(r => [r.id, l.index] as const)));
  // The way in (the site's own place) stands beside the first level alone.
  const at = (id: string) => id === layout.site ? -1 : level.get(id);
  return links.flatMap(l => {
    const [a, b] = [at(l.a), at(l.b)];
    if (a === undefined || b === undefined || Math.abs(a - b) <= 1 || (a === -1 && b === 0) || (b === -1 && a === 0)) {
      return [];
    }
    return [`${purpose} ${l.id}: ${l.a} (${a}) to ${l.b} (${b})`];
  });
};
describe('a way below ground', () => {
  it('joins no two levels of a generated deep more than one apart, nor its way in to any but its first', () => {
    const found = new Set<string>();
    for (const art of DeepPurposes.order) {
      for (const key of keys) {
        for (const purpose of [DeepPurposes.of(art)!, DeepBelow.extend(DeepPurposes.of(art)!, key)]) {
          const layout = DeepLayouts.make(purpose, 'ud', key);
          const shortcuts = DeepShortcuts.ways(layout, purpose.mechanisms.shortcuts ?? []);
          for (const j of jumps(layout, [...layout.links, ...shortcuts], art)) {
            found.add(j.replace(/_\d+\b/g, ''));
          }
        }
      }
    }
    expect([...found]).toEqual([]);
  });
  it('joins no two authored places whose depths differ by more than one', () => {
    const files = [...new Glob('data/**/*.{kyr,kyrt,scene}').scanSync('.')];
    const place = /^\s*Place\s+(\S+)\s+"[^"]*"\s+is\s+\w+([^\n]*)$/gm;
    const depth = (rest: string) => {
      const u = /underground(?:\s+(\d+)\s+down)?/.exec(rest);
      return u ? u[1] ? Number(u[1]) : null : 0;
    };
    const everywhere = new Map<string, Set<number | null>>();
    for (const f of files) {
      for (const m of readFileSync(f, 'utf8').matchAll(place)) {
        (everywhere.get(m[1]!) ?? everywhere.set(m[1]!, new Set()).get(m[1]!)!).add(depth(m[2]!));
      }
    }
    const found: string[] = [];
    for (const f of files) {
      const text = readFileSync(f, 'utf8'), own = new Map([...text.matchAll(place)].map(m => [m[1]!, depth(m[2]!)]));
      const of = (id: string) => own.has(id) ? own.get(id)
        : everywhere.get(id)?.size === 1 ? [...everywhere.get(id)!][0] : null;
      for (const m of text.matchAll(/^\s*Passage\s+(\S+)\s+"[^"]*"\s+is\s+\w+\s+between\s+(\S+)\s+and\s+(\S+)/gm)) {
        const [a, b] = [of(m[2]!), of(m[3]!)];
        if (a != null && b != null && Math.abs(a - b) > 1) { found.push(`${f}: ${m[1]}, ${m[2]} (${a}) to ${m[3]} (${b})`); }
      }
    }
    expect([...new Set(found)]).toEqual([]);
  });
});
