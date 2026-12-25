import { describe, expect, it } from 'bun:test';
import { DeclaredLines } from 'kyr-lang';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPlans, type DeepPlan } from '../../src/world/deep/deep-plan';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import { Stones } from '../../src/world/deep/stones';

// The first town is s1 in every world, and its deep's rooms have the same ids; what was drawn by a room's id alone (a
// band's aspect, the canon's party in place of it, the loot and the stones, the riddle, how the coin lies, the room's
// own look) was the same in every world: the mourners' hall had held "the forgotten centipedes" in 7 barrows of 7
// (OR-11175; DR-013: a draw's key has the world in it). Generator functions; no world assembled.
const worlds = 24, plan = (art: string, world: string): DeepPlan => {
  const key = `${world}:s1_ud:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
  return DeepPlans.of({ purpose, layout: DeepLayouts.make(purpose, 's1_ud', key), key }, { waves: 2, below: true });
};
const all = DeepPurposes.order.map(art => Array.from({ length: worlds }, (_, n) => plan(art, `world${n}`)));
// What each room had of one kind of draw, over the worlds that had any there.
const by = (plans: DeepPlan[], had: (c: DeepPlan['content'][number]) => string | undefined): Map<string, string[]> => {
  const out = new Map<string, string[]>();
  for (const c of plans.flatMap(p => p.content)) {
    const x = had(c);
    if (x) { out.set(c.room.id, [...out.get(c.room.id) ?? [], x]); }
  }
  return out;
};
// The rooms that had one in six worlds or more, and the same one in every one of them.
const alike = (had: Map<string, string[]>) => [...had].filter(([, xs]) => xs.length >= 6 && new Set(xs).size === 1)
  .map(([room, xs]) => `${room}: ${xs[0]} in ${xs.length} of ${xs.length}`);
describe('two worlds\' dungeons', () => {
  it('are not the same dungeon: no room has the same aspect, party, loot or stones in every world', () => {
    for (const plans of all) {
      expect(alike(by(plans, c => c.dwellers?.aspect))).toEqual([]);
      expect(alike(by(plans, c => c.dwellers?.beside && `${c.dwellers.group.species} and ${c.dwellers.beside.group.species}`)))
        .toEqual([]);
      expect(alike(by(plans, c => c.treasure?.items.join(', ')))).toEqual([]);
      expect(alike(by(plans, c => c.treasure?.stones?.map(s => s.name).join(', ')))).toEqual([]);
    }
  });
  // With one draw for every world, none had been dear by luck.
  it('has no loose thing nor stone on it dearer than its depth allows, in any world', () => {
    for (const c of all.flat().flatMap(p => p.content)) {
      const loose = [...(c.treasure?.items ?? []).map(k => Stones.worth(k)),
        ...(c.treasure?.stones ?? []).map(s => s.worth)];
      expect([c.room.id, loose.filter(w => w > Stones.dearest(c.room.level))]).toEqual([c.room.id, []]);
    }
  });
  it('look otherwise, where a room has more than one look, and ask other riddles', () => {
    const looks = (p: DeepPlan) => p.layout.levels.flatMap(l => l.rooms)
      .filter(r => p.purpose.roles[r.role]!.scenes.length > 1).map(r => [r.id, r.scene]);
    const asked = (p: DeepPlan) => p.content.filter(c => c.riddle).flatMap(c =>
      DeepRooms.lines(c, { site: 's1_ud', key: p.key, purpose: p.purpose }).map(l => DeclaredLines.text(l)))
      .flatMap(l => /under them, scratched in a later hand: '([^']+)'/.exec(l)?.[1] ?? []);
    for (const plans of all) {
      expect(new Set(plans.map(p => JSON.stringify(looks(p)))).size).toBeGreaterThan(worlds / 2);
      expect(new Set(plans.flatMap(asked)).size).toBeGreaterThan(plans[0]!.content.filter(c => c.riddle).length);
    }
  });
  it('is the same dungeon when it is made again', () => {
    expect(JSON.stringify(plan('bone', 'world3').content)).toBe(JSON.stringify(all[DeepPurposes.order.indexOf('bone')]![3]!.content));
  });
});
