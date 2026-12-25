import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { FirstFolk } from '../../src/world/first-folk';
import { Frontier } from '../../src/world/frontier';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionIds } from '../../src/region-ids';

// From an adventure's door the company is led on to the first of its people (OR-11209; gold-follower-v3-1, P80, P126,
// P137). The gold had ended on a bare track with nothing said, a row short of the country it was for: "The track goes
// on south into the Pellmouth country." The walk itself is CI's (test/features/world/the-town-leads-on).
const fen = (more = '') => `Module pfen "The Fen" {
  Place road "the road" is room at 0, 1 outdoors.
  Place hut "an empty hut" is room at 1, 1.
  Place lane "the lane" is room at 0, 0 outdoors.
  Place market "the market" is room at 1, 0 outdoors.
  Passage door "the door" is path between road and hut.
  Passage down "the way down" is path between road and lane.
  Passage rise "the rise" is path between lane and market.
  Person marde "Marde Pelter" at market { Peaceable. }
  Topic marde_ebb with marde "Ask {marde} about the ebb" when true once { Says "'It goes out tonight,' says {marde}.". }
  ${more}
  Company party "You" of 1 at road.
  Goal false.
}`;
describe('the first of a country\'s people', () => {
  it('is whoever can be spoken with nearest its door, unless an aim of its own leads on from there', async () => {
    const first = async (more?: string) => FirstFolk.of((await Tiny.start(fen(more), { horizon: [] })).campaign,
      'pfen', 'pfen__road');
    expect(await first()).toBe('pfen__market');
    // An aim that names no way to go leads nobody; one toward somewhere does.
    expect(await first('Objective ebb when true "The sea goes out tonight.".')).toBe('pfen__market');
    expect(await first('Objective ebb when true toward hut "Look in {hut}.".')).toBeUndefined();
  });
  it('is the aim of the road in, and of no other road', () => {
    const road = (values: Record<string, string>) => KyrTemplates.met(Frontier.march, 'road', values)
      .filter(l => l.includes('Objective'));
    expect(road({ onward: 'the fen' })).toEqual([
      '  Objective onward when not been(party, first) toward first "Go on into {onward}, to {first}.".']);
    expect(road({})).toEqual([]);
    expect(['linkpfenway__onward', 'linkpfen__onward', 'pfen__ebb', 'region__gate_fen_lead_aim'].map(a => RegionIds.onward(a)))
      .toEqual(['pfen', 'pfen', undefined, undefined]);
  });
});
