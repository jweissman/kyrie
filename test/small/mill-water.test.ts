import { describe, expect, it } from 'bun:test';
import type { Tiny } from '../support/tiny';
import { MillAlone } from '../support/mill-alone';
import { Wounded } from '../support/wounded';

// The water ties the mill's rooms together (DR-390, OR-11019): each room it touches says what it is doing now, an act
// that moves it says first what will change, and no way it shuts, and no cage, is shut for good. Every state is walked
// by night (test/mill-dead-ends); these are the corners.
const about = (t: Tiny, act: string) => t.campaign.offered().find(o => o.id.startsWith(`oubliette__${act}`))?.description;
const here = (t: Tiny) => t.where('party')!.replace('oubliette__', '');
const told = (t: Tiny) => t.journey.seen();
const alone = ['Say nothing', 'Tell him to find it himself'];
const bank = ['Say nothing', 'Take his word', 'To the wheel cellar', 'Up to the grinding floor', 'To the sack loft',
  'To the sluice bank'];

describe('the water in the mill', () => {
  it('drowns the drain, which can be swum, and says so before it is', async () => {
    const t = await MillAlone.lit();
    await t.play(...alone);
    expect(told(t)).toContain('Black water fills the drain to its roof.');
    expect(about(t, 'swim_the_drain')).toContain('Three yards of black water');
    t.journey.roll('pass');
    await t.play('Swim the drain');
    expect(here(t)).toBe('wheelpit');
  });
  it('runs dry at the sluice, which says what will, and each room it leaves says so', async () => {
    const t = await MillAlone.lit();
    await t.play(...bank);
    expect(told(t)).toContain('goes in under the wheel, fast and black');
    expect(about(t, 'wind_the_sluice_shut')).toMatch(/run dry, and the wheel-pit, the pen and the drain with it/);
    await t.play('Wind the sluice shut');
    expect(told(t)).toContain('The race is a ditch of wet stones');
    await t.play('To the wheel-pit');
    expect([here(t), told(t)]).toEqual(['wheelpit', expect.stringContaining('left the flags bare and wet')]);
    expect(told(t)).toContain('no water on it now');
    await t.play('To the oubliette');
    expect([here(t), told(t)]).toEqual(['pit', expect.stringContaining('The drain has run dry')]);
  });
  // Nobody hangs from a turning wheel, and the cage had waited on the hanging.
  it('opens the cage at noon though the wheel turns', async () => {
    const t = await MillAlone.freed();
    Wounded.company(t.campaign, () => 1);
    await t.play('To the wheel cellar', 'Up to the mill yard');
    for (let n = 0; n < 6 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    expect(here(t)).toBe('pit');
    await t.play('Sit in the straw');
    expect(t.journey.latest).toContain("the wheel won't stop for him");
    await t.play('Climb out past Kell');
    expect(here(t)).toBe('road');
  }, 20_000);
});
