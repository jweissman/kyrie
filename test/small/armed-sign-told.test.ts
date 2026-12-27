import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A trap the company can see says so where the company comes to it, on the page and in the terminal, and is never held
// for a look (OR-12442): in nuvabefu's hall of doors "Look closely at the wire across the way" stood first of the rows,
// and "A wire catches the light low across the way, at the height of an ankle" was held behind the hall's other lines.
const works = (state: 'set' | 'sprung', own = '') => `
  Place mouth "the mouth" is room outdoors.
  Place shaft "the shaft bottom" is room indoors.
  Place hall "the hall" is room indoors.
  Passage way_in "the way in" is path between mouth and shaft.
  Passage run "the run" is path between shaft and hall.
  Hazard blade "A scything blade" means "Deal (1d6) physical damage to ally unless dexterity save against (12).".
  Observe shaft_scene at shaft when true "The shaft comes down on a floor of black sand. Old ropes hang the whole height of it. A cart lies on its side. Its wheels are gone.".
  ${own}
  Thing wire "the wire across the way" on run is scenery {
    State set dangerous "A wire catches the light low across the way.".
    State sprung "The wire lies slack.".
    Hurts with blade when set then sprung.
    Change cut "Cut the wire" from set to sprung.
  }
  Initially Assert state(wire, ${state}).
  Company party "You" of 1 at mouth.
  Goal false.`;
const told = async (state: 'set' | 'sprung', own?: string) => {
  const t = await Tiny.start(works(state, own), { horizon: ['conflict', 'probing', 'inhabitants'] });
  const { glanced, glance } = (await t.perform('go(t__way_in,t__shaft)')).leaf;
  return { page: glanced!.situation.join(' '), held: glanced!.held.join(' '), terminal: glance!.sight?.text ?? '' };
};

describe('a trap the company can see', () => {
  it('is told where the company comes to it, whole, on the page and in the terminal', async () => {
    const at = await told('set'), sign = 'A wire catches the light low across the way.';
    expect(at.page).toContain(sign);
    expect(at.held).not.toContain(sign);
    expect(at.terminal).toContain(sign);
  });
  it('is told once where the place\'s own words open with it', async () => {
    const own = 'Observe shaft_wire at shaft when true "A wire catches the light low across the way.".';
    const at = await told('set', own);
    expect(at.page.split('A wire catches the light').length - 1).toBeLessThanOrEqual(1);
    expect(at.terminal.split('A wire catches the light').length - 1).toBeLessThanOrEqual(1);
  });
  it('waits for a look once it is spent, as anything lying there does', async () => {
    const at = await told('sprung');
    expect(at.page).not.toContain('slack');
    expect(at.terminal).not.toContain('slack');
  });
});
