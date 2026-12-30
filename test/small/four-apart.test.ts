import { describe, expect, it } from 'bun:test';
import { ApartRows } from '../../src/frame/apart-rows';
import type { Choice } from '../../src/presentation/choice-list';

// The four are four different things to do (doc/design/menu-items.md, rule 5; OR-11322). At the adit's mouth the
// orrery's gear and a topaz were both to be collected, and the way out was nowhere on the page.
const row = (id: string, command: string): Choice => ({ id, command, label: id, tone: 'way' });
const gear = row('gear#look', 'take_item(gear,me)'), gem = row('gem#look', 'take_item(gem,me)');
const on = row('travel:crossing', 'travel:crossing'), out = row('exit:stair', 'go(way,stair)');
const of = (rows: Choice[], others: Choice[], stays: Choice[] = []) =>
  ApartRows.of(rows, others, { room: 3, stays: c => stays.includes(c) }).map(c => c.id);
describe('the four, apart', () => {
  it('give the second row of one intention to a thing of another with a reason to be offered', () => {
    expect(of([gear, gem, on], [out])).toEqual([gear.id, on.id, out.id, gem.id]);
    expect(of([gear, gem, on, out], [])).toEqual([gear.id, on.id, out.id, gem.id]);
  });
  it('keep both where nothing of another is there, or where both must stay', () => {
    expect(of([gear, gem], [])).toEqual([gear.id, gem.id]);
    expect(of([gear, gem, on], [row('beads#look', 'take_item(beads,me)')])).toEqual([gear.id, gem.id, on.id]);
    expect(of([gear, gem, on], [out], [gear, gem])).toEqual([gear.id, gem.id, on.id]);
  });
  it('put off the one that is not the aim\'s, whichever comes first', () => {
    expect(of([gem, gear, on], [out], [gear])).toEqual([gear.id, on.id, out.id, gem.id]);
  });
  it('count two ways, two people and two pages as different things to do', () => {
    const people = [row('a#talk', 'talk_to(me,a)'), row('b#talk', 'talk_to(me,b)')];
    expect(of([...people, out], [on])).toEqual([...people.map(p => p.id), out.id]);
  });
  it('count two tries on one thing as one, and of two things as two (OR-12909)', () => {
    const tries = (id: string, does: string, target: string) => ({ ...row(id, `${does}(${target})`), does, binds: { target } });
    const push = tries('gate/0', 'push', 'padlock'), ear = tries('gate/1', 'listen', 'padlock'),
      other = tries('door/0', 'listen', 'door');
    expect(of([push, ear, on], [out])).toEqual([push.id, on.id, out.id, ear.id]);
    expect(of([push, other, on], [out])).toEqual([push.id, other.id, on.id]);
  });
  it('count a spell of light as a light, and a spell that heals as another thing to do', () => {
    const torch = row('torch#light', 'light_item(me,torch)');
    const cast = (id: string, technique: string) => ({ ...row(id, `field_spell(mage,${technique},mage)`), binds: { technique } });
    const light = cast('light', 'conjure_light'), cure = cast('cure', 'cure');
    expect(of([torch, light, on], [out])).toEqual([torch.id, on.id, out.id, light.id]);
    expect(of([light, cure, on], [out])).toEqual([light.id, cure.id, on.id]);
  });
});
