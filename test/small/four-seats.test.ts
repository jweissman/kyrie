import { describe, expect, it } from 'bun:test';
import { FourSeats } from '../../src/frame/four-seats';
import { MenuTree } from '../../src/frame/menu-tree';
import { OnwardRows } from '../../src/frame/onward-rows';
import { PlaceRest } from '../../src/frame/place-rest';
import { RestingPage } from '../../src/frame/resting-page';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import { Tiny } from '../support/tiny';

// Who has the resting page's four rows is one list of claims over the engine's offer (FourSeats; DR-429, OR-11507):
// which gives way to which is read in the list and nowhere else, and a row the four have is on no page after them.
describe('the resting page\'s four rows', () => {
  const page = async (more = '') => {
    const t = await Tiny.start(`
      Place green "the green" is room outdoors.
      Place mill "the mill" is room outdoors.
      Place wood "the wood" is room outdoors.
      Passage lane "the lane" is path between green and mill.
      Passage ride "the ride" is path between green and wood.
      Company party "You" of 1 at green.
      Item bell "a brass bell" is jeweled_box at green.
      Objective on when not been(party, mill) toward mill "Go to {mill}.".
      ${more}
      Goal false.`, { horizon: ['belongings'], party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
    t.follow('on');
    const screen = ScreenModel.build(t.campaign), leaf = Narrator.leaf(t.campaign, screen), frame = { screen, leaf };
    return new RestingPage(frame, MenuTree.of(frame));
  };
  it('are seated by each claim once, the offer cut before any takes a place, the ways on after a danger and a way out last', () => {
    const names = FourSeats.passes.map(p => p.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.indexOf('cut')).toBeLessThan(Math.min(...['gilt', 'next', 'out', 'danger'].map(n => names.indexOf(n))));
    expect(names.slice(-3)).toEqual(['danger', 'onward', 'leaves']);
  });
  it('are never more than the page has room for, the aim\'s step among them, and none of them again after', async () => {
    const at = await page(), seats = FourSeats.of(at), four = seats.four.map(c => c.id);
    expect(seats.four.length).toBeLessThanOrEqual(at.room);
    expect(seats.four.some(c => at.golden(c))).toBe(true);
    const { pages } = PlaceRest.pages(at, seats), after = pages.slice(1).flatMap(p => p.rows).map(c => c.id);
    expect(after.filter(id => four.includes(id))).toEqual([]);
    expect(after).toContain(PlaceRest.yourself.id);
  }, 20000);
  it('are worked out from what the page is read as once', async () => {
    const at = await page();
    expect(at.led).toBe(at.led);
    expect(FourSeats.of(at)).toEqual(FourSeats.of(at));
  }, 20000);
  // An arm with eight hours to be saved had given its row to the ways on once a torch was lit (OR-11891).
  it('keep a row for what will not wait, however many ways there are to take', async () => {
    const at = await page(['one', 'two', 'three'].map(n => `
      Place room_${n} "the ${n} field" is room outdoors.
      Passage way_${n} "the ${n} gate" is path between green and room_${n}.`).join(''));
    const glance = at.frame.leaf.glance!, offer = glance.offer!;
    glance.onward = ['one', 'two', 'three'].map(n => `exit:t__room_${n}`);
    const four = () => FourSeats.of(new RestingPage(at.frame, at.menu, 1)).four.map(c => c.id);
    expect(four()).not.toContain('t__bell#look');
    offer.primary = offer.primary.map(o => o.choice === 't__bell#look' ? { ...o, whys: ['favour'] } : o);
    expect(four()).toEqual(['exit:t__mill', 't__bell#look', OnwardRows.id]);
  }, 20000);
});
