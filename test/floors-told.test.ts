import { describe, expect, it } from 'bun:test';
import { DeclaredLines } from 'kyr-lang';
import { PartyAside } from '../src/creation/party-aside';
import type { Frame } from '../src/creation/protocol';
import { MenuTree } from '../src/frame/menu-tree';
import { Notebook } from '../src/frame/notebook';
import { PlanTold } from '../src/frame/plan-told';
import { SheetMenu } from '../src/frame/sheet-menu';
import { Floors, type FloorRow } from '../src/presentation/floors';
import { DeepBelow } from '../src/world/deep/deep-below';
import { DeepFloors } from '../src/world/deep/deep-floors';
import { DeepLayouts } from '../src/world/deep/deep-layout';
import { DeepPlans } from '../src/world/deep/deep-plan';
import { DeepPurposes } from '../src/world/deep/deep-purposes';
import { Tiny } from './support/tiny';

// Which floor this is, who leads there, and what of it is found (OR-13788; the owner, 30 December: "much clearer
// indication of floors, end bosses, treasure caches, ways down etc"): one row of the engine's for each floor come to,
// which the aside, the character's page, the notes and the plan all draw, and nothing unmet named in any of them.
const pit = `
  Place hill "the hill" is room outdoors. Place pit "the Pit" is site.
  Place halls "the halls" is level within pit. Place dark "the old dark" is level within pit.
  Place porch "the porch" is room within halls underground. Place well "the well room" is room within halls underground.
  Place store "the store" is room within halls underground. Place shore "the shore" is room within dark underground.
  Passage door "the door" is path between hill and porch. Passage gallery "the gallery" is path between porch and well.
  Passage arch "the arch" is path between porch and store.
  Passage drop "the winch shaft" is ladder between well and shore. Passage gap "the gap" is crawl between well and shore.
  Person warden "the warden of the well" at well { Role "one who keeps the well". Ancestry human. Calling warrior. Level 1. Temperament wary. }
  Initially Assert tolerates(warden, party).
  Initially Assert leadsFloor(warden, halls). Initially Assert floorCache(store, halls).
  Action rout "Drive the warden off" at well { Requires not routed(warden). On success { Assert routed(warden). } }
  Company party "You" of 1 at hill.
  Goal false.`;
const facts = (f: FloorRow | undefined) => f && [f.title, ...f.facts.map(([k, v]) => `${k}: ${v}`)];
const clients = (t: Tiny) => {
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame), { screen } = t;
  const notes = Notebook.of(screen);
  const page = SheetMenu.character(screen, [], { member: screen.party[0]!.id, page: SheetMenu.aims }, notes);
  return { aside: PartyAside.lines(PartyAside.of(frame)).join('\n'), page: (page?.floors ?? []).join('\n'),
    notes: JSON.stringify(notes.groups.filter(g => g.kind === 'floor')), plan: PlanTold.level(screen) };
};
describe('a floor of a dungeon', () => {
  it('is said by its number and name, with who leads there, its cache and its way down as each comes to be known', async () => {
    const t = await Tiny.start(pit, { horizon: ['inhabitants', 'probing', 'belongings'] });
    const go = (way: string, place: string) => t.perform(`go(t__${way},t__${place})`);
    expect(t.screen.floors).toBeUndefined();
    await go('door', 'porch');
    const untold = ['Floor 1, the halls', 'Leader: not met yet', 'Cache: not found yet', 'Way down: not found yet'];
    expect(facts(Floors.here(t.screen))).toEqual(untold);
    // Every client has it of that row; and the leader and the way down, not met, are named in none.
    const first = clients(t);
    for (const said of [first.aside, first.page, first.notes, first.plan]) {
      expect(said).toContain('Floor 1, the halls');
      expect(said).not.toMatch(/warden|winch|well room/);
    }
    for (const said of [first.aside, first.page, first.notes]) { expect(said).toContain('Leader: not met yet'); }
    await go('gallery', 'well');
    expect(facts(Floors.here(t.screen))).toEqual(['Floor 1, the halls', 'Leader: the warden of the well, still standing',
      'Cache: not found yet', 'Way down: the winch shaft and the gap, at the well room']);
    await t.perform('t__rout(party,t__well)');
    expect(Floors.here(t.screen)?.facts[0]).toEqual(['Leader', 'the warden of the well, beaten']);
    await go('gallery', 'porch'); await go('arch', 'store');
    expect(Floors.here(t.screen)?.facts[1]).toEqual(['Cache', 'found']);
    await go('arch', 'porch'); await go('gallery', 'well'); await go('drop', 'shore');
    // The last floor says no more than any: that no way down is found. Nobody declared a leader or a cache there.
    expect(t.screen.floors!.map(f => [f.n, f.here ?? false])).toEqual([[1, false], [2, true]]);
    expect(facts(Floors.here(t.screen))).toEqual(['Floor 2, the old dark', 'Way down: not found yet']);
    await go('drop', 'well'); await go('gallery', 'porch'); await go('door', 'hill');
    expect(t.screen.floors!.map(f => f.here ?? false)).toEqual([false, false]);
    expect(clients(t).aside).not.toContain('Floor ');
    expect(clients(t).page).toMatch(/^Floor 2, .*\nFloor 1, .*beaten.*Cache: found/s);
  });
  it('has a leader and a cache on every level of every deep that is drawn', () => {
    for (const art of DeepPurposes.order) {
      for (let n = 0; n < 12; n++) {
        const key = `floors${n}:w8:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
        const layout = DeepLayouts.make(purpose, 'w8', key);
        const plan = DeepPlans.of({ purpose, layout, key }, { waves: 2, below: true });
        const lines = DeepFloors.lines(plan, { buried: true }).map(l => DeclaredLines.text(l)).join('\n');
        const said = (relation: string) => new Set([...lines.matchAll(new RegExp(`${relation}\\(\\w+, (\\w+)\\)`, 'g'))]
          .map(m => m[1]!));
        const all = new Set(layout.levels.map(l => l.id));
        expect([art, key, said('leadsFloor'), said('floorCache')]).toEqual([art, key, all, all]);
      }
    }
  });
});
