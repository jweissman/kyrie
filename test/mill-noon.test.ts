import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import type { Tiny } from './support/tiny';
import { MillAlone } from './support/mill-alone';

// Noon, for Aled cut loose and then parted with (OR-14268): he had been hanged wherever he was, on the road too, and
// inside the mill with nothing said. Left in the mill while Morrow holds it, he is taken and hanged, as he says before
// he can be left; left outside it, he lives.
const aled = 'oubliette__miller', men = 'Two of Morrow\'s men come for Aled.';
const wheel = 'His men drag Aled Hale up to his wheel.';
const dead = (t: Tiny) => t.world.related('slain').length > 0;
// The hours waited one at a time, and what was told of each.
const wait = async (t: Tiny, hours: number) => {
  const told: string[] = [];
  for (let h = 0; h < hours; h++) { await t.play('Wait an hour'); told.push(t.journey.latest); }
  return told.join(' ');
};
// He in the cellar, cut loose.
const loose = async () => {
  const t = await MillAlone.lit();
  t.journey.roll('pass');
  await t.play('Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out', 'Bank the fire', 'Take Kell',
    'To the wheel cellar', 'Gather up', 'Cut Aled');
  return t;
};
describe('noon at the mill, for Aled cut loose and parted with', () => {
  it('takes him from beside the company, as he said before he was left', async () => {
    const t = await loose();
    expect(t.journey.latest).toContain('\'Leave me in the mill, and Morrow has his hanging.\'');
    await t.play('Part with Aled');
    const told = await wait(t, 7);
    expect([told.includes(men), told.includes(wheel), dead(t)]).toEqual([true, true, false]);
    expect(t.where(aled)).toBe('oubliette__yard');
  }, 20_000);
  it('has him heard dragged up by a company elsewhere in the mill, and hanged within the hour', async () => {
    const t = await loose();
    await t.play('Part with Aled', 'Up to the grinding floor', 'To the sack loft');
    const told = await wait(t, 4);
    expect([told.includes(men), told.includes(wheel), dead(t)]).toEqual([false, true, false]);
    await wait(t, 2);
    expect(dead(t)).toBe(true);
  }, 20_000);
  it('leaves him alive on the road below the mill', async () => {
    const t = await MillAlone.lit();
    t.journey.roll('pass');
    for (const act of ['wait_hour(', 'oubliette__swim_the_drain(', 'go(party,oubliette__wheel_hatch,',
      'oubliette__cut_aled_hale_loose_from_the_wheel_shaft(', 'go(party,oubliette__mill_ladder,', 'wait_hour(',
      'go(party,oubliette__mill_door,', 'oubliette__walk_out_by_the_ford_gate(', `part_with(party,${aled}`]) {
      await t.perform(t.campaign.offered().find(o => o.id.startsWith(act))!.id);
    }
    expect([t.where(), t.where(aled)]).toEqual(['oubliette__road', 'oubliette__road']);
    for (let h = 0; h < 6; h++) { await t.perform('wait_hour(party)'); }
    expect([t.world.test(ModuleWriter.call('holds', 'oubliette__captain', 'oubliette__yard')), t.where(aled), dead(t)])
      .toEqual([true, 'oubliette__road', false]);
  }, 20_000);
});
