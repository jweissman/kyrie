import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepPlans } from '../../src/world/deep/deep-plan';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepSeconds } from '../../src/world/deep/deep-seconds';
import { DeepTime } from '../../src/world/deep/deep-time';
import { Tiny } from '../support/tiny';

// Half of the first dungeon's fights cost a first-level company nothing (OR-10327): one or two that gather a heavy blow
// spend their turns on it, and the company turns it whole. Small quick things stand with them now, of a kind the level
// has not, so that somebody bites while the blow is gathered. Generator functions; and one room for the newcomers.
const makers = ['bone', 'deep'].map(art => DeepPurposes.of(art)!);
const drawn = makers.flatMap(purpose => Array.from({ length: 40 }, (_, n) => {
  const key = `seconds${n}:w8:deep`, layout = DeepLayouts.make(purpose, 'w8', key);
  return { purpose, layout, key, plan: DeepPlans.of({ purpose, layout, key }, { waves: 3, below: false }) };
}));
describe('whoever stands with a band of the deep', () => {
  it('stands with every band written for it, but the first met and where the level has had each kind it could be', () => {
    let stood = 0;
    for (const { layout, plan } of drawn) {
      for (const level of layout.levels) {
        const feet = level.index > 0 ? DeepPacing.feet(layout, level) : new Set();
        const here = plan.content.filter(c => c.room.level === level.index && c.dwellers);
        const met = DeepSeconds.kinds(here.map(c => c.dwellers));
        const alone = here.filter(({ room, dwellers: d }) => !d!.beside && room.role !== 'vent' && !feet.has(room.id)
          && DeepSeconds.of(d!.group, new Set(met), ''));
        expect([level.id, alone.length]).toEqual([level.id, level.index ? 0 : Math.min(alone.length, 1)]);
        for (const { dwellers: d } of here.filter(c => c.dwellers!.beside && c.dwellers!.group.beside)) {
          stood++;
          expect(d!.group.beside).toContain(d!.beside!.group);
        }
      }
    }
    expect(stood).toBeGreaterThan(drawn.length);
  });
  it('never at the first band on the way in, nor at the second door', () => {
    for (const { layout, plan } of drawn) {
      const top = plan.content.filter(c => c.room.level === 0 && c.dwellers && !c.dwellers.elite);
      expect(top.filter(c => c.room.role === 'vent' && c.dwellers!.beside).map(c => c.room.id)).toEqual([]);
      const order = DeepPacing.order(layout, layout.levels[0]!).map(o => o.room.id);
      const first = top.sort((a, b) => order.indexOf(a.room.id) - order.indexOf(b.room.id))[0];
      if (first?.room.y !== 1) { continue; }
      expect([first.room.id, first.dwellers!.beside?.id]).toEqual([first.room.id, undefined]);
    }
  });
  it('comes in with the newcomers it stands with, and goes back with them', async () => {
    const { purpose, layout, key, plan } = drawn[0]!, id = `${layout.levels[0]!.id}_newcomers`;
    const lines = DeepTime.lines(purpose, layout, plan.content, { key }).filter(l => l.includes(`${id}_beside`));
    expect(plan.bands.map(b => b.id)).toContain(`${id}_beside`);
    const t = await Tiny.start(`
  Place yard "the yard" is room outdoors.
  Place den "the den" is room outdoors.
  Place ${layout.levels[0]!.id}_beyond "the workings beyond" is room.
  Company party "You" of 1 at yard.
  Person ${id} "the gnolls" at ${layout.levels[0]!.id}_beyond { Role "gnolls". Ancestry gnoll. Calling commoner. Numbers 2. Temperament tame. }
${lines.join('\n')}
  Action move "Call them in" at yard { On success { Retract at(${id}, ${layout.levels[0]!.id}_beyond). Assert at(${id}, den). } }
  Action back "Send them back" at yard { On success { Retract at(${id}, den). Assert at(${id}, ${layout.levels[0]!.id}_beyond). } }
  Goal false.`, { horizon: ['inhabitants'] });
    const at = (who: string) => t.world.one('at', `t__${who}`);
    expect(at(`${id}_beside`)).toBe(at(id)!);
    await t.play('Call them in');
    expect([at(id), at(`${id}_beside`)]).toEqual(['t__den', 't__den']);
    await t.play('Send them back');
    expect(at(`${id}_beside`)).toBe(at(id)!);
    expect(t.world.test(ModuleWriter.call('beside', `t__${id}_beside`, `t__${id}`))).toBe(true);
  });
});
