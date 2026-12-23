import { describe, expect, it } from 'bun:test';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepLayouts, type DeepLayout, type DeepRoom } from '../../src/world/deep/deep-layout';
import { DeepPacing, type DeepDwellers } from '../../src/world/deep/deep-pacing';
import { Challenge } from '../../src/world/challenge';

// A deep site's first level, as the pacing places who lives in it (the sites commission, item 4; register SI-01): on
// the way a company first comes in by (the spine) nothing lies in wait, and an elite stands only at a branch's end;
// the way in still meets a band close to where the level is entered, as often as before (87% of keys a purpose, the
// Phase A sample): a band changes rooms, it is never weakened or taken away. Generator functions only, no world.
const keys = Array.from({ length: 40 }, (_, n) => `placement${n}:w8:deep`);
const end = (layout: DeepLayout, r: DeepRoom) => r.y !== 1
  && layout.links.filter(l => !l.between && (l.a === r.id || l.b === r.id)).length === 1;
describe('a deep site\'s first level', () => {
  for (const [art, purpose] of Object.entries(DeepPurposes.all)) {
    it(`keeps what lies in wait off the way in, and its worst at a branch's end (${art})`, () => {
      let near = 0;
      for (const key of keys) {
        const layout = DeepLayouts.make(purpose, 'w8', key), level = layout.levels[0]!;
        const first = DeepPacing.plan(purpose, layout, key).filter(c => c.room.level === 0);
        for (const c of first.filter(x => x.dwellers)) {
          if (c.dwellers!.group.temperament === 'ambush') { expect(c.room.y).not.toBe(1); }
          if (c.dwellers!.elite) { expect(end(layout, c.room)).toBe(true); }
          expect(c.dwellers!.id).toBe(`${c.room.id}_dwellers`);
        }
        const order = DeepPacing.order(layout, level).map(o => o.room.id);
        if (first.some(c => c.dwellers && order.indexOf(c.room.id) <= 2)) { near++; }
      }
      expect(near / keys.length).toBeGreaterThanOrEqual(0.8);
    });
  }
});
// The foot of each way down is an entrance, a second one's as well as the stair's (OR-10700): whoever holds it is of
// its level's own danger, never of the deeper end of the run it lies along. The winze's foot of a reference town's mine
// had held a bear and a hollow-stalker that sprang out beside it, met at the last rung by a company new to the level.
// A party's danger is what its members come to (Parties: half a level's, for a company of one).
const danger = (d: DeepDwellers) => [d, ...d.beside ? [d.beside] : []].reduce((n, x) => n + x.group.count
  * Challenge.of([x.group.species!, ...x.group.variations ?? []].join('/'), x.level), 0);
describe('the foot of a way down', () => {
  it('is held by no one graver than its level is where it begins', () => {
    const held = Object.values(DeepPurposes.all).flatMap(purpose => keys.slice(0, 12).flatMap(key => {
      const layout = DeepLayouts.make(purpose, 's1_ud', key), plan = DeepPacing.plan(purpose, layout, key);
      return layout.links.filter(l => l.between).flatMap(l => {
        const { room, dwellers } = plan.find(c => c.room.id === l.b)!;
        return room.level > plan.find(c => c.room.id === l.a)!.room.level && dwellers?.group.species
          && !dwellers.elite && !dwellers.overwhelming ? [{ at: room.id, level: room.level, dwellers }] : [];
      });
    }));
    expect(held.map(h => h.at)).toContain('s1_ud_haulage_winze_foot');
    for (const h of held.filter(x => x.dwellers.beside)) {
      expect([h.at, danger(h.dwellers) <= (1 + h.level) / 2]).toEqual([h.at, true]);
    }
    for (const h of held) { expect(h.dwellers.level).toBeLessThanOrEqual(1 + h.level); }
  });
});
