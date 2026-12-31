import { describe, expect, it } from 'bun:test';
import { FourSeats } from '../../src/frame/four-seats';
import { MenuTree } from '../../src/frame/menu-tree';
import { OnwardRows } from '../../src/frame/onward-rows';
import { PlaceRest } from '../../src/frame/place-rest';
import { RestingPage } from '../../src/frame/resting-page';
import type { Promoted } from '../../src/presentation/glance-types';
import type { Choice } from '../../src/presentation/choice-list';
import { Guarded } from '../../src/presentation/guarded';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import { Tiny } from '../support/tiny';

// Who has the resting page's four rows is one list of claims over the engine's offer (FourSeats; DR-429, OR-11507):
// which gives way to which is read in the list and nowhere else, and a row the four have is on no page after them.
describe('the resting page\'s four rows', () => {
  const fields = ['one', 'two', 'three'].map(n => `
      Place room_${n} "the ${n} field" is room outdoors.
      Passage way_${n} "the ${n} gate" is path between green and room_${n}.`).join('');
  const page = async (more = '', followed = true) => {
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
    if (followed) { t.follow('on'); }
    const screen = ScreenModel.build(t.campaign), leaf = Narrator.leaf(t.campaign, screen), frame = { screen, leaf };
    return new RestingPage(frame, MenuTree.of(frame));
  };
  it('are seated by each claim once, the offer cut before any takes a place, the ways on after a danger and a way out, the ways gathered last', () => {
    const names = FourSeats.passes.map(p => p.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.indexOf('cut')).toBeLessThan(Math.min(...['gilt', 'next', 'out', 'danger'].map(n => names.indexOf(n))));
    // What is gathered behind a row or two, once all that has a place has it, and then a place for the turn to
    // what is past the four (Gathering); and over all of it the answers to somebody dying here (OR-13859).
    expect(names.slice(-8)).toEqual(['danger', 'prized', 'works', 'onward', 'leaves', 'gathered', 'turned', 'dying']);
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
    const at = await page(fields);
    const glance = at.frame.leaf.glance!, offer = glance.offer!;
    glance.onward = ['one', 'two', 'three'].map(n => `exit:t__room_${n}`);
    const four = () => FourSeats.of(new RestingPage(at.frame, at.menu, 1)).four.map(c => c.id);
    // The bell led after the aim's step, a thing of the place's own (one lying for the taking is led first: OR-13070).
    const bell = offer.primary.find(o => o.choice === 't__bell#look')!, ways = offer.primary.filter(o => o !== bell);
    const led = (whys: typeof bell.whys) => { offer.primary = [ways[0]!, { ...bell, whys }, ...ways.slice(1)]; };
    led(['own']);
    expect(four()).not.toContain('t__bell#look');
    led(['favour']);
    expect(four()).toEqual(['exit:t__mill', 't__bell#look', OnwardRows.id]);
  }, 20000);
  // Led fourth in the taproom, the innkeeper with something new to say had given her row to the way out of it, and
  // stood on the page after (s2's warrior, led by the page alone, 27 December; OR-12411).
  it('keep whoever has something new to say, led last, but never in place of the aim\'s step', async () => {
    const at = await page(`
      Place yard "the yard" is room outdoors.
      Passage gate "the gate" is path between green and yard.`);
    const offer = at.frame.leaf.glance!.offer!, all = [...offer.primary, ...offer.rest];
    const led = (whys: 'anew'[]) => {
      offer.primary = ['exit:t__wood', 'exit:t__yard', 'exit:t__mill', 't__bell#look']
        .map(id => all.find(o => o.choice === id)!).map(o => o.choice === 't__bell#look' ? { ...o, whys } : o);
      return new RestingPage(at.frame, at.menu, 1);
    };
    expect(FourSeats.of(led([])).four.map(c => c.id)).not.toContain('t__bell#look');
    const seats = FourSeats.of(led(['anew'])), ids = seats.four.map(c => c.id);
    expect(ids).toContain('t__bell#look');
    expect(ids).toContain('exit:t__mill');
    expect(ids).toHaveLength(3);
    // The rows the page draws as the engine offers them stop where the first was put off.
    expect(seats.promoted).toBe(1);
  }, 20000);
  // "Your aim's way on is to the head of the stair, at a risk", and the three rows were bats, a mirror and another aim:
  // its own, the last of what the engine leads with, was under More… (OR-12531).
  it('keep a row for the way the page says is the aim\'s, at a risk', async () => {
    const at = await page(fields, false), glance = at.frame.leaf.glance!;
    const four = () => FourSeats.of(new RestingPage(at.frame, at.menu, 1)).four.map(c => c.id), way = 'exit:t__room_three';
    expect(four()).not.toContain(way);
    glance.acts.push({ choice: way, label: 'To the three field', exit: way, why: 'toward', facets: [], tier: 2, aspects: [],
      marks: [] } as unknown as Promoted);
    glance.continuance = { kind: 'frontier', said: Guarded.risky('To the three field', true) };
    expect(four()).toContain(way);
    // A page that asks a perk is the question's: the way had put one of the three perks off it.
    glance.offer!.primary.unshift({ ...glance.offer!.primary[0]!, choice: 'perk', does: 'take_perk' });
    expect(four()).not.toContain(way);
  }, 20000);
  // A perk asked as the four, the gold's journey back down the old workings was on no page of the crossing: the walks
  // farther than a step are behind the map (OR-13862; sisunitu's life, after OR-13861's round was mended).
  it('may have the journey that the gold goes on by, and no other walk so far off', async () => {
    const { frame } = await page(), acts = frame.leaf.glance!.acts;
    const walks = ['hall', 'stores'].map(id => ({ id, name: `the ${id}`, minutes: 12 }));
    frame.screen.around = walks as unknown as typeof frame.screen.around;
    expect([...PlaceRest.far(frame)]).toEqual(['travel:hall', 'travel:stores']);
    acts.splice(0, acts.length, { ...acts[0]!, choice: 'travel:hall', continues: true });
    expect([...PlaceRest.far(frame)]).toEqual(['travel:stores']);
  }, 20000);
  // On a first coming to the floor in the forge that turns, the four were the bridges already joined, and the lever
  // was in the words alone (a3's warrior at Peak Anvil, an aim followed that is outside; OR-13736).
  it('keep a row for the act of a site\'s place that opens a way from it, on the first coming', async () => {
    const rooms = ['one', 'two', 'three'], t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Place forge "the forge" is site.
      Place floor "the floor" is room within forge.
      Passage door "the door" is door between yard and floor.
      ${rooms.map(n => `Place ${n} "the ${n} hall" is room within forge.
      Passage to_${n} "the ${n} bridge" is passage between floor and ${n}.`).join('\n')}
      Thing gap "the gap" on to_three is scenery { State apart blocking "". State joined "". }
      Action pull "Pull the lever" at floor {
        Requires state(gap, apart).
        On success { Retract state(gap, apart). Assert state(gap, joined). }
        Result "The bridge comes up to the edge.".
      }
      Place mill "the mill" is room outdoors.
      Passage lane "the lane" is path between yard and mill.
      Company party "You" of 1 at yard.
      Objective on when not been(party, mill) toward mill "Go to {mill}.".
      Goal false.`, { horizon: ['belongings'], party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
    t.follow('on');
    await t.play('Into the forge');
    const frame = { screen: t.screen, leaf: t.leaf }, page = new RestingPage(frame, MenuTree.of(frame), 1);
    expect(frame.leaf.glance!.works).toHaveLength(1);
    expect(FourSeats.of(page).four.map(c => c.label)).toContain('Pull the lever');
  }, 20000);
  // Hurt, with a prize seen here and a bite that would not wait, a company was led out to a bed, in gold, and the row
  // had given its place to the ways on: the page had nothing gold on it and said nothing (vomogisa and winonage, the
  // browser's nights of 30 December; OR-13729).
  it('keep the aim\'s step though it is the way out, whatever else stays and however many ways there are', () => {
    const [step, bite, coins, ...ways] = ['out', 'bite', 'coins', 'a', 'b', 'c']
      .map(id => ({ id, label: id, command: id }) as Choice);
    const at = { four: [coins!, step!, bite!], bumped: [], kept: ways, promoted: 3 };
    const laid = (golden: Choice[]) => OnwardRows.laid(at, { room: 3, stays: [bite!, coins!, ...golden], golden,
      onward: [], out: step, first: coins, ways, page: 1 });
    expect(laid([]).four.map(c => c.id)).toEqual(['coins', 'bite', OnwardRows.id]);
    // With nothing else to give its place, the four are left as they were, for one that may (FourSeats.onward).
    expect(laid([step!]).four).toBe(at.four);
  });
});
